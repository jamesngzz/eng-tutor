"""e2e nhiệm vụ hôm nay (T-027 §3, §6.3 + bản 3 §2.2, §2.4) trên Supabase local + build/local/index.html, em thử A6-99
và một em E2E mới (câu ôn trong phần câu kiểm).
Fixture: một bài giao web (assignments, status active, hôm nay) tạo bằng SQL, xoá sau test cùng mọi dòng test này sinh ra
(event theo phiên của trang, dòng sao mission:<ngày>, snapshot nếu trước đó chưa có). Không đụng dữ liệu khác.
Chờ bằng vòng lặp Python (không dùng wait_for_function)."""
import datetime, json, time, uuid
import pytest
from zoneinfo import ZoneInfo

from test_online import site, browser, page, db, chi, slow_clock, login, onboard, diag, master, rules, vn_day  # noqa: F401  (fixture dùng chung)

CODE, PW = "A6-99", "hs-a6-99"
KPS = ["BE", "DO", "PODD"]


def poll(pg, js, timeout=20.0, step=0.2):
    end = time.time() + timeout
    while time.time() < end:
        v = pg.evaluate(js)
        if v:
            return v
        time.sleep(step)
    raise AssertionError("hết giờ chờ: " + js)


def sync_now(pg):
    pg.evaluate("SYNC.backoff=0;flush()")
    poll(pg, "SYNC.q.length===0&&!SYNC.busy")


def answer_ui(pg, it, ok=True):
    # bản 3: server coi câu < ngưỡng vội là làm vội (≥ 20% thì không có sao nhiệm vụ) → giả lập em nghĩ 9 giây mỗi câu
    slow_clock(pg); pg.evaluate("__skip(9000)")
    if it["t"] == "mcq":
        v = it["ans"] if ok else next(x for x in it["opts"] if x != it["ans"])
        pg.locator(".opt").filter(has_text=v.replace("[", "").replace("]", "")).first.click()
    else:
        pg.fill("#ti", it["ans"][0] if ok else "zzz")
    pg.click("#chk")


def run_mission(pg, check_ok):
    """Làm trọn nhiệm vụ qua giao diện. Trả danh sách câu đã làm (id, t, mode)."""
    done = []
    k = 0
    while pg.locator("#misCheck").count():
        it = pg.evaluate("BYID[S.mis.checkQ[S.mis.ci]]")
        done.append((it["id"], it["t"], "web_check", it["s"]))
        answer_ui(pg, it, check_ok[k % len(check_ok)]); k += 1
    if pg.locator("text=Sang phần luyện").count():
        pg.click("text=Sang phần luyện")
    elif pg.locator("text=Xong nhiệm vụ →").count():
        pg.click("text=Xong nhiệm vụ →")
    n = 0
    while pg.locator("#chk").count() and n < 40:
        it = pg.evaluate("PR.it")
        done.append((it["id"], it["t"], "kp", it["s"]))
        ok = n % 3 != 2
        answer_ui(pg, it, ok)
        if not ok and pg.locator("#chk").count():   # sai: gợi ý, làm lại → em bấm "Em không hiểu" → lời giải
            pg.click("#act >> text=Em không hiểu")
            if pg.locator(".codes button").count():   # gộp 14/12: bước "Em sai vì sao?" đã bỏ (10/12), còn thì bấm
                pg.locator(".codes button").first.click()
        pg.click("#nxt"); n += 1
    assert "Xong nhiệm vụ hôm nay" in pg.inner_text("#app")
    return done


def min_items(pg):
    return pg.evaluate("misMin().items")


