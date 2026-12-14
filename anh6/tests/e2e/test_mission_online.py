"""e2e nhiệm vụ hôm nay (T-027 §3, §6.3) trên Supabase local + build/local/index.html, em thử A6-99.
Fixture: một bài giao web (assignments, status active, hôm nay) tạo bằng SQL, xoá sau test cùng mọi dòng test này sinh ra
(event theo phiên của trang, dòng sao mission:<ngày>, snapshot nếu trước đó chưa có). Không đụng dữ liệu khác.
Chờ bằng vòng lặp Python (không dùng wait_for_function)."""
import datetime, json, time, uuid
import pytest
from zoneinfo import ZoneInfo

from test_online import site, browser, page, db  # noqa: F401  (fixture dùng chung)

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
    state = {"aid": aid, "day": day, "key": key, "sids": set()}
    yield state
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

    # trước khi xong: menu dạng đề và luyện tự do bị khoá
    pg.evaluate("examMenu()")
    assert "Em làm nhiệm vụ hôm nay trước nhé" in pg.inner_text("#app")
    pg.evaluate("startPrac('exam')")
    assert "Em làm nhiệm vụ hôm nay trước nhé" in pg.inner_text("#app")
    pg.evaluate("home()")
    poll(pg, "!!document.getElementById('misCard')")

    pg.click("#misCard button:has-text('Bắt đầu')")
    done = run_mission(pg, [False, True, True])
    t = pg.inner_text("#app")
    assert "Chụp gửi chị qua Zalo trước 21:00" in t and "Viết 3 câu về nhà em" in t
    ids = [d[0] for d in done]
    assert len(ids) == len(set(ids)) == 6, "không lặp câu; dừng ở max_items = 6 (gồm 3 câu kiểm)"
    assert all(d[1] == "txt" for d in done if d[3] != "PODD"), "toàn câu tự gõ (trừ ngữ âm)"
    sync_now(pg)

    led = {r[0]: r[1] for r in db("select reason_key, delta from star_ledger where student_code=%s and created_at > now() - interval '10 minutes'", CODE)}
    assert led.get(fx["key"]) == star, led
    assert [k for k in led if k != fx["key"]] == [], f"chỉ có sao nhiệm vụ: {led}"
    ev = db("select kind, payload from events where student_code=%s and payload->>'mission_id'=%s and kind='answer'", CODE, fx["aid"])
    assert len(ev) == 6
    modes = sorted(p["mode"] for _, p in ev)
    assert modes.count("web_check") == 3
    assert all(p["seen_before"] is False for _, p in ev), "chỉ câu chưa gặp"
    chk = [p for _, p in ev if p["mode"] == "web_check"]
    assert all(p["hints"] == 0 and p["sol"] is False for p in chk)
    fin = db("select cid, payload from events where student_code=%s and kind='mission_finish'", CODE)
    assert len(fin) == 1 and fin[0][0] == "ev:" + fx["key"] and fin[0][1]["done"] is True and fin[0][1]["assignment_id"] == fx["aid"]
    assert db("select 1 from events where student_code=%s and kind='mission_start' and payload->>'assignment_id'=%s", CODE, fx["aid"])

    # sau khi xong: menu mở, không hứa sao
    pg.evaluate("home()")
    poll(pg, "!!document.getElementById('misCard')")
    assert "Đã xong hôm nay" in pg.inner_text("#misCard")
    pg.evaluate("examMenu()")
    t = pg.inner_text("#app")
    assert "Luyện theo dạng đề" in t
    if pg.evaluate("SYNC.srv.rules.exam_set") == 0:
        assert "không có sao" in t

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
