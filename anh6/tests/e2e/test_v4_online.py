"""e2e bản 4 (V4_CONTRACT.md, T027_v4 §8 điều kiện 1, 2, 6) trên Supabase local (migration 186) + build/local/index.html, em thử A6-99:
không có bài giao vẫn có nhiệm vụ; xong ① ② ③ → +1 mỗi ô, rương +2; làm lại không thêm sao; bộ đề trước rương → sao chờ,
rương mở → sao chờ được cộng; bộ đề sau rương → có sao ngay.
Dọn sau test: mọi event của các phiên trang test, kế hoạch / gợi ý hôm nay (nếu trước đó chưa có), dòng sao test sinh ra, snapshot nếu trước đó chưa có.
Chờ bằng vòng lặp Python (không dùng wait_for_function)."""
import time
import pytest

from test_online import site, browser, page, db, answer, slow_clock, give_up, vn_day  # noqa: F401  (fixture dùng chung)

CODE, PW = "A6-99", "hs-a6-99"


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


@pytest.fixture
def fx99():
    try:
        db("select 1")
    except Exception:
        pytest.skip("Supabase local chưa chạy")
    if not db("select 1 from supabase_migrations.schema_migrations where version='186'"):
        pytest.skip("migration 186 chưa chạy ở local")
    day = vn_day()
    if db("select 1 from star_ledger where student_code=%s and reason_key in (%s,%s,%s,%s)", CODE, "p1:" + day, "p2:" + day, "p3:" + day, "chest:" + day):
        pytest.skip("A6-99 đã có sao nhiệm vụ hôm nay (dữ liệu của người khác): không đụng vào")
    if db("select 1 from assignments where student_code=%s and channel='web' and status='active' and %s::date between start_on and end_on", CODE, day):
        pytest.skip("A6-99 đang có bài giao web hôm nay: test cần trường hợp không có bài giao")
    had = {c: bool(db("select 1 from events where student_code=%s and cid=%s", CODE, c)) for c in ("plan:" + day, "rec:" + day)}
    had_snap = bool(db("select 1 from snapshots where student_code=%s", CODE))
    t0 = db("select now()")[0][0]
    st = {"day": day, "sids": set()}
    yield st
    sids = list(st["sids"])
    if sids:
        db("delete from events where student_code=%s and sid = any(%s)", CODE, sids)
    for c, h in had.items():
        if not h:
            db("delete from events where student_code=%s and cid=%s", CODE, c)
    db("delete from star_ledger where student_code=%s and created_at >= %s and (reason_key ~ '^(p[123]|chest):' or reason_key like 'wk3:%%' "
       "or reason_key like 'wk5:%%' or reason_key like 'set:%%')", CODE, t0)
    if not had_snap:
        db("delete from snapshots where student_code=%s", CODE)
    else:   # trạng thái nhiệm vụ trong ngày (S.v4) do test sinh ra
        db("update snapshots set state = state - 'v4' where student_code=%s", CODE)


def login99(pg, site, st):
    pg.goto(site)
    pg.fill("#lc", "99"); pg.fill("#lp", PW); pg.click("#lbtn")
    poll(pg, "typeof SYNC!=='undefined'&&SYNC.ready")
    st["sids"].add(pg.evaluate("SYNC.sid"))
    if pg.locator("#rulesScr").count():
        pg.evaluate("v3RulesAck()")
    pg.evaluate("delete S.v4;save();home()")   # trạng thái trong ngày của lần chạy trước (server không có dòng sao nào hôm nay)
    poll(pg, "!!document.getElementById('misCard')&&!!misToday()")
    slow_clock(pg)


def run_p1(pg):
    n = 0
    while pg.locator("#misCheck").count() and n < 12:
        it = pg.evaluate("(()=>{const x=S.v4.p1.q[S.v4.p1.i];return v4Item(x.id,x.kp)})()")
        pg.evaluate("__skip(9000)")
        answer(pg, it, n != 1); pg.click("#chk"); n += 1
    assert "Xong ô ①" in pg.inner_text("#app")
    return n


def run_prac(pg, done_text, wrong_every=0, limit=40):
    n = 0
    while pg.locator("#chk").count() and n < limit:
        it = pg.evaluate("PR.it")
        pg.evaluate("__skip(9000)")
        ok = not (wrong_every and n % wrong_every == wrong_every - 1)
        answer(pg, it, ok); pg.click("#chk")
        if not ok and not pg.evaluate("PR.done"):
            give_up(pg)
        pg.click("#nxt"); n += 1
    assert done_text in pg.inner_text("#app"), pg.inner_text("#app")[:300]
    return n


def fresh_skill(pg):
    """dạng đề có ≥ 10 câu em chưa gặp (theo server) để bộ đề đủ 70% câu mới"""
    return pg.evaluate("""EXAM_SK.map(sk=>[sk,pickTiers(sk,'set')[0].filter(i=>!SEEN_SRV.has(i.id)).length]).filter(x=>x[1]>=12).sort((a,b)=>b[1]-a[1])[0][0]""")


def do_set(pg, sk):
    pg.evaluate("SEEN_SRV.forEach(id=>{if(!S.attempts.some(a=>a.id===id))S.attempts.push({id,s:(BYID[id]||{}).s||'?',mode:'prac',scope:'exam',ts:Date.now()-30*DAY,first:true,ms:9000})})")
    pg.evaluate(f"startSet('{sk}')")
    assert pg.locator(".sheet").count() == 0 and pg.evaluate("!!SETST"), "bộ đề luôn làm được"
    while pg.evaluate("!!SETST"):
        pg.evaluate("__skip(9000)")
        answer(pg, pg.evaluate("PR.it"), True); pg.click("#chk")
        if pg.evaluate("!!SETST"):
            pg.evaluate("nextPrac()")
    return pg.inner_text("#app")


