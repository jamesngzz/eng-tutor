#!/usr/bin/env python3
"""Gộp anh6/src/* thành các bundle.

- Kiểm: content*.js + private_notes.js + engine.js là nguyên văn legacy (nội dung câu, engine chấm không đổi).
- web/index.html    : bản cho em (P0.5): bỏ ghi chú về các em (PAPER/STUDENTS), STARS_START, GIFTS, phần "Chị xem";
                      thêm đồng bộ (sync.js) và sao/quà qua server (rewards.js). CONFIG theo --env.
- web/chi.html      : trang chị theo dõi lớp (chỉ đọc, đăng nhập Supabase Auth bằng tài khoản chị; view migration 170).

Thứ tự ghép giữ đúng thứ tự trong file gốc, vì các `const` cấp cao nhất phụ thuộc thứ tự khai báo.

  python3 anh6/build.py                 # env=prod → web/
  python3 anh6/build.py --env local     # Supabase local → build/local/ (cho e2e)
"""
import argparse
import hashlib
import json
import pathlib
import shutil
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent
SRC = ROOT / "src"
LEGACY = ROOT / "legacy" / "anh6-on-hk1.html"
PLACEHOLDER = "/*@@SCRIPTS@@*/\n"
# Nội dung câu + engine chấm: từ 09/12 chị cho sửa (viết tắt, thêm đáp án, thêm câu từ đề).
# Bảo vệ bằng golden (anh6/tests/golden): phép chấm cũ chỉ được đổi theo chiều sai → đúng; mã câu cũ không đổi.
FROZEN = ["content.js", "private_notes.js", "content2.js", "engine.js"]
LEGACY_JS = ["content.js", "private_notes.js", "content2.js", "engine.js", "rules.js", "private_stars.js",
             "rules2.js", "gifts_legacy.js", "app.js", "teacher_legacy.js", "boot_legacy.js"]
# bản em: cùng vị trí, thay khối riêng tư bằng stub, thêm sync/rewards/economy (luật sao 160), từ điển (dict + dictionary), boot mới;
# mission.js (T-027, 14/12): nhiệm vụ hôm nay, câu kiểm (+ câu ôn, bản 3), khoá luyện tự do tới khi xong nhiệm vụ
# bản 4 (14/12): mission.js = nhiệm vụ hôm nay 3 ô theo anh_today + luật đếm "chắc trên web"; v4.js (thay v3.js) = trang chủ,
#   luật sao bản 4, sao chờ, màn luật mới; recheck.js ("Kiểm tra bài cũ") bỏ; item_kps.js = mục gắn cho câu đề (coordinator ghép)
# dedup.js (10/12): ẩn câu lặp khỏi ITEMS (BYID giữ nguyên) — chi.html cũng ghép để tính giống bản em
# hw.js (18/12, w52): bài về nhà bắt buộc (thẻ đầu cột trái, chạy block, migration 193), trước home2.js
# home2.js (16/12): trang chủ bản 2 khi đăng nhập (một chỗ vẽ 2 cột), sau mock.js
# M2 (14/12): mock_pool.js ngay sau dedup.js rút câu kho đề thi thử khỏi ITEMS (MOCK_ITEMS); mock.js = đề thi thử có giờ, sau v4.js
STUDENT_JS = ["config.js", "content.js", "stub_notes.js", "content2.js", "wordfam_kp.js", "wordfam.js", "vocab_kp.js", "vocab_pas_a.js", "vocab_pas_b.js", "items_tail.js", "dedup.js", "mock_pool.js", "kpmap.js", "item_kps.js", "extra_items.js", "engine.js", "rules.js", "stub_stars.js",
              "rules2.js", "gifts_legacy.js", "app.js", "sync.js", "rewards.js", "economy.js", "lessons.js", "adaptive.js", "testkit.js", "dict.js", "dict_pas_a.js", "dict_pas_b.js", "dictionary.js", "listen.js", "wordfam_ui.js", "vocab_daily.js", "mission.js", "v4.js", "mock.js", "knowledge_check_items.js", "knowledge_check.js", "hw.js", "home2.js", "autoupdate.js", "boot.js"]
# chuỗi không bao giờ được nằm trong bản em
FORBIDDEN = ["STARS_START={\"A6", "paper_07_12", "Ẩu có hệ thống", "tCopyAll", "wipeAll", "TKEY", "service_role", "sb_secret",
             "chi.html"]  # bản em không có lối vào trang chị (chị chỉ vào bằng URL)

LOCAL = {"supabase_url": "http://127.0.0.1:54321",
         "supabase_anon_key": "sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH"}  # khoá anon mặc định của supabase local


def read(name):
    return (SRC / name).read_text(encoding="utf-8")


