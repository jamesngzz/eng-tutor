"""Câu dạng đề gắn thêm vào mục kiến thức (KP_EXTRA) + hạn mức Unit 4 trong bộ đề (10/12).

Chạy JS trong bản em (web/index.html, không đăng nhập → không đồng bộ), dựng `S` giả như test_pick_norep.
"""
import pathlib, subprocess, sys
import pytest
from playwright.sync_api import sync_playwright
from test_pick_norep import SETUP, RUN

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
        page.wait_for_function("typeof pickItem==='function'&&typeof KP_EXTRA==='object'")
        yield page
        b.close()
        assert not errs, errs


def test_kp_extra_hop_le(pg):
    bad = pg.evaluate("""()=>{const out=[],seen={},vis=new Set(ITEMS.map(i=>i.id));
     for(const kp in KP_EXTRA){
      if(!KPS[kp])out.push("mục lạ "+kp);
      for(const id of KP_EXTRA[kp]){const it=BYID[id];
       if(!it){out.push("không có "+id);continue;}
       if(it.kind==="kp")out.push("câu kp "+id);
       if(!EXAM_SK.includes(it.s))out.push("không phải dạng đề "+id);
       if(!vis.has(id))out.push("câu đã ẩn "+id);
       if(seen[id])out.push("gắn 2 mục "+id);seen[id]=kp;}}
     return out;}""")
    assert bad == []


def test_kho_muc_co_cau_gan_them(pg):
    r = pg.evaluate("""()=>{const p=skPool("COMP1"),own=ITEMS.filter(i=>i.s==="COMP1");
     const ex=p.filter(i=>i.xs);
     return{own:own.length,n:p.length,ex:ex.length,allS:ex.every(i=>i.s==="COMP1"&&(i.xs==="G_COMP"||i.xs==="ERR")),
            uniq:new Set(p.map(i=>i.id)).size,orig:BYID[ex[0].id].s,same:skPool("COMP1")===p};}""")
    assert r["n"] == r["own"] + r["ex"] and r["ex"] >= 30 and r["uniq"] == r["n"]
    assert r["allS"] and r["orig"] in ("G_COMP", "ERR") and r["same"]   # BYID giữ nguyên dạng gốc


def test_bai_do_khong_dung_cau_gan_them(pg):
    bad = pg.evaluate("""()=>{S=fresh("A6-98");S.clc=true;kdStart();const out=[];
     for(const kp of S.kd.queue){for(let k=0;k<4;k++){const it=kdPickProbe(kp);if(!it)break;
       if(it.kind!=="kp"||it.s!==kp)out.push(kp+":"+it.id);(S.kd.used[kp]=S.kd.used[kp]||[]).push(it.id);}}
     return out;}""")
    assert bad == []


def test_luyen_muc_ghi_theo_muc_va_bo_de_khong_ra_lai(pg):
    own = pg.evaluate("ITEMS.filter(i=>i.s==='THERE').map(i=>i.id)")
    # mọi câu kp của THERE đã làm (sai) 4 ngày trước → câu chưa làm còn lại chỉ là câu dạng đề gắn thêm;
    # làm sai để độ chắc còn thấp (đúng hết thì độ chắc tính lại từ lịch sử đã đủ thạo)
    pg.evaluate(SETUP, {"sk": "THERE", "st": {"THERE": "HONG"}, "at": [[i, 4, False] for i in own]})
    pg.evaluate("practiceSkill('THERE')")
    r = pg.evaluate(RUN, {"ok": True, "max": 2})
    ids = r["ids"]
    assert ids and all(pg.evaluate(f"BYID['{i}'].s") != "THERE" for i in ids), ids
    att = pg.evaluate("S.attempts.slice(-2).map(a=>[a.id,a.s])")
    assert all(s == "THERE" for _, s in att)                      # chuỗi đúng / thạo tính cho mục
    assert pg.evaluate("mas('THERE').streak") == 2
    # câu vừa làm ở mục không ra lại trong bộ đề dạng gốc (lịch sử theo mã câu)
    for i in ids:
        sk = pg.evaluate(f"BYID['{i}'].s")
        fresh = pg.evaluate(f"pickTiers('{sk}','set')[0].map(x=>x.id)")
        assert i not in fresh


