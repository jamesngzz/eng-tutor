import json, pathlib
from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).resolve().parent
ANH6 = HERE.parent.parent
PROBE = (HERE / "probe.js").read_text(encoding="utf-8")


def run_probe(html_path):
    """Mở file HTML bằng Chromium (giờ VN, localStorage trống), chạy probe.js, trả JSON."""
    errs = []
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(timezone_id="Asia/Ho_Chi_Minh", locale="vi-VN")
        pg = ctx.new_page()
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto(pathlib.Path(html_path).resolve().as_uri())
        res = pg.evaluate(PROBE)
        b.close()
    if errs:
        raise RuntimeError("Lỗi JS khi chạy probe: %s" % errs)
    # đi qua JSON để so sánh ổn định (undefined/NaN → giống cách lưu golden)
    return json.loads(json.dumps(res, ensure_ascii=False, sort_keys=True))


def run_probe_js(html_path, probe_src):
    """Như run_probe nhưng với một đoạn JS bất kỳ (dùng cho golden_w51)."""
    errs = []
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(timezone_id="Asia/Ho_Chi_Minh", locale="vi-VN")
        pg = ctx.new_page()
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.route("https://**", lambda r: r.abort())
        pg.goto(pathlib.Path(html_path).resolve().as_uri())
        res = pg.evaluate(probe_src)
        b.close()
    if errs:
        raise RuntimeError("Lỗi JS khi chạy probe: %s" % errs)
    return json.loads(json.dumps(res, ensure_ascii=False, sort_keys=True))
