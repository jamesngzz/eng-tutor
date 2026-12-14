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
        page.wait_for_function("typeof startVocab==='function'")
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


def test_tu_vung_moi_ngay(pg):
    pg.evaluate(SETUP, {"st": {"COMP1": "HONG"}})
    pg.evaluate("""S.words=ITEMS.filter(i=>i.s==='VOCR').slice(0,3).map(it=>({w:it.w,m:(DICT.passages[it.pas2]||{})[it.w][0],pos:(DICT.passages[it.pas2]||{})[it.w][1],pas:it.pas2,ts:now(),rv:{box:0,due:now()-1,n:0,ok:0}}))
      .concat([{w:'beautiful',m:'đẹp',pos:'adj',fam:'beauty',ts:now(),rv:{box:0,due:now()-1,n:1,ok:0}}]);S.sets=[];S.kichban=KICHBAN.v;""")
    pg.evaluate("practiceSkill('COMP1')")
    assert "Ôn nhanh" not in pg.inner_text("#app")                                            # không chen vào giữa bài ngữ pháp
    pg.evaluate("home()")
    assert pg.locator("#vdCard").count() == 0                                                  # bản 4: thẻ riêng đã bỏ (thành ô ③)
    pg.evaluate("startVocab()")                                                                # "Luyện thêm từ vựng"
    q = pg.evaluate("SETST.queue.map(i=>i.s)")
    assert len(q) == 10 and q[:4] == ["WQ"] * 4 and q == sorted(q, key=["WQ", "WFX", "VOCR"].index)  # theo nhóm
    assert pg.evaluate("SETST.queue.filter(i=>i.hard).length") <= 2
    fam = pg.evaluate("SETST.queue[3]")
    assert fam["fam"] == "beauty" and "Họ từ" in fam["q"]                                    # lần lẻ của từ lưu theo họ: hỏi dạng khác
    for k in range(10):
        ok = k != 1
        pg.evaluate("""(ok)=>{cur.t0=Date.now()-9000;PR.unlockAt=0;const it=PR.it;
          if(ok){sel=it.ans;pracCheck();}else{sel=it.opts.find(o=>o!==it.ans);pracCheck();sel=it.opts.find(o=>o!==it.ans&&!PR.resps.includes(o));pracCheck();}}""", ok)
        if k == 3:
            assert pg.locator("#fb .wf-logic").count() == 1
        pg.evaluate("nextPrac()")
    assert "Xong bộ luyện thêm từ vựng" in pg.inner_text("#app") and "không có sao" in pg.inner_text("#app")
    rv = pg.evaluate("S.words.map(w=>[w.rv.box,Math.round((w.rv.due-now())/DAY)])")
    assert rv[0] == [1, 1] and rv[1] == [0, 1]                                                # đúng: hẹn lại; sai: mai hỏi lại
    assert pg.evaluate("S.mastery.WFX&&S.mastery.WFX.conf") in (None, 0) or pg.evaluate("!S.mastery.WFX||S.mastery.WFX.conf==null")
    assert pg.evaluate("S.sets.filter(x=>x.sk==='TUVUNG').length") == 1


def test_khong_bat_chon_vi_sao_sai(pg):
    pg.evaluate(SETUP, {"st": {"COMP1": "HONG"}})
    pg.evaluate("S.words=[];practiceSkill('COMP1')")
    for _ in range(4):   # trắc nghiệm: thử lựa chọn sai khác tới khi xong câu; câu 2 lựa chọn hết lựa chọn sai thì bấm Em không hiểu
        if pg.evaluate("PR.done"): break
        pg.evaluate("""()=>{cur.t0=Date.now()-9000;PR.unlockAt=0;const it=PR.it;
          if(it.t==='mcq'){const left=it.opts.filter(o=>o!==it.ans&&!(PR.resps||[]).includes(o));if(!left.length)return dontUnderstand();sel=left[Math.floor(Math.random()*left.length)];}else{const ti=document.getElementById('ti');ti.value='zzz';sel='zzz';}pracCheck();}""")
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
    assert "Em gặp từ mới khi đọc" in card and "Luyện thêm từ vựng" in card
    pg.click("#kbCard >> text=Luyện thêm từ vựng")
    assert pg.evaluate("SETST.sk") == "TUVUNG" and pg.evaluate("SETST.queue.filter(i=>i.s==='WQ').length") == 4
    pg.evaluate("SETST=null;home()")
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
