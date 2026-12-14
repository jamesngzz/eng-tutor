"""Bản 3 (T027_v3_SAO_VA_MUC_TIEU.md §4, §7) trên bản em, không mạng: màn luật mới, trang Cách kiếm sao, thẻ mục tiêu,
gợi ý, hộp hỏi trước bộ đề, thông báo sao theo kết quả server, câu ôn trong phần câu kiểm, màn xong nhiệm vụ, tỉ giá.
Đồng bộ bật giả như test_mission (SYNC.blocked: không gửi đi); kết quả server giả bằng claimResult / claimFail."""
import json, pathlib, subprocess, sys
import pytest
from playwright.sync_api import sync_playwright
from test_mission import SETUP, V3SRV, ANSWER, RUN_B, EVENTS

ANH6 = pathlib.Path(__file__).resolve().parent.parent
AID = "aaaaaaaa-0000-4000-8000-000000000001"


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
        page.wait_for_function("typeof v3HomeCards==='function'")
        yield page
        b.close()
        assert not errs, errs


def setup(pg, ack=True, **o):
    pg.evaluate(SETUP, o)
    if not ack:
        pg.evaluate("delete S.rulesAck;save()")
    pg.evaluate("document.querySelectorAll('.toast,.sheet,#rulesScr').forEach(x=>x.remove());V3.code=null;V3.viewed={};localStorage.removeItem(V3KEY)")


def evs(pg, kind=None):
    return [x for x in pg.evaluate(EVENTS) if kind is None or x["k"] == kind]


def toasts(pg):
    t = pg.evaluate("[...document.querySelectorAll('.toast')].map(x=>x.innerText)")
    pg.evaluate("document.querySelectorAll('.toast').forEach(x=>x.remove())")
    return t


def ready(pg):
    """như lúc mở web có mạng: SYNC.ready, không tự tải lại mục tiêu/nhiệm vụ (đã có dữ liệu dựng tay)"""
    pg.evaluate("SYNC.ready=true;V3.at=Date.now();MIS.at=Date.now()")


GOALS = {"week": {"start": None, "end": None, "days_left": 3, "mission_days": 2, "mission_target": 4, "home": 1, "home_target": 4,
                  "kp_up": 0, "kp_up_target": 2, "done": False},
         "klass": {"title": "Đi ăn lẩu cả lớp", "emoji": "🍲", "deadline": "2026-12-27", "days_left": 13, "my_l2": 3,
                   "per_student_l2": 6, "class_l3": 1, "class_l3_target": 8, "students_ok": 2, "students_total": 4, "member": True}}


def set_goals(pg, rec=("G_COMP", "VOC"), mission="todo", **week):
    pg.evaluate("""(o)=>{const d=new Date(Date.now()+7*3600e3),dow=(d.getUTCDay()+6)%7;
      const st=new Date(d.getTime()-dow*86400e3).toISOString().slice(0,10),en=new Date(d.getTime()+(6-dow)*86400e3).toISOString().slice(0,10);
      const g=JSON.parse(JSON.stringify(o.g));Object.assign(g.week,{start:st,end:en},o.week);
      V3.code=S.code;V3.goals=g;V3.rec={day:vnDay(),skills:o.rec,mission:o.mission,mission_done:o.mission!=='todo'};}""",
                {"g": GOALS, "rec": list(rec), "mission": mission, "week": week})