def u4_in_set(pg, sk, n=10):
    pg.evaluate(SETUP, {})
    pg.evaluate(f"startSet('{sk}')")
    r = pg.evaluate(RUN, {"ok": True, "max": n})
    return [pg.evaluate(f"BYID['{i}'].u||0") for i in r["ids"]]


@pytest.mark.parametrize("sk", ["VOC", "R_CLOZE", "W_CUE", "W_RW", "R_COMP"])
def test_bo_de_toi_da_3_cau_unit4(pg, sk):
    for _ in range(5):                                          # thứ tự câu ngẫu nhiên: thử nhiều lần
        us = u4_in_set(pg, sk)
        assert len(us) == 10 and us.count(4) <= 3, (sk, us)


def test_so_sanh_khong_ap_han_muc(pg):
    us = u4_in_set(pg, "G_COMP")
    assert len(us) == 10 and us.count(4) >= 7                   # dạng So sánh vốn là Unit 4


def test_het_cau_unit_khac_van_lay_unit4(pg):
    # W_CUE: mọi câu không phải Unit 4 đã làm hôm nay → bộ vẫn đủ bằng câu Unit 4 mới, không rút ngắn vì hạn mức
    other = pg.evaluate("skPool('W_CUE').filter(i=>i.u!==4).map(i=>i.id)")
    u4 = pg.evaluate("skPool('W_CUE').filter(i=>i.u===4).length")
    pg.evaluate(SETUP, {"at": [[i, 0.2, True, "prac"] for i in other]})
    pg.evaluate("startSet('W_CUE')")
    assert pg.evaluate("SETST.n") == min(10, u4)
    r = pg.evaluate(RUN, {"ok": True, "max": 10})
    assert len(r["ids"]) == min(10, u4) and all(pg.evaluate(f"BYID['{i}'].u") == 4 for i in r["ids"])


def test_cham_nhieu_cho_trong_dau_gach_khong_can_cach(pg):
    # 10/12 em báo: gõ "go/read" bị chấm sai dù đáp án là "go / read"
    bad = pg.evaluate("""()=>{const out=[];for(const it of Object.values(BYID)){if(it.t!=="txt")continue;
     for(const a of it.ans){if(a.indexOf("/")<0)continue;
      for(const v of [a.replace(/\\s*\\/\\s*/g,"/"),a.replace(/\\s*\\/\\s*/g," /"),a.replace(/\\s*\\/\\s*/g,"/ ")])
       if(!grade(it,v).ok)out.push(it.id+": "+v);}}return out;}""")
    assert bad == []
    assert pg.evaluate("grade({t:'txt',ans:['go / read']},'goes/read').ok") is False


def test_cach_go_khac_van_dung(pg):
    # 10/12 rà sau lỗi "go/read": chép thêm chữ quanh chỗ trống, viết cả câu, chính tả Mỹ, số bằng chữ số, viết tắt
    audit = (ANH6 / "tests" / "grade_variants_audit.js").read_text(encoding="utf-8")
    out = pg.evaluate(audit)["out"]
    left = {k: v["ex"] for k, v in out.items() if not (k == "viet_ca_cau" and v["n"] == 1 and v["ex"][0].startswith("PHV-01"))}
    assert left == {}, left   # PHV-01: câu có 2 chỗ trống không đánh dấu, script tự ghép sai
    t = lambda i, v: pg.evaluate(f"grade(BYID['{i}'],{v!r}).ok")
    assert t("G_PS-07", "watches TV") and not t("G_PS-07", "watch TV")
    assert t("G_PC-06", "My mum is making banh chung at the moment.") and not t("G_PC-06", "My mum makes banh chung at the moment.")
    assert t("W_CUE-04", "There are 3 bedrooms and a kitchen in my house")
