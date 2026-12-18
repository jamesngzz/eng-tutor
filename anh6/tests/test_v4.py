"""Bản 4 web học sinh (T027_v4_HAI_TRU §1, §3, §5, §6; V4_CONTRACT.md) trên bản em, không mạng.

Nhiệm vụ hôm nay 3 ô theo anh_today (dựng tay qua misApply), luật đếm "chắc trên web", hết câu không kẹt vòng,
sao chờ của bộ đề, màn luật bản 4, trang Cách kiếm sao, payload câu trả lời, những thứ đã bỏ khỏi trang em.
Đồng bộ bật giả (SYNC.on, SYNC.blocked: không gửi đi) để đọc sự kiện / xin sao trong hàng chờ SYNC.q;
kết quả server giả bằng claimResult / claimFail."""
import json, pathlib, subprocess, sys
import pytest
from playwright.sync_api import sync_playwright

ANH6 = pathlib.Path(__file__).resolve().parent.parent

# anh_boot giả theo luật bản 4 (V4_CONTRACT: reward_rules). Số trong test đọc từ đây, web đọc từ SYNC.srv
V4SRV = {"code": "A6-99", "clc": False, "team": None, "rate_change": None, "redemptions": [],
         "gifts": [{"id": "g1", "name": "Sticker", "stars": 6, "mine": False}, {"id": "g2", "name": "Truyện tranh", "stars": 10, "mine": False}],
         "today_cap": {"used": 0, "cap": 6},
         "settings": {"daily_cap": 6, "star_vnd": 2000, "rules_version": 4,
                      "mission_rules": {"min_items": 8, "min_minutes": 7, "max_rush": 0.2, "min_pool": 3},
                      "set_rules_v3": {"counted_min": 0.7}},
         "stars": {"balance": 0, "start": 0, "earned": 0, "held": 0, "spent": 0, "today_practice": 0, "recent": []},
         "rules": {"diag": 5, "clc": 5, "mis_p1": 1, "mis_p2": 1, "mis_p3": 1, "chest": 2, "streak3": 5, "streak5": 5,
                   "exam_set": 0, "exam_set_rec": 2, "exam_set_free": 1, "review": 0, "mission": 0, "mission_week": 0,
                   "kp_mastered": 0, "lapse": 0, "paper_home": 0, "paper_exit": 4, "paper_level2": 3, "paper_level3": 5,
                   "paper_mock": 5, "rate_change": 0}}

# em A6-99 đã dò xong (mọi mục "Vững" trừ o.st), đồng bộ giả, anh_today giả = mặc định + o.today
SETUP = """(o)=>{
 S=fresh("A6-99");S.onboarded=true;ensure();S.kichban=KICHBAN.v;S.rulesAck=4;
 S.lessonSeen=Object.fromEntries(Object.keys(LESSONS).map(k=>[k,1]));
 SETST=null;force=null;PR=null;MIS.live=null;MIS.next=null;MIS.loc=[];
 const res={};activeKPs().forEach(k=>res[k]={probes:[],status:(o.st||{})[k]||"VUNG"});
 S.kd={queue:[],pos:0,res,used:{},cur:null,done:true,started:0,mainAt:1};
 const t=Date.now();
 (o.at||[]).forEach(([id,d,ok,mode])=>S.attempts.push({id,s:BYID[id].s,mode:mode||"prac",scope:"kp",ts:t-d*DAY,first:!!ok,correct:!!ok,ms:9000}));
 SYNC.on=true;SYNC.blocked=true;SYNC.ready=false;SYNC.q=[];SYNC.code="A6-99";
 SYNC.srv=JSON.parse(JSON.stringify(V4SRV));applySrv();
 document.querySelectorAll('.toast,.sheet,#rulesScr,#chestFx').forEach(x=>x.remove());
 V3.code=S.code;V3.goals=null;V3.rec=null;V3.viewed={};V3.at=Date.now();
 const day=vnDay(),info={};
 const d=Object.assign({day,weekend:false,parts:[1,2,3],checks:[],reviews:[],practice:[],kp_state:{},writing:{due:false,prompt:null},
   assigned:null,done:{p1:false,p2:false,p3:false,chest:false},pending:[],week:{chest_days:1,streak3:false,streak5:false},
   seen_items:[],levels:{},kp_info:{}},o.today||{});
 misApply(d);MIS.at=Date.now();save();home();return day;}"""
SETUP = SETUP.replace("V4SRV", json.dumps(V4SRV))