# ---------------- §4.1 màn luật mới ----------------
def test_man_luat_moi_hien_mot_lan_ack_va_xem_lai(pg):
    setup(pg, ack=False, nomission=True)
    pg.evaluate("S.attempts.push({id:ITEMS.find(i=>i.s==='BE').id,s:'BE',mode:'prac',ts:Date.now()-3*DAY,first:true})")
    ready(pg)
    pg.evaluate("home()")
    assert pg.locator("#rulesScr").count() == 1
    t = pg.inner_text("#rulesScr")
    assert "Vì sao chị đổi" in t and "Tuần qua các em làm rất nhiều bài trên web, chị rất vui." in t
    assert 'nhiều phần web báo "thạo" thì các em vẫn chưa nhớ' in t
    assert "Nên từ hôm nay, sao sẽ đi theo việc nhớ được thật, không theo số câu." in t
    assert "Xong là được 3 sao. Đủ 4 ngày trong tuần thêm 5 sao." in t
    assert "Bộ đề chị gợi ý: 3 sao. Bộ em tự chọn: 1 sao. Chỉ tính câu em chưa làm bao giờ." in t
    assert "thì được 3 sao mỗi phần. Tuần sau vẫn đúng thì thêm 5 sao." in t
    assert "Quên thì không bị trừ sao nữa." in t
    # chưa đổi tỉ giá (rate_change null): không có trang "nhân đôi" → 2 trang
    assert "nhân đôi" not in t and pg.locator("#rulesScr .v3-page").count() == 2
    assert pg.inner_text("#rulesNext") == "Tiếp"
    pg.click("#rulesNext")
    assert pg.inner_text("#rulesNext") == "Em hiểu rồi"
    pg.click("#rulesNext")
    assert pg.locator("#rulesScr").count() == 0
    ack = evs(pg, "rules_ack")
    assert len(ack) == 1 and ack[0]["version"] == 3 and pg.evaluate("S.rulesAck") == 3
    pg.evaluate("home()")
    assert pg.locator("#rulesScr").count() == 0, "chỉ hiện một lần"
    # xem lại: Quà › Cách kiếm sao › Xem lại thông báo luật mới; đổi một số trong reward_rules thì chữ đổi theo
    pg.evaluate("SYNC.srv.rules.mission=4;SYNC.srv.rules.exam_set_free=2;SYNC.srv.rate_change={from:40,to:80,star_vnd:2000}")
    pg.evaluate("giftsPage()")
    pg.click("#earnBtn")
    pg.click("text=Xem lại thông báo luật mới")
    t = pg.inner_text("#rulesScr")
    assert "Xong là được 4 sao." in t and "Bộ em tự chọn: 2 sao." in t
    assert pg.locator("#rulesScr .v3-page").count() == 3
    assert "Chị đổi cách tính: 1 sao bây giờ = 2.000đ." in t and "sao cũ của em được nhân đôi: 40 → 80 sao." in t
    assert "Giá quà cũng được tính lại theo cách mới." in t
    for _ in range(3):
        pg.click("#rulesNext")
    assert pg.locator("#rulesScr").count() == 0 and len(evs(pg, "rules_ack")) == 1, "xem lại không ghi rules_ack lần nữa"


def test_em_moi_khong_hien_man_luat(pg):
    setup(pg, ack=False, nomission=True)
    ready(pg)
    pg.evaluate("home()")
    assert pg.locator("#rulesScr").count() == 0 and pg.evaluate("S.rulesAck") == 3 and not evs(pg, "rules_ack")
    # version tăng (đội đổi luật lần sau) → hiện lại; chị sửa số trong reward_rules thì không
    pg.evaluate("S.attempts.push({id:ITEMS.find(i=>i.s==='BE').id,s:'BE',mode:'prac',ts:Date.now(),first:true});SYNC.srv.rules.mission=5;home()")
    assert pg.locator("#rulesScr").count() == 0
    pg.evaluate("SYNC.srv.settings.rules_version=4;home()")
    assert pg.locator("#rulesScr").count() == 1
    pg.evaluate("v3RulesAck()")
    assert evs(pg, "rules_ack")[-1]["version"] == 4


