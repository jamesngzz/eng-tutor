"""e2e trang chị (chi.html, chỉ đọc) trên Supabase local + build/local/chi.html.
Cần `supabase start`, seed.local.sql (chị test chi@test.local) và migration 170. Bỏ qua nếu Supabase local không chạy."""
import csv, io, json, urllib.error, urllib.request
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
    assert pg.locator("text=Đi ăn lẩu cả lớp").count() == 1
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
