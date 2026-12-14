"""e2e trang chị · bản 4 (V4_CONTRACT §Trang chị, T027_v4 §6–7): trao/huỷ quà, cộng/trừ sao tay, hàng luyện + cờ "cần chị giảng",
luật sao bản 4, sao chờ, lưới hằng ngày theo sổ sao, chữ cũ đã bỏ.
Hàng luyện: dữ liệu giả qua page.route (không ghi DB) + một test đọc view thật khi đã có migration 186.
Mọi dòng test tạo trong DB đều bị xoá."""
import datetime, json, uuid
import pytest

from test_online import API, KEY, rest, chi, site, browser, page  # noqa: F401 (fixture)
from test_chi import chi_url, chi_login, db, q, until, vn_today, open_vong  # noqa: F401 (fixture)


def has_186(db):
    return bool(q(db, "select 1 from information_schema.views where table_name='v_anh_kp_state_chi'"))


def has_pending_col(db):
    return bool(q(db, "select 1 from information_schema.columns where table_name='star_ledger' and column_name='pending'"))


def overview(pg, chi_url):
    pg.set_viewport_size({"width": 1440, "height": 900})
    chi_login(pg, chi_url)
    pg.wait_for_selector(".grid2 .stu")


@pytest.fixture
def gift(db):
    """Một quà riêng của A6-04 + hai yêu cầu chờ (1 sao mỗi cái); xoá hết khi xong."""
    gid = q(db, "insert into gifts (owner_code, name, stars) values ('A6-04', 'Quà test v4 chi', 1) returning id::text")[0][0]
    rids = [q(db, "insert into redemptions (student_code, gift_id, gift_snapshot, stars) values ('A6-04', %s, %s::jsonb, 1) returning id::text",
              gid, json.dumps({"name": f"Quà test v4 chi {i}", "stars": 1}))[0][0] for i in (1, 2)]
    yield rids
    q(db, "delete from redemptions where gift_id=%s", gid)
    q(db, "delete from gifts where id=%s", gid)


def test_gift_give_on_overview_and_cancel_on_detail(page, chi_url, db, gift):
    r1, r2 = gift
    bal0 = q(db, "select coalesce(sum(delta),0) from star_ledger where student_code='A6-04' and app='anh6-hk1'")[0][0]
    pg = page()
    overview(pg, chi_url)
    pg.wait_for_selector(f'#giftQueue tr[data-red="{r1}"]')
    assert "Quà test v4 chi 1" in pg.inner_text(f'#giftQueue tr[data-red="{r1}"]')
    assert pg.locator(".alert:has-text('A6-04'):has-text('yêu cầu đổi quà đang chờ chị trao')").count() == 1
    pg.click(f'#giftQueue tr[data-red="{r1}"] button:has-text("Trao quà")')
    pg.wait_for_selector('[data-msg="gift"]:has-text("Đã trao")')
    assert q(db, "select status, note from redemptions where id=%s", r1) == [("given", "chị trao quà")]
    pg.wait_for_selector(f'#giftQueue tr[data-red="{r1}"]', state="detached")
    # trang chi tiết: bảng Đổi quà có nút Huỷ cho yêu cầu còn chờ
    pg.click(".stu[data-em='A6-04']")
    pg.wait_for_selector(f'#detRed tr[data-red="{r2}"] button:has-text("Huỷ")')
    assert pg.locator(f'#detRed tr[data-red="{r1}"] button').count() == 0
    assert "Đã trao" in pg.inner_text(f'#detRed tr[data-red="{r1}"]')
    pg.click(f'#detRed tr[data-red="{r2}"] button:has-text("Huỷ")')
    pg.wait_for_selector('[data-msg="det"]:has-text("trả lại 1 ★")')
    assert q(db, "select status from redemptions where id=%s", r2) == [("cancelled",)]
    pg.wait_for_selector(f'#detRed tr[data-red="{r2}"]:has-text("Đã huỷ")')
    # số dư: sổ sao không đổi, chỉ quà trao (1 ★) bị trừ
    assert q(db, "select coalesce(sum(delta),0) from star_ledger where student_code='A6-04' and app='anh6-hk1'")[0][0] == bal0
    # quyết định lần hai → server báo not_pending (không đổi gì)
    with pytest.raises(Exception):
        rest("POST", "/rest/v1/rpc/anh_decide_redemption", {"p_id": r2, "p_status": "given"},
             rest("POST", "/auth/v1/token?grant_type=password", {"email": "chi@test.local", "password": "matkhau-test"})["access_token"])
    assert q(db, "select status from redemptions where id=%s", r2) == [("cancelled",)]