# ---------------- §4.2 Cách kiếm sao ----------------
def test_trang_cach_kiem_sao(pg):
    setup(pg, kps=["BE"])
    pg.evaluate("SYNC.srv.today_cap={used:2,cap:9}")
    pg.evaluate("v3EarnPage()")
    t = pg.inner_text("#app")
    for s in ("Mỗi ngày", "Mỗi tuần", "Trên lớp", "Hôm nay em chưa xong", "Hôm nay: 2/9 sao luyện đề",
              "Quên không bị trừ sao.", "Bộ đề chỉ có sao sau khi xong nhiệm vụ.", "Xong nhiệm vụ đủ 4 ngày"):
        assert s in t, s
    n = pg.evaluate("[...document.querySelectorAll('.hist')].map(x=>[x.querySelector('b').textContent,x.querySelector('.n').textContent])")
    assert dict(n) == {"Xong nhiệm vụ hôm nay": "+3 ⭐", "Bộ đề chị gợi ý": "+3 ⭐", "Bộ đề em tự chọn": "+1 ⭐", "Câu ôn đúng hạn": "+1 ⭐",
                       "Nộp bài viết": "+2 ⭐", "Xong nhiệm vụ đủ 4 ngày": "+5 ⭐", "Phiếu cuối buổi": "+4 ⭐",
                       "Một phần lên mức 2": "+3 ⭐", "Một phần lên mức 3": "+5 ⭐", "Làm đủ đề thi thử": "+5 ⭐"}
    assert "−" not in t
    # sao luyện đề cập nhật ngay sau khi server trả lời
    pg.evaluate("claimResult({delta:3,kind:'exam_set_rec',reason:'Xong bộ So sánh hơn (bộ chị gợi ý, 10/10 câu mới)',why:null,week_bonus:0},{kind:'exam_set',key:'set:1',why:'x'})")
    assert pg.inner_text("#capLine") == "Hôm nay: 5/9 sao luyện đề"
    # trần ngày đổi trong app_settings → chữ đổi theo
    pg.evaluate("SYNC.srv.today_cap.cap=12;v3EarnPage()")
    assert "Hôm nay: 5/12 sao luyện đề" in pg.inner_text("#app")


# ---------------- §4.3 thẻ trang chủ ----------------
def test_the_trang_chu_thu_tu_va_chi_so_cua_em(pg):
    setup(pg, kps=["BE"])
    set_goals(pg)
    pg.evaluate("home()")
    ids = pg.evaluate("[...document.querySelectorAll('#homeMain .card')].map(x=>x.id).filter(x=>x)")
    assert ids[:4] == ["misCard", "weekCard", "classCard", "recCard"], ids
    assert "Xong được 3 sao" in pg.inner_text("#misCard")
    w = pg.inner_text("#weekCard")
    assert "Mục tiêu tuần" in w and "còn 3 ngày" in w and "2 / 4 ngày" in w and "1 / 4 bài" in w and "0 / 2 mục" in w
    assert "Huy hiệu" not in w
    c = pg.inner_text("#classCard")
    assert "Mục tiêu lớp: đi ăn lẩu" in c and "27/12" in c and "còn 13 ngày" in c
    assert "1 / 8 mục" in c and "3 / 6 mục" in c and "Cả lớp: 2/4 bạn đã đủ 6 mục" in c
    assert "A6-0" not in c and "300" not in c
    assert pg.locator("#goalCard").count() == 0, "bỏ mục tiêu 300★ cũ"
    r = pg.locator("#recCard")
    assert "v3-dim" in r.get_attribute("class") and "Xong nhiệm vụ để mở sao bộ đề" in r.inner_text()
    assert "So sánh hơn · +3 ⭐" in r.inner_text()
    pg.evaluate("home();home()")
    gv = evs(pg, "goal_view")
    assert sorted(x["which"] for x in gv) == ["class", "week"], "mỗi thẻ một lần mỗi phiên"
    # đủ cả 3 mục tiêu tuần → huy hiệu
    set_goals(pg, mission="done", mission_days=4, home=4, kp_up=2, done=True)
    pg.evaluate("home()")
    assert "Huy hiệu tuần" in pg.inner_text("#weekCard")


