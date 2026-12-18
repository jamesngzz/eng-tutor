"""e2e bài về nhà bắt buộc (w52, migration 193) trên Supabase local + build/local:
chị nạp bài bằng anh_hw_set (định dạng hw_*.json) → em mới đăng nhập: thẻ "Bài về nhà bắt buộc · hạn …" đứng đầu cột trái,
tiến độ 0/2; bấm Làm block items: câu đầu làm vội → nhắc "Em làm chậm lại / viết đủ câu nhé", câu quay lại cuối phần;
làm kỹ → server tính (anh__hw_progress 2/2, RUSH 1), thẻ hiện ✓. Dọn: các dòng homework của em E2E."""
import datetime as dt
import time

import pytest

from test_online import chi, site, browser, page, answer, login, onboard, synced, slow_clock  # noqa: F401 (fixture)
from test_chi import db, q  # noqa: F401 (fixture)


def poll(pg, js, timeout=20.0):
    end = time.time() + timeout
    while time.time() < end:
        v = pg.evaluate(js)
        if v:
            return v
        time.sleep(0.2)
    raise AssertionError("hết giờ chờ: " + js)


def answer_now(pg, wait_ms):
    """trả lời câu đang hiện; wait_ms = thời gian làm giả lập (đồng hồ trang chạy nhanh)."""
    it = pg.evaluate("(()=>{const x=HW.run.q[HW.run.pos];return x.kp?v4Item(x.id,x.kp):BYID[x.id];})()")
    pg.click("#hwQ .q")            # thao tác đầu tiên: bắt đầu đo thời gian làm thật
    if wait_ms:
        pg.evaluate(f"__skip({wait_ms})")
    answer(pg, it, True)
    pg.click("#chk")
    return it


def test_hw_the_tren_cung_va_cau_voi_quay_lai(page, site, chi, db):
    if not q(db, "select to_regclass('public.homework')")[0][0]:
        pytest.skip("migration 193 chưa chạy ở local")
    code, pw = chi.new_student()
    try:
        pg = page()
        login(pg, site, code, pw)
        onboard(pg)
        slow_clock(pg)
        ids = pg.evaluate("""(()=>{const m=ITEMS.find(i=>i.t==='mcq'&&!i.pas),t=ITEMS.find(i=>i.t==='txt'&&!i.pas&&i.ans[0].length<20);return[m.id,t.id];})()""")
        kp = pg.evaluate("Object.keys(KPS).find(k=>skPool(k).length>5)")
        now = dt.datetime.now(dt.timezone.utc)
        day = (now + dt.timedelta(hours=7)).strftime("%Y-%m-%d")
        r = chi.rpc("anh_hw_set", p_json={
            "hw_id": "hw-e2e", "title": "Bài thử e2e", "open": (now - dt.timedelta(hours=1)).isoformat(),
            "due": (now + dt.timedelta(days=1)).isoformat(), "bonus_stars": 3,
            "students": {code: [
                {"day": day, "kind": "items", "label": "Câu thử: 2 câu", "est_min": 2, "ids": ids},
                {"day": day, "kind": "kp", "label": "Mục thử: 1 câu", "est_min": 1, "kp": kp, "n": 1}]}})
        assert r["ok"] and r["students"] == 1, r

        pg.evaluate("HW.at=0;home()")
        poll(pg, "!!document.getElementById('hwCard')")
        # thẻ đứng đầu cột trái, không có nút ẩn
        assert pg.evaluate("document.getElementById('homeMain').firstElementChild.id") == "hwCard"
        card = pg.inner_text("#hwCard")
        assert "Bài về nhà bắt buộc · hạn" in card and "Còn " in card and "0/2" in card and "0/1" in card, card
        assert pg.locator("#hwCard button:has-text('Ẩn'), #hwCard .close").count() == 0

        pg.click("#hwGo0")
        pg.wait_for_selector("#hwQ")
        first = answer_now(pg, 0)                      # làm vội
        pg.wait_for_selector("#hwRush")
        assert "Em làm chậm lại / viết đủ câu nhé" in pg.inner_text("#hwRush")
        assert pg.evaluate("HW.run.q.length") == 3, "câu vội quay lại cuối phần"
        pg.click("#nxt")
        answer_now(pg, 8000)                           # câu thứ hai, làm kỹ
        assert pg.locator("#hwRush").count() == 0
        pg.click("#nxt")
        again = answer_now(pg, 8000)                   # câu vội quay lại, lần này kỹ
        assert again["id"] == first["id"]
        assert pg.locator("#hwRush").count() == 0
        pg.click("#nxt")
        pg.wait_for_selector("#hwDoneScr")
        synced(pg)

        p = q(db, "select anh__hw_progress(%s, 'hw-e2e')", code)[0][0]
        b0 = p["blocks"][0]
        assert (b0["done"], b0["total"], b0["rush"], b0["complete"]) == (2, 2, 1, True), b0
        ev = q(db, "select payload from events where student_code=%s and kind='answer' and payload->>'mode'='hw' order by id", code)
        assert [e[0]["rush"] for e in ev] == [True, False, False] and all(e[0]["hw_id"] == "hw-e2e" and e[0]["hw_block"] == 0 for e in ev)

        pg.evaluate("home()")
        pg.evaluate("hwLoad(true)")
        poll(pg, "document.getElementById('hwRow0')&&document.getElementById('hwRow0').innerText.includes('2/2')")
        assert "✓" in pg.inner_text("#hwRow0") and pg.locator("#hwGo0").count() == 0
        assert pg.locator("#hwGo1").count() == 1, "block chưa xong còn nút Làm"
    finally:
        q(db, "delete from homework_holds where student_code = %s", code)
        q(db, "delete from homework where student = %s", code)