def ledger(day=None):
    return {r[0]: (r[1], r[2], r[3]) for r in db("select reason_key, delta, requested, pending from star_ledger where student_code=%s", CODE)}


def test_a699_nhiem_vu_moi_ngay_ruong_sao_cho(page, site, fx99):
    day = fx99["day"]
    pg = page()
    login99(pg, site, fx99)
    d = pg.evaluate("misToday()")
    assert d["day"] == day and d["parts"] == [1, 2, 3] and d["practice"], "không có bài giao vẫn có nhiệm vụ (sinh từ hàng luyện)"
    card = pg.inner_text("#misCard")
    R = pg.evaluate("SYNC.srv.rules")
    assert f"Xong cả 3 ô: mở rương +{R['chest']} ⭐" in card and "Làm ô ① Kiểm và ôn" in card

    # ① Kiểm và ôn
    pg.click("#misGoBtn")
    n1 = run_p1(pg)
    sync_now(pg)
    poll(pg, "document.getElementById('misStar').innerText.includes('+1 ⭐')")
    L = ledger()
    assert L["p1:" + day][0] == R["mis_p1"], L
    chk = db("select payload from events where student_code=%s and kind='answer' and payload->>'mode'='web_check' and payload->>'day'=%s", CODE, day)
    assert len(chk) == n1 and all(p["part"] == 1 and p["mission_id"] == "day:" + day and p["seen_before"] is False and p["item_t"] and p["kps"] for (p,) in chk)

    # bộ đề trước rương → sao chờ
    sk = fresh_skill(pg)
    t = do_set(pg, sk)
    assert "(chờ: xong nhiệm vụ hôm nay để nhận)" in t, t[:300]
    sync_now(pg)
    sets = [(k, v) for k, v in ledger().items() if k.startswith("set:")]
    assert len(sets) == 1 and sets[0][1][0] == 0 and sets[0][1][2] is True and sets[0][1][1] in (R["exam_set_rec"], R["exam_set_free"]), sets
    set1, req1 = sets[0][0], sets[0][1][1]
    pg.evaluate("home()")
    poll(pg, "!!document.getElementById('misPend')")
    assert f"+{req1} ⭐" in pg.inner_text("#misPend")

    # ② Luyện chỗ hổng
    pg.click("#misGoBtn")
    n2 = run_prac(pg, "Xong ô ②", wrong_every=4)
    assert n2 <= 8
    sync_now(pg)
    poll(pg, "document.getElementById('misStar').innerText.includes('+1 ⭐')")
    p2 = db("select payload from events where student_code=%s and kind='answer' and payload->>'part'='2' and payload->>'day'=%s", CODE, day)
    assert len(p2) == n2 and all(p["mode"] == "kp" and p["seen_before"] is False and p["kp"] for (p,) in p2)
    assert len({p["id"] for (p,) in p2}) == n2, "không lặp câu"

    # ③ Từ vựng → rương, sao chờ được cộng
    pg.click("#nxt")
    n3 = run_prac(pg, "Xong ô ③")
    assert n3 == 5 or db("select 1 from events where student_code=%s and kind='mission_pool_empty' and payload->>'kp'='VOCAB'", CODE)
    sync_now(pg)
    poll(pg, "!!document.getElementById('chestFx')", timeout=10)
    L = ledger()
    assert L["p2:" + day][0] == R["mis_p2"] and L["p3:" + day][0] == R["mis_p3"] and L["chest:" + day][0] == R["chest"], L
    assert L[set1][0] == req1 and L[set1][2] is False, "rương mở: sao chờ hôm nay được cộng"
    pg.evaluate("document.getElementById('chestFx')&&document.getElementById('chestFx').remove();home()")
    poll(pg, "document.getElementById('misCard').innerText.includes('Đã mở rương hôm nay')")
    assert pg.locator("#misExtraBtn").count() == 1

    # làm lại cùng ngày: không thêm sao
    before = ledger()
    pg.evaluate("misGo(1)")
    assert "Xong ô ①" in pg.inner_text("#app")
    pg.evaluate("misGo(2)")
    assert "Xong ô ②" in pg.inner_text("#app") and pg.locator("#chk").count() == 0, "không mở thêm câu"
    pg.evaluate("home()")
    pg.click("#misExtraBtn")
    if pg.locator("#chk").count():
        run_prac(pg, "", limit=2)
    sync_now(pg)
    x = db("select payload from events where student_code=%s and kind='extra_start'", CODE)
    assert x, "luyện thêm chỗ hổng có ghi"
    # bộ đề sau rương: có sao ngay, không chờ
    sk2 = fresh_skill(pg)
    t = do_set(pg, sk2)
    assert "chờ" not in t
    sync_now(pg)
    after = ledger()
    new = {k: v for k, v in after.items() if k not in before}
    assert len(new) == 1 and list(new)[0].startswith("set:") and list(new.values())[0][0] > 0 and list(new.values())[0][2] is False, new
    assert {k: v for k, v in after.items() if k in before} == before, "làm lại không thêm sao"

    # tải lại trang: ô vẫn sáng theo server
    pg.reload()
    poll(pg, "typeof SYNC!=='undefined'&&SYNC.ready")
    fx99["sids"].add(pg.evaluate("SYNC.sid"))
    poll(pg, "!!document.getElementById('misCard')&&document.getElementById('misCard').innerText.includes('Đã mở rương hôm nay')")
    assert pg.locator("#misCard .mis-cell.done").count() == 3
    sync_now(pg)
