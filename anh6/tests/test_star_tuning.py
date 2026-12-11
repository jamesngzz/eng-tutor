"""11/12: chỉnh sao (giống migration 180): +2 cần đúng ngay ≥ 60%, từ bộ thứ 3 cùng dạng trong ngày tối đa +1
(Từ vựng mỗi ngày: từ bộ 2), trần ngày hạ dần theo lịch. Web chấm lại giống server để giải thích cho em."""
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
  S.attempts=S.attempts.concat(ids.map((id,i)=>({id,s:o.sk,scope:'exam',mode:'prac',ts:t0+1000*(i+1),first:i<o.first,ms:20000})));
  const r=setEval({sk:o.sk,t0,n:10});S.sets.push({sk:o.sk,ts:t0+20000,t0,n:10,first:o.first});return r;}"""


def test_sao_theo_do_dung_va_so_bo_trong_ngay(pg):
    pg.evaluate(SETUP, {"st": {}})
    pg.evaluate("S.sets=[];S.attempts=[]")
    t = pg.evaluate("Date.parse('2026-12-12T02:00:00Z')")
    ev = lambda sk, first, k, tag: pg.evaluate(EV, {"sk": sk, "first": first, "t0": t + k * 600000, "tag": tag})
    r = ev("VOC", 5, 0, "a")
    assert r["stars"] == 1 and r["accLow"]
    assert ev("R_CLOZE", 6, 1, "b")["stars"] == 2
    assert ev("ERR", 9, 2, "c")["stars"] == 3 and ev("ERR", 9, 3, "d")["stars"] == 3
    r = ev("ERR", 9, 4, "e")
    assert r["stars"] == 1 and r["rep"] and "bộ thứ 3" in r["why"]
    assert ev("TUVUNG", 9, 5, "f")["stars"] == 3 and ev("TUVUNG", 9, 6, "g")["stars"] == 1


def test_tran_ngay_theo_lich(pg):
    caps = pg.evaluate("""()=>{const real=Date.now;const at=d=>{Date.now=()=>Date.parse(d+'T05:00:00Z');const c=capFor(15);Date.now=real;return c;};
      return ['2026-12-13','2026-12-14','2026-12-17','2026-12-21'].map(at);}""")
    assert caps == [15, 14, 13, 12]