# ---------------- §2.3 / §4.4 bộ đề ----------------
def test_bo_de_hoi_truoc_va_set_start(pg):
    setup(pg, kps=["BE"])
    set_goals(pg)
    pg.evaluate("home()")
    pg.click("#recCard button:has-text('So sánh hơn')")
    assert "Bộ này chưa có sao vì em chưa xong nhiệm vụ hôm nay" in pg.inner_text(".sheet")
    pg.click(".sheet button:has-text('Vẫn làm bộ này')")
    assert pg.locator("#chk").count() == 1 and pg.evaluate("SETST.sk") == "G_COMP"
    ss = evs(pg, "set_start")
    assert len(ss) == 1 and ss[0]["skill"] == "G_COMP" and ss[0]["recommended"] is True
    # [Làm nhiệm vụ trước] → vào nhiệm vụ
    pg.evaluate("SETST=null;startVocab()")
    pg.click(".sheet button:has-text('Làm nhiệm vụ trước')")
    assert pg.locator("#misCheck").count() == 1
    # xong nhiệm vụ: không hỏi nữa; bộ tự chọn ghi recommended false; ô bộ đề theo luật mới
    setup(pg, kps=["BE"])
    pg.evaluate("S.misDone={'%s':vnDay()}" % AID)
    set_goals(pg, mission="done")
    pg.evaluate("examMenu()")
    t = pg.inner_text("#app")
    assert "Bộ đề chị gợi ý: +3 ⭐. Bộ em tự chọn: +1 ⭐." in t and "70%" in t
    assert "80%" not in t and "vội −" not in t and "+1–3" not in t and "bậc" not in t
    assert "+3 ⭐ (gợi ý)" in pg.inner_text("button.sk:has-text('So sánh hơn')")
    assert pg.inner_text("button.sk:has-text('Biển báo') .rw") == "+1 ⭐"
    pg.evaluate("startSet('SIGN')")
    assert pg.locator(".sheet").count() == 0 and evs(pg, "set_start")[-1]["recommended"] is False
    assert pg.evaluate("setStarsNext('TUVUNG')") == "+1" and pg.evaluate("typeof SET_RULES") == "undefined"


def test_thong_bao_sao_theo_ket_qua_server(pg):
    setup(pg, kps=["BE"])
    base = "{balance:10,start:0,earned:10,held:0,spent:0,duplicate:false,week_bonus:0"
    pg.evaluate(f"claimResult({base},delta:0,requested:1,kind:'exam_set_free',why:'few_new',reason:'Xong bộ Biển báo (3/10 câu mới làm kỹ: chưa đủ 70% nên chưa có sao)'}},{{kind:'exam_set',key:'set:1',why:'Xong bộ Biển báo'}})")
    assert toasts(pg) == ["Bộ này nhiều câu em làm rồi nên chưa có sao. Thử bộ gợi ý nhé."]
    pg.evaluate(f"claimResult({base},delta:0,requested:3,kind:'exam_set_rec',why:'cap',reason:'Xong bộ X (đủ 9 sao luyện đề hôm nay)'}},{{kind:'exam_set',key:'set:2',why:'x'}})")
    assert toasts(pg) == ["Hôm nay em đủ 9 sao luyện đề rồi. Làm tiếp vẫn được, mai lại có sao nhé."]
    pg.evaluate(f"claimResult({base},delta:0,requested:1,kind:'review',why:'cap',reason:'Ôn đúng hạn: Dùng be (đủ 9 sao luyện đề hôm nay)'}},{{kind:'review',key:'rev:BE:2',why:'Ôn đúng hạn: Dùng be'}})")
    assert toasts(pg) == ["Hôm nay em đủ 9 sao luyện đề rồi. Làm tiếp vẫn được, mai lại có sao nhé."]
    pg.evaluate(f"claimResult({base},delta:0,requested:0,kind:'exam_set',why:'no_mission',reason:'x'}},{{kind:'exam_set',key:'set:3',why:'x'}})")
    assert toasts(pg) == ["Bộ này chưa có sao vì em chưa xong nhiệm vụ hôm nay."]
    pg.evaluate(f"claimResult({base},delta:3,requested:3,kind:'exam_set_rec',why:null,reason:'Xong bộ So sánh hơn (bộ chị gợi ý, 9/10 câu mới)'}},{{kind:'exam_set',key:'set:4',why:'x'}})")
    assert toasts(pg) == ["+3 ⭐ Xong bộ So sánh hơn (bộ chị gợi ý, 9/10 câu mới)"]
    pg.evaluate(f"claimResult({base},delta:3,requested:3,kind:'mission',why:null,reason:'Xong nhiệm vụ hôm nay (14/12)',week_bonus:5}},{{kind:'mission',key:'mission:x',why:'x'}})")
    assert toasts(pg) == ["+3 ⭐ Xong nhiệm vụ hôm nay"]
    pg.wait_for_timeout(1700)
    assert toasts(pg) == ["+5 ⭐ Em làm đủ 4 ngày tuần này!"]
    st = [(x["kind"], x["delta"]) for x in evs(pg, "star_toast")]
    assert st == [("exam_set_free", 0), ("exam_set_rec", 0), ("review", 0), ("exam_set", 0), ("exam_set_rec", 3), ("mission", 3), ("mission_week", 5)]
    assert all(x["reason"] for x in evs(pg, "star_toast"))
    # trùng (đã xin rồi) → không báo lại
    pg.evaluate(f"claimResult({base},delta:3,duplicate:true,kind:'exam_set_rec',reason:'x'}},{{kind:'exam_set',key:'set:4'}})")
    assert toasts(pg) == []