def test_adjust_stars(page, chi_url, db):
    why = "test v4 chỉnh sao " + uuid.uuid4().hex[:6]
    try:
        pg = page()
        overview(pg, chi_url)
        pg.goto(chi_url + "#em=A6-99"); pg.reload()
        pg.wait_for_selector("#adjBox")
        # 0 → báo lỗi, không gọi server
        pg.fill("#adjN", "0"); pg.fill("#adjR", why)
        pg.click("#adjBox button:has-text('Ghi sao')")
        pg.wait_for_selector('[data-msg="adj"]:has-text("khác 0")')
        pg.fill("#adjN", "1001")
        pg.click("#adjBox button:has-text('Ghi sao')")
        pg.wait_for_selector('[data-msg="adj"]:has-text("1000")')
        # thiếu lý do
        pg.fill("#adjN", "-3"); pg.fill("#adjR", "  ")
        pg.click("#adjBox button:has-text('Ghi sao')")
        pg.wait_for_selector('[data-msg="adj"]:has-text("lý do")')
        assert q(db, "select count(*) from star_ledger where reason=%s", why) == [(0,)]
        pg.fill("#adjR", why)
        pg.click("#adjBox button:has-text('Ghi sao')")
        pg.wait_for_selector('[data-msg="adj"]:has-text("Đã trừ 3 ★")')
        assert q(db, "select delta, kind, created_by from star_ledger where student_code='A6-99' and reason=%s", why) == [(-3, "class_adjust", "teacher")]
        pg.wait_for_selector(f'#ledTbl tr:has-text("{why}")')
        assert "−3" in pg.inner_text(f'#ledTbl tr:has-text("{why}")')
        assert pg.input_value("#adjN") == "" and pg.input_value("#adjR") == ""
    finally:
        q(db, "delete from star_ledger where reason=%s", why)


KS = [  # dữ liệu giả của view v_anh_kp_state_chi
    {"student_code": "A6-01", "kp": "SVA", "chain": 1, "need": 4, "solid": False, "breaks7": 3, "lesson": False, "flag": True, "in_queue": True, "reasons": ["break", "assigned"]},
    {"student_code": "A6-01", "kp": "ART", "chain": 2, "need": 3, "solid": False, "breaks7": 0, "lesson": False, "flag": False, "in_queue": True, "reasons": ["diag"]},
    {"student_code": "A6-01", "kp": "PREP_T", "chain": 3, "need": 3, "solid": True, "breaks7": 0, "lesson": False, "flag": False, "in_queue": False, "reasons": []},
    {"student_code": "A6-02", "kp": "ART", "chain": 0, "need": 4, "solid": False, "breaks7": 2, "lesson": True, "flag": False, "in_queue": True, "reasons": ["exam", "fallback"]},
]


def fake_ks(pg):
    pg.route("**/rest/v1/v_anh_kp_state_chi*", lambda r: r.fulfill(status=200, content_type="application/json", body=json.dumps(KS)))


def test_queue_and_flags_render(page, chi_url):
    pg = page()
    fake_ks(pg)
    overview(pg, chi_url)
    # Cần chú ý: cờ đỏ "cần chị giảng" + vàng "ôn lý thuyết"
    al = pg.inner_text(".alerts")
    assert "A6-01 · Cần chị giảng (đứt chuỗi sau khi đã ôn bài học)" in al, al
    assert "A6-02 · Đứt chuỗi 2 lần trong 7 ngày" in al, al
    assert pg.inner_text('[data-ksn="A6-01"]').startswith("1 mục / 2 mục")
    # Vòng học tuần › Hàng luyện
    pg.click("button:has-text('Vòng học tuần')")
    pg.wait_for_selector("#sQueue")
    assert pg.locator("#qFlags .alert").count() == 1 and "A6-01" in pg.inner_text("#qFlags")
    row = '#sQueue tr[data-q="A6-01|SVA"]'
    assert pg.locator(row + ' [data-reason="break"]:has-text("Đứt chuỗi")').count() == 1
    assert pg.locator(row + ' [data-reason="assigned"]:has-text("Chị giao")').count() == 1
    assert "1/4" in pg.inner_text(row) and "cần chị giảng" in pg.inner_text(row)
    assert pg.locator('#sQueue tr[data-q="A6-02|ART"] [data-reason="exam"]:has-text("Sai trong đề")').count() == 1
    assert pg.locator('#sQueue tr[data-q="A6-02|ART"] [data-reason="fallback"]:has-text("Dự phòng")').count() == 1
    assert pg.locator('#sQueue tr[data-q="A6-01|ART"] [data-reason="diag"]:has-text("Bài dò")').count() == 1
    assert pg.locator('#sQueue tr[data-q="A6-01|PREP_T"]').count() == 0, "mục chắc không nằm trong hàng luyện"
    assert "(1)" in pg.inner_text('#sQueue [data-solid="A6-01"]')
    assert "chưa có mục nào" in pg.inner_text('#sQueue [data-solid="A6-03"]')
    # trang chi tiết
    pg.goto(chi_url + "#em=A6-01"); pg.reload()
    pg.wait_for_selector('#detQueue [data-ksflag="A6-01"]')
    assert pg.locator('#detQueue tr[data-q="A6-01|SVA"]').count() == 1