def test_chi_bang_bai_ve_nha_copy_tin_nhac_nap_file(page, site, chi, db):
    if not q(db, "select to_regclass('public.homework')")[0][0]:
        pytest.skip("migration 193 chưa chạy ở local")
    from test_chi import chi_login
    import json
    code, _ = chi.new_student()
    now = dt.datetime.now(dt.timezone.utc)
    hw = {"hw_id": "hw-e2e-chi", "title": "Bài thử trang chị", "open": (now - dt.timedelta(hours=1)).isoformat(),
          "due": "2026-12-20T15:00:00+07:00" if now < dt.datetime(2026, 12, 20, 8, tzinfo=dt.timezone.utc) else (now + dt.timedelta(days=1)).isoformat(),
          "bonus_stars": 10, "students": {code: [
              {"day": "2026-12-19", "kind": "dang", "label": "Viết câu từ gợi ý: 10 câu", "est_min": 13, "dang": "W_CUE", "n": 10},
              {"day": "2026-12-19", "kind": "dang", "label": "Đọc hiểu: 5 câu", "est_min": 6, "dang": "R_COMP", "n": 5}]}}
    try:
        chi.rpc("anh_hw_set", p_json=hw)
        pg = page()
        pg.set_viewport_size({"width": 1440, "height": 900})
        chi_login(pg, site.replace("index.html", "chi.html"))
        pg.wait_for_selector(f'#sHw tr[data-hw-em="{code}"]')
        row = pg.inner_text(f'#sHw tr[data-hw-em="{code}"]')
        assert "0%" in row and "Viết câu từ gợi ý (0/10)" in row and "Đọc hiểu (0/5)" in row, row
        pg.click(f'#sHw tr[data-hw-em="{code}"] button:has-text("Copy tin nhắc")')
        pg.wait_for_selector('[data-msg="hw"]')
        pg.wait_for_selector("#hwCopyText")
        txt = pg.input_value("#hwCopyText")
        assert txt.startswith(code + ": Em còn 2 phần: Viết câu từ gợi ý (0/10), Đọc hiểu (0/5). Hạn "), txt
        if now < dt.datetime(2026, 12, 20, 8, tzinfo=dt.timezone.utc):
            assert txt.endswith("Hạn 15:00 Chủ nhật 20/12."), txt
        # nạp bài bằng ô dán
        hw2 = dict(hw, hw_id="hw-e2e-chi2", title="Bài nạp từ trang chị")
        pg.click("#hwLoadBox summary")
        pg.fill("#hwText", json.dumps(hw2, ensure_ascii=False))
        pg.click("button:has-text('Nạp bài về nhà')")
        pg.wait_for_selector('[data-msg="hw"]:has-text("Đã nạp bài hw-e2e-chi2: 1 em, 2 phần")')
        assert q(db, "select count(*) from homework where student = %s", code)[0][0] == 2
        pg.fill("#hwText", '{"hw_id":"x"}')
        pg.click("button:has-text('Nạp bài về nhà')")
        pg.wait_for_selector('[data-msg="hw"]:has-text("chưa đúng mẫu")')
    finally:
        q(db, "delete from homework where student = %s", code)