# ---------------- §2.4 ôn trong phần câu kiểm ----------------
REV = {"SVA": {"streak": 3, "mastered": -3, "stage": 1, "due": -0.01, "conf": .95}}
MASTERY = """(o)=>{const t=Date.now();Object.keys(o).forEach(k=>{const m=Object.assign({},o[k]);m.mastered=t+m.mastered*DAY;m.due=t+m.due*DAY;S.mastery[k]=m;});save();}"""


def test_on_nam_trong_cau_kiem_sai_khong_tru_sao(pg):
    setup(pg, kps=["BE"])
    pg.evaluate(MASTERY, REV)
    # không còn màn ôn riêng: luyện tự do không hỏi ôn, không có thẻ ôn
    assert pg.evaluate("dueList().length") == 0 and pg.evaluate("canPick('SVA','review')") is False
    pg.evaluate("misStart()")
    q = pg.evaluate("S.mis.checkQ.map(id=>[BYID[id].s,BYID[id].t,seenBefore(id)])")
    assert [x[0] for x in q] == ["BE", "SVA"] and q[1][1] == "txt" and q[1][2] is False, "câu tự gõ, chưa gặp, đúng mục"
    pg.evaluate(ANSWER, True)
    pg.evaluate(ANSWER, False)          # câu ôn SVA sai
    a = [x for x in evs(pg, "answer") if x["kp"] == "SVA"][0]
    assert a["mode"] == "web_check" and a["review"] is True and a["stage"] == 2 and a["mission_id"] == AID and a["first"] is False
    rd = evs(pg, "review_done")
    assert len(rd) == 1 and rd[0]["key"] == "rev:SVA:2" and rd[0]["ok"] is False and rd[0]["cid"] == "ev:rev:SVA:2" and rd[0]["stage"] == "2"
    cl = pg.evaluate("SYNC.q.filter(x=>x.type==='claim'&&x.kind==='review')")
    assert len(cl) == 1 and cl[0]["key"] == "rev:SVA:2" and cl[0]["n"] == 1, "1 sao đúng hay sai"
    m = pg.evaluate("S.mastery.SVA")
    assert m["mastered"] is None and m["stage"] == 0 and m["conf"] <= 0.6, "mất thạo"
    t = pg.inner_text("#app")
    assert "Phần 1 xong" in t and "(ôn lại)" in t and "Phần này mình luyện lại nhé" in t
    tt = toasts(pg)
    assert tt == ["Phần này mình luyện lại nhé"] and not any("−" in x for x in tt)
    assert "SVA" in pg.evaluate("S.mis.weak"), "mục quay lại phần luyện"
    # server trả +1 → thông báo không lộ đúng/sai
    pg.evaluate("claimResult({delta:1,requested:1,kind:'review',why:null,reason:'Ôn đúng hạn: x (luyện lại nhé)',week_bonus:0},{kind:'review',key:'rev:SVA:2',why:'Ôn đúng hạn: '+misKpName('SVA')})")
    assert toasts(pg) == ["+1 ⭐ Ôn đúng hạn: " + pg.evaluate("misKpName('SVA')")]
    # luyện lại tới thạo → vòng 2: khoá thạo / ôn mang hậu tố :2 (khớp anh__cycle của server)
    assert pg.evaluate("econCycle('SVA')") == 2 and pg.evaluate("econKey('mas:SVA')") == "mas:SVA:2"