# trả lời câu đang hiện: ô ① (p1Submit) hoặc câu luyện (pracCheck; sai 2 lần → lời giải). Em nghĩ 9 giây (không vội)
ANSWER = """(ok)=>{
 const chk=document.getElementById("misCheck");
 const it=chk?v4Item(S.v4.p1.q[S.v4.p1.i].id,S.v4.p1.q[S.v4.p1.i].kp):PR.it;
 const right=it.t==="mcq"||it.t==="err"?it.ans:it.ans[0], wrong=it.t==="mcq"?it.opts.find(x=>x!==it.ans):it.t==="err"?["A","B","C","D"].find(x=>x!==it.ans):([...String(it.ans[0])].reverse().join("")+"q");  // w52: câu sai thật, không phải gõ rác (rác: test_w52.py)
 const v=ok?right:wrong; const ti=document.getElementById("ti"); if(ti)ti.value=v; sel=v;
 if(chk){cur.t0=Date.now()-9000;p1Submit();return it.id;}
 cur.t0=Date.now()-9000;PR.unlockAt=0;pracCheck();
 if(!ok){sel=v;if(ti)ti.value=v;pracCheck();if(!PR.done)selfCode("K");}
 return it.id;}"""

# làm câu luyện liên tục tới khi rời màn câu hỏi
RUN = """(o)=>{
 const out=[];let k=0;
 while(k<(o.max||60)&&document.querySelector("#chk")&&PR&&!PR.done&&!document.getElementById("misCheck")){
  const it=PR.it;out.push({id:it.id,s:it.s,t:it.t,xs:it.xs||null,tier:misTier(it),title:(document.querySelector('#app .qtitle')||{}).innerText||""});
  const ok=Array.isArray(o.ok)?!!o.ok[k%o.ok.length]:o.ok!==false;
  const right=it.t==="mcq"||it.t==="err"?it.ans:it.ans[0];const ti=document.getElementById("ti");
  cur.t0=Date.now()-9000;PR.unlockAt=0;
  if(ok){if(ti)ti.value=right;sel=right;pracCheck();}
  else{sel=it.t==="mcq"?it.opts.find(x=>x!==it.ans):it.t==="err"?["A","B","C","D"].find(x=>x!==it.ans):([...String(it.ans[0])].reverse().join("")+"q");if(ti)ti.value=sel;pracCheck();pracCheck();if(!PR.done)selfCode("K");}
  k++;nextPrac();
  document.querySelectorAll(".toast").forEach(x=>x.remove());
 }
 return{items:out,text:document.getElementById("app").innerText};}"""

EVENTS = "SYNC.q.filter(x=>x.type==='ev').map(x=>x.e)"
CLAIMS = "SYNC.q.filter(x=>x.type==='claim').map(x=>({kind:x.kind,key:x.key,ev:x.ev,n:x.n}))"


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
        page.wait_for_function("typeof misGo==='function'&&typeof v3HomeCards==='function'")
        yield page
        b.close()
        assert not errs, errs


def setup(pg, **o):
    return pg.evaluate(SETUP, o)


def evs(pg, kind=None):
    return [x for x in pg.evaluate(EVENTS) if kind is None or x["k"] == kind]


def claims(pg):
    return pg.evaluate(CLAIMS)


def toasts(pg):
    t = pg.evaluate("[...document.querySelectorAll('.toast')].map(x=>x.innerText)")
    pg.evaluate("document.querySelectorAll('.toast').forEach(x=>x.remove())")
    return t


def own_ids(pg, kp):
    return pg.evaluate(f"skPool('{kp}').filter(i=>!i.xs).map(i=>i.id)")


# ---------------- trang chủ ----------------
def test_the_nhiem_vu_3_o_va_nhung_thu_da_bo(pg):
    setup(pg, today={"checks": [{"kp": "BE", "reason": "diag"}], "practice": ["BE"]})
    card = pg.inner_text("#misCard")
    assert pg.locator("#homeMain > #misCard").count() == 1
    assert pg.locator("#misCard .mis-cell").count() == 3
    # home2: nhiệm vụ là việc chính (thẻ lớn đầu cột trái), một dòng lý do; số ngày có rương ở Mục tiêu tuần (cột phải)
    for s in ("Việc tiếp theo".upper(), "Kiểm và ôn", "Luyện chỗ hổng", "Từ vựng", "Mỗi ô +1 ⭐, xong cả 3 ô mở rương +2 ⭐", "+1 ⭐"):
        assert s in card, s
    assert "Tuần này: ngày có rương" in pg.inner_text("#weekCard") and "1 / 5 ngày" in pg.inner_text("#weekCard")
    assert "Làm ô ① Kiểm và ôn" in card
    assert pg.evaluate("document.getElementById('misCell2').disabled"), "ô ② mở sau ô ①"
    home = pg.inner_text("#homeMain")
    # §5: không còn Lộ trình, Kiểm tra bài cũ, thẻ Từ vựng mỗi ngày, chữ "thạo", số %
    for s in ("Lộ trình của em", "Kiểm tra bài cũ", "Từ vựng mỗi ngày", "thạo", "Độ chắc", "+1–3", "Luyện kiến thức"):
        assert s not in home, s
    assert pg.locator("#chkCard, #vdCard, .path").count() == 0
    assert pg.locator("#moreCard #examLink").count() == 1 and pg.locator("#misGoBtn").count() == 1
    assert pg.locator("#vocabMore").count() == 0, "luyện thêm từ vựng hiện sau khi xong ô ③"
    assert pg.locator("#misExtraBtn").count() == 0, "luyện thêm chỗ hổng hiện sau khi xong nhiệm vụ"


