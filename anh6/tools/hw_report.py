#!/usr/bin/env python3
"""Báo cáo tiến độ bài về nhà bắt buộc (HUONG_DAN_TECH_w52.md §5.6), tính từ events — chạy tay lúc 21:00 thứ Bảy, 10:00 Chủ nhật.

Không cần migration 193 trên database: script chép khối anh__hw_eval từ supabase/migrations/193_anh6_homework.sql
vào pg_temp (hàm tạm của phiên, mất khi ngắt kết nối), chạy, rồi ROLLBACK. Không ghi gì vào database.
Cần `psql` trong PATH.

  python3 anh6/tools/hw_report.py "postgresql://…"                         # dùng anh6/t027-v2/w52/hw_2026-12-20.json
  python3 anh6/tools/hw_report.py "postgresql://…" --hw path/to/hw.json
  python3 anh6/tools/hw_report.py "postgresql://…" --from-db hw-2026-12-20  # đọc bài từ bảng homework (cần 193)
  python3 anh6/tools/hw_report.py "postgresql://…" --zalo                   # thêm tin nhắc Zalo cho từng em
  python3 anh6/tools/hw_report.py "postgresql://…" --json                   # in JSON thô

Tin nhắc dùng mã em (A6-01…), không tên thật.
"""
import argparse
import datetime as dt
import json
import pathlib
import re
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
MIG = ROOT / "supabase" / "migrations" / "193_anh6_homework.sql"
DEFAULT_HW = ROOT / "anh6" / "t027-v2" / "w52" / "hw_2026-12-20.json"
VN = dt.timezone(dt.timedelta(hours=7))
THU = ["Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy", "Chủ nhật"]


def eval_sql():
    s = MIG.read_text(encoding="utf-8")
    m = re.search(r"-- @@HW_EVAL_BEGIN.*?\n(.*?)-- @@HW_EVAL_END", s, re.S)
    if not m:
        sys.exit("Không tìm thấy khối @@HW_EVAL trong " + str(MIG))
    body = m.group(1).replace("create or replace function anh__hw_eval(", "create or replace function pg_temp.anh__hw_eval(")
    # 195 (19/12): chỉ coi là vội khi có rush_why (câu gõ rác); giữ khớp với hàm đang chạy trên database
    old = "(coalesce((a.p->>'rush')::boolean, false)   -- web đã đánh dấu vội (192: câu gõ rác; hw.js)"
    if old not in body:
        sys.exit("Khối @@HW_EVAL khác bản 193 — cập nhật hw_report.py theo migration mới nhất")
    body = body.replace(old, "(coalesce((a.p->>'rush')::boolean, false) and a.p ? 'rush_why'")
    if "pg_temp.anh__hw_eval(" not in body:
        sys.exit("Khối @@HW_EVAL không đúng mẫu")
    return body


def q(v):
    return "'" + str(v).replace("'", "''") + "'"


def run_psql(url, sql):
    r = subprocess.run(["psql", url, "-X", "-q", "-At", "-v", "ON_ERROR_STOP=1"], input=sql, capture_output=True, text=True)
    if r.returncode != 0:
        sys.exit("psql lỗi:\n" + r.stderr)
    return [ln for ln in r.stdout.splitlines() if ln.strip()]


def load_hw_from_db(url, hw_id):
    rows = run_psql(url, f"select json_build_object('hw_id', id, 'title', title, 'open', open_at, 'due', due_at, 'bonus_stars', bonus_stars, "
                         f"'student', student, 'blocks', blocks) from homework where id = {q(hw_id)} and active order by student;")
    if not rows:
        sys.exit("Không có bài " + hw_id + " trong bảng homework")
    recs = [json.loads(r) for r in rows]
    hw = {k: recs[0][k] for k in ("hw_id", "title", "open", "due", "bonus_stars")}
    hw["students"] = {r["student"]: r["blocks"] for r in recs}
    return hw


def evaluate(url, hw):
    parts = ["begin;", eval_sql()]
    for code, blocks in hw["students"].items():
        parts.append(f"select json_build_object('code', {q(code)}, 'p', pg_temp.anh__hw_eval({q(code)}, {q(hw['open'])}::timestamptz, "
                     f"{q(hw['due'])}::timestamptz, {q(json.dumps(blocks, ensure_ascii=False))}::jsonb, {q(hw['hw_id'])}));")
    parts.append("rollback;")
    out = {}
    for ln in run_psql(url, "\n".join(parts)):
        if ln.startswith("{"):
            r = json.loads(ln)
            out[r["code"]] = r["p"]
    return out


