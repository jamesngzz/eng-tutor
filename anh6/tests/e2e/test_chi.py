"""e2e trang chị (chi.html, chỉ đọc) trên Supabase local + build/local/chi.html.
Cần `supabase start`, seed.local.sql (chị test chi@test.local) và migration 170. Bỏ qua nếu Supabase local không chạy."""
import csv, datetime, io, json, time, urllib.error, urllib.request, uuid
import pytest

from legacy_runner import ANH6
from test_online import API, KEY, rest, chi, site, browser, page, login, onboard, synced, answer  # noqa: F401 (fixture)


@pytest.fixture(scope="module")
def chi_url(site):
    return site.replace("index.html", "chi.html")


def chi_login(pg, url, email="chi@test.local", pw="matkhau-test"):
    pg.goto(url)
    pg.fill("#le", email); pg.fill("#lp", pw); pg.click("#lbtn")


def raw_get(path, jwt=None):
    h = {"apikey": KEY}
    if jwt:
        h["Authorization"] = "Bearer " + jwt
    try:
        with urllib.request.urlopen(urllib.request.Request(API + path, None, h), timeout=20) as r:
            return r.status, json.loads(r.read() or b"null")
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read() or b"null")


VIEWS = ["v_anh_chi_overview", "v_anh_chi_answers", "v_anh_chi_daily", "v_anh_chi_items", "v_anh_chi_kp", "v_anh_chi_mastery"]


def test_chi_sees_class_of_four(page, chi_url, chi):
    pg = page()
    pg.set_viewport_size({"width": 1440, "height": 900})
    chi_login(pg, chi_url)
    pg.wait_for_selector(".grid2 .stu")
    main = pg.locator(".wrap > .grid2 .stu").evaluate_all("els=>els.map(e=>e.dataset.em)")
    assert main == ["A6-01", "A6-02", "A6-03", "A6-04"], main
    assert pg.locator("text=Mục tiêu lớp: đi ăn lẩu").count() == 1  # bản 3: thay mục tiêu 300★
    assert pg.locator("details.test .stu[data-em='A6-99']").count() == 1, "em test chỉ nằm ở phần tài khoản thử"
    # giữ phiên: tải lại vẫn vào thẳng
    pg.reload(); pg.wait_for_selector(".grid2 .stu")
    # bấm vào một em → chi tiết; quay lại
    pg.click(".stu[data-em='A6-01']")
    pg.wait_for_selector("text=Bản đồ kiến thức")
    assert "em=A6-01" in pg.url
    pg.click("button:has-text('← Cả lớp')"); pg.wait_for_selector(".grid2 .stu")
    pg.click("button:has-text('Đăng xuất')")
    pg.wait_for_selector("#le")
    pg.reload(); pg.wait_for_selector("#le")


def test_not_teacher_is_blocked(page, chi_url):
    pg = page()
    chi_login(pg, chi_url, "a6-01@anh6.example.com", "hs-a6-01")
    pg.wait_for_selector("text=Không xem được")
    assert pg.locator(".stu").count() == 0
    pg.click("button:has-text('Đăng xuất')"); pg.wait_for_selector("#le")
    chi_login(pg, chi_url, "chi@test.local", "sai-mat-khau")
    pg.wait_for_selector("text=Sai email hoặc mật khẩu")


def test_student_and_anon_cannot_read_views(chi):
    st_jwt = rest("POST", "/auth/v1/token?grant_type=password", {"email": "a6-01@anh6.example.com", "password": "hs-a6-01"})["access_token"]
    for v in VIEWS:
        assert raw_get(f"/rest/v1/{v}?limit=5", st_jwt) == (200, []), f"em đọc được {v}"
        code, _ = raw_get(f"/rest/v1/{v}?limit=5")
        assert code in (401, 403), f"anon đọc được {v}: {code}"
    assert len(chi.get("v_anh_chi_overview?select=student_code")) >= 5


