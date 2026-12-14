"""Chọn câu không lặp (09/12, chị: "rất không ok việc lặp câu").

Chạy JS trong trang bản em (web/index.html, không đăng nhập → không đồng bộ), dựng `S` giả
với `attempts` có thời điểm, rồi gọi thẳng startSet / startPrac / nextPrac / record / pickItem.
"""
import pathlib, subprocess, sys
import pytest
from playwright.sync_api import sync_playwright

ANH6 = pathlib.Path(__file__).resolve().parent.parent

# Dựng em A6-99 đã dò xong: mọi mục "Vững" trừ các mục truyền vào. Tạo attempt giả: at(id, ngày trước, đúng?, mode)
SETUP = """(o)=>{
 S=fresh("A6-99");S.onboarded=true;ensure();SETST=null;force=null;PR=null;S.lessonSeen=Object.fromEntries(Object.keys(typeof LESSONS!=="undefined"?LESSONS:{}).map(k=>[k,1]));
 const res={};activeKPs().forEach(k=>res[k]={probes:[],status:(o.st||{})[k]||"VUNG"});
 S.kd={queue:[],pos:0,res,used:{},cur:null,done:true,started:0,mainAt:1};
 const t=Date.now();
 (o.at||[]).forEach(([id,d,ok,mode])=>S.attempts.push({id,s:o.sk||BYID[id].s,mode:mode||"prac",scope:"kp",ts:t-d*DAY,first:!!ok,correct:!!ok,ms:9000}));
 Object.assign(S.mastery,o.mastery||{});
 Object.keys(S.mastery).forEach(k=>{const m=S.mastery[k];["mastered","due"].forEach(f=>{if(typeof m[f]==="number"&&m[f]<1e6)m[f]=t+m[f]*DAY;});});
 save();return true;}"""

# Làm hết lượt hiện tại: ghi id, trả lời đúng/sai theo mẫu, sang câu tiếp; dừng khi không còn câu luyện
RUN = """(o)=>{
 const ids=[],toasts=[];let k=0;
 while(k<(o.max||60)){
  if(!document.querySelector("#chk")||!PR||PR.done)break;
  ids.push(PR.it.id);
  const ok=o.ok==null?true:Array.isArray(o.ok)?!!o.ok[k%o.ok.length]:o.ok;
  PR.finalOK=ok;PR.done=true;record(ok,!ok,ok?null:"K");if(!ok)force=PR.it.s;
  k++;nextPrac();
  document.querySelectorAll(".toast").forEach(x=>{toasts.push(x.textContent);x.remove();});
 }
 return{ids,toasts,text:document.getElementById("app").innerText,setst:SETST};}"""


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
        page.wait_for_function("typeof pickItem==='function'&&typeof startSet==='function'")
        yield page
        b.close()
        assert not errs, errs


def setup(pg, **o):
    pg.evaluate(SETUP, o)


def items(pg, sk):
    # kho của mục/dạng = câu của nó + câu dạng đề gắn thêm (KP_EXTRA, 10/12)
    return pg.evaluate(f"skPool('{sk}').map(i=>i.id)")


def test_bo_de_khong_lap_va_rut_ngan(pg):
    setup(pg)
    pg.evaluate("startSet('G_PREP')")  # 12 câu
    r = pg.evaluate(RUN, {"ok": [1, 0, 1]})
    assert len(r["ids"]) == 10 and len(set(r["ids"])) == 10, r["ids"]
    assert "Xong bộ" in r["text"]
    # còn 2 câu mới < 5 → không mở bộ, báo rõ, không lặp câu cũ
    pg.evaluate("startSet('G_PREP')")
    t = pg.inner_text("#app")
    assert "Dạng này em đã làm hết câu mới. Quay lại sau 3 ngày hoặc chọn dạng khác nhé." in t
    assert pg.evaluate("SETST") is None and pg.locator("#chk").count() == 0
    pg.evaluate("examMenu()")
    assert "Đã làm hết câu mới" in pg.inner_text("button.sk:has-text('Giới từ chỉ vị trí')")


