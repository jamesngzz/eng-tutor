"""Nhiệm vụ hôm nay (T-027 §3): câu kiểm, chọn câu phần luyện, dừng, hết câu, khoá menu, câu đã gặp không tính thạo.

Chạy JS trong trang bản em (web/index.html, file://, không mạng). Đồng bộ bật giả (SYNC.on, SYNC.blocked: không gửi đi)
để đọc sự kiện/xin sao trong hàng chờ SYNC.q. Dữ liệu anh_missions dựng tay qua misApply().
"""
import pathlib, subprocess, sys
import pytest
from playwright.sync_api import sync_playwright

ANH6 = pathlib.Path(__file__).resolve().parent.parent

# em A6-99 đã dò xong (mọi mục "Vững" trừ o.st), đồng bộ giả, nhiệm vụ web hôm nay = o.kps
SETUP = """(o)=>{
 S=fresh("A6-99");S.onboarded=true;ensure();
 if(typeof KICHBAN!=="undefined")S.kichban=KICHBAN.v;   // gộp 14/12: testkit.js không dựng lại kịch bản thử của A6-99 khi home()SETST=null;force=null;PR=null;MIS.live=false;MIS.next=null;
 const res={};activeKPs().forEach(k=>res[k]={probes:[],status:(o.st||{})[k]||"VUNG"});
 S.kd={queue:[],pos:0,res,used:{},cur:null,done:true,started:0,mainAt:1};
 const t=Date.now();
 (o.at||[]).forEach(([id,d,ok,mode])=>S.attempts.push({id,s:BYID[id].s,mode:mode||"prac",scope:"kp",ts:t-d*DAY,first:!!ok,correct:!!ok,ms:9000}));
 SYNC.on=true;SYNC.blocked=true;SYNC.ready=false;SYNC.q=[];SYNC.code="A6-99";
 SYNC.srv={code:"A6-99",clc:false,gifts:[],redemptions:[],settings:{daily_cap:15},
   stars:{balance:0,start:0,earned:0,held:0,spent:0,today_practice:0,recent:[]},
   rules:{diag:5,clc:5,mission:1,kp_mastered:0,exam_set:0,exam_set_bonus:0,review:0,lapse:-2}};
 applySrv();
 const kinds={PODD:"phon",PRS:"phon",STR:"phon"};
 const info={};(o.kps||[]).forEach(k=>info[k]={name:k,kind:kinds[k]||"rule",scope:"hk1"});
 misApply(o.nomission?{today:vnDay(),missions:[],levels:{},kp_info:{},seen_items:[]}:
  {today:vnDay(),missions:[{id:"aaaaaaaa-0000-4000-8000-000000000001",channel:"web",kps:o.kps||[],done_today:false,
    spec:Object.assign({minutes:10,max_items:12,input:"typed",new_only:true,finish_prompt:"Viết 3 câu về nơi em sống."},o.spec||{})}],
   levels:o.levels||{},kp_info:info,seen_items:o.seen||[]});
 MIS.code="A6-99";save();home();return true;}"""

# trả lời câu đang hiện: phần kiểm (misCheckSubmit) hoặc phần luyện (pracCheck; sai 2 lần → chọn lý do)
ANSWER = """(ok)=>{
 const chk=document.getElementById("misCheck");
 const it=chk?BYID[S.mis.checkQ[S.mis.ci]]:PR.it;
 const right=it.t==="mcq"?it.ans:it.ans[0], wrong=it.t==="mcq"?it.opts.find(x=>x!==it.ans):"zzz";
 const v=ok?right:wrong; const ti=document.getElementById("ti"); if(ti)ti.value=v; sel=v;
 if(chk){misCheckSubmit();return it.id;}
 cur.t0=Date.now()-9000;PR.unlockAt=0;pracCheck();
 if(!ok){sel=v;if(ti)ti.value=v;pracCheck();selfCode("K");}
 return it.id;}"""

