"""11/12: Kiểm tra bài cũ. Mục đã thạo (bài dò từng chấm chưa vững) mà kho còn câu chưa làm: hiện ở trang chủ,
3 câu mới, đúng ngay 2/3 giữ thạo, dưới thì quay lại phần luyện (không trừ sao); xong thì chỉ quay lại khi kho lớn hơn."""
import pathlib, subprocess, sys
import pytest
from playwright.sync_api import sync_playwright
from test_pick_norep import SETUP
from test_adaptive import ANS

ANH6 = pathlib.Path(__file__).resolve().parent.parent

# ghi kết quả câu đang hiện (đúng/sai lần đầu) rồi sang câu tiếp, không qua các bước gợi ý
REC = """(ok)=>{cur.t0=Date.now()-9000;PR.t1=Date.now();PR.finalOK=true;const it=PR.it;record(ok,false,null);nextPrac();return it.id;}"""


@pytest.fixture(scope="module")
def pg():
    subprocess.run([sys.executable, str(ANH6 / "build.py")], check=True, capture_output=True)
    with sync_playwright() as p:
        b = p.chromium.launch()
        page = b.new_page()
        errs = []
        page.on("pageerror", lambda e: errs.append(str(e)))
        page.route("https://**", lambda r: r.abort())
        page.goto((ANH6 / "web" / "index.html").resolve().as_uri())
        page.wait_for_function("typeof chkQueue==='function'")
        yield page
        b.close()
        assert not errs, errs


def setup(pg):
    pg.evaluate(SETUP, {"st": {"PODD": "HONG", "COMP1": "CHUA", "MUST": "VUNG"},
                        "mastery": {"PODD": {"streak": 3, "mastered": -3, "stage": 1, "due": 5, "conf": .95},
                                    "COMP1": {"streak": 3, "mastered": -3, "stage": 1, "due": 5, "conf": .95},
                                    "MUST": {"streak": 3, "mastered": -3, "stage": 1, "due": 5, "conf": .95}}})


def test_hang_cho_va_trang_chu(pg):
    setup(pg)
    q = pg.evaluate("chkQueue()")
    assert "PODD" in q and "COMP1" in q and "MUST" not in q          # mục bài dò chấm vững: không vào hàng chờ
    pg.evaluate("home()")
    assert "Kiểm tra bài cũ" in pg.inner_text("#chkCard")


def test_dat_thi_giu_thao_va_roi_hang_cho(pg):
    setup(pg)
    pg.evaluate("startChk('PODD')")
    assert "Kiểm tra bài cũ" in pg.inner_text(".qtitle")
    ids = [pg.evaluate(ANS, {"ok": True})["id"]]
    pg.evaluate("nextPrac()")
    ids += [pg.evaluate(REC, False), pg.evaluate(REC, True)]
    assert len(set(ids)) == 3
    assert pg.evaluate("S.mastery.PODD.mastered") is not None
    assert pg.evaluate("S.chk.PODD.ok") is True
    assert "PODD" not in pg.evaluate("chkQueue()") and "COMP1" in pg.evaluate("chkQueue()")
    assert "vẫn nhớ" in pg.inner_text("#app")
    # kho thêm câu → mục vào hàng chờ lại
    pg.evaluate("S.chk.PODD.pool-=1")
    assert "PODD" in pg.evaluate("chkQueue()")


def test_khong_dat_thi_luyen_lai_khong_tru_sao(pg):
    setup(pg)
    s0 = pg.evaluate("ledger(S).total")
    pg.evaluate("startChk('COMP1')")
    for ok in (True, False, False):
        pg.evaluate(REC, ok)
    assert pg.evaluate("S.mastery.COMP1.mastered") is None
    assert pg.evaluate("S.mastery.COMP1.conf") <= .6
    assert "COMP1" in pg.evaluate("kpGaps()") and "COMP1" not in pg.evaluate("chkQueue()")
    assert pg.evaluate("ledger(S).total") == s0
    assert "không bị trừ sao" in pg.inner_text("#app")


def test_cau_vo_lam_khong_tinh(pg):
    setup(pg)
    pg.evaluate("startChk('PODD')")
    for _ in range(3):
        pg.evaluate("""()=>{cur.t0=Date.now()-500;PR.t1=Date.now();PR.finalOK=true;record(true,false,null);nextPrac();}""")
    assert pg.evaluate("S.chk.PODD.first") == 0 and pg.evaluate("S.mastery.PODD.mastered") is None
