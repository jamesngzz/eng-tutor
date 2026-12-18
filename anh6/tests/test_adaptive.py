"""Khoá nút Kiểm tra, cú gõ búa khi làm vội, "Em không hiểu" không cho đáp án ngay, thẻ bài học, "em đang rối" (10/12).
Bản 4 (14/12): bỏ độ chắc % (luật đếm "chắc trên web" ở test_v4.py) nên bỏ các test độ chắc / thạo theo độ chắc.

Chạy JS trong bản em (web/index.html, không đăng nhập → không đồng bộ), dựng `S` giả như test_pick_norep.
"""
import pathlib, subprocess, sys
import pytest
from playwright.sync_api import sync_playwright
from test_pick_norep import SETUP

ANH6 = pathlib.Path(__file__).resolve().parent.parent

# Trả lời câu đang hiện: ok = đúng/sai, ms = em đã nghĩ bao lâu (lùi cur.t0), unlock = bỏ khoá nút
ANS = """(o)=>{const it=PR.it;cur.t0=Date.now()-(o.ms||9000);if(o.unlock!==false)PR.unlockAt=0;
 let v;if(it.t==="mcq"||it.t==="err")v=o.ok?it.ans:(it.t==="err"?["A","B","C","D"].find(x=>x!==it.ans):it.opts.find(x=>x!==it.ans));
 else if(it.t==="ord")v=o.ok?it.ans[0]:"zzz";else v=o.ok?it.ans[0]:([...String(it.ans[0])].reverse().join("")+"q");  // w52: câu sai thật (không phải gõ rác, xem test_w52.py)
 sel=v;const ti=document.getElementById("ti");if(ti)ti.value=v;pracCheck();
 return{id:it.id,t:it.t,tries:PR.tries,done:PR.done,fb:(document.getElementById("fb")||{}).innerText||""};}"""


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
        page.wait_for_function("typeof lockStart==='function'&&typeof LESSONS==='object'")
        yield page
        b.close()
        assert not errs, errs


def test_khoa_nut_va_cu_go_bua(pg):
    pg.evaluate(SETUP, {"st": {"SVA": "HONG"}})
    pg.evaluate("practiceSkill('SVA')")
    r = pg.evaluate(ANS, {"ok": True, "ms": 0, "unlock": False})                 # bấm ngay: bị chặn, chưa chấm
    assert r["tries"] == 0 and not r["done"] and pg.locator("#chk.locked").count() == 1
    r = pg.evaluate(ANS, {"ok": False, "ms": 1200})                               # nộp sai sau 1,2 giây: cú gõ búa
    assert r["tries"] == 1 and "Bốp" in r["fb"]
    pg.evaluate("PR.it.t==='mcq'||PR.it.t==='err'?null:0")
    r = pg.evaluate(ANS, {"ok": True, "ms": 1200})
    assert "đếm lại từ đầu" in pg.inner_text("#fb") and "%" not in pg.inner_text("#fb")   # sửa được: chuỗi đếm về 0, không có số %
    assert pg.evaluate("S.attempts[S.attempts.length-1].rush") is True
    pg.evaluate("nextPrac()")
    pg.evaluate(ANS, {"ok": True, "ms": 1200})                                    # đúng ngay mà vội: nhắc, không đếm
    assert "nhanh quá" in pg.inner_text("#fb") and "làm vội: không đếm" in pg.inner_text("#fb")


def test_em_khong_hieu_chua_cho_dap_an(pg):
    pg.evaluate(SETUP, {"st": {"BE": "HONG"}})
    pg.evaluate("practiceSkill('BE')")
    pg.evaluate("dontUnderstand()")
    fb = pg.inner_text("#fb")
    assert "chưa cho xem đáp án" in fb and "Đáp án:" not in fb and pg.evaluate("PR.tries") == 1
    assert pg.locator("#chk").count() == 1                                        # vẫn phải tự trả lời
    pg.evaluate(ANS, {"ok": False})                                               # thử sai → mới hiện đáp án
    assert "Đáp án:" in pg.inner_text("#fb")