def test_cuoi_tuan_chi_o_1_va_3(pg):
    setup(pg, today={"weekend": True, "parts": [1, 3]})
    card = pg.inner_text("#misCard")
    assert pg.locator("#misCard .mis-cell").count() == 2 and "xong cả 2 ô mở rương +2 ⭐" in card
    assert pg.locator("#misCell2").count() == 0


def test_xong_nhiem_vu_thi_co_luyen_them(pg):
    setup(pg, today={"practice": ["BE"], "done": {"p1": True, "p2": True, "p3": True, "chest": True},
                     "week": {"chest_days": 3, "streak3": True, "streak5": False}})
    card = pg.inner_text("#misCard")
    assert "Đã mở rương hôm nay +2 ⭐" in card and "Xong nhiệm vụ hôm nay" in card and "đủ 3 ngày: ✓" in pg.inner_text("#weekCard")
    assert pg.locator("#homeSide > #misCard").count() == 1, "xong nhiệm vụ: thẻ nhiệm vụ nhỏ ở cột phải"
    assert pg.locator("#misExtraBtn").count() == 1 and pg.locator("#vocabMore").count() == 1
    pg.click("#misExtraBtn")
    assert pg.evaluate("MIS.live") == "x" and "Luyện thêm chỗ hổng" in pg.inner_text(".qtitle") and "không có sao" in pg.inner_text(".qtitle")
    pg.evaluate(ANSWER, True)
    a = evs(pg, "answer")[-1]
    assert a["mode"] == "kp" and "part" not in a and "mission_id" not in a
    assert claims(pg) == []


# ---------------- ô ① ----------------
def test_o1_kiem_va_on(pg):
    day = setup(pg, today={"checks": [{"kp": "BE", "reason": "diag"}, {"kp": "PODD", "reason": "diag"}],
                           "reviews": [{"kp": "BE", "stage": 2}, {"kp": "ADV", "stage": 2}]})
    pg.click("#misGoBtn")
    q = pg.evaluate("S.v4.p1.q")
    assert [x["kp"] for x in q] == ["BE", "PODD", "ADV"], "mục ôn trùng mục kiểm: một câu"
    assert [x["rv"] for x in q] == [2, 0, 2]
    types = pg.evaluate("S.v4.p1.q.map(x=>v4Item(x.id,x.kp).t)")
    assert types[1] == "mcq" and all(t in ("txt", "ord") for t in (types[0], types[2]))   # tự gõ; ngữ âm được trắc nghiệm
    for i, ok in enumerate([False, True, True]):
        txt = pg.inner_text("#app")
        assert "Xem lý thuyết" not in txt and "Em không hiểu" not in txt and "Gợi ý" not in txt
        assert "Chưa đúng" not in txt and "Đúng rồi" not in txt
        pg.evaluate(ANSWER, ok)
    t = pg.inner_text("#app")
    assert "Xong ô ①" in t and "Em đúng 2/3 câu" in t and "Đúng:" in t and "Quên không bị trừ sao" in t
    ans = evs(pg, "answer")
    assert len(ans) == 3
    for a, x in zip(ans, q):
        assert a["mode"] == "web_check" and a["part"] == 1 and a["day"] == day and a["mission_id"] == "day:" + day
        assert a["kp"] == x["kp"] and a["kps"] == [x["kp"]] and a["item_t"] in ("txt", "mcq", "ord") and isinstance(a["t"], (int, float)) and a["seen_before"] is False
        assert a["hints"] == 0 and a["sol"] is False
    assert ans[0]["review"] is True and ans[0]["stage"] == 2 and "review" not in ans[1] and ans[2]["review"] is True
    mp = evs(pg, "mission_part")
    assert len(mp) == 1 and mp[0]["key"] == "p1:" + day and mp[0]["part"] == 1 and mp[0]["day"] == day and mp[0]["cid"] == "ev:p1:" + day
    assert claims(pg) == [{"kind": "mis_p1", "key": "p1:" + day, "ev": "ev:p1:" + day, "n": 1}]
    assert not evs(pg, "review_done"), "ôn không còn sao riêng"
    # lỗi 4: chưa có kết quả server thì ô chưa sáng
    pg.evaluate("home()")
    assert pg.evaluate("document.getElementById('misCell1').className").endswith("sent")
    assert "Đang ghi sao" in pg.inner_text("#misCell1")
    assert not pg.evaluate("document.getElementById('misCell2').disabled"), "ô ② mở khi ô ① xong"
    # server nhận: ô sáng, +1
    pg.evaluate("claimResult({delta:1,requested:1,kind:'mis_p1',reason:'Xong ô ①'},{kind:'mis_p1',key:'p1:'+vnDay(),why:'x'})")
    assert "+1 ⭐ Xong ô ① Kiểm và ôn" in " ".join(toasts(pg))
    assert pg.evaluate("document.getElementById('misCell1').className").endswith("done")


