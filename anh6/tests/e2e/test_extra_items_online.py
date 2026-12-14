"""e2e M2 §6 "Nhập câu mới" trên Supabase local (migration 188) + build/local:
chị chọn file items_*.json ở Vòng học tuần → bảng xem trước (dòng lỗi đỏ, không nhập) → "Nhập N câu" → danh sách câu đã nhập;
tắt một câu. Em mới (tạo bằng anh_create_student, không dùng A6-99) đăng nhập: câu bật có trong ITEMS/BYID/ITEM_KPS,
ra trong bộ đề của dạng (các câu khác của dạng giả như đã làm 30 ngày trước, như test_v4_online.do_set) và chấm đúng;
câu mục kiến thức có trong kho ô ② (v4Fresh); câu đã tắt không có.
Dọn sau test: các dòng extra_items mã XE2E-… (em E2E-… để lại như các e2e khác). Chờ bằng vòng lặp Python (CSP chặn eval)."""
import json, random, string, time
import pytest

from test_online import chi, site, browser, page, answer, slow_clock  # noqa: F401 (fixture)
from test_chi import chi_url, db, q, until, open_vong  # noqa: F401 (fixture)


def poll(pg, js, timeout=20.0):
    end = time.time() + timeout
    while time.time() < end:
        v = pg.evaluate(js)
        if v:
            return v
        time.sleep(0.2)
    raise AssertionError("hết giờ chờ: " + js)


@pytest.fixture
def xfile(db, tmp_path):
    if not q(db, "select to_regclass('public.extra_items')")[0][0]:
        pytest.skip("migration 188 chưa chạy ở local")
    tag = "XE2E-" + "".join(random.choices(string.ascii_uppercase + string.digits, k=5))
    items = [
        {"id": tag + "-V", "skill": "VOC", "type": "mcq", "loai": "dang_de", "unit": 4, "nguon": "xe2e",
         "de": "We need a ____ to keep warm when we camp in the mountains at night.", "lua_chon": "sleeping bag | compass | sun hat | map",
         "dap_an": "sleeping bag", "doan_van": None, "giai_thich": "sleeping bag = túi ngủ, giữ ấm khi ngủ ngoài trời."},
        {"id": tag + "-K", "skill": "SUP", "type": "txt", "loai": "kien_thuc", "unit": None, "nguon": "xe2e",
         "de": "Mount Fansipan is ____ (high) mountain in Viet Nam.", "lua_chon": None, "dap_an": "the highest",
         "doan_van": None, "giai_thich": "high → the highest."},
        {"id": tag + "-OFF", "skill": "VOC", "type": "mcq", "loai": "dang_de", "unit": 4, "nguon": "xe2e",
         "de": "Câu này chị sẽ tắt: ____", "lua_chon": "one | two", "dap_an": "one", "doan_van": None, "giai_thich": "câu thử tắt."},
        {"id": tag + "-BAD", "skill": "VOC", "type": "mcq", "loai": "dang_de", "unit": 4, "nguon": "xe2e",
         "de": "Đáp án không nằm trong lựa chọn ____", "lua_chon": "a | b", "dap_an": "c", "doan_van": None, "giai_thich": "câu lỗi."},
    ]
    f = tmp_path / "items_xe2e.json"
    f.write_text(json.dumps(items, ensure_ascii=False), encoding="utf-8")
    yield tag, f
    q(db, "delete from extra_items where id like %s", tag + "-%")


def test_chi_nhap_cau_moi_em_moi_gap(page, site, chi_url, chi, db, xfile):
    tag, f = xfile
    pg = page()
    open_vong(pg, chi_url)
    pg.wait_for_selector("#sItems")
    pg.set_input_files("#xiFile", str(f))
    pg.wait_for_selector("#xiPrev")
    assert "3 câu hợp lệ" in pg.inner_text("[data-xi-sum]") and "1 câu lỗi" in pg.inner_text("[data-xi-sum]")
    bad = pg.locator(f'tr[data-xi-row="{tag}-BAD"]')
    assert "red" in bad.get_attribute("class") and "không nằm trong lựa chọn" in bad.inner_text()
    pg.click("button:has-text('Nhập 3 câu')")
    pg.wait_for_selector('[data-msg="xi"]:has-text("Đã nhập 3 câu mới")')
    until(lambda: pg.locator(f'tr[data-xi-id="{tag}-OFF"]').count(), what="danh sách câu đã nhập")
    assert q(db, "select count(*) from extra_items where id like %s and active", tag + "-%")[0][0] == 3
    pg.click(f'tr[data-xi-id="{tag}-OFF"] button:has-text("Tắt")')
    pg.wait_for_selector(f'[data-msg="xi"]:has-text("Đã tắt câu {tag}-OFF")')
    until(lambda: pg.locator(f'tr[data-xi-id="{tag}-OFF"] button:has-text("Bật")').count(), what="nút Bật")
    assert q(db, "select active from extra_items where id = %s", tag + "-OFF")[0][0] is False

    # em mới
    code, pw = chi.new_student()
    em = page()
    em.goto(site)
    em.fill("#lc", code); em.fill("#lp", pw); em.click("#lbtn")
    poll(em, "typeof SYNC!=='undefined'&&SYNC.ready")
    V, K, OFF = tag + "-V", tag + "-K", tag + "-OFF"
    r = em.evaluate(f"""({{v: ITEMS.some(i=>i.id==='{V}'), k: ITEMS.some(i=>i.id==='{K}'), off: !!BYID['{OFF}'],
        kind: BYID['{K}'].kind, fresh: v4Fresh('SUP').some(i=>i.id==='{K}'), cached: (JSON.parse(localStorage.getItem('anh6_xitems'))||[]).length}})""")
    assert r["v"] and r["k"] and not r["off"] and r["kind"] == "kp" and r["fresh"], r
    # bộ đề VOC: mọi câu VOC khác giả như đã làm 30 ngày trước → câu mới duy nhất chưa gặp là câu vừa nhập
    slow_clock(em)
    em.evaluate(f"""ITEMS.filter(i=>i.s==='VOC'&&i.id!=='{V}').forEach(i=>S.attempts.push({{id:i.id,s:'VOC',mode:'prac',scope:'exam',ts:Date.now()-30*DAY,first:true,ms:9000}}))""")
    em.evaluate("startSet('VOC')")
    assert em.evaluate("!!SETST&&PR.it.id") == V
    assert "sleeping bag" in em.inner_text("#app")
    em.evaluate("__skip(9000)")
    answer(em, em.evaluate("PR.it"), True); em.click("#chk")
    assert em.evaluate(f"S.attempts.filter(a=>a.id==='{V}').slice(-1)[0].first") is True