def test_on_dung_va_muc_duoc_giao_dung_chung_cau_kiem(pg):
    setup(pg, kps=["SVA"])
    pg.evaluate(MASTERY, {"SVA": {"streak": 3, "mastered": -8, "stage": 2, "due": -0.01, "conf": .95}})
    # đã có một lần ôn sai trước đó (vòng 1) → lần này vòng 2
    pg.evaluate("S.attempts.push({id:'x-old',s:'SVA',mode:'web_check',review:true,first:false,ts:Date.now()-9*DAY})")
    pg.evaluate("misStart()")
    assert pg.evaluate("S.mis.checkQ.length") == 1 and pg.evaluate("S.mis.rev") == {"SVA": 3}
    pg.evaluate(ANSWER, True)
    a = evs(pg, "answer")[-1]
    assert a["review"] is True and a["stage"] == 3
    rd = evs(pg, "review_done")[-1]
    assert rd["key"] == "rev:SVA:3:2" and rd["ok"] is True
    assert pg.evaluate("S.mastery.SVA.stage") == 3 and pg.evaluate("!!S.mastery.SVA.mastered")
    assert toasts(pg) == []


# ---------------- §4.5 màn xong nhiệm vụ + nhiệm vụ bị từ chối ----------------
def test_man_xong_nhiem_vu_va_bi_tu_choi(pg):
    setup(pg, kps=["BE", "DO"], spec={"max_items": 4})
    set_goals(pg, mission="todo", mission_days=2)
    pg.evaluate("misStart()")
    pg.evaluate(ANSWER, False)
    pg.evaluate(ANSWER, True)
    pg.evaluate("misToB()")
    pg.evaluate(RUN_B, {"ok": [1, 0, 1, 1]})
    t = pg.inner_text("#app")
    n = pg.evaluate("S.mis.n")
    assert n == 10 and f"Hôm nay em làm {n} câu mới," in t
    k = pg.evaluate("Object.keys(S.mis.last).filter(x=>S.mis.last[x]).length")
    assert f"{k} phần tiến bộ." in t
    assert "Tuần này: 3/4 ngày." in t, "2 ngày đã có + hôm nay (đang chờ server)"
    assert "Chị đang ghi sao nhiệm vụ" in t and "Làm bộ đề gợi ý (+3 ⭐)" in t
    assert "Viết ra giấy" in t
    # server từ chối (điều kiện 2.2: hint 'rush') → không có "+3", nói rõ thiếu gì, mở lại nhiệm vụ
    key = pg.evaluate("'mission:'+vnDay()")
    pg.evaluate("(k)=>claimFail({kind:'mission',key:k,why:'Xong nhiệm vụ hôm nay'},{code:'no_evidence',http:400,hint:'rush'})", key)
    s = pg.inner_text("#misStar")
    assert "Chưa có sao nhiệm vụ: nhiều câu em làm vội quá (từ 20% số câu trở lên)" in s and "+3" not in s
    assert pg.evaluate("!(S.misDone||{})['%s']" % AID) and not pg.evaluate("S.starLog.some(e=>e.key.startsWith('mission:'))")
    pg.click("#misStar button:has-text('Làm tiếp nhiệm vụ')")
    assert pg.locator("#chk").count() == 1, "làm tiếp phần luyện"
    pg.evaluate("home()")
    assert "Làm tiếp" in pg.inner_text("#misCard") and "làm vội quá" in pg.inner_text("#misCard")
    # làm thêm rồi xong lại → xin sao lần nữa; server cho → "+3 ⭐"
    pg.evaluate("misStart()")
    pg.evaluate(RUN_B, {})
    assert len(pg.evaluate("SYNC.q.filter(x=>x.type==='claim'&&x.kind==='mission')")) == 2
    pg.evaluate("(k)=>claimResult({delta:3,requested:3,kind:'mission',reason:'Xong nhiệm vụ hôm nay',week_bonus:0},{kind:'mission',key:k})", key)
    assert "+3 ⭐ Xong nhiệm vụ hôm nay." in pg.inner_text("#misStar")


# ---------------- §2.6 tỉ giá ----------------
def test_ti_gia_theo_server(pg):
    setup(pg, nomission=True)
    assert pg.evaluate("STAR_VND") == 2000 and pg.evaluate("starsFor(85000)") == 43
    pg.evaluate("SYNC.srv.settings.star_vnd=4000;applySrv()")
    assert pg.evaluate("STAR_VND") == 4000 and pg.evaluate("starsFor(85000)") == 22
    pg.evaluate("addGiftForm()")
    assert "1 sao = 4.000đ" in pg.inner_text(".sheet")
    pg.evaluate("document.querySelectorAll('.sheet').forEach(x=>x.remove())")