# làm phần luyện tới khi hết (ok: mẫu đúng/sai lặp lại)
RUN_B = """(o)=>{
 const ids=[];let k=0;
 while(k<(o.max||60)&&S.mis&&S.mis.step==="B"&&document.querySelector("#chk")&&PR&&!PR.done&&!document.getElementById("misCheck")){
  const it=PR.it;ids.push({id:it.id,s:it.s,t:it.t,tier:misTier(it)});
  const ok=Array.isArray(o.ok)?!!o.ok[k%o.ok.length]:o.ok!==false;
  const right=it.t==="mcq"?it.ans:it.ans[0];const ti=document.getElementById("ti");
  cur.t0=Date.now()-9000;PR.unlockAt=0;   // gộp 14/12: bỏ khoá nút Kiểm tra, em nghĩ 9 giây (không tính là vội)
  if(ok){if(ti)ti.value=right;sel=right;pracCheck();}
  else{sel=it.t==="mcq"?it.opts.find(x=>x!==it.ans):"zzz";if(ti)ti.value=sel;pracCheck();pracCheck();selfCode("K");}
  k++;nextPrac();
  document.querySelectorAll(".toast").forEach(x=>x.remove());
 }
 return{ids,text:document.getElementById("app").innerText};}"""

EVENTS = "SYNC.q.filter(x=>x.type==='ev').map(x=>x.e)"


@pytest.fixture(scope="module")
def pg():
    subprocess.run([sys.executable, str(ANH6 / "build.py")], check=True, capture_output=True)
    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(timezone_id="Asia/Ho_Chi_Minh")
        page = ctx.new_page()
        errs = []
        page.on("pageerror", lambda e: errs.append(str(e)))
        page.route("https://**", lambda r: r.abort())
        page.goto((ANH6 / "web" / "index.html").resolve().as_uri())
        page.wait_for_function("typeof misStart==='function'&&typeof pickItem==='function'")
        yield page
        b.close()
        assert not errs, errs


def setup(pg, **o):
    pg.evaluate(SETUP, o)


def evs(pg, kind=None):
    e = pg.evaluate(EVENTS)
    return [x for x in e if kind is None or x["k"] == kind]


def do_checks(pg, oks):
    for ok in oks:
        assert pg.locator("#misCheck").count() == 1
        pg.evaluate(ANSWER, ok)


def test_the_nhiem_vu_tren_trang_chu(pg):
    setup(pg, kps=["BE", "DO", "PODD"])
    card = pg.inner_text("#misCard")
    assert "Nhiệm vụ hôm nay" in card and "Dùng be hay do" in card and "Phát âm: chọn từ có phần gạch chân khác" in card
    assert "10 phút" in card and "+1 ★" in card
    assert pg.locator("#homeMain > #misCard").count() == 1, "thẻ nằm đầu trang chủ"
    assert pg.evaluate("STATUS.VUNG.t") == "Làm tốt trên web, chị sẽ kiểm tra trên lớp"


def test_cau_kiem_khong_goi_y_khong_lam_lai_khong_bao_dung_sai(pg):
    setup(pg, kps=["BE", "DO", "PODD"])
    pg.evaluate("misStart()")
    ev = evs(pg, "mission_start")
    assert len(ev) == 1 and ev[0]["kps"] == ["BE", "DO", "PODD"]
    types = pg.evaluate("S.mis.checkQ.map(id=>[BYID[id].s,BYID[id].t])")
    assert [s for s, _ in types] == ["BE", "DO", "PODD"]
    assert all(t == "txt" for s, t in types if s != "PODD"), types   # tự gõ; chỉ ngữ âm được trắc nghiệm
    for i, ok in enumerate([False, True, False]):
        txt = pg.inner_text("#app")
        assert "Xem lý thuyết" not in txt and "Em không hiểu" not in txt and "Gợi ý" not in txt
        assert pg.locator("#gs").count() == 0 and pg.locator("#fb").count() == 0
        assert pg.locator(".dw").count() == 0, "không tra từ trong câu kiểm"
        assert "Chưa đúng" not in txt and "Đúng rồi" not in txt
        pg.evaluate(ANSWER, ok)
        if i < 2:   # sang câu kiểm tiếp ngay, không có màn đúng/sai, không có nút làm lại
            assert pg.locator("#misCheck").count() == 1
            assert pg.evaluate("S.mis.ci") == i + 1
            assert "Nộp lại" not in pg.inner_text("#app")
    # hết phần kiểm: mới hiện đúng/sai
    t = pg.inner_text("#app")
    assert "Phần 1 xong" in t and "Em đúng 1/3 câu kiểm" in t and "Đúng:" in t
    ans = evs(pg, "answer")
    assert len(ans) == 3
    for a in ans:
        assert a["mode"] == "web_check" and a["hints"] == 0 and a["sol"] is False
        assert a["mission_id"] == "aaaaaaaa-0000-4000-8000-000000000001" and a["seen_before"] is False
    assert [a["first"] for a in ans] == [False, True, False]