def test_queue_missing_view_says_so(page, chi_url, db):
    if has_186(db):
        pytest.skip("đã có migration 186")
    pg = page()
    overview(pg, chi_url)
    pg.click("button:has-text('Vòng học tuần')")
    pg.wait_for_selector("#sQueue .banner.err:has-text('migration 186')")


def test_queue_real_view(page, chi_url, chi, db):
    if not has_186(db):
        pytest.skip("chưa chạy migration 186 (bản 4)")
    rows = chi.get("v_anh_kp_state_chi?select=*")
    pg = page()
    overview(pg, chi_url)
    pg.click("button:has-text('Vòng học tuần')")
    pg.wait_for_selector("#sQueue")
    assert pg.locator("#sQueue .banner.err").count() == 0
    for c in ("A6-01", "A6-02", "A6-03", "A6-04"):
        n = sum(1 for r in rows if r["student_code"] == c and r.get("in_queue"))
        assert pg.locator(f'#sQueue tr[data-q^="{c}|"]').count() == n, c


def test_daily_grid_from_ledger(page, chi_url, db):
    """Lưới hằng ngày đọc phần nhiệm vụ từ sổ sao (mis_p1/p2/p3/chest), ngày trong khoá. Dùng một ngày thường 10 ngày trước."""
    d = vn_today() - datetime.timedelta(days=10)
    while d.weekday() >= 5:
        d -= datetime.timedelta(days=1)
    ds = d.isoformat()
    tag = "test v4 chi grid"
    rows = [("A6-04", "mis_p1", f"p1:{ds}"), ("A6-04", "mis_p2", f"p2:{ds}"),
            ("A6-03", "mis_p1", f"p1:{ds}"), ("A6-03", "mis_p2", f"p2:{ds}"), ("A6-03", "mis_p3", f"p3:{ds}"), ("A6-03", "chest", f"chest:{ds}")]
    if q(db, "select 1 from star_ledger where student_code in ('A6-03','A6-04') and reason_key = any(%s)", [r[2] for r in rows]):
        pytest.skip("ngày test đã có dữ liệu thật")
    try:
        for c, k, key in rows:
            q(db, "insert into star_ledger (student_code, delta, requested, kind, reason, reason_key, created_by, created_at) values (%s,0,0,%s,%s,%s,'system',%s)",
              c, k, tag, key, f"{ds}T20:00:00+07")
        pg = page()
        open_vong(pg, chi_url)
        pg.click("#sDaily button:has-text('7 ngày trước')")
        pg.wait_for_selector(f'#sDaily td[data-cell="A6-04|{ds}"]')
        c4 = f'#sDaily td[data-cell="A6-04|{ds}"]'
        assert pg.locator(c4 + ' [data-mis="part"]:has-text("Xong 2/3 phần")').count() == 1
        assert pg.locator(c4 + ' [data-part="1"]:has-text("✓")').count() == 1 and pg.locator(c4 + ' [data-part="3"]:has-text("✓")').count() == 0
        assert pg.locator(f'#sDaily td[data-cell="A6-03|{ds}"] [data-mis="chest"]').count() == 1
        assert pg.locator(f'#sDaily td[data-cell="A6-01|{ds}"] [data-mis="none"]:has-text("Chưa làm nhiệm vụ")').count() == 1
        assert pg.locator("#sDaily :text('Xong web')").count() == 0
    finally:
        q(db, "delete from star_ledger where reason=%s", tag)


