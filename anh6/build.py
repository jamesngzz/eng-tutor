#!/usr/bin/env python3
"""Gộp anh6/src/* thành các bundle.

- Kiểm: content*.js + private_notes.js + engine.js là nguyên văn legacy (nội dung câu, engine chấm không đổi).
- web/index.html    : bản cho em (P0.5): bỏ ghi chú về các em (PAPER/STUDENTS), STARS_START, GIFTS, phần "Chị xem";
                      thêm đồng bộ (sync.js) và sao/quà qua server (rewards.js). CONFIG theo --env.
- web/chi.html      : trang chị (M4).

Thứ tự ghép giữ đúng thứ tự trong file gốc, vì các `const` cấp cao nhất phụ thuộc thứ tự khai báo.

  python3 anh6/build.py                 # env=prod → web/
  python3 anh6/build.py --env local     # Supabase local → build/local/ (cho e2e)
"""
import argparse
import hashlib
import json
import pathlib
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent
SRC = ROOT / "src"
LEGACY = ROOT / "legacy" / "anh6-on-hk1.html"
PLACEHOLDER = "/*@@SCRIPTS@@*/\n"
# BẤT BIẾN (chị chốt 07/12 tối: giao diện, chữ, luật sao được đổi; nội dung câu + engine chấm thì KHÔNG):
# 4 file dưới đây ghép lại phải là một đoạn nguyên văn của legacy/anh6-on-hk1.html.
FROZEN = ["content.js", "private_notes.js", "content2.js", "engine.js"]
LEGACY_JS = ["content.js", "private_notes.js", "content2.js", "engine.js", "rules.js", "private_stars.js",
             "rules2.js", "gifts_legacy.js", "app.js", "teacher_legacy.js", "boot_legacy.js"]
# bản em: cùng vị trí, thay khối riêng tư bằng stub, thêm sync/rewards/economy (luật sao 160), boot mới
STUDENT_JS = ["config.js", "content.js", "stub_notes.js", "content2.js", "engine.js", "rules.js", "stub_stars.js",
              "rules2.js", "gifts_legacy.js", "app.js", "sync.js", "rewards.js", "economy.js", "boot.js"]
# chuỗi không bao giờ được nằm trong bản em
FORBIDDEN = ["STARS_START={\"A6", "paper_07_12", "Ẩu có hệ thống", "tCopyAll", "wipeAll", "TKEY", "service_role", "sb_secret"]

LOCAL = {"supabase_url": "http://127.0.0.1:54321",
         "supabase_anon_key": "sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH"}  # khoá anon mặc định của supabase local


def read(name):
    return (SRC / name).read_text(encoding="utf-8")


def content_version():
    h = hashlib.sha256()
    for f in ("content.js", "content2.js"):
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
    if frozen not in LEGACY.read_text(encoding="utf-8"):
        sys.exit("NỘI DUNG CÂU / ENGINE CHẤM đã khác bản legacy (content*.js, private_notes.js, engine.js phải giữ nguyên văn)")

    out = ROOT / ("web" if a.env == "prod" else "build/local")
    out.mkdir(parents=True, exist_ok=True)
    html = bundle(read("shell.html"), STUDENT_JS, {"config.js": config_js(a.env)})
    bad = [s for s in FORBIDDEN if s in html]
    if bad:
        sys.exit(f"bản em chứa chuỗi cấm: {bad}")
    (out / "index.html").write_text(html, encoding="utf-8")

    chi = SRC / "chi.html"
    if chi.exists():
        (out / "chi.html").write_text(read("chi.html").replace("/*@@CONFIG@@*/", config_js(a.env))
                                      .replace("/*@@ENGINE@@*/", read("content.js") + read("stub_notes.js")
                                               + read("content2.js") + read("engine.js")),
                                      encoding="utf-8")
    print(f"nội dung + engine = nguyên văn legacy · {out.relative_to(ROOT)}/index.html "
          f"{len(html.encode('utf-8'))} bytes · cv={content_version()} · env={a.env}")


if __name__ == "__main__":
    main()
