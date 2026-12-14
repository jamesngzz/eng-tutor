"""Bản 3 (14/12, thay luật 180 của 11/12): web ước lượng sao bộ đề giống server (anh__set_eval3 + anh__claim) để giải thích
ngay khi xong bộ. Không còn bậc theo điểm đúng, không phạt làm vội, không thưởng ≥ 80%, không trần riêng cho Từ vựng mỗi ngày.
Câu tính được = câu chưa từng gặp (mọi chế độ) và không vội; ≥ 70% → bộ gợi ý / bộ tự chọn; chưa xong nhiệm vụ → 0; trần ngày."""
import pathlib, subprocess, sys
import pytest
from playwright.sync_api import sync_playwright
from test_mission import SETUP

ANH6 = pathlib.Path(__file__).resolve().parent.parent


@pytest.fixture(scope="module")
def pg():
    subprocess.run([sys.executable, str(ANH6 / "build.py")], check=True, capture_output=True)
    with sync_playwright() as p:
        b = p.chromium.launch()
        page = b.new_context(timezone_id="Asia/Ho_Chi_Minh").new_page()
        errs = []
        page.on("pageerror", lambda e: errs.append(str(e)))
        page.route("https://**", lambda r: r.abort())
        page.goto((ANH6 / "web" / "index.html").resolve().as_uri())
        page.wait_for_function("typeof setEval==='function'")
        yield page
        b.close()
        assert not errs, errs


# bộ 10 câu: `old` câu đã gặp trước khi bộ bắt đầu, `rush` câu làm vội (500 ms), `first` câu đúng ngay
EV = """(o)=>{const t0=Date.now()-60000;const ids=[...Array(10).keys()].map(i=>o.sk+'-Z'+o.tag+i);
  ids.slice(0,o.old||0).forEach(id=>S.attempts.push({id,s:o.sk,scope:'kp',mode:'prac',ts:t0-30*DAY,first:true,ms:9000}));
  S.attempts=S.attempts.concat(ids.map((id,i)=>({id,s:o.sk,scope:'exam',mode:'prac',ts:t0+1000*(i+1),first:i<o.first,ms:i>=10-(o.rush||0)?500:20000})));
  return setEval({sk:o.sk,t0,n:10});}"""


def ev(pg, sk, first, tag, old=0, rush=0):
    return pg.evaluate(EV, {"sk": sk, "first": first, "tag": tag, "old": old, "rush": rush})


def test_sao_bo_de_khong_theo_diem_dung(pg):
    pg.evaluate(SETUP, {"nomission": True})
    pg.evaluate("V3.code=S.code;V3.rec={day:vnDay(),skills:['G_COMP','VOC'],mission:'none'}")
    # đúng nhiều hay ít không đổi số sao
    assert [ev(pg, "SIGN", f, t)["stars"] for f, t in ((0, "a"), (5, "b"), (10, "c"))] == [1, 1, 1]
    r = ev(pg, "VOC", 2, "d")
    assert r["stars"] == 3 and r["rec"] is True
    # ≥ 70% câu chưa từng gặp và không vội: 3 câu cũ vẫn đủ; 4 câu cũ, hoặc 4 câu vội → 0 (few_new), không có sao âm
    assert ev(pg, "SIGN", 9, "f", old=3)["stars"] == 1
    r = ev(pg, "SIGN", 9, "g", old=4)
    assert r["stars"] == 0 and r["why"] == "few_new"
    r = ev(pg, "SIGN", 9, "h", rush=4)
    assert r["stars"] == 0 and r["why"] == "few_new"
    # trần ngày: còn 1 chỗ → bộ gợi ý chỉ được 1, why cap
    pg.evaluate("SYNC.srv.today_cap={used:8,cap:9}")
    r = ev(pg, "VOC", 9, "i")
    assert r["stars"] == 1 and r["why"] == "cap"
    pg.evaluate("SYNC.srv.today_cap={used:0,cap:9}")
    # Từ vựng mỗi ngày: như bộ tự chọn, bộ thứ hai trong ngày vẫn đủ (bỏ "từ bộ 2 tối đa +1")
    assert ev(pg, "TUVUNG", 9, "j")["stars"] == 1 and ev(pg, "TUVUNG", 9, "k")["stars"] == 1


def test_chua_xong_nhiem_vu_thi_0_sao(pg):
    pg.evaluate(SETUP, {"kps": ["BE"]})
    r = ev(pg, "SIGN", 10, "m")
    assert r["stars"] == 0 and r["why"] == "no_mission"
    html = pg.evaluate("(e)=>setExplain({sk:'SIGN'},e)", r)
    assert "Bộ này chưa có sao vì em chưa xong nhiệm vụ hôm nay" in html
