"""11/12: chỉnh sao (giống migration 180): bậc đúng ngay ≥90% +3, ≥70% +2, ≥50% +1; cứ 3 câu làm vội −1 (thấp nhất −2);
Từ vựng mỗi ngày từ bộ 2 tối đa +1; trần ngày giữ 15. Web chấm lại giống server để giải thích cho em."""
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
        page = b.new_page()
        errs = []
        page.on("pageerror", lambda e: errs.append(str(e)))
        page.route("https://**", lambda r: r.abort())
        page.goto((ANH6 / "web" / "index.html").resolve().as_uri())
        page.wait_for_function("typeof setEval==='function'")
        yield page
        b.close()
        assert not errs, errs


EV = """(o)=>{const t0=o.t0;const ids=[...Array(10).keys()].map(i=>o.sk+'-Z'+o.tag+i);
  S.attempts=S.attempts.concat(ids.map((id,i)=>({id,s:o.sk,scope:'exam',mode:'prac',ts:t0+1000*(i+1),first:i<o.first,ms:i>=10-(o.rush||0)?500:20000})));
  const r=setEval({sk:o.sk,t0,n:10});S.sets.push({sk:o.sk,ts:t0+20000,t0,n:10,first:o.first});return r;}"""


def test_sao_theo_do_dung_va_phat_lam_voi(pg):
    pg.evaluate(SETUP, {"st": {}})
    pg.evaluate("S.sets=[];S.attempts=[]")
    t = pg.evaluate("Date.parse('2026-12-12T02:00:00Z')")
    ev = lambda sk, first, k, tag, rush=0: pg.evaluate(EV, {"sk": sk, "first": first, "t0": t + k * 600000, "tag": tag, "rush": rush})
    assert [ev("VOC", 4, 0, "a")["stars"], ev("R_CLOZE", 5, 1, "b")["stars"], ev("SIGN", 8, 2, "c")["stars"], ev("ERR", 9, 3, "d")["stars"]] == [0, 1, 2, 3]
    assert ev("ERR", 9, 4, "e")["stars"] == 3 and ev("ERR", 9, 5, "f")["stars"] == 3          # luyện nhiều cùng dạng vẫn đủ sao
    r = ev("COMM", 9, 6, "g", 3)
    assert r["stars"] == 2 and r["pen"] == 1 and "−1 vì làm vội" in r["why"]
    assert ev("W_CUE", 2, 7, "h", 9)["stars"] == -2
    assert ev("TUVUNG", 9, 8, "i")["stars"] == 3 and ev("TUVUNG", 9, 9, "j")["stars"] == 1


def test_tran_ngay_giu_nguyen(pg):
    caps = pg.evaluate("""()=>{const real=Date.now;const at=d=>{Date.now=()=>Date.parse(d+'T05:00:00Z');const c=capFor(15);Date.now=real;return c;};
      return ['2026-12-13','2026-12-14','2026-12-17','2026-12-21'].map(at);}""")
    assert caps == [15, 15, 15, 15]                                     # chị: giữ trần cao để em cố thêm