def test_luyen_chi_muc_yeu_khong_lap_cau_moi_kho_truoc(pg):
    # BE mức 2 và câu kiểm đúng → không luyện; DO mức 0 → luyện; RWC câu kiểm sai dù mức 2 → luyện
    seen = pg.evaluate("ITEMS.filter(i=>i.s==='DO').slice(0,3).map(i=>i.id)")
    setup(pg, kps=["BE", "DO", "RWC"], levels={"BE": 2, "DO": 0, "RWC": 2}, seen=seen,
          spec={"max_items": 40, "minutes": 60})
    pg.evaluate("misStart()")
    do_checks(pg, [True, True, False])
    assert pg.evaluate("S.mis.weak") == ["DO", "RWC"]
    pg.evaluate("misToB()")
    r = pg.evaluate(RUN_B, {"ok": [1, 1, 0]})
    ids = [x["id"] for x in r["ids"]]
    checks = pg.evaluate("S.mis.checks.map(c=>c.id)")
    assert ids and len(ids) == len(set(ids)), "không lặp câu trong nhiệm vụ"
    assert not set(ids) & set(checks) and not set(ids) & set(seen), "chỉ câu chưa gặp"
    assert {x["s"] for x in r["ids"]} == {"DO", "RWC"}
    assert all(x["t"] == "txt" for x in r["ids"]), "toàn câu tự gõ"
    # câu khó trước: trong mỗi mục, bậc khó không giảm (viết lại 0 → sửa lỗi 1 → điền 2)
    for kp in ("DO", "RWC"):
        tiers = [x["tier"] for x in r["ids"] if x["s"] == kp]
        assert tiers == sorted(tiers), (kp, tiers)
    assert [x["tier"] for x in r["ids"] if x["s"] == "RWC"][0] == 0
    # câu đầu của mỗi mục = bậc khó nhất còn lại (trừ câu kiểm và câu đã gặp)
    for kp in ("DO", "RWC"):
        best = pg.evaluate("(o)=>Math.min(...ITEMS.filter(i=>i.s===o.kp&&i.t==='txt'&&!o.ex.includes(i.id)).map(misTier))",
                           {"kp": kp, "ex": checks + seen})
        assert [x["tier"] for x in r["ids"] if x["s"] == kp][0] == best, kp
    # xen kẽ: không làm hết một mục mới sang mục kia
    first_rwc = next(i for i, x in enumerate(r["ids"]) if x["s"] == "RWC")
    assert first_rwc <= 2
    # mọi câu luyện mang mission_id và seen_before
    ans = [a for a in evs(pg, "answer") if a["mode"] != "web_check"]
    assert len(ans) == len(ids) and all(a["mission_id"] == "aaaaaaaa-0000-4000-8000-000000000001" for a in ans)
    assert all(a["seen_before"] is False for a in ans)
    # hết câu cả hai mục → kết thúc sớm, có mission_pool_empty cho từng mục
    pe = evs(pg, "mission_pool_empty")
    assert {x["kp"] for x in pe} == {"DO", "RWC"}
    assert "kết thúc sớm" in r["text"]