def test_bo_de_chi_lay_cau_moi(pg):
    ids = items(pg, "G_PREP")
    recent = ids[:6]                                  # làm 2 tiếng trước → không phải câu mới
    old = ids[6:8]                                    # làm 4 ngày trước → lại là câu mới
    setup(pg, at=[[i, 2 / 24, True] for i in recent] + [[i, 4, False] for i in old])
    fresh = len(ids) - len(recent)                    # số câu hiện (sau khi ẩn câu lặp) trừ câu vừa làm
    assert 5 <= fresh < 10
    pg.evaluate("startSet('G_PREP')")
    assert pg.evaluate("SETST.n") == fresh
    assert f"Dạng này còn {fresh} câu mới nên bộ này có {fresh} câu." in pg.inner_text("#app")
    r = pg.evaluate(RUN, {"ok": False})
    assert len(r["ids"]) == fresh and len(set(r["ids"])) == fresh
    assert not set(r["ids"]) & set(recent)
    assert set(old) <= set(r["ids"])


def test_luyen_kien_thuc_khong_lap_trong_3_ngay(pg):
    ids = items(pg, "COMP1")                          # 11 câu + câu dạng đề gắn thêm
    d2_ok, d2_bad, d4 = ids[:3], ids[3:5], ids[5:6]   # 2 ngày trước đúng / sai, 4 ngày trước
    setup(pg, sk="COMP1", st={"COMP1": "HONG"}, at=[[i, 2, True] for i in d2_ok] + [[i, 2, False] for i in d2_bad] + [[i, 4, True] for i in d4])
    pg.evaluate("startPrac('kp')")
    pg.evaluate("STUCK.run=999;STUCK.lowN=999")       # test này chỉ xem thứ tự câu: tắt phát hiện "em đang rối" (test riêng ở test_adaptive)
    r = pg.evaluate(RUN, {"ok": False})                # sai mãi → không thạo, xem máy còn ra câu gì
    pg.evaluate("STUCK.run=3;STUCK.lowN=8")
    got = r["ids"]
    assert len(got) == len(set(got)), got             # không lặp trong buổi
    assert not set(got) & set(d2_ok)                  # câu đúng trong 3 ngày: không ra lại
    new = [i for i in ids if i not in d2_ok + d2_bad + d4]
    assert set(got[:len(new)]) == set(new)            # câu chưa làm trước
    assert got[len(new):] == d4 + sorted(d2_bad, key=got.index)  # rồi câu ≥ 3 ngày, rồi câu sai ≥ 1 ngày
    assert "Hôm nay em đã làm hết câu mới của các mục cần luyện" in r["text"]


def test_cau_sai_khong_quay_lai_trong_ngay(pg):
    ids = items(pg, "BE")                             # 6 câu
    setup(pg, sk="BE", st={"BE": "HONG"}, at=[[i, 0.1, False] for i in ids])
    assert pg.evaluate("pickItem('BE')") is None
    assert pg.evaluate("pickSkill('kp')") is None
    setup(pg, sk="BE", st={"BE": "HONG"}, at=[[i, 0.1, False] for i in ids[1:]] + [[ids[0], 1.1, False]])
    assert pg.evaluate("pickItem('BE').id") == ids[0]  # sai từ hơn 1 ngày trước: được ôn lại