def test_the_bai_hoc_truoc_khi_luyen(pg):
    pg.evaluate(SETUP, {"st": {"LESS": "HONG"}})
    pg.evaluate("delete S.lessonSeen.LESS;practiceSkill('LESS')")
    assert pg.locator("#lsgo").count() == 1 and "less + tính từ + than" in pg.inner_text("#app")
    pg.click("#lsgo")
    assert pg.evaluate("PR.it.s") == "LESS" and pg.locator("#chk").count() == 1
    pg.evaluate("practiceSkill('LESS')")                                          # lần sau không hiện lại
    assert pg.locator("#lsgo").count() == 0


def test_bai_hoc_va_goi_y_khong_lo_dap_an(pg):
    bad = pg.evaluate("""()=>{const out=[];
     for(const sk in LESSONS){if(!SKILLS[sk])out.push('mục lạ '+sk);}
     for(const it of Object.values(BYID)){if(it.kind!=='kp'||/^KC-/.test(it.id))continue;const h=hintFor(it,null);
      if(!h)out.push('không có gợi ý '+it.id);
      if(it.s==='PHV'&&it.ans&&new RegExp('\\\\b'+String(it.ans[0]).replace(/[.*+?^${}()|[\\]\\\\]/g,'\\\\$&')+'\\\\b','i').test(h.split('(')[0]))out.push('lộ '+it.id);}
     return out;}""")
    assert bad == []


def _wrong(pg, ms=9000):
    pg.evaluate(ANS, {"ok": False, "ms": ms})
    if not pg.evaluate("PR.done"):
        pg.evaluate(ANS, {"ok": False, "ms": ms})
    if not pg.evaluate("PR.done"):
        pg.evaluate("selfCode('K')")


def _start(pg, sk="COMP1"):
    pg.evaluate(SETUP, {"st": {sk: "HONG"}})
    pg.evaluate("S.stuck={};S.park={};S.relearn={};emitted=[];window.emit=(k,p)=>emitted.push([k,p]);SYNC.on=true")
    pg.evaluate(f"practiceSkill('{sk}')")


def test_roi_3_cau_lien_bat_doc_lai_roi_bao_chi(pg):
    _start(pg)
    for _ in range(3):
        _wrong(pg); pg.evaluate("nextPrac()")
    assert pg.locator("#rlgo").count() and pg.evaluate("document.getElementById('rlgo').disabled")   # nút mở sau 10 giây
    ev = pg.evaluate("emitted.filter(e=>e[0]==='stuck').map(e=>e[1])")
    assert len(ev) == 1 and ev[0]["level"] == 1 and ev[0]["why"] == "rối" and not ev[0]["parked"] and len(ev[0]["answers"]) == 3
    pg.evaluate("relearnDone('COMP1')")
    for _ in range(3):
        if pg.locator("#rlgo").count(): break
        _wrong(pg); pg.evaluate("nextPrac()")
    ev = pg.evaluate("emitted.filter(e=>e[0]==='stuck').map(e=>e[1])")
    assert ev[-1]["level"] == 2 and ev[-1]["parked"]
    assert pg.evaluate("parked('COMP1')") and pg.evaluate("S.flags.some(f=>/cần chị giảng/.test(f.note||f.t||JSON.stringify(f)))")
    assert "chị Trúc" in pg.inner_text("body")
    pk = pg.evaluate("(pickSkill('kp')||{}).sk")
    assert pk != "COMP1"                                                          # mục đã tạm dừng: máy cho sang mục khác


def test_voi_lien_tuc_bi_nhac_du_dung(pg):
    _start(pg)
    for _ in range(5):
        if pg.locator("#rlgo").count(): break
        pg.evaluate(ANS, {"ok": True, "ms": 600})
        pg.evaluate("nextPrac()")
    ev = pg.evaluate("emitted.filter(e=>e[0]==='stuck').map(e=>e[1])")
    assert ev and ev[0]["why"] == "vội" and not ev[0]["parked"]


def test_the_thu_tai_khoan_99_di_sau_mot_muc(pg):
    pg.evaluate(SETUP, {"st": {"BE": "VUNG"}})
    pg.evaluate("S.code='A6-99';S.kichban=0;home()")
    card = pg.text_content("#kbCard")
    assert "Sai lần 2" in card and "độ chắc" not in card and "%" not in card
    pg.evaluate("kbGo('saivisao')")
    assert pg.evaluate("kpStatus('BE')") == "HONG" and pg.evaluate("PR.it.s") == "BE"   # về Hổng, luyện thêm đúng mục đó
    assert pg.evaluate("MIS.live") == "x"
    pg.evaluate("S.code='A6-01'")