def content_version():
    h = hashlib.sha256()
    for f in ("content.js", "content2.js", "wordfam_kp.js", "wordfam.js", "vocab_kp.js", "vocab_pas_a.js", "vocab_pas_b.js", "items_tail.js", "dedup.js", "mock_pool.js", "kpmap.js", "item_kps.js", "knowledge_check_items.js"):  # cả câu kiểm riêng
        h.update(read(f).encode("utf-8"))
    return h.hexdigest()[:12]


def git_sha():
    try:
        return subprocess.run(["git", "rev-parse", "--short", "HEAD"], cwd=ROOT, capture_output=True,
                              text=True, check=True).stdout.strip()
    except Exception:
        return "dev"


def bundle(shell, files, extra=None):
    extra = extra or {}
    js = "".join(extra[f] if f in extra else read(f) for f in files)
    if shell.count(PLACEHOLDER) != 1:
        sys.exit("shell phải có đúng một chỗ " + PLACEHOLDER.strip())
    return shell.replace(PLACEHOLDER, js)


def config_js(env):
    cfg = LOCAL if env == "local" else json.loads((ROOT / "config.prod.json").read_text(encoding="utf-8"))
    cfg = dict(cfg, v=git_sha(), cv=content_version(), env=env)
    return "const CONFIG=" + json.dumps(cfg, ensure_ascii=False) + ";\n"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--env", choices=["prod", "local"], default="prod")
    a = ap.parse_args()

    frozen = "".join(read(f) for f in FROZEN)
    same = frozen in LEGACY.read_text(encoding="utf-8")
    print("nội dung + engine:", "nguyên văn legacy" if same else "ĐÃ SỬA so với legacy (kiểm bằng golden: chỉ sai → đúng)")

    out = ROOT / ("web" if a.env == "prod" else "build/local")
    out.mkdir(parents=True, exist_ok=True)
    # 19/12 tự cập nhật: mã bản dựng = băm nội dung (không phụ thuộc commit), ghi vào CONFIG.b và web/version.json
    build_id = hashlib.sha256(bundle(read("shell.html"), STUDENT_JS, {"config.js": ""}).encode("utf-8")).hexdigest()[:12]
    html = bundle(read("shell.html"), STUDENT_JS, {"config.js": config_js(a.env).replace("const CONFIG={", "const CONFIG={\"b\": \"" + build_id + "\", ", 1)})
    bad = [s for s in FORBIDDEN if s in html]
    if bad:
        sys.exit(f"bản em chứa chuỗi cấm: {bad}")
    (out / "index.html").write_text(html, encoding="utf-8")
    (out / "version.json").write_text(json.dumps({"b": build_id}), encoding="utf-8")
    # âm thanh câu Nghe (14/12): file tĩnh nằm sẵn trong web/audio (commit cùng web, Vercel phục vụ /audio/…);
    # bản local (e2e) chép sang build/local/audio để index.html tìm được cùng đường dẫn tương đối "audio/…"
    if out != ROOT / "web" and (ROOT / "web" / "audio").is_dir():
        shutil.copytree(ROOT / "web" / "audio", out / "audio", dirs_exist_ok=True)

    chi = SRC / "chi.html"
    if chi.exists():
        # trang chị (chỉ đọc): engine + nội dung câu để có tên mục/dạng; không có ghi chú riêng về em (PAPER)
        page = read("chi.html")
        if page.count("/*@@CONFIG@@*/") != 1 or page.count("/*@@ENGINE@@*/") != 1:
            sys.exit("chi.html phải có đúng một chỗ /*@@CONFIG@@*/ và một chỗ /*@@ENGINE@@*/")
        page = page.replace("/*@@CONFIG@@*/", config_js(a.env)).replace(
            "/*@@ENGINE@@*/", read("content.js") + read("stub_notes.js") + read("content2.js") + read("wordfam_kp.js") + read("wordfam.js") + read("vocab_kp.js") + read("vocab_pas_a.js") + read("vocab_pas_b.js") + read("items_tail.js") + read("dedup.js") + read("kpmap.js") + read("engine.js") + read("extra_items.js"))
        bad = [s for s in ("service_role", "sb_secret", "paper_07_12", "Ẩu có hệ thống") if s in page]
        if bad:
            sys.exit(f"chi.html chứa chuỗi cấm: {bad}")
        (out / "chi.html").write_text(page, encoding="utf-8")
    print(f"{out.relative_to(ROOT)}/index.html "
          f"{len(html.encode('utf-8'))} bytes · cv={content_version()} · env={a.env}"
          + (f" · chi.html {(out / 'chi.html').stat().st_size} bytes" if chi.exists() else ""))


if __name__ == "__main__":
    main()