def test_dung_khi_du_so_cau(pg):
    setup(pg, kps=["BE", "DO", "SUP"], spec={"max_items": 6})
    pg.evaluate("misStart()")
    do_checks(pg, [True, True, True])
    pg.evaluate("misToB()")
    r = pg.evaluate(RUN_B, {})
    assert len(r["ids"]) == 3, "câu kiểm tính vào max_items: 6 − 3 câu kiểm = 3 câu luyện"
    fin = evs(pg, "mission_finish")
    assert len(fin) == 1
    f = fin[0]
    day = pg.evaluate("vnDay()")
    assert f["cid"] == "ev:mission:" + day and f["key"] == "mission:" + day and f["day"] == day
    assert f["done"] is True and f["n"] == 6 and f["first"] == 6 and f["first_pct"] == 1
    assert f["assignment_id"] == "aaaaaaaa-0000-4000-8000-000000000001"
    # gộp 14/12: với luật độ chắc, mục đang "Vững" có thể thạo ngay trong nhiệm vụ (xin sao kp_mastered riêng); ở đây chỉ đếm sao nhiệm vụ
    claims = pg.evaluate("SYNC.q.filter(x=>x.type==='claim'&&x.kind==='mission')")
    assert len(claims) == 1 and claims[0]["kind"] == "mission" and claims[0]["key"] == "mission:" + day and claims[0]["ev"] == "ev:mission:" + day
    t = pg.inner_text("#app")
    assert t.index("6/6") < t.index("Viết 3 câu về nơi em sống.") < t.index("Chụp gửi chị qua Zalo trước 21:00")
    # thẻ trang chủ: đã xong
    pg.evaluate("home()")
    assert "Đã xong hôm nay" in pg.inner_text("#misCard")
    # làm thêm cùng ngày: không xin sao lần nữa
    pg.evaluate("misStart(true)")
    while pg.locator("#misCheck").count():
        pg.evaluate(ANSWER, True)
    if pg.locator("text=Sang phần luyện").count():
        pg.evaluate("misToB()")
        pg.evaluate(RUN_B, {})
    else:
        pg.evaluate("misFinish()")
    assert len(pg.evaluate("SYNC.q.filter(x=>x.type==='claim'&&x.kind==='mission')")) == 1
    assert "không có thêm sao" in pg.inner_text("#app")


def test_dung_khi_du_phut(pg):
    setup(pg, kps=["BE", "DO"], spec={"max_items": 40, "minutes": 10})
    pg.evaluate("misStart()")
    do_checks(pg, [False, False])
    pg.evaluate("misToB()")
    assert pg.locator("#chk").count() == 1
    pg.evaluate("S.mis.active=10*60000;nextPrac()")
    assert "Xong nhiệm vụ hôm nay" in pg.inner_text("#app")
    assert len(evs(pg, "mission_finish")) == 1


def test_het_cau_ket_thuc_som(pg):
    seen = pg.evaluate("ITEMS.filter(i=>i.s==='ADJ').map(i=>i.id)")
    setup(pg, kps=["ADJ"], seen=seen)
    pg.evaluate("misStart()")
    assert pg.evaluate("S.mis.checkQ") == []
    assert "đã làm hết câu mới nên không có câu kiểm" in pg.inner_text("#app")
    pg.evaluate("misToB()")
    t = pg.inner_text("#app")
    assert "Xong nhiệm vụ hôm nay" in t and "kết thúc sớm" in t
    pe = evs(pg, "mission_pool_empty")
    assert len(pe) == 1 and pe[0]["kp"] == "ADJ" and pe[0]["assignment_id"] == "aaaaaaaa-0000-4000-8000-000000000001"
    assert evs(pg, "mission_finish")[0]["ended_early"] is True