def test_o1_bi_tu_choi_thi_o_khong_sang(pg):
    setup(pg, today={"checks": [{"kp": "BE", "reason": "diag"}]})
    pg.click("#misGoBtn"); pg.evaluate(ANSWER, True)
    pg.evaluate("claimFail({kind:'mis_p1',key:'p1:'+vnDay()},{code:'no_evidence',hint:'check'})")
    assert "chưa nhận đủ câu kiểm" in pg.inner_text("#misStar")
    pg.evaluate("home()")
    assert not pg.evaluate("document.getElementById('misCell1').className").endswith("done")
    assert "chưa nhận đủ câu kiểm" in pg.inner_text("#misCard")


def test_o1_het_cau_bao_server_khong_ket(pg):
    seen = own_ids(pg, "FREQ") + pg.evaluate("skPool('FREQ').map(i=>i.id)")
    day = setup(pg, today={"checks": [{"kp": "FREQ", "reason": "diag"}], "seen_items": seen})
    pg.click("#misGoBtn")
    pe = evs(pg, "mission_pool_empty")
    assert pe and pe[0]["kp"] == "FREQ" and pe[0]["day"] == day
    t = pg.inner_text("#app")
    assert "Xong ô ①" in t and "không có câu kiểm" in t
    assert [c["kind"] for c in claims(pg)] == ["mis_p1"]


# ---------------- ô ② ----------------
def test_o2_xen_ke_cau_moi_kho_truoc_dung_o_8_cau(pg):
    day = setup(pg, today={"practice": ["BE", "DO", "ADV"], "done": {"p1": True}})
    pg.evaluate("misGo(2)")
    r = pg.evaluate(RUN, {"ok": True})
    items = r["items"]
    assert len(items) == 8, len(items)
    assert [i["s"] for i in items[:3]] == ["BE", "DO", "ADV"] and [i["s"] for i in items[3:6]] == ["BE", "DO", "ADV"]
    assert len({i["id"] for i in items}) == 8
    assert "ô ② Luyện chỗ hổng · câu 1/8" in items[0]["title"]
    assert items[0]["tier"] == pg.evaluate("Math.min(...skPool('BE').filter(i=>!i.xs&&v4Typed(i,'BE')).map(misTier))"), "câu khó trước"
    assert "Xong ô ②" in r["text"]
    ans = [a for a in evs(pg, "answer") if a.get("part") == 2]
    assert len(ans) == 8
    for a in ans:
        assert a["mode"] == "kp" and a["day"] == day and a["mission_id"] == "day:" + day and a["seen_before"] is False and a["item_t"]
    assert [c["kind"] for c in claims(pg)] == ["mis_p2"]
    # làm lại cùng ngày: không mở thêm câu, không xin lại
    pg.evaluate("misGo(2)")
    assert "Xong ô ②" in pg.inner_text("#app") and [c["kind"] for c in claims(pg)] == ["mis_p2"]


def test_o2_dung_o_7_phut(pg):
    setup(pg, today={"practice": ["BE", "DO"], "done": {"p1": True}})
    pg.evaluate("misGo(2)")
    pg.evaluate(ANSWER, True)
    pg.evaluate("S.v4.p2.active=7*60000;nextPrac()")
    assert "Xong ô ②" in pg.inner_text("#app")


def test_o2_muon_cau_dang_de_roi_het_cau_khong_ket_vong(pg):
    # V3: câu riêng đã gặp hết → mượn câu tự gõ của dạng đề (KP_EXTRA); hết cả → pool_empty, ô ② xong, không mở thêm
    own = own_ids(pg, "V3")
    day = setup(pg, today={"practice": ["V3"], "done": {"p1": True}, "seen_items": own})
    pg.evaluate("misGo(2)")
    first = pg.evaluate("PR.it")
    assert first["xs"] and first["id"] not in own, "mượn câu dạng đề khi câu riêng hết"
    borrowed = pg.evaluate("skPool('V3').filter(i=>i.xs&&v4Typed(i,'V3')).map(i=>i.id)")
    r = pg.evaluate(RUN, {"ok": False, "max": 40})
    n = len(r["items"]) + 0
    assert n <= len(borrowed)
    if n < 8:
        assert "Xong ô ②" in r["text"] and "làm hết câu mới" in r["text"]
        pe = evs(pg, "mission_pool_empty")
        assert pe and pe[-1]["kp"] == "V3" and pe[-1]["day"] == day
    assert [c["kind"] for c in claims(pg)] == ["mis_p2"]
    # server từ chối "ít câu" khi kho đã rỗng: không mở thêm câu (lỗi 2)
    pg.evaluate("S.v4.p2.used=skPool('V3').map(i=>i.id);S.v4.p2.empty=['V3']")
    pg.evaluate("claimFail({kind:'mis_p2',key:'p2:'+vnDay()},{code:'no_evidence',hint:'few'})")
    assert pg.locator("#misStar button").count() == 0 and pg.evaluate("S.v4.p2.step") == "done"