def test_detail_answers_and_csv(page, site, chi_url, chi):
    code, pw = chi.new_student()
    st = page()
    login(st, site, code, pw); onboard(st)
    st.click("button:has-text('Bắt đầu')")
    for _ in range(3):
        answer(st, st.evaluate("BYID[S.kd.cur]")); st.click("#chk")
    synced(st)
    pg = page()
    pg.set_viewport_size({"width": 1440, "height": 900})
    chi_login(pg, chi_url); pg.wait_for_selector(".stu")
    pg.goto(chi_url + "#em=" + code); pg.reload()
    pg.wait_for_selector("text=Câu trả lời gần nhất")
    pg.wait_for_function("document.querySelectorAll('#scAns tr').length>=4")
    assert pg.locator("#scAns tr").count() == 1 + 3
    assert pg.locator("#scAns >> text=Dò kiến thức").count() == 3
    with pg.expect_download() as d:
        pg.click("button:has-text('CSV câu trả lời của em')")
    rows = list(csv.reader(io.StringIO(open(d.value.path(), encoding="utf-8-sig").read())))
    assert rows[0][:3] == ["Mã em", "Lúc (giờ VN)", "Ngày"] and len(rows) == 1 + 3 and {r[0] for r in rows[1:]} == {code}
    # lọc chế độ "Bộ đề" → không còn câu nào
    pg.select_option("#fMode", "exam")
    pg.wait_for_selector("text=Không có câu nào trong khoảng này.")


def test_student_bundle_has_no_link_to_chi():
    for f in (ANH6 / "web" / "index.html", ANH6 / "build" / "local" / "index.html"):
        if f.exists():
            assert "chi.html" not in f.read_text(encoding="utf-8")
    assert "chi.html" not in (ANH6 / "src" / "shell.html").read_text(encoding="utf-8")


# ================= T-027 mục 5: tab "Vòng học tuần" =================
# Dữ liệu seed (plan/paper) trỏ tới A6-01..A6-04 thật trên local. Để không đụng test của người khác chạy cùng DB,
# mọi id (uuid việc dạy/bài giao/ghi chú, mã buổi, mã câu giấy) được đổi sang id riêng của test này, và dọn sạch khi xong.
SEED = ANH6 / "t027-v2" / "seed"
DB_URL = "postgresql://postgres:postgres@127.0.0.1:54322/postgres"


@pytest.fixture
def db():
    psycopg2 = pytest.importorskip("psycopg2")
    try:
        c = psycopg2.connect(DB_URL)
    except Exception:
        pytest.skip("Postgres local chưa chạy")
    c.autocommit = True
    yield c
    c.close()


def q(db, sql, *a):
    with db.cursor() as cur:
        cur.execute(sql, a)
        return cur.fetchall() if cur.description else None


def until(fn, timeout=15, what="điều kiện"):
    """Chờ bằng Python (CSP chặn wait_for_function dùng eval)."""
    t0 = time.time()
    while True:
        v = fn()
        if v:
            return v
        if time.time() - t0 > timeout:
            raise AssertionError("hết giờ chờ: " + what)
        time.sleep(0.2)


def vn_today():
    return (datetime.datetime.utcnow() + datetime.timedelta(hours=7)).date()


def open_vong(pg, chi_url):
    pg.set_viewport_size({"width": 1440, "height": 900})
    chi_login(pg, chi_url)
    pg.wait_for_selector(".grid2 .stu")
    pg.click("button:has-text('Vòng học tuần')")
    pg.wait_for_selector("#sImport")
    pg.wait_for_selector("#sDaily")


def import_text(pg, obj, tmp_path, name):
    f = tmp_path / name
    f.write_text(json.dumps(obj, ensure_ascii=False), encoding="utf-8")
    pg.set_input_files("#impFile", str(f))
    until(lambda: pg.input_value("#impText").startswith("{"), what="đọc file vào ô")
    pg.click("button:has-text('Nhập vào hệ thống')")
    pg.wait_for_selector('[data-msg="imp"]:has-text("Đã nhập")')
    return pg.inner_text('[data-msg="imp"]')


def remap_plan():
    p = json.loads((SEED / "plan_2026-w51.json").read_text(encoding="utf-8"))
    m = lambda u: str(uuid.uuid5(uuid.UUID(u), "chi-e2e")) if u else u
    for x in p["plan_items"] + p["assignments"] + p["observations"]:
        x["id"] = m(x["id"])
    for a in p["assignments"]:
        a["plan_item_id"] = m(a.get("plan_item_id"))
    return p


def test_vong_import_errors(page, chi_url):
    pg = page()
    open_vong(pg, chi_url)
    pg.click("button:has-text('Nhập vào hệ thống')")
    pg.wait_for_selector('[data-msg="imp"]:has-text("chọn file hoặc dán")')
    pg.fill("#impText", "{không phải json")
    pg.click("button:has-text('Nhập vào hệ thống')")
    pg.wait_for_selector('[data-msg="imp"]:has-text("không phải JSON hợp lệ")')
    pg.fill("#impText", '{"foo": 1}')
    pg.click("button:has-text('Nhập vào hệ thống')")
    pg.wait_for_selector('[data-msg="imp"]:has-text("không có khoá answers")')