def test_pending_stars_shown(page, chi_url, db):
    if not has_pending_col(db):
        pytest.skip("chưa có cột star_ledger.pending (migration 186)")
    tag = "test v4 chi pending"
    now_vn = datetime.datetime.utcnow() + datetime.timedelta(hours=7)
    try:
        q(db, "insert into star_ledger (student_code, delta, requested, kind, reason, reason_key, created_by, pending) values "
              "('A6-04',0,2,'exam_set_rec',%s,%s,'student',true)", tag, "set:test-v4-" + uuid.uuid4().hex)
        q(db, "insert into star_ledger (student_code, delta, requested, kind, reason, reason_key, created_by, pending, created_at) values "
              "('A6-04',0,1,'exam_set_free',%s,%s,'student',true,%s)", tag, "set:test-v4-" + uuid.uuid4().hex,
          (now_vn - datetime.timedelta(days=2)).strftime("%Y-%m-%dT12:00:00+07"))
        pg = page()
        overview(pg, chi_url)
        t = pg.inner_text('.stu[data-em="A6-04"] [data-pend="A6-04"]')
        assert "2 ★ (1 bộ đề / đề thi thử)" in t and "đã mất 1 ★" in t, t
        pg.click(".stu[data-em='A6-04']")
        pg.wait_for_selector("#ledTbl tr[data-pending]")
        assert pg.locator(f'#ledTbl tr[data-pending]:has-text("{tag}") :text("xong nhiệm vụ hôm nay để nhận")').count() == 1
        assert pg.locator(f'#ledTbl tr[data-pending]:has-text("{tag}") :text("đã mất")').count() == 1
        if now_vn.weekday() >= 2:  # dòng 2 ngày trước cùng tuần → ô Sao chờ có cả "đã mất"
            pg.goto(chi_url + "#tab=sao"); pg.reload()
            pg.wait_for_selector('#sWeek td[data-pend="A6-04"]')
            t = pg.inner_text('#sWeek td[data-pend="A6-04"]')
            assert "2 ★ chờ" in t and "đã mất 1 ★" in t, t
    finally:
        q(db, "delete from star_ledger where reason=%s", tag)


def test_stale_texts_gone_and_rules_v4(page, chi_url, chi, db):
    pg = page()
    overview(pg, chi_url)
    body = pg.inner_text("body")
    assert "Bị trừ vì quên" not in body and "3 câu đúng liền" not in body
    assert "Chắc trên web" in pg.inner_text(".legend")
    # số ngày còn lại = trang em (tính cả hôm nay)
    dl = (q(db, "select value->>'deadline' from app_settings where app='anh6-hk1' and key='class_goal'") or [(None,)])[0][0]
    if dl:
        left = max(0, (datetime.date.fromisoformat(dl[:10]) - vn_today()).days + 1)
        assert f"còn {left} ngày" in pg.inner_text("#classGoal"), pg.inner_text("#classGoal")
    # nhãn chế độ: web_check / vocab không còn mã thô
    pg.click(".stu[data-em='A6-01']")
    pg.wait_for_selector("#fMode")
    opts = pg.locator("#fMode option").all_inner_texts()
    assert "Câu kiểm / ôn (nhiệm vụ)" in opts and "Từ vựng" in opts, opts
    # luật sao: loại mới có nhãn; luật cũ gắn "không dùng từ bản 4"
    pg.goto(chi_url + "#tab=sao"); pg.reload()
    pg.wait_for_selector("#sRules tr[data-rule]")
    kinds = pg.locator("#sRules tr[data-rule]").evaluate_all("e=>e.map(x=>x.dataset.rule)")
    for k in ("mis_p1", "mis_p2", "mis_p3", "chest", "streak3", "streak5"):
        if k in kinds:
            assert "(loại chưa có mô tả)" not in pg.inner_text(f'#sRules tr[data-rule="{k}"]'), k
            assert pg.locator(f"#rule-{k}").count() == 1, k
    for k in ("mission", "lapse", "review", "paper_home"):
        if k in kinds:
            assert pg.locator(f'#sRules tr[data-rule="{k}"][data-legacy]').count() == 1, k
    assert "bài viết không có sao" in pg.inner_text('#sRules tr[data-rule="paper_home"]')
