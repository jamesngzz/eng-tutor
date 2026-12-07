"""Chạy kịch bản Playwright cũ (anh6/legacy/tests/t2|t3|t4.py) trên một file HTML bất kỳ.

Không sửa file test cũ: đọc nguồn, thay dòng URL và đường dẫn ảnh chụp, cố định
random của Python và Math.random của trang, rồi exec. Dùng:
    python anh6/tests/legacy_runner.py t2 anh6/web/index.html
"""
import contextlib, io, os, pathlib, random, sys, tempfile

ANH6 = pathlib.Path(__file__).resolve().parent.parent
LEGACY_TESTS = ANH6 / "legacy" / "tests"
SEED_JS = """(()=>{let x=987654321;Math.random=()=>{x^=x<<13;x>>>=0;x^=x>>17;x^=x<<5;x>>>=0;return x/4294967296;};})();"""


def run(name, html):
    src = (LEGACY_TESTS / f"{name}.py").read_text(encoding="utf-8")
    lines = src.split("\n")
    assert lines[1].startswith("URL=") or lines[2].startswith("URL="), "không thấy dòng URL"
    url = pathlib.Path(html).resolve().as_uri()
    lines = [f"URL={url!r}" if l.startswith("URL=") else l for l in lines]
    src = "\n".join(lines).replace("/home/claude/tests/", "")

    from playwright.sync_api import Browser
    orig = Browser.new_page

    def new_page(self, *a, **kw):
        kw.setdefault("timezone_id", "Asia/Ho_Chi_Minh")
        pg = orig(self, *a, **kw)
        pg.add_init_script(SEED_JS)
        return pg

    Browser.new_page = new_page
    random.seed(20261207)
    buf = io.StringIO()
    cwd = os.getcwd()
    with tempfile.TemporaryDirectory() as tmp:
        os.chdir(tmp)
        try:
            with contextlib.redirect_stdout(buf):
                exec(compile(src, f"legacy/tests/{name}.py", "exec"), {"__name__": "__main__"})
        finally:
            os.chdir(cwd)
            Browser.new_page = orig
    return buf.getvalue()


if __name__ == "__main__":
    print(run(sys.argv[1], sys.argv[2]))