def test_o2_tu_choi_con_cau_thi_lam_tiep_4_cau(pg):
    setup(pg, today={"practice": ["BE", "DO"], "done": {"p1": True}})
    pg.evaluate("misGo(2)")
    pg.evaluate(RUN, {"ok": True})
    pg.evaluate("claimFail({kind:'mis_p2',key:'p2:'+vnDay()},{code:'no_evidence',hint:'rush'})")
    assert "làm vội" in pg.inner_text("#misStar")
    pg.click("#misStar button")
    r = pg.evaluate(RUN, {"ok": True})
    assert len(r["items"]) == 4 and "Xong ô ②" in r["text"]
    assert [c["kind"] for c in claims(pg)] == ["mis_p2", "mis_p2"]


def test_o2_bai_hoc_bat_buoc_khi_dut_chuoi_lan_2(pg):
    setup(pg, today={"practice": ["LESS"], "done": {"p1": True},
                     "kp_state": {"LESS": {"chain": 0, "need": 4, "days": [], "solid": False, "breaks7": 2, "lesson": True, "flag": False}}},
          at=[[own_ids(pg, "LESS")[0], 1, False]])
    pg.evaluate("misGo(2)")
    assert pg.locator("#lsgo").count() == 1 and "less + tính từ + than" in pg.inner_text("#app")
    assert pg.locator("#lsWrong").count() == 1
    lv = evs(pg, "lesson_view")
    assert lv and lv[-1]["kp"] == "LESS" and lv[-1]["tier"] == 2
    pg.click("#lsgo")
    assert pg.evaluate("PR.it.s") == "LESS" and pg.locator("#chk").count() == 1
    assert "Còn 4 câu đúng nữa" in pg.inner_text(".qtitle")


# ---------------- luật đếm ----------------
def test_dem_chac_tren_web(pg):
    y = pg.evaluate("vnDay(Date.now()-86400000)")
    setup(pg, today={"practice": ["BE", "DO"], "done": {"p1": True},
                     "kp_state": {"BE": {"chain": 2, "need": 3, "days": [y], "solid": False, "breaks7": 0},
                                  "DO": {"chain": 1, "need": 3, "days": [], "solid": False, "breaks7": 0}}})
    assert pg.evaluate("kpLineText('BE')") == "Còn 1 câu đúng nữa là chắc phần này"
    assert pg.evaluate("kpLineText('DO')") == "Còn 2 câu đúng nữa là chắc phần này"
    pg.evaluate("misGo(2)")
    assert pg.evaluate("PR.it.s") == "BE"
    assert "Còn 1 câu đúng nữa là chắc phần này" in pg.inner_text(".qtitle")
    q = pg.inner_text("#app")
    assert "%" not in pg.inner_text(".qtitle") and "Độ chắc" not in q and "thạo" not in q
    pg.evaluate(ANSWER, True)
    fb = pg.inner_text("#fb")
    assert "câu mới, đúng ngay: +1" in fb and "đã chắc trên web" in fb
    assert pg.evaluate("kpNow('BE').solid") is True
    pg.evaluate("nextPrac()")
    assert pg.evaluate("PR.it.s") == "DO"
    pg.evaluate(ANSWER, True)   # DO: chuỗi 2, mọi câu trong chuỗi đều hôm nay → cần ngày khác
    assert pg.evaluate("kpLineText('DO')") == "Còn 1 câu đúng nữa (ở ngày khác) là chắc phần này"
    # sai lúc luyện: chuỗi về 0, không tính là đứt chuỗi, mục đang chắc vẫn chắc
    pg.evaluate("nextPrac()")
    s = pg.evaluate("PR.it.s")
    pg.evaluate(ANSWER, False)
    assert pg.evaluate(f"kpNow('{s}').chain") == 0 and pg.evaluate(f"kpNow('{s}').breaks") == 0
    assert "đếm lại từ đầu" in pg.inner_text("#fb")


def test_dem_cau_da_gap_va_vo_khong_tinh_cau_kiem_sai_la_dut(pg):
    setup(pg, today={"checks": [{"kp": "BE", "reason": "break"}],
                     "kp_state": {"BE": {"chain": 2, "need": 3, "days": ["2026-01-01"], "solid": False, "breaks7": 1}}})
    pg.click("#misGoBtn")
    pg.evaluate(ANSWER, False)
    k = pg.evaluate("(()=>{const k=kpNow('BE');return{chain:k.chain,need:k.need,breaks:k.breaks}})()")
    assert k == {"chain": 0, "need": 4, "breaks": 2}, "sai câu kiểm khi có chuỗi: đứt chuỗi có tính, lần 2 → cần 4 câu"
    assert pg.evaluate("kpLineText('BE')") == "Còn 4 câu đúng nữa là chắc phần này"
    # câu đã gặp / làm vội không đếm
    pg.evaluate("v4Count(BYID[skPool('DO')[0].id],{kp:'DO',ok1:true,seen:true,mode:'prac'});v4Count(skPool('DO')[1],{kp:'DO',ok1:true,rush:true,mode:'prac'})")
    assert pg.evaluate("kpNow('DO').chain") == 0
    # câu trắc nghiệm của mục không phải ngữ âm không đếm; mục ngữ âm thì đếm
    pg.evaluate("v4Count({id:'x1',t:'mcq',s:'DO'},{kp:'DO',ok1:true,mode:'prac'});v4Count({id:'x2',t:'mcq',s:'PODD'},{kp:'PODD',ok1:true,mode:'prac'})")
    assert pg.evaluate("kpNow('DO').chain") == 0 and pg.evaluate("kpNow('PODD').chain") == 1