def test_het_cau_chuyen_muc_khac(pg):
    be, do = items(pg, "BE"), items(pg, "DO")
    setup(pg, st={"BE": "HONG", "DO": "AU"}, at=[[i, 0.2, True] for i in be[:-1]])
    pg.evaluate("practiceSkill('BE')")
    r = pg.evaluate(RUN, {"ok": False, "max": 1})     # câu mới cuối cùng của BE, làm sai
    assert r["ids"] == [be[-1]]
    assert pg.evaluate("PR.it.s") == "DO"             # BE hết câu mới → sang mục khác thay vì lặp
    assert any("đã làm hết câu mới hôm nay" in t for t in r["toasts"]), r["toasts"]
    # lời sau câu sai không hứa "câu tiếp cùng mục" khi mục đã hết câu
    setup(pg, st={"BE": "HONG", "DO": "AU"}, at=[[i, 0.2, True] for i in be[:-1]])
    pg.evaluate("practiceSkill('BE')")
    pg.evaluate("PR.tries=2;PR.finalOK=false;showSolution();selfCode('K')")
    assert "Mục này em đã làm hết câu mới hôm nay" in pg.inner_text("#act")


def test_on_nho_lau_khong_dung_cau_luc_thao(pg):
    ids = items(pg, "SVA")                            # 7 câu
    probe, streak = ids[0], ids[1:4]
    base = [[probe, 5, False, "diag"]] + [[i, 3, True] for i in streak]
    mastery = {"SVA": {"streak": 3, "mastered": -3, "stage": 1, "due": -1}}
    setup(pg, sk="SVA", st={"SVA": "HONG"}, at=base, mastery=mastery)
    assert pg.evaluate("pickSkill('kp')") == {"sk": "SVA", "mode": "review"}
    for _ in range(10):                               # chưa làm bao giờ → luôn chọn câu chưa làm
        assert pg.evaluate("pickItem('SVA','review').id") in ids[4:]
    # mọi câu khác đã làm 2,5 ngày trước: dùng câu bài dò (không thuộc vòng thạo), không dùng câu lúc thạo
    setup(pg, sk="SVA", st={"SVA": "HONG"}, at=base + [[i, 2.5, True] for i in ids[4:]], mastery=mastery)
    assert pg.evaluate("pickItem('SVA','review').id") == probe
    # lần ôn 2: không trùng câu ôn trước; câu làm < 2 ngày không dùng
    mastery2 = {"SVA": {"streak": 3, "mastered": -8, "stage": 2, "due": -1}}
    at2 = [[probe, 9, False, "diag"]] + [[i, 8.5, True] for i in streak] + [[ids[4], 6, True, "review"]] + [[i, 1, True] for i in ids[5:]]
    setup(pg, sk="SVA", st={"SVA": "HONG"}, at=at2, mastery=mastery2)
    got = pg.evaluate("pickItem('SVA','review').id")
    assert got == probe and got != ids[4]
    # hết thật (mọi câu làm trong 2 ngày): không hỏi ôn, không hiện là đến hạn
    setup(pg, sk="SVA", st={"SVA": "HONG"}, at=[[i, 1, True] for i in ids], mastery=mastery)
    assert pg.evaluate("pickItem('SVA','review')") is None
    assert pg.evaluate("pickSkill('kp')") is None or pg.evaluate("pickSkill('kp')")["mode"] != "review"


def test_on_nho_lau_het_cau_ngoai_vong_thao_dung_cau_lau_nhat(pg):
    ids = items(pg, "SVA")
    at = [[ids[0], 4, True]] + [[i, 3, True] for i in ids[1:]]  # mọi câu đều trong vòng thạo
    setup(pg, sk="SVA", st={"SVA": "HONG"}, at=at, mastery={"SVA": {"streak": 7, "mastered": -2.9, "stage": 1, "due": -1}})
    assert pg.evaluate("pickItem('SVA','review').id") == ids[0]   # làm lâu nhất


def test_bai_do_khong_lap(pg):
    """kdPickProbe chỉ kiểm: trong bài dò, câu thứ 2 của một mục không trùng câu thứ 1."""
    bad = pg.evaluate("""()=>{S=fresh("A6-98");kdStart();const out=[];
     KP_ORDER.forEach(kp=>{const a=kdPickProbe(kp);S.kd.used[kp]=[a.id];const b=kdPickProbe(kp);if(!b||a.id===b.id)out.push(kp);});return out;}""")
    assert bad == []
