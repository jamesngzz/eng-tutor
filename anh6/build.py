#!/usr/bin/env python3
"""Gộp anh6/src/* thành anh6/web/index.html.

Mốc M1: chỉ ghép cơ học, không thêm gì. Kết quả phải giống từng byte bản legacy
(kiểm bằng `python anh6/build.py --check-legacy`).

Thứ tự ghép JS giữ đúng thứ tự trong file gốc, vì các `const` cấp cao nhất phụ thuộc
nhau theo thứ tự khai báo.
"""
import argparse
import hashlib
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent
SRC = ROOT / "src"
WEB = ROOT / "web"
LEGACY = ROOT / "legacy" / "anh6-on-hk1.html"

PLACEHOLDER = "/*@@SCRIPTS@@*/\n"
STUDENT_JS = ["content.js", "engine.js", "app.js"]


def read(name):
    return (SRC / name).read_text(encoding="utf-8")


def build_index():
    shell = read("shell.html")
    if shell.count(PLACEHOLDER) != 1:
        sys.exit("shell.html phải có đúng một chỗ " + PLACEHOLDER.strip())
    return shell.replace(PLACEHOLDER, "".join(read(f) for f in STUDENT_JS))


def content_version():
    return hashlib.sha256(read("content.js").encode("utf-8")).hexdigest()[:12]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check-legacy", action="store_true",
                    help="báo lỗi nếu index.html khác bản legacy (chỉ đúng ở M1)")
    a = ap.parse_args()

    WEB.mkdir(exist_ok=True)
    html = build_index()
    (WEB / "index.html").write_text(html, encoding="utf-8")
    print(f"web/index.html  {len(html.encode('utf-8'))} bytes  cv={content_version()}")

    if a.check_legacy:
        if html != LEGACY.read_text(encoding="utf-8"):
            sys.exit("KHÁC bản legacy")
        print("Giống từng byte bản legacy.")


if __name__ == "__main__":
    main()