# ---------------- ô ③ ----------------
def test_o3_tu_vung_5_cau_khong_xin_sao_bo_de(pg):
    day = setup(pg, today={"done": {"p1": True, "p2": True}})
    pg.evaluate("""S.words=[{w:'village',m:'làng',ts:Date.now()-5*DAY,rv:{box:1,due:Date.now()-1,n:1,ok:1}},
      {w:'crowded',m:'đông đúc',ts:Date.now()-5*DAY,rv:{box:1,due:Date.now()-1,n:1,ok:1}},
      {w:'polluted',m:'bị ô nhiễm',ts:Date.now()-5*DAY,rv:{box:1,due:Date.now()-1,n:1,ok:1}}];save()""")
    pg.evaluate("misGo(3)")
    q = pg.evaluate("SETST.queue.map(i=>i.s)")
    assert len(q) == 5 and q.count("WQ") == 2 and q.count("WFX") == 2 and q.count("VOCR") == 1, q
    assert "ô ③ Từ vựng · câu 1/5" in pg.inner_text(".qtitle")
    r = pg.evaluate(RUN, {"ok": True})
    assert "Xong ô ③" in r["text"] and "nhiều câu em làm rồi" not in r["text"]
    ans = [a for a in evs(pg, "answer") if a.get("part") == 3]
    assert len(ans) == 5 and all(a["mode"] == "vocab" and a["day"] == day and a["mission_id"] == "day:" + day for a in ans)
    assert [c["kind"] for c in claims(pg)] == ["mis_p3"]


def test_o3_thieu_cau_bao_vocab_rong(pg):
    day = setup(pg, today={"done": {"p1": True, "p2": True}})
    pg.evaluate("S.words=[];const t=Date.now();['WFX','VOCR'].forEach(sk=>skPool(sk).forEach(i=>S.attempts.push({id:i.id,s:sk,mode:'prac',scope:'exam',ts:t-1000,first:true,ms:9000})));save()")
    pg.evaluate("misGo(3)")
    pe = evs(pg, "mission_pool_empty")
    assert pe and pe[-1]["kp"] == "VOCAB" and pe[-1]["day"] == day
    assert "Xong ô ③" in pg.inner_text("#app") and [c["kind"] for c in claims(pg)] == ["mis_p3"]


def test_luyen_them_tu_vung_khong_sao(pg):
    setup(pg, today={"done": {"p1": True, "p2": True, "p3": True, "chest": True}})
    pg.click("#vocabMore")
    assert pg.evaluate("SETST.sk") == "TUVUNG" and pg.evaluate("!SETST.v4part")
    r = pg.evaluate(RUN, {"ok": True})
    assert "Xong bộ luyện thêm từ vựng" in r["text"] and "không có sao" in r["text"]
    assert claims(pg) == []
    assert all(a["mode"] == "vocab" and "part" not in a for a in evs(pg, "answer"))


# ---------------- rương, chuỗi, sao chờ ----------------
def test_ruong_chuoi_va_sao_cho_duoc_cong(pg):
    setup(pg, today={"done": {"p1": True, "p2": True}})
    pg.evaluate("claimResult({delta:1,requested:1,kind:'mis_p3',chest:2,streak:5,converted:3},{kind:'mis_p3',key:'p3:'+vnDay(),why:'x'})")
    pg.wait_for_timeout(3700)
    assert pg.locator("#chestFx").count() == 1 and "+2 ⭐" in pg.inner_text("#chestFx")
    t = " ".join(toasts(pg))
    assert "+1 ⭐ Xong ô ③" in t and "+3 ⭐ Sao chờ hôm nay đã được cộng" in t and "+5 ⭐ Chuỗi tuần" in t
    pg.evaluate("document.getElementById('chestFx').remove();home()")
    assert "Đã mở rương hôm nay" in pg.inner_text("#misCard")


