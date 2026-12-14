"""e2e trang chị · bản 3 (T027_v3 §5): tab "⭐ Sao & mục tiêu" — luật sao, trần/tỉ giá/mốc, thi thử, mục tiêu, sao trong tuần.
Cần Supabase local + migration 184. Mọi số luật/cài đặt bị test đổi đều được trả lại, mọi dòng test tạo ra đều bị xoá."""
import datetime, json, time, uuid
import pytest

from test_online import API, KEY, rest, chi, site, browser, page  # noqa: F401 (fixture)
from test_chi import chi_url, chi_login, db, q, until, vn_today  # noqa: F401 (fixture)


@pytest.fixture(autouse=True)
def need_184(db):
    if not q(db, "select 1 from information_schema.views where table_name='v_anh_star_week'"):
        pytest.skip("chưa chạy migration 184 (luật sao bản 3)")


def open_sao(pg, chi_url):
    pg.set_viewport_size({"width": 1440, "height": 900})
    chi_login(pg, chi_url)
    pg.wait_for_selector(".grid2 .stu")
    pg.click("button:has-text('Sao & mục tiêu')")
    pg.wait_for_selector("#sRules tr[data-rule]")
    pg.wait_for_selector("#sWeek")


def since(db):
    return q(db, "select now()")[0][0]


def test_overview_class_goal_replaces_300(page, chi_url, chi):
    pg = page()
    pg.set_viewport_size({"width": 1440, "height": 900})
    chi_login(pg, chi_url)
    pg.wait_for_selector("#classGoal")
    assert pg.locator("text=Mục tiêu lớp: đi ăn lẩu").count() == 1
    assert pg.locator("text=Sao cả lớp kiếm trong tháng").count() == 0, "mục tiêu 300★ cũ phải bỏ"
    rows = {r["student_code"]: r for r in chi.get("v_anh_goals_chi?select=*") if r.get("student_code")}
    for c in ("A6-01", "A6-02", "A6-03", "A6-04"):
        t = pg.inner_text(f'#classGoal [data-gl="{c}"]')
        assert t.startswith(f"{c} {rows[c]['l2_count'] or 0}/"), t


def test_rules_edit_and_history(page, chi_url, chi, db):
    old = q(db, "select amount from reward_rules where app='anh6-hk1' and kind='clc'")[0][0]
    t0 = since(db)
    try:
        pg = page()
        open_sao(pg, chi_url)
        for k in ("mission", "mission_week", "exam_set_rec", "exam_set_free", "review", "paper_home", "paper_mock", "lapse"):
            assert pg.locator(f'#sRules tr[data-rule="{k}"]').count() == 1, k
        assert pg.input_value("#rule-clc") == str(old)
        # bản 4: luật cũ chỉ đọc, gắn "không dùng từ bản 4"
        for k in ("mission", "mission_week", "review", "lapse", "exam_set", "exam_set_bonus", "kp_mastered", "paper_home"):
            if pg.locator(f'#sRules tr[data-rule="{k}"]').count():
                assert pg.locator(f'#sRules tr[data-rule="{k}"][data-legacy] :text("không dùng từ bản 4")').count() == 1, k
                assert pg.locator(f"#rule-{k}").count() == 0, k
        # sai định dạng → báo, không gọi server
        pg.fill("#rule-clc", "1.5")
        pg.click('#sRules tr[data-rule="clc"] button:has-text("Lưu")')
        pg.wait_for_selector('[data-msg="rules"]:has-text("số nguyên")')
        pg.fill("#rule-clc", str(old + 1))
        pg.click('#sRules tr[data-rule="clc"] button:has-text("Lưu")')
        pg.wait_for_selector(f'[data-msg="rules"]:has-text("{old} → {old + 1} ★")')
        assert q(db, "select amount from reward_rules where app='anh6-hk1' and kind='clc'") == [(old + 1,)]
        pg.wait_for_selector("#sEdits tr:has-text('Bộ CLC')")
        assert pg.input_value("#rule-clc") == str(old + 1)
        assert q(db, "select count(*) from rules_edits where at >= %s", t0)[0][0] >= 1
        # trả lại qua giao diện
        pg.fill("#rule-clc", str(old))
        pg.click('#sRules tr[data-rule="clc"] button:has-text("Lưu")')
        pg.wait_for_selector(f'[data-msg="rules"]:has-text("{old + 1} → {old} ★")')
    finally:
        q(db, "update reward_rules set amount=%s where app='anh6-hk1' and kind='clc'", old)
        q(db, "delete from rules_edits where at >= %s", t0)