@pytest.fixture
def fixture_a699():
    try:
        db("select 1")
    except Exception:
        pytest.skip("Supabase local chưa chạy")
    day = datetime.datetime.now(ZoneInfo("Asia/Ho_Chi_Minh")).date().isoformat()
    key = "mission:" + day
    if db("select 1 from star_ledger where student_code=%s and reason_key=%s", CODE, key):
        pytest.skip("A6-99 đã có sao nhiệm vụ hôm nay (dữ liệu của người khác) — không đụng vào")
    had_snap = bool(db("select 1 from snapshots where student_code=%s", CODE))
    aid = str(uuid.uuid4())
    spec = {"minutes": 10, "max_items": 6, "input": "typed", "new_only": True,
            "finish_prompt": "Viết 3 câu về nhà em: 1 câu be, 1 câu do/does, 1 câu có trạng từ tần suất."}
    db("insert into assignments (id, app, student_code, channel, kps, spec, start_on, end_on, status) "
       "values (%s,'anh6-hk1',%s,'web',%s,%s::jsonb,%s,%s,'active')", aid, CODE, KPS, json.dumps(spec), day, day)
    had_rec = bool(db("select 1 from events where student_code=%s and cid=%s", CODE, "rec:" + day))
    t0 = db("select now()")[0][0]
    state = {"aid": aid, "day": day, "key": key, "sids": set()}
    yield state
    if not had_rec:
        db("delete from events where student_code=%s and cid=%s", CODE, "rec:" + day)
    # bản 3: câu ôn trong phần câu kiểm (rev:/lapse:), thạo trong phần luyện (mas:, 0 sao) và sao đủ tuần (week:) do test này sinh ra
    db("delete from star_ledger where student_code=%s and created_at >= %s and (reason_key like 'rev:%%' or reason_key like 'lapse:%%' or reason_key like 'week:%%' or reason_key like 'mas:%%')", CODE, t0)
    db("delete from events where student_code=%s and cid like 'wg:%%' and received_at >= %s", CODE, t0)
    db("delete from events where student_code=%s and sid='legacy' and received_at >= %s", CODE, t0)   # phòng khi máy test "chuyển bài cũ lên"
    sids = list(state["sids"])
    if sids:
        db("delete from events where student_code=%s and sid = any(%s)", CODE, sids)
    db("delete from events where student_code=%s and (payload->>'assignment_id'=%s or payload->>'mission_id'=%s)", CODE, aid, aid)
    db("delete from star_ledger where student_code=%s and reason_key=%s and evidence_cid=%s", CODE, key, "ev:" + key)
    if not had_snap:
        db("delete from snapshots where student_code=%s", CODE)
    db("delete from assignments where id=%s", aid)


def login99(pg, site):
    pg.goto(site)
    pg.fill("#lc", "99"); pg.fill("#lp", PW); pg.click("#lbtn")
    poll(pg, "typeof SYNC!=='undefined'&&SYNC.ready")
    if pg.locator("#rulesScr").count():   # bản 3: màn luật mới (một lần)
        pg.evaluate("v3RulesAck()")
    if pg.locator("text=Em hiểu rồi").count() or pg.locator("button:has-text('Tiếp')").count():
        pg.click("button:has-text('Tiếp')"); pg.click("button:has-text('Tiếp')"); pg.click("text=Em hiểu rồi")