def test_vong_plan_import_decide_and_daily(page, chi_url, chi, db, tmp_path):
    p = remap_plan()
    pids = [x["id"] for x in p["plan_items"]]
    aids = [x["id"] for x in p["assignments"]]
    oids = [x["id"] for x in p["observations"]]
    made_ses = not q(db, "select 1 from class_sessions where id = 'anh6-2026-12-13'")
    if made_ses:  # ghi chú trong file trỏ tới buổi 13/12 (khoá ngoại) — bình thường chị nhập bài giấy trước
        q(db, "insert into class_sessions (id, app, held_on, starts_at) values ('anh6-2026-12-13','anh6-hk1','2026-12-13','2026-12-13T08:00:00+07')")
    # ngày chưa có bài viết của A6-04 trong 6 ngày qua
    day = None
    for k in range(1, 7):
        d = (vn_today() - datetime.timedelta(days=k)).isoformat()
        if not q(db, "select 1 from star_ledger where student_code='A6-04' and reason_key=%s", "home:" + d):
            day = d
            break
    assert day
    try:
        pg = page()
        open_vong(pg, chi_url)
        txt = import_text(pg, p, tmp_path, "plan_test.json")
        assert "20 việc dạy, 8 bài giao, 5 ghi chú" in txt, txt
        pg.wait_for_selector(f'tr[data-plan="{pids[0]}"]')
        assert pg.locator('#sPlan tr[data-plan][data-status="proposed"]').count() >= 20
        assert pg.locator("#sPlan tr[data-asg]").count() >= 8
        # nhập lại: không trùng
        txt = import_text(pg, p, tmp_path, "plan_test.json")
        assert "20 việc dạy, 8 bài giao, 0 ghi chú" in txt, txt
        # duyệt việc 1, bỏ việc 2
        pg.click(f'tr[data-plan="{pids[0]}"] button:has-text("Duyệt")')
        pg.wait_for_selector(f'tr[data-plan="{pids[0]}"][data-status="active"]')
        pg.click(f'tr[data-plan="{pids[1]}"] button:has-text("Bỏ")')
        pg.wait_for_selector('[data-msg="plan"]:has-text("Đã bỏ")')
        assert pg.locator(f'tr[data-plan="{pids[1]}"]').count() == 0, "việc đã bỏ ẩn khi chưa bật 'Hiện cả'"
        pg.check("#planAll")
        pg.wait_for_selector(f'tr[data-plan="{pids[1]}"][data-status="dropped"]')
        st = dict(q(db, "select id::text, status from plan_items where id = any(%s::uuid[])", pids[:2]))
        assert st == {pids[0]: "active", pids[1]: "dropped"}, st
        # bài giao không gắn việc dạy: duyệt riêng, bỏ riêng
        pg.click(f'tr[data-asg="{aids[0]}"] button:has-text("Duyệt")')
        pg.wait_for_selector(f'tr[data-asg="{aids[0]}"][data-status="active"]')
        pg.click(f'tr[data-asg="{aids[1]}"] button:has-text("Bỏ")')
        pg.wait_for_selector(f'tr[data-asg="{aids[1]}"][data-status="cancelled"]')
        st = dict(q(db, "select id::text, status from assignments where id = any(%s::uuid[])", aids[:3]))
        assert st == {aids[0]: "active", aids[1]: "cancelled", aids[2]: "draft"}, st
        # chốt kết quả việc đang làm
        pg.select_option(f"#oc-{pids[0]}", "improved")
        pg.fill(f"#on-{pids[0]}", "Đúng 5/6 câu off/out")
        pg.click(f'tr[data-plan="{pids[0]}"] button:has-text("Chốt")')
        pg.wait_for_selector(f'tr[data-plan="{pids[0]}"][data-status="done"]')
        assert q(db, "select status, outcome, outcome_note from plan_items where id=%s", pids[0]) == [("done", "improved", "Đúng 5/6 câu off/out")]
        # hằng ngày: lưới 4 em × 7 ngày, bấm "Đã nhận bài viết" → + sao theo luật (paper_home), một lần
        home = q(db, "select amount from reward_rules where app='anh6-hk1' and kind='paper_home'")[0][0]
        assert pg.locator("#sDaily td[data-cell]").count() == 4 * 7
        cell = f'#sDaily td[data-cell="A6-04|{day}"]'
        pg.click(cell + ' button:has-text("Đã nhận bài viết")')
        # bản 4: bài viết không có sao (paper_home = 0) → chỉ ghi nhận
        pg.wait_for_selector(f'[data-msg="daily"]:has-text("+{home} ★")' if home else '[data-msg="daily"]:has-text("bài viết không có sao")')
        pg.wait_for_selector(cell + ' :text("Đã nộp bài viết")')
        assert pg.locator(cell + " button").count() == 0
        if home:
            assert chi.ledger("A6-04").get("home:" + day) == home
            assert chi.rpc("anh_grant_home", p_code="A6-04", p_day=day) == 0, "bấm lần hai không cộng"
            assert q(db, "select count(*) from star_ledger where student_code='A6-04' and reason_key=%s", "home:" + day) == [(1,)]
    finally:
        q(db, "delete from assignments where id = any(%s::uuid[])", aids)
        q(db, "delete from plan_items where id = any(%s::uuid[])", pids)
        q(db, "delete from observations where id = any(%s::uuid[])", oids)
        q(db, "delete from events where student_code='A6-04' and kind='paper_home_received' and cid = md5('home:A6-04:' || %s)::uuid::text", day)
        q(db, "delete from star_ledger where student_code='A6-04' and reason_key=%s", "home:" + day)
        if made_ses:
            q(db, "delete from class_sessions where id='anh6-2026-12-13' and not exists (select 1 from paper_items where session_id='anh6-2026-12-13') and not exists (select 1 from observations where session_id='anh6-2026-12-13')")


