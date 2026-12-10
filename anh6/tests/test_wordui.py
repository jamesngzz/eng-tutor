"""10/12: nút "Em gặp từ mới" + khung từ mới bên phải; ôn nhanh từ mới giữa giờ; bỏ bước "Em sai vì sao?"."""
import pathlib, subprocess, sys
import pytest
from playwright.sync_api import sync_playwright
from test_pick_norep import SETUP

ANH6 = pathlib.Path(__file__).resolve().parent.parent


@pytest.fixture(scope="module")
def pg():
    subprocess.run([sys.executable, str(ANH6 / "build.py")], check=True, capture_output=True)
    with sync_playwright() as p:
        b = p.chromium.launch()
        page = b.new_page(viewport={"width": 1200, "height": 900})
        errs = []
        page.on("pageerror", lambda e: errs.append(str(e)))
        page.route("https://**", lambda r: r.abort())
        page.goto((ANH6 / "web" / "index.html").resolve().as_uri())
        page.wait_for_function("typeof wqDue==='function'")
        yield page
        b.close()
        assert not errs, errs


def reading(pg):
    pg.evaluate(SETUP, {"st": {}})
    pg.evaluate("S.words=[];startSet('R_COMP')")


def test_nut_em_gap_tu_moi_va_khung_ben_phai(pg):
    pg.evaluate("localStorage.removeItem('anh6_dict2');DX.on=false")
    reading(pg)
    assert pg.locator("#dictTg").inner_text().strip().endswith("Em gặp từ mới")
    assert not pg.evaluate("document.body.classList.contains('dict-on')")              # mặc định tắt: không gạch chân
    pg.locator(".passage .dw").first.click()
    assert pg.locator("#dpop").count() == 0
    pg.click("#dictTg")
    assert pg.evaluate("document.body.classList.contains('dict-on')") and "Xong" in pg.inner_text("#dictTg")
    w = pg.locator(".passage .dw").nth(3)
    w.click()
    assert pg.locator("#dpop.side").count() == 1 and "Sổ từ mới" in pg.inner_text("#dpop")
    pg.locator("#ic .opt").first.click()                                                 # chọn đáp án: khung vẫn mở
    assert pg.locator("#dpop.side").count() == 1
    btn = pg.locator("#dpop .dp-save:not(.done)")
    if btn.count():
        btn.first.click()
        assert "1</b> từ" in pg.inner_html("#dpop .dp-foot")
    pg.click("#dpop .dp-x")
    assert pg.locator("#dpop").count() == 0
    pg.click("#dictTg")                                                                   # Xong: tắt chế độ chọn từ
    assert not pg.evaluate("document.body.classList.contains('dict-on')")


def test_on_nhanh_tu_moi_giua_gio(pg):
    pg.evaluate(SETUP, {"st": {"COMP1": "HONG"}})
    pg.evaluate("""S.words=[1,2,3,4,5,6].map(k=>({w:'word'+k,m:'nghĩa '+k,ts:now(),rv:{box:0,due:now()-1,n:0,ok:0}}));S.wqLast=now();""")
    pg.evaluate("practiceSkill('COMP1')")
    assert "Ôn nhanh 5 từ mới" in pg.inner_text("#app")
    pg.click("#wqLater")
    assert pg.evaluate("PR&&PR.it.s") == "COMP1"                                          # để sau: làm tiếp bài
    assert pg.evaluate("wqDue()") == 0
    pg.evaluate("S.wqSnooze=0;nextPrac()")
    pg.click("#wqGo")
    for _ in range(5):
        pg.click("#wrvFlip"); pg.click("#wrvYes")
    assert "Làm tiếp bài luyện" in pg.inner_text("#app")
    pg.click("text=Làm tiếp bài luyện")
    assert pg.evaluate("PR&&PR.it.s") == "COMP1"
    # ít từ đến lượt, chưa đủ 20 phút: không mời
    pg.evaluate("S.words=S.words.slice(0,2);S.words.forEach(w=>w.rv.due=now()-1);S.wqLast=now()")
    assert pg.evaluate("wqDue()") == 0
    pg.evaluate("S.wqLast=now()-21*60*1000;WQ.t0=0")
    assert pg.evaluate("wqDue()") == 2


def test_khong_bat_chon_vi_sao_sai(pg):
    pg.evaluate(SETUP, {"st": {"COMP1": "HONG"}})
    pg.evaluate("S.words=[];practiceSkill('COMP1')")
    for _ in range(2):
        pg.evaluate("""()=>{cur.t0=Date.now()-9000;PR.unlockAt=0;const it=PR.it;
          if(it.t==='mcq'){sel=it.opts.find(o=>o!==it.ans&&!(PR.resps||[]).includes(o));}else{const ti=document.getElementById('ti');ti.value='zzz';sel='zzz';}pracCheck();}""")
    assert pg.locator(".codes button").count() == 0 and "Em sai vì sao" not in pg.inner_text("#app")
    assert pg.evaluate("PR.done") and pg.locator("#nxt").count() == 1                    # đã ghi, đi tiếp được ngay
    n = pg.evaluate("S.flags.length")
    pg.click("#notYet")
    assert pg.evaluate("S.attempts.at(-1).self") == "K" and pg.evaluate("S.flags.length") == n + 1
    assert "giảng cho em" in pg.inner_text("#act")


def test_kich_ban_tai_khoan_99(pg):
    pg.evaluate(SETUP, {"st": {}})
    pg.evaluate("S.code='A6-99';S.kichban=0;home()")
    card = pg.inner_text("#kbCard")
    assert "Em gặp từ mới khi đọc" in card and "Ôn nhanh từ mới" in card and "Họ từ" in card
    pg.click("#kbCard >> text=Ôn nhanh từ mới giữa giờ")
    assert "Ôn nhanh 5 từ mới" in pg.inner_text("#app")
    pg.click("#wqGo")
    for _ in range(5):
        pg.click("#wrvFlip"); pg.click("#wrvYes")
    pg.click("text=Làm tiếp bài luyện")
    if pg.locator("#lsgo").count():                      # thẻ bài học lần đầu vào mục
        pg.evaluate("lessonDone('COMP1')")
    assert pg.evaluate("PR.it.s") == "COMP1"
    pg.evaluate("home()")
    pg.click("#kbCard >> text=Em gặp từ mới khi đọc")
    assert pg.evaluate("SETST&&SETST.sk") == "R_COMP" and pg.locator("#dictTg").count() == 1
    pg.evaluate("SETST=null;home()")
    pg.click("#kbCard >> text=Sai lần 2")
    if pg.locator("#lsgo").count():
        pg.evaluate("lessonDone('BE')")
    assert pg.evaluate("PR.it.s") == "BE"
    pg.evaluate("home()")
    pg.locator("#kbCard input[type=checkbox]").first.check()
    assert pg.evaluate("S.kbDone.doc") is True
    pg.evaluate("S.code='A6-01'")