def test_settings_edit(page, chi_url, db):
    get = lambda k: q(db, "select value from app_settings where app='anh6-hk1' and key=%s", k)[0][0]
    old = {k: get(k) for k in ("daily_cap", "exam_weights", "class_goal", "week_goals")}
    t0 = since(db)
    sk = sorted(old["exam_weights"])[0]
    try:
        pg = page()
        open_sao(pg, chi_url)
        pg.fill("#sv-daily_cap-v", str(int(old["daily_cap"]) + 1))
        pg.click('[data-set="daily_cap"] button:has-text("Lưu")')
        pg.wait_for_selector('[data-msg="set"]:has-text("Trần sao luyện")')
        assert get("daily_cap") == int(old["daily_cap"]) + 1
        # trọng số một dạng (bảng theo dạng)
        assert pg.locator("#sSet tr[data-w]").count() == len(old["exam_weights"])
        pg.fill(f"#sv-exam_weights-{sk}", "7")
        pg.click('[data-set="exam_weights"] button:has-text("Lưu trọng số")')
        pg.wait_for_selector('[data-msg="set"]:has-text("Trọng số dạng")')
        w = get("exam_weights")
        assert w[sk] == 7 and {k: v for k, v in w.items() if k != sk} == {k: v for k, v in old["exam_weights"].items() if k != sk}
        # mục tiêu lớp: số + hạn (ô ngày); ô trống → báo lỗi
        pg.fill("#sv-class_goal-class_l3", "")
        pg.click('[data-set="class_goal"] button:has-text("Lưu")')
        pg.wait_for_selector('[data-msg="set"]:has-text("số không âm")')
        pg.fill("#sv-class_goal-class_l3", str(int(old["class_goal"]["class_l3"]) + 1))
        pg.click('[data-set="class_goal"] button:has-text("Lưu")')
        pg.wait_for_selector('[data-msg="set"]:has-text("Mục tiêu lớp: đi")')
        cg = get("class_goal")
        assert cg["class_l3"] == int(old["class_goal"]["class_l3"]) + 1 and cg["deadline"] == old["class_goal"]["deadline"], cg
        # mốc tuần
        k0 = sorted(old["week_goals"])[0]
        pg.fill(f"#sv-week_goals-{k0}", str(int(old["week_goals"][k0]) + 1))
        pg.click('[data-set="week_goals"] button:has-text("Lưu")')
        pg.wait_for_selector('[data-msg="set"]:has-text("Mục tiêu tuần của")')
        assert get("week_goals")[k0] == int(old["week_goals"][k0]) + 1
        n = q(db, "select count(*) from rules_edits where at >= %s", t0)[0][0]
        assert n >= 4, n
        assert pg.locator("#sEdits tr").count() >= 5
    finally:
        for k, v in old.items():
            q(db, "update app_settings set value=%s::jsonb where app='anh6-hk1' and key=%s", json.dumps(v), k)
        q(db, "delete from rules_edits where at >= %s", t0)


SES = "anh6-v3-mock-ct"


def test_mock_button(page, chi_url, chi, db):
    q(db, "insert into class_sessions (id, app, held_on, starts_at, title) values (%s,'anh6-hk1','2027-01-03','2027-01-03T08:00:00+07','Thi thử (test)') on conflict do nothing", SES)
    amount = q(db, "select amount from reward_rules where app='anh6-hk1' and kind='paper_mock'")[0][0]
    t0 = since(db)
    try:
        pg = page()
        open_sao(pg, chi_url)
        until(lambda: pg.input_value("#mockSes") == SES, what="buổi mới nhất được chọn")
        pg.click('#sMock button[data-mock="A6-04"]')
        pg.wait_for_selector(f'[data-msg="mock"]:has-text("+{amount} ★")')
        pg.wait_for_selector(f'#sMock span[data-mock="A6-04"]:has-text("+{amount} ★")')
        assert pg.locator('#sMock button[data-mock="A6-03"]').count() == 1
        assert chi.ledger("A6-04").get("mock:" + SES) == amount
        assert chi.rpc("anh_grant_mock", p_code="A6-04", p_session=SES) == 0, "bấm lần hai không cộng"
        assert q(db, "select count(*) from star_ledger where student_code='A6-04' and reason_key=%s", "mock:" + SES) == [(1,)]
    finally:
        q(db, "delete from star_ledger where reason_key=%s", "mock:" + SES)
        q(db, "delete from events where ts >= %s and payload::text like %s", t0, f"%{SES}%")
        q(db, "delete from class_sessions where id=%s", SES)