SES = "anh6-2026-12-13-ct"   # buổi riêng của test (id thật: anh6-2026-12-13)


def remap_paper():
    p = json.loads((SEED / "paper_2026-12-13.json").read_text(encoding="utf-8"))
    p["session"]["id"] = SES
    for i in p["items"]:
        i["id"] = "ct-" + i["id"]; i["session_id"] = SES
    for a in p["answers"]:
        a["item_id"] = "ct-" + a["item_id"]
    return p


def test_vong_paper_mastery_export(page, chi_url, chi, db, tmp_path):
    p = remap_paper()
    codes = ("A6-01", "A6-02", "A6-03")
    before = set(q(db, "select student_code, reason_key from star_ledger where student_code = any(%s)", list(codes)))
    try:
        pg = page()
        open_vong(pg, chi_url)
        txt = import_text(pg, p, tmp_path, "paper_test.json")
        assert "148 câu trên phiếu, 148 dòng" in txt and "12 dòng cần chị xem" in txt, txt
        until(lambda: pg.input_value("#paperSes") == SES, what="chọn buổi vừa nhập")
        assert pg.locator("#sPaper tr[data-ps]").count() == 12, "mặc định chỉ dòng cần xem"
        pg.click("#sPaper button:has-text('Xem tất cả')")
        until(lambda: pg.locator("#sPaper tr[data-ps]").count() == 148, what="xem tất cả 148 dòng")
        pg.click("#sPaper button:has-text('Chỉ xem dòng cần xem')")
        until(lambda: pg.locator("#sPaper tr[data-ps]").count() == 12, what="quay về 12 dòng")
        # sửa một dòng nháp (A6-01 P1·02, đọc chưa chắc)
        sid = q(db, "select id::text from paper_staging where item_id='ct-p2612-01-P102' and student_code='A6-01'")[0][0]
        row = f'#sPaper tr[data-ps="{sid}"]'
        pg.select_option(f"#pv-{sid}", "P")
        pg.fill(f"#pe-{sid}", "nope_code")
        pg.click(row + " button:has-text('Lưu')")
        pg.wait_for_selector('[data-msg="paper"]:has-text("không có trong danh mục")')
        ec = q(db, "select code from error_codes order by code limit 1")[0][0]
        pg.fill(f"#pe-{sid}", ec.lower())
        pg.click(row + " button:has-text('Lưu')")
        pg.wait_for_selector('[data-msg="paper"]:has-text("Đã lưu dòng này")')
        assert q(db, "select verdict, error_codes, edited_by, conf from paper_staging where id=%s", sid) == [("P", [ec], "teacher", "H")]
        assert pg.locator(row).count() == 1, "dòng chị đã sửa vẫn hiện"
        # xác nhận cả buổi
        pg.click("#sPaper button:has-text('Xác nhận cả buổi (148 câu)')")
        pg.wait_for_selector('[data-msg="paper"]:has-text("Đã ghi 148 câu")')
        n_paper = lambda: len(chi.get("v_anh_answers_all?select=cid&source=eq.paper&item_id=like.ct-*"))
        assert n_paper() == 148
        assert pg.locator("#sPaper button:has-text('Đã xác nhận cả buổi')").is_disabled()
        r = chi.rpc("anh_confirm_paper", p_session=SES)
        assert r["events"] == 0 and r["stars"] == 0, r
        assert n_paper() == 148
        # sửa sau xác nhận → answer_amend, view theo bản sửa
        pg.select_option(f"#pv-{sid}", "W")
        pg.click(row + " button:has-text('Lưu sửa')")
        pg.wait_for_selector('[data-msg="paper"]:has-text("Đã lưu bản sửa")')
        v = chi.get("v_anh_answers_all?select=verdict,amended&item_id=eq.ct-p2612-01-P102&student_code=eq.A6-01")
        assert v == [{"verdict": "W", "amended": True}], v
        # mức thạo: ma trận có màu theo mức
        mx = '#sMastery td[data-mx="A6-01|PHV"]'
        pg.wait_for_selector(mx)
        assert pg.get_attribute(mx, "data-level") == "2"
        assert "lv2" in pg.get_attribute(mx, "class")
        assert pg.locator("#sMastery td.lv1, #sMastery td.lv2, #sMastery td.lv3, #sMastery td.lv4").count() > 0
        assert pg.locator("#sMastery tr").count() > 5
        # xuất dữ liệu tuần
        pg.click("button:has-text('Copy dữ liệu tuần cho Claude') >> nth=-1")
        pg.wait_for_selector('[data-msg="export"]')
        until(lambda: pg.input_value("#expOut").startswith("{"), what="JSON xuất")
        x = json.loads(pg.input_value("#expOut"))
        assert x["app"] == "anh6-loop-export" and x["v"] == 1
        for k in ("kp_level", "answers", "plan_board", "mission_days", "observations", "item_pool"):
            assert isinstance(x[k], list), k
        ours = [a for a in x["answers"] if a["id"].startswith("ct-")]
        assert len(ours) == 148 and all(a["source"] == "paper" and a["resp"] is not None for a in ours)
        a0 = next(a for a in ours if a["id"] == "ct-p2612-01-P102")
        assert a0["verdict"] == "W" and a0["em"] == "A6-01" and a0["mode"] and a0["kp"] == "PHV" and "seen_before" in a0
        assert all(r["em"] != "A6-99" for r in x["answers"] + x["item_pool"])
        assert all(r["student_code"] != "A6-99" for r in x["kp_level"])
        assert x["item_pool"] and set(x["item_pool"][0]) == {"em", "kp", "typed_total", "unseen"}
        assert all(0 <= r["unseen"] <= r["typed_total"] for r in x["item_pool"])
    finally:
        cids = [r[0] for r in q(db, "select cid from events where kind='answer' and payload->>'session_id'=%s", SES)]
        q(db, "delete from events where kind='answer_amend' and payload->>'ref_cid' = any(%s)", cids)
        q(db, "delete from events where kind='answer' and payload->>'session_id'=%s", SES)
        after = q(db, "select id::text, student_code, reason_key from star_ledger where student_code = any(%s)", list(codes))
        new = [i for i, c, k in after if (c, k) not in before]
        if new:
            q(db, "delete from star_ledger where id = any(%s::uuid[])", new)
        q(db, "delete from paper_staging where item_id like 'ct-%%'")
        q(db, "delete from paper_items where session_id=%s", SES)
        q(db, "delete from class_sessions where id=%s", SES)


def test_vong_note_saves(page, chi_url, db):
    txt = "Test ghi chú " + uuid.uuid4().hex[:8]
    try:
        pg = page()
        open_vong(pg, chi_url)
        pg.select_option("#obk-A6-02", "motivation")
        pg.fill("#obt-A6-02", txt)
        pg.click('[data-notes="A6-02"] button:has-text("Lưu ghi chú")')
        pg.wait_for_selector('[data-msg="notes"]:has-text("Đã lưu ghi chú cho A6-02")')
        pg.wait_for_selector(f'[data-notes="A6-02"] li:has-text("{txt}")')
        assert pg.input_value("#obt-A6-02") == ""
        assert q(db, "select kind, created_by from observations where student_code='A6-02' and text=%s", txt) == [("motivation", "teacher")]
    finally:
        q(db, "delete from observations where text=%s", txt)