def test_a699_nhiem_vu_sao_mot_lan_va_khoa_menu(page, site, fixture_a699):
    fx = fixture_a699
    pg = page()
    login99(pg, site)
    fx["sids"].add(pg.evaluate("SYNC.sid"))
    poll(pg, "!!document.getElementById('misCard')")
    card = pg.inner_text("#misCard")
    assert "Nhiệm vụ hôm nay" in card and "Dùng be hay do" in card and "10 phút" in card
    rules = pg.evaluate("SYNC.srv.rules")
    star = rules["mission"]

    assert f"Xong được {star} sao" in card
    # trước khi xong: luyện tự do bị khoá; bộ đề hỏi trước (bản 3), menu dạng đề mở
    pg.evaluate("startPrac('exam')")
    assert "Em làm nhiệm vụ hôm nay trước nhé" in pg.inner_text("#app")
    pg.evaluate("examMenu()")
    assert "Luyện theo dạng đề" in pg.inner_text("#app")
    pg.evaluate("startSet('VOC')")
    assert "Bộ này chưa có sao vì em chưa xong nhiệm vụ hôm nay" in pg.inner_text(".sheet")
    pg.evaluate("document.querySelectorAll('.sheet').forEach(x=>x.remove())")
    pg.evaluate("home()")
    poll(pg, "!!document.getElementById('misCard')")

    pg.click("#misCard button:has-text('Bắt đầu')")
    nchk = pg.evaluate("S.mis.checkQ.length")   # 3 mục được giao + câu ôn đến hạn của A6-99 (nếu có)
    done = run_mission(pg, [False, True, True])
    t = pg.inner_text("#app")
    assert "Chụp gửi chị qua Zalo trước 21:00" in t and "Viết 3 câu về nhà em" in t
    assert "câu mới," in t and "phần tiến bộ." in t and "Làm bộ đề gợi ý (+" in t
    ids = [d[0] for d in done]
    npr = len(ids) - nchk
    assert len(ids) == len(set(ids)), "không lặp câu"
    assert npr == min_items(pg), "max_items = 6 < mức tối thiểu của server → làm đủ min_items câu luyện rồi mới dừng"
    assert all(d[1] == "txt" for d in done if d[3] != "PODD"), "toàn câu tự gõ (trừ ngữ âm)"
    sync_now(pg)
    poll(pg, "document.getElementById('misStar').innerText.includes('Xong nhiệm vụ hôm nay')")
    assert f"+{star} ⭐" in pg.inner_text("#misStar")
    poll(pg, "/Tuần này: \\d+\\/\\d+ ngày\\./.test(document.getElementById('misWeek').innerText)")

    led = {r[0]: r[1] for r in db("select reason_key, delta from star_ledger where student_code=%s and created_at > now() - interval '10 minutes'", CODE)}
    assert led.get(fx["key"]) == star, led
    assert [k for k in led if k != fx["key"] and not k.startswith(("rev:", "lapse:", "week:", "mas:"))] == [], f"chỉ có sao nhiệm vụ (+ ôn, thạo 0 sao): {led}"
    assert all(led[k] == 0 for k in led if k.startswith("mas:")), led
    ev = db("select kind, payload from events where student_code=%s and payload->>'mission_id'=%s and kind='answer'", CODE, fx["aid"])
    assert len(ev) == len(ids)
    modes = sorted(p["mode"] for _, p in ev)
    assert modes.count("web_check") == nchk
    assert all(p["seen_before"] is False for _, p in ev), "chỉ câu chưa gặp"
    chk = [p for _, p in ev if p["mode"] == "web_check"]
    assert all(p["hints"] == 0 and p["sol"] is False for p in chk)
    fin = db("select cid, payload from events where student_code=%s and kind='mission_finish'", CODE)
    assert len(fin) == 1 and fin[0][0] == "ev:" + fx["key"] and fin[0][1]["done"] is True and fin[0][1]["assignment_id"] == fx["aid"]
    assert db("select 1 from events where student_code=%s and kind='mission_start' and payload->>'assignment_id'=%s", CODE, fx["aid"])

    # sau khi xong: menu mở, bộ đề không hỏi nữa, số sao theo luật bản 3
    pg.evaluate("home()")
    poll(pg, "!!document.getElementById('misCard')")
    assert "Đã xong hôm nay" in pg.inner_text("#misCard")
    pg.evaluate("examMenu()")
    t = pg.inner_text("#app")
    assert "Luyện theo dạng đề" in t and f"Bộ em tự chọn: +{rules['exam_set_free']} ⭐" in t and "80%" not in t

    # làm lại cùng ngày: không thêm sao
    pg.evaluate("home()")
    poll(pg, "!!document.getElementById('misCard')")
    pg.click("text=Làm thêm câu mới")
    run_mission(pg, [True])
    assert "không có thêm sao" in pg.inner_text("#app")
    sync_now(pg)
    led2 = db("select reason_key, delta from star_ledger where student_code=%s and reason_key like 'mission:%%'", CODE)
    assert led2 == [(fx["key"], star)], led2

    # tải lại trang: thẻ vẫn "Đã xong hôm nay" (server done_today), số sao đúng
    pg.reload()
    poll(pg, "typeof SYNC!=='undefined'&&SYNC.ready")
    fx["sids"].add(pg.evaluate("SYNC.sid"))
    poll(pg, "!!document.getElementById('misCard')&&document.getElementById('misCard').innerText.includes('Đã xong hôm nay')")
    sync_now(pg)