def test_goals_and_week_matrix(page, chi_url, chi, db):
    # một tuần xa trong quá khứ, chỉ có dòng test: A6-04 có 3 sao bộ đề + 1 sao nhiệm vụ → bộ đề 75% sao web (cờ đỏ)
    wk = datetime.date(2026, 10, 5)  # thứ 2
    ids = []
    rows = [("exam_set_free", 1, 0), ("exam_set_free", 1, 0), ("exam_set_rec", 1, 1), ("mission", 1, 1)]
    def key(k, off):  # đúng định dạng khoá thật (view mục tiêu đọc ngày trong khoá nhiệm vụ)
        return f"mission:{wk + datetime.timedelta(days=off)}" if k == "mission" else f"set:{int(time.time() * 1000) * 1000 + uuid.uuid4().int % 1000}"
    try:
        for i, (k, d, off) in enumerate(rows):
            ids.append(q(db, "insert into star_ledger (student_code, delta, kind, reason, reason_key, created_by, created_at) values "
                             "('A6-04', %s, %s, 'test v3 chi', %s, 'system', %s) returning id::text",
                         d, k, key(k, off), f"{wk + datetime.timedelta(days=off)}T10:00:00+07")[0][0])
        pg = page()
        open_sao(pg, chi_url)
        # mục tiêu tuần: 4 em, số khớp view
        G = {r["student_code"]: r for r in chi.get("v_anh_goals_chi?select=*") if r.get("student_code")}
        pg.wait_for_selector("#goalWeek")
        assert pg.locator("#goalWeek tr[data-goal]").evaluate_all("e=>e.map(x=>x.dataset.goal)") == ["A6-01", "A6-02", "A6-03", "A6-04"]
        r1 = G["A6-01"]
        assert pg.inner_text('#goalWeek tr[data-goal="A6-01"] td:nth-child(2)').startswith(f"{r1['mission_days']} / {r1['mission_target']}")
        # lùi về tuần test
        this_mon = vn_today() - datetime.timedelta(days=vn_today().weekday())
        back = (this_mon - wk).days // 7
        for _ in range(back):
            pg.click("#sWeek button:has-text('Tuần trước')")
            pg.wait_for_selector('#sWeek .sec-sub b:has-text("Tuần")')
        until(lambda: f"{wk.day:02d}/{wk.month:02d}" in pg.inner_text("#sWeek .sec-sub b"), what="đến tuần test")
        pg.wait_for_selector('#sWeek tr[data-sw="A6-04"]')
        assert pg.inner_text('#sWeek tr[data-sw="A6-04"] td[data-k="exam_set_free"]').startswith("+2")
        assert pg.get_attribute('#sWeek tr[data-sw="A6-04"] td[data-share]', "data-share") == "75"
        assert pg.locator('#sWeek tr[data-sw="A6-04"] [data-flag="exam"]').count() == 1
        pg.click("#sWeek button:has-text('Về tuần này')")
        until(lambda: "tuần này" in pg.inner_text("#sWeek .sec-sub b"), what="về tuần này")
    finally:
        q(db, "delete from star_ledger where id = any(%s::uuid[]) or reason = 'test v3 chi'", ids)


def test_other_tabs_still_work(page, chi_url):
    pg = page()
    pg.set_viewport_size({"width": 1440, "height": 900})
    chi_login(pg, chi_url)
    pg.wait_for_selector(".grid2 .stu")
    pg.click("button:has-text('Sao & mục tiêu')"); pg.wait_for_selector("#sRules")
    pg.click("button:has-text('Vòng học tuần')"); pg.wait_for_selector("#sDaily")
    pg.click("button:has-text('Theo dõi lớp')"); pg.wait_for_selector("#classGoal")
    pg.goto(chi_url + "#tab=sao"); pg.reload(); pg.wait_for_selector("#sGoals")
