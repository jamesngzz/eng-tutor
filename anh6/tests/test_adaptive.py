"""Độ chắc từng mục, khoá nút Kiểm tra, "Em không hiểu" không cho đáp án ngay, thẻ bài học (10/12).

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
 else if(it.t==="ord")v=o.ok?it.ans[0]:"zzz";else v=o.ok?it.ans[0]:"zzz qqq";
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
        page.wait_for_function("typeof confStep==='function'&&typeof LESSONS==='object'")
        yield page
        b.close()
        assert not errs, errs


def step(pg, p, **e):
    e.setdefault("t", "txt")
    return pg.evaluate("([p,e])=>confStep(p,e)", [p, e])


def test_luat_do_chac(pg):
    p = 0.5
    assert step(pg, p, fresh=True, ok1=True) > step(pg, p, fresh=True, ok1=True, t="mcq") > step(pg, p, fresh=False, ok1=True) > p
    assert step(pg, p, fresh=True, ok1=True, rush=True) == p                     # đúng mà vội: không tăng
    fix, wrong, sol, rush = (step(pg, p, ok1=False, final=True), step(pg, p, ok1=False), step(pg, p, ok1=False, sol=True),
                             step(pg, p, ok1=False, rush=True))
    assert p > fix > wrong > sol > rush                                          # vội mà sai giảm mạnh nhất
    assert step(pg, p, ok1=False, repeat=True) < wrong                           # lặp lỗi cũ giảm thêm


def test_so_cau_can_lam_co_gian(pg):
    # từ "Hổng": câu tự viết mới, đúng ngay liên tục → khoảng 4 câu; trắc nghiệm cần nhiều hơn
    def n(t, p=0.15):
        k = 0
        while p < 0.9:
            p = step(pg, p, t=t, fresh=True, ok1=True); k += 1
        return k
    assert 3 <= n("txt") <= 5 and n("mcq") > n("txt")
    assert n("txt", 0.5) < n("txt")                                              # "ẩu" cần ít câu hơn "hổng"


def test_thao_theo_do_chac_khong_theo_chuoi_3(pg):
    pg.evaluate(SETUP, {"st": {"SVA": "HONG"}})
    pg.evaluate("practiceSkill('SVA')")
    got = []
    for _ in range(15):
        if pg.evaluate("!!mas('SVA').mastered"):
            break
        got.append(pg.evaluate(ANS, {"ok": True}))
        pg.evaluate("nextPrac()")
    assert pg.evaluate("!!mas('SVA').mastered") and pg.evaluate("mas('SVA').conf") >= 0.9
    assert len(got) >= 3
    # làm vội: đúng cũng không tăng, không thạo được
    pg.evaluate(SETUP, {"st": {"SVA": "HONG"}})
    pg.evaluate("practiceSkill('SVA')")
    for _ in range(6):
        if pg.locator("#rlgo").count(): break                                    # 5 câu vội liền: bị bắt đọc lại
        pg.evaluate(ANS, {"ok": True, "ms": 800}); pg.evaluate("nextPrac()")
    assert pg.locator("#rlgo").count()
    assert not pg.evaluate("!!mas('SVA').mastered") and abs(pg.evaluate("mas('SVA').conf") - 0.15) < 1e-9


def test_khoa_nut_va_cu_go_bua(pg):
    pg.evaluate(SETUP, {"st": {"SVA": "HONG"}})
    pg.evaluate("practiceSkill('SVA')")
    r = pg.evaluate(ANS, {"ok": True, "ms": 0, "unlock": False})                 # bấm ngay: bị chặn, chưa chấm
    assert r["tries"] == 0 and not r["done"] and pg.locator("#chk.locked").count() == 1
    r = pg.evaluate(ANS, {"ok": False, "ms": 1200})                               # nộp sai sau 1,2 giây: cú gõ búa
    assert r["tries"] == 1 and "Bốp" in r["fb"]
    pg.evaluate("PR.it.t==='mcq'||PR.it.t==='err'?null:0")
    r = pg.evaluate(ANS, {"ok": True, "ms": 1200})
    assert "Độ chắc" in pg.inner_text("#fb") or "Độ chắc" in r["fb"]
    assert pg.evaluate("S.attempts[S.attempts.length-1].rush") is True


def test_em_khong_hieu_chua_cho_dap_an(pg):
    pg.evaluate(SETUP, {"st": {"BE": "HONG"}})
    pg.evaluate("practiceSkill('BE')")
    pg.evaluate("dontUnderstand()")
    fb = pg.inner_text("#fb")
    assert "chưa cho xem đáp án" in fb and "Đáp án:" not in fb and pg.evaluate("PR.tries") == 1
    assert pg.locator("#chk").count() == 1                                        # vẫn phải tự trả lời
    pg.evaluate(ANS, {"ok": False})                                               # thử sai → mới hiện đáp án
    assert "Đáp án:" in pg.inner_text("#fb")


def test_sai_o_bo_de_lam_mat_thao_muc(pg):
    ids = pg.evaluate("KP_EXTRA.COMP1.filter(id=>BYID[id].s==='G_COMP')")
    pg.evaluate(SETUP, {"mastery": {"COMP1": {"streak": 3, "mastered": -1, "stage": 1, "due": 1, "conf": 0.92}}})
    for k, i in enumerate(ids[:3]):
        pg.evaluate(f"startSet('G_COMP');PR.it=BYID['{i}'];cur.id=PR.it.id")
        pg.evaluate(ANS, {"ok": False}); pg.evaluate(ANS, {"ok": False}); pg.evaluate("selfCode('K')")
        if k == 0:
            assert 0.6 < pg.evaluate("mas('COMP1').conf") < 0.92 and pg.evaluate("!!mas('COMP1').mastered")
    assert pg.evaluate("mas('COMP1').conf") < 0.6
    assert not pg.evaluate("!!mas('COMP1').mastered") and pg.evaluate("mas('COMP1').stage") == 0
    assert "quay lại phần luyện" in pg.inner_text("#fb")
    assert pg.evaluate("S.attempts[S.attempts.length-1].s") == "G_COMP"           # câu vẫn ghi cho dạng đề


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
     for(const it of Object.values(BYID)){if(it.kind!=='kp')continue;const h=hintFor(it,null);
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
    pg.evaluate(SETUP, {"st": {"COMP1": "VUNG"}})
    pg.evaluate("S.code='A6-99';S.kichban=0;home()")
    assert pg.locator("#kbCard").count() and "Em mù mờ" in pg.text_content("#kbCard")
    pg.evaluate("kbGo('mumo')")
    assert pg.evaluate("Math.round(100*mas('COMP1').conf)") == 15 and pg.locator("#lsgo").count()   # về Hổng, thẻ bài học trước
    pg.evaluate("lessonDone('COMP1')")
    assert pg.evaluate("PR.it.s") == "COMP1"
    pg.evaluate("S.code='A6-01'")