def test_on_trong_cau_kiem_sai_khong_tru_sao(page, site, chi):
    """Bản 3 §2.4/§7.3: mục thạo đến hạn ôn → câu ôn (tự gõ, chưa gặp) nằm trong phần câu kiểm; sai → +1 (ôn đúng hạn),
    không trừ sao (lapse 0), mục mất thạo và vào phần luyện; nhiệm vụ vẫn được sao khi đủ điều kiện 2.2."""
    code, pw = chi.new_student()
    pg = page()
    login(pg, site, code, pw); onboard(pg)
    diag(pg, wrong={"SVA"})
    master(pg, "SVA")
    sync_now(pg)
    R = rules(pg)
    assert chi.ledger(code) == {"diag": 5, "mas:SVA": R["kp_mastered"]}
    # qua 3 ngày: lùi giờ server của dòng "thạo" và hạn ôn trên máy em
    db("update star_ledger set created_at = created_at - interval '3 days' where student_code = %s and reason_key like 'mas:%%'", code)
    pg.evaluate("S.attempts.forEach(a=>{a.ts-=3*DAY});S.mastery.SVA.mastered-=3*DAY;S.mastery.SVA.due=Date.now()-1000;save()")
    day = vn_day()
    aid = str(uuid.uuid4())
    db("insert into assignments (id, app, student_code, channel, kps, spec, start_on, end_on, status) "
       "values (%s,'anh6-hk1',%s,'web',%s,%s::jsonb,%s,%s,'active')", aid, code, ["BE"],
       json.dumps({"minutes": 10, "max_items": 4, "input": "typed", "new_only": True, "finish_prompt": "Viết 3 câu."}), day, day)
    try:
        pg.evaluate("MIS.at=0;home()")
        poll(pg, "!!document.getElementById('misCard')")
        assert pg.locator("#reviewCard").count() == 0, "không còn thẻ/màn ôn riêng"
        pg.click("#misCard button:has-text('Bắt đầu')")
        q = pg.evaluate("S.mis.checkQ.map(id=>BYID[id].s)")
        assert sorted(q) == ["BE", "SVA"] and pg.evaluate("S.mis.rev") == {"SVA": 2}
        assert pg.evaluate("BYID[S.mis.checkQ[S.mis.checkQ.indexOf(S.mis.checkQ.find(id=>BYID[id].s==='SVA'))]].t") == "txt"
        done = []
        while pg.locator("#misCheck").count():
            it = pg.evaluate("BYID[S.mis.checkQ[S.mis.ci]]")
            answer_ui(pg, it, it["s"] != "SVA")   # câu ôn SVA sai
        t = pg.inner_text("#app")
        assert "Phần này mình luyện lại nhé" in t
        assert "SVA" in pg.evaluate("S.mis.weak")
        pg.click("text=Sang phần luyện")
        n = 0
        while pg.locator("#chk").count() and n < 30:
            it = pg.evaluate("PR.it"); done.append(it["s"])
            answer_ui(pg, it, True); pg.click("#nxt"); n += 1
        assert "Xong nhiệm vụ hôm nay" in pg.inner_text("#app")
        assert "SVA" in done, "mục ôn sai quay lại phần luyện"
        sync_now(pg)
        L = chi.ledger(code)
        assert L["rev:SVA:2"] == R["review"] == 1, L
        assert L.get("lapse:SVA:1", 0) == 0 and all(v >= 0 for v in L.values()), "quên không bị trừ sao"
        assert L["mission:" + day] == R["mission"], L
        a = db("select payload from events where student_code=%s and kind='answer' and payload->>'kp'='SVA' and payload->>'mode'='web_check'", code)
        assert len(a) == 1 and a[0][0]["review"] is True and a[0][0]["stage"] == 2 and a[0][0]["first"] is False
        toasts = pg.evaluate("[...document.querySelectorAll('.toast')].map(x=>x.innerText)")
        assert not any("−" in x for x in toasts), toasts
        st = [r[0] for r in db("select payload from events where student_code=%s and kind='star_toast'", code)]
        assert any(x["kind"] == "review" and x["delta"] == 1 for x in st) and any(x["kind"] == "mission" for x in st), st
    finally:
        db("delete from events where student_code=%s and (payload->>'assignment_id'=%s or payload->>'mission_id'=%s)", code, aid, aid)
        db("delete from assignments where id=%s", aid)