def vn(ts):
    if not ts:
        return "—"
    t = dt.datetime.fromisoformat(str(ts).replace("Z", "+00:00")).astimezone(VN)
    return t.strftime("%d/%m %H:%M")


def due_text(due):
    t = dt.datetime.fromisoformat(str(due).replace("Z", "+00:00")).astimezone(VN)
    return f"{t.strftime('%H:%M')} {THU[t.weekday()]} {t.day}/{t.month}"


def short(b):
    """tên ngắn của block cho tin nhắc (cùng luật với chi.html hwShort)"""
    d = b.get("day") or ""
    dd = f" {d[8:10]}/{d[5:7]}" if len(d) == 10 else ""
    if b["kind"] == "mission":
        return "Nhiệm vụ" + dd
    if b["kind"] == "mock":
        return "Đề thi thử" + dd
    lb = b.get("label") or b["kind"]
    return re.sub(r"\s*:\s*\d+\s*câu.*$", "", lb).strip() or lb


def zalo(code, p, hw):
    miss = [b for b in p["blocks"] if not b.get("complete")]
    if not miss:
        return f"{code}: Em đã xong bài về nhà. Chị cảm ơn em!"
    items = ", ".join(f"{short(b)} ({b['done']}/{b['total']})" for b in miss)
    return f"{code}: Em còn {len(miss)} phần: {items}. Hạn {due_text(hw['due'])}."


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("db_url")
    ap.add_argument("--hw", default=str(DEFAULT_HW), help="file hw_*.json")
    ap.add_argument("--from-db", metavar="HW_ID", help="đọc bài từ bảng homework thay vì file")
    ap.add_argument("--zalo", action="store_true", help="in thêm tin nhắc Zalo")
    ap.add_argument("--json", action="store_true", help="in JSON thô")
    a = ap.parse_args()
    hw = load_hw_from_db(a.db_url, a.from_db) if a.from_db else json.loads(pathlib.Path(a.hw).read_text(encoding="utf-8"))
    res = evaluate(a.db_url, hw)
    if a.json:
        print(json.dumps(res, ensure_ascii=False, indent=1))
        return
    now = dt.datetime.now(VN)
    print(f"# {hw.get('title', hw['hw_id'])} · hạn {due_text(hw['due'])} · báo cáo lúc {now.strftime('%d/%m %H:%M')}")
    print("# Tiến độ tính từ events (câu trả lời sau giờ mở bài; câu vội không tính; câu làm sau hạn vẫn đếm).")
    for code in hw["students"]:
        p = res.get(code)
        if p is None:
            print(f"\n{code}: không tính được")
            continue
        fp = f"{p['first_pct']}%" if p.get("first_pct") is not None else "—"
        print(f"\n== {code} · xong {p['pct']}% {'✓ XONG' if p['complete'] else ''} · {p['minutes']} phút làm thật · đúng ngay {fp} "
              f"({p['first_ok']}/{p['first_n']} câu mới) · RUSH {p['rush']} · vào web gần nhất {vn(p.get('last_seen'))}")
        for b in p["blocks"]:
            mark = "✓" if b.get("complete") else " "
            d = b.get("day") or ""
            day = f"{d[8:10]}/{d[5:7]}" if len(d) == 10 else d
            extra = []
            if b.get("rush"):
                extra.append(f"RUSH {b['rush']}")
            if b["kind"] == "mock":
                for m in b.get("attempts", []):
                    extra.append(f"đề {vn(m['submitted_at'])}: {m['minutes']} phút, {m['answered']}/{m['n']} câu{' ✓' if m['ok'] else ' (chưa đạt)'}")
                for f in b.get("fallback", []):
                    extra.append(f"thay thế {f['dang']} {f['done']}/{f['total']}")
                if b.get("fallback_on"):
                    extra.append("web đã chuyển sang bài thay thế")
            print(f"  [{mark}] {day:5} {b['label']}: {b['done']}/{b['total']}" + (" · " + " · ".join(extra) if extra else ""))
    if a.zalo:
        print("\n# Tin nhắc Zalo")
        for code in hw["students"]:
            if code in res:
                print(zalo(code, res[code], hw))


if __name__ == "__main__":
    main()