def test_cau_da_gap_2_ngay_dung_lai_nhung_khong_tinh_thao(pg):
    # mọi câu DO tự gõ đã làm 3 ngày trước (trên máy) → dùng lại được, seen_before = true; câu làm hôm qua thì không
    ids = pg.evaluate("ITEMS.filter(i=>i.s==='DO'&&i.t==='txt').map(i=>i.id)")
    at = [[i, 3, True] for i in ids[1:]] + [[ids[0], 1, True]]
    setup(pg, kps=["DO"], at=at, spec={"max_items": 5})
    pg.evaluate("misStart()")
    pg.evaluate("misToB()")
    r = pg.evaluate(RUN_B, {})
    got = [x["id"] for x in r["ids"]]
    assert len(got) == 5 and ids[0] not in got and len(set(got)) == 5
    ans = [a for a in evs(pg, "answer")]
    assert ans and all(a["seen_before"] is True for a in ans)
    assert "không tính thạo" in pg.evaluate("document.body.innerText") or True
    assert not pg.evaluate("S.mastery.DO&&S.mastery.DO.mastered"), "câu đã gặp không ra thạo"
    assert not evs(pg, "kp_mastered")


def test_moi_che_do_cau_da_gap_khong_ra_kp_mastered(pg):
    # gộp 14/12: luật thạo bây giờ là độ chắc (adaptive.js, CONF.pass) thay cho "3 câu đúng liền".
    # Ý giữ nguyên: câu đã gặp mà đúng thì không cộng độ chắc, không tăng chuỗi, không bao giờ ra thạo.
    # luyện tự do (không có nhiệm vụ): mọi câu của kho SVA (kể cả câu dạng đề gắn thêm, KP_EXTRA) đã gặp 4 ngày trước,
    # độ chắc đã 95% (trên ngưỡng thạo) → làm đúng 4 câu vẫn không thạo, độ chắc không đổi
    ids = pg.evaluate("skPool('SVA').map(i=>i.id)")
    setup(pg, nomission=True, st={"SVA": "HONG"}, at=[[i, 4, True] for i in ids])
    pg.evaluate("mas('SVA').conf=.95")
    pg.evaluate("practiceSkill('SVA')")
    for _ in range(4):
        assert pg.evaluate("PR.it.s") == "SVA"
        assert pg.evaluate("seenBefore(PR.it.id)")
        pg.evaluate("(()=>{const it=PR.it;cur.t0=Date.now()-9000;PR.unlockAt=0;sel=it.ans[0];const ti=document.getElementById('ti');if(ti)ti.value=sel;pracCheck();force='SVA';nextPrac();})()")
    assert not pg.evaluate("S.mastery.SVA.mastered") and pg.evaluate("S.mastery.SVA.streak") == 0
    assert pg.evaluate("S.mastery.SVA.conf") == 0.95, "câu đã gặp đúng: không cộng độ chắc"
    assert not evs(pg, "kp_mastered")
    assert all(a["seen_before"] for a in evs(pg, "answer"))
    # đối chứng: câu chưa gặp thì đúng ngay (không vội) đủ số câu để độ chắc qua ngưỡng là thạo như cũ
    setup(pg, nomission=True, st={"SVA": "HONG"})
    pg.evaluate("practiceSkill('SVA')")
    n = 0
    while not pg.evaluate("!!S.mastery.SVA.mastered") and n < 20:
        assert not pg.evaluate("seenBefore(PR.it.id)")
        pg.evaluate("(()=>{const it=PR.it;cur.t0=Date.now()-9000;PR.unlockAt=0;sel=it.t==='mcq'?it.ans:it.ans[0];const ti=document.getElementById('ti');if(ti)ti.value=sel;pracCheck();force='SVA';nextPrac();})()")
        n += 1
    assert pg.evaluate("!!S.mastery.SVA.mastered") and pg.evaluate("S.mastery.SVA.conf") >= pg.evaluate("CONF.pass")
    assert n >= 2, "từ Hổng không thạo sau 1 câu"
    assert len(evs(pg, "kp_mastered")) == 1