def test_bo_de_luon_lam_duoc_sao_cho(pg):
    setup(pg, today={"done": {"p1": True}})
    pg.evaluate("V3.rec={day:vnDay(),skills:['SIGN','VOC']};home()")
    rec = pg.inner_text("#moreCard")   # home2: bộ gợi ý là dòng trong "Làm thêm" + một dòng sao chờ
    assert "Bộ đề gợi ý: Biển báo" in rec and "+2 ⭐" in rec and "sao chờ" in rec and "🔒" not in rec
    pg.evaluate("startSet('SIGN')")
    assert pg.locator(".sheet").count() == 0 and pg.evaluate("SETST&&SETST.sk") == "SIGN", "không còn hộp 'làm nhiệm vụ trước'"
    r = pg.evaluate(RUN, {"ok": True})
    assert "(chờ: xong nhiệm vụ hôm nay để nhận)" in r["text"] and pg.locator("#pendStar").count() == 1
    assert [c["kind"] for c in claims(pg)] == ["exam_set"]
    pg.evaluate("claimResult({delta:0,requested:2,kind:'exam_set_rec',pending:true,reason:'Xong bộ Biển báo (chờ: xong nhiệm vụ hôm nay để nhận)'},{kind:'exam_set',key:'set:1',why:'x'})")
    assert any("+2 ⭐ (chờ: xong nhiệm vụ hôm nay để nhận)" in x for x in toasts(pg))
    pg.evaluate("home()")
    assert "Sao chờ hôm nay: +2 ⭐" in pg.inner_text("#misPend")
    assert pg.evaluate("v3Cap().used") == 2, "trần tính cả sao chờ"
    # sao chờ hôm trước: đã mất
    setup(pg, today={"pending": [{"reason_key": "set:9", "requested": 1, "kind": "exam_set_free", "day": "2026-01-01"}]})
    assert "Sao chờ hôm trước đã mất: +1 ⭐" in pg.inner_text("#misLost")
    pg.evaluate("SYNC.srv.stars.recent=[{delta:0,requested:1,kind:'exam_set_free',reason:'Xong bộ X (chờ: xong nhiệm vụ hôm nay để nhận)',reason_key:'set:9',at:'2026-01-01T03:00:00Z'}]")
    assert "sao chờ đã mất" in pg.evaluate("ledger(S).ev[0].why")


def test_bo_de_sau_ruong_co_sao_ngay(pg):
    setup(pg, today={"done": {"p1": True, "p2": True, "p3": True, "chest": True}})
    pg.evaluate("V3.rec={day:vnDay(),skills:['SIGN']};startSet('SIGN')")
    r = pg.evaluate(RUN, {"ok": True})
    assert "+2 ⭐" in r["text"] and "chờ" not in r["text"]


def test_payload_cau_de_co_muc(pg):
    setup(pg, today={"done": {"p1": True}})
    pg.evaluate("ITEM_KPS['SIGN-ZZ']=['V3','DO'];BYID['SIGN-ZZ']=Object.assign({},ITEMS.find(i=>i.s==='SIGN'),{id:'SIGN-ZZ'})")
    pg.evaluate("emit('answer',Object.assign({mode:'exam',set_cid:'1'},itemPayload(BYID['SIGN-ZZ']),{seen_before:false}))")
    a = evs(pg, "answer")[-1]
    assert a["kp"] == "V3" and a["kps"] == ["V3", "DO"] and a["item_t"] == "mcq" and a["seen_before"] is False and "part" not in a
    pg.evaluate("delete ITEM_KPS['SIGN-ZZ'];delete BYID['SIGN-ZZ']")
    # câu đề sai khi mục có chuỗi: chuỗi về 0, tính đứt chuỗi
    pg.evaluate("MIS.loc=[{kp:'V3',ok:true,day:'2026-01-01'}];v4Count({id:'G_PS-01',t:'mcq',s:'G_PS'},{kp:'V3',ok1:false,mode:'exam'})")
    assert pg.evaluate("kpNow('V3').chain") == 0 and pg.evaluate("kpNow('V3').breaks") == 1


# ---------------- luyện tự do, máy chọn dạng ----------------
def test_luyen_muc_di_vao_nhiem_vu_khi_chua_xong(pg):
    setup(pg, today={"checks": [{"kp": "BE", "reason": "diag"}]})
    pg.evaluate("practiceSkill('DO')")
    assert pg.locator("#misCheck").count() == 1, "chưa xong nhiệm vụ: vào nhiệm vụ"
    setup(pg, today={"done": {"p1": True, "p2": True, "p3": True, "chest": True}})
    pg.evaluate("practiceSkill('DO')")
    assert pg.evaluate("MIS.live") == "x" and pg.evaluate("PR.it.s") == "DO"