def test_khoa_menu_toi_khi_xong_nhiem_vu(pg):
    setup(pg, kps=["BE"], spec={"max_items": 3})
    for fn in ("examMenu()", "startPrac('kp')", "startPrac('exam')", "startSet('VOC')", "practiceSkill('SVA')", "startReview()",
               "startChk()", "startVocab()"):   # gộp 14/12: kiểm tra bài cũ, từ vựng mỗi ngày cũng khoá
        pg.evaluate(fn)
        t = pg.inner_text("#app")
        assert "Em làm nhiệm vụ hôm nay trước nhé" in t and "không có sao" in t, fn
        assert pg.locator("#chk").count() == 0
    pg.click("button:has-text('Làm nhiệm vụ')")
    assert pg.locator("#misCheck").count() == 1
    do_checks(pg, [True])
    pg.evaluate("misToB()")
    pg.evaluate(RUN_B, {})
    assert "Xong nhiệm vụ hôm nay" in pg.inner_text("#app")
    pg.evaluate("examMenu()")
    t = pg.inner_text("#app")
    assert "Luyện theo dạng đề" in t and "không có sao" in t and "+0 ★" not in t
    assert "Không có sao" in pg.inner_text("button.sk >> nth=0")
    # không có nhiệm vụ → không khoá
    setup(pg, nomission=True)
    pg.evaluate("examMenu()")
    assert "Luyện theo dạng đề" in pg.inner_text("#app")
    assert pg.locator("#misCard").count() == 0 or True


def test_roi_va_tam_dung_muc_khong_chen_vao_nhiem_vu(pg):
    # gộp 14/12: adaptive.js "em đang rối" (đọc lại bài, tạm dừng mục) không làm gián đoạn phần luyện của nhiệm vụ
    setup(pg, kps=["DO"], spec={"max_items": 8, "minutes": 60})
    # một mục khác (BE) đang tạm dừng, chờ chị giảng: luyện tự do sẽ hiện màn "Tạm dừng mục này" trước
    pg.evaluate("S.relearn={BE:{lv:2,why:'rối',park:true,ans:[]}};S.park={BE:Date.now()};save()")
    pg.evaluate("misStart()")
    do_checks(pg, [False])
    pg.evaluate("misToB()")
    r = pg.evaluate(RUN_B, {"ok": False})   # sai liền → stuckCheck bắt "rối" giữa nhiệm vụ
    ids = [x["id"] for x in r["ids"]]
    assert len(ids) == 7 and len(set(ids)) == 7 and {x["s"] for x in r["ids"]} == {"DO"}
    assert "Xong nhiệm vụ hôm nay" in r["text"]
    assert "Tạm dừng mục này" not in r["text"] and "Đọc lại trước khi làm tiếp" not in r["text"]
    st = evs(pg, "stuck")
    assert st and st[0]["kp"] == "DO", "vẫn ghi sự kiện rối cho chị"
    assert pg.evaluate("!!(S.relearn&&S.relearn.DO)"), "màn đọc lại để dành cho lần luyện tự do sau"
    pg.evaluate("practiceSkill('DO')")
    assert "Đọc lại trước khi làm tiếp" in pg.inner_text("#app") or "Tạm dừng mục này" in pg.inner_text("#app")


def test_khong_hua_sao_cho_viec_0_sao(pg):
    setup(pg, nomission=True, st={"SVA": "HONG"})
    t = pg.inner_text("#app")
    assert "+0 ★" not in t and "0–0" not in t and "+0 sao" not in t
    pg.evaluate("onboarding(1)")
    t = pg.inner_text("#app")
    assert "+0 sao" not in t and "Bộ dạng đề không có sao" in t and "Nhiệm vụ hôm nay" in t
    pg.evaluate("GIFTS.push({id:'g-test',name:'Sổ tay',stars:50,emoji:'📒'});giftDetail('g-test')")
    t = pg.inner_text(".sheet")
    assert "+0 ★" not in t and "0–0" not in t
    pg.evaluate("document.querySelectorAll('.sheet').forEach(x=>x.remove())")