def test_may_chon_dang_theo_trong_so_va_ti_le_sai(pg):
    setup(pg)
    pg.evaluate("S.mastery.VOC={mastered:1,stage:1,due:1e15,streak:3}")   # "thạo" dạng đề cũ không còn loại dạng
    pg.evaluate("""const t=Date.now();skPool('VOC').slice(0,20).forEach((i,k)=>S.attempts.push({id:i.id,s:'VOC',mode:'prac',scope:'exam',ts:t-5*DAY+k,first:false,ms:9000}));
      EXAM_SK.filter(s=>s!=='VOC').forEach(s=>skPool(s).slice(0,20).forEach((i,k)=>S.attempts.push({id:i.id,s,mode:'prac',scope:'exam',ts:t-5*DAY+k,first:true,ms:9000})))""")
    assert pg.evaluate("pickSkill('exam').sk") == "VOC"
    pg.evaluate("examMenu()")
    assert pg.locator("#autoNote").count() == 1
    pg.evaluate("startPrac('exam')")
    assert pg.locator("#chk").count() == 1 and pg.locator(".sheet").count() == 0


# ---------------- màn luật, cách kiếm sao, màn chào ----------------
def test_man_luat_ban_4(pg):
    setup(pg)
    pg.evaluate("S.rulesAck=3;S.attempts.push({id:'BE-01',s:'BE',mode:'prac',ts:1,first:true});SYNC.ready=true;home()")
    assert pg.locator("#rulesScr").count() == 1
    pages = pg.evaluate("[...document.querySelectorAll('#rulesScr .v3-page')].map(x=>x.innerText)")
    assert len(pages) == 2 and "Vì sao chị đổi" in pages[0] and "2 ngày khác nhau" in pages[0]
    p2 = pages[1]
    for s in ("① Kiểm và ôn", "mở rương +2 sao", "+5 sao", "bộ chị gợi ý +2 sao", "bộ em tự chọn +1 sao", "tối đa 6 sao", "sao chờ",
              "Quên không bị trừ sao", "không có sao trên web", "chỉ ô ① và ③"):
        assert s in p2, s
    pg.click("#rulesNext"); pg.click("#rulesNext")
    assert pg.locator("#rulesScr").count() == 0 and pg.evaluate("S.rulesAck") == 4
    ack = evs(pg, "rules_ack")
    assert ack and ack[-1]["version"] == 4
    pg.evaluate("home()")
    assert pg.locator("#rulesScr").count() == 0
    # trang 3 (nhân đôi sao) giữ khi có rate_change
    pg.evaluate("SYNC.srv.rate_change={from:10,to:20,star_vnd:2000};v3RulesShow(true)")
    assert pg.locator("#rulesScr .v3-page").count() == 3 and "10 → 20 sao" in pg.inner_text("#rulesScr")
    pg.evaluate("document.getElementById('rulesScr').remove()")


def test_trang_cach_kiem_sao_ban_4(pg):
    setup(pg, today={"done": {"p1": True}})
    pg.evaluate("v3EarnPage()")
    t = pg.inner_text("#app")
    for s in ("Ô ① Kiểm và ôn", "Ô ② Luyện chỗ hổng", "Ô ③ Từ vựng", "Mở rương", "Có rương 3 ngày", "Có rương 5 ngày",
              "Bộ đề chị gợi ý", "Hôm nay: 0/6 sao bộ đề", "sao chờ", "Quên không bị trừ sao", "✓ Hôm nay em đã xong"):
        assert s in t, s
    assert "+2 ⭐" in pg.inner_text("#earnChest") and "+1 ⭐" in pg.inner_text("#earnP1")
    assert "Câu ôn đúng hạn" not in t and "Nộp bài viết" not in t and "thạo" not in t


def test_man_chao_gia_qua_that(pg):
    setup(pg)
    pg.evaluate("onboarding(1)")
    t = pg.inner_text("#app")
    assert "Sticker 6 sao" in t and "Truyện tranh 10 sao" in t and "Sticker 3 sao" not in t
    assert "mở rương +2 sao" in t and "+1–3" not in t and "trắc nghiệm" not in t
    pg.evaluate("S.onboarded=true;home()")


def test_so_kien_thuc_khong_con_chu_thao(pg):
    setup(pg)
    pg.evaluate("S.notes={BE:{count:2,first:1,last:1}};S.mastery.BE={mastered:1,stage:1,due:1,streak:0};notesPage()")
    t = pg.inner_text("#app")
    assert "Chắc trên web" in t and "thạo" not in t
    pg.evaluate("home()")


def test_dem_khi_server_tra_so_ngay(pg):
    # 186 trả days là số ngày; hôm nay đã nằm trong chuỗi hay chưa suy từ bài làm trên máy đã gửi trước lần tải
    it = pg.evaluate("skPool('DO').find(i=>!i.xs&&i.t==='txt').id")
    setup(pg, today={"kp_state": {"DO": {"chain": 2, "need": 3, "days": 1, "solid": False, "breaks7": 0},
                                  "BE": {"chain": 2, "need": 3, "days": 1, "solid": False, "breaks7": 0}}},
          at=[[it, 0, True]])
    assert pg.evaluate("kpLineText('DO')") == "Còn 1 câu đúng nữa (ở ngày khác) là chắc phần này"   # câu hôm nay nằm trong chuỗi
    assert pg.evaluate("kpLineText('BE')") == "Còn 1 câu đúng nữa là chắc phần này"                 # chuỗi ở ngày trước
