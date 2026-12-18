"""Loại câu lặp (10/12, chị: "rất không ok việc lặp câu"): anh6/src/dedup.js ẩn câu lặp khỏi ITEMS, BYID giữ nguyên.
- mọi mã trong HIDDEN_IDS có trong BYID, không phải câu luyện kiến thức (kind:"kp"); câu được giữ (mã nêu trong lý do) vẫn hiện;
- trong các câu còn hiện (bản em và trang chị) không còn cặp nào bộ dò (dedup_detect.py) coi là lặp;
- "Viết dạng so sánh hơn": mỗi tính từ ≤ 1 câu; câu trơ trọi ≤ 15 và tính từ của nó chưa được hỏi trong câu có ngữ cảnh;
- mỗi dạng đề còn ≥ 10 câu hiện (trừ G_THERE, G_WILL vốn < 10 trước khi lọc — xem PLAN 10/12)."""
import json, pathlib, re, subprocess, sys
import pytest
from playwright.sync_api import sync_playwright

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from dedup_detect import find_dups, bare_comp, bare_covered  # noqa: E402

ANH6 = pathlib.Path(__file__).resolve().parent.parent
FEW = {"G_THERE": 8, "G_WILL": 6}  # dạng vốn < 10 câu: số câu hiện tối thiểu sau lọc

DUMP = r"""() => ({items: ITEMS.map(i => Object.assign({}, i)), all: Object.keys(BYID), passages: PASSAGES,
  hidden: HIDDEN_IDS, exam: EXAM_SK,
  pooled: typeof MOCK_ITEMS === "undefined" ? [] : Object.values(BYID).filter(i => !HIDDEN_IDS[i.id] && !ITEMS.includes(i)
    && (MOCK_POOL.has(i.id) || MOCK_PASSAGES.has(i.pas) || MOCK_PASSAGES.has(i.pas2))).map(i => i.id), kind: Object.fromEntries(Object.values(BYID).map(i => [i.id, i.kind || null]))})"""


@pytest.fixture(scope="module")
def data():
    subprocess.run([sys.executable, str(ANH6 / "build.py")], check=True, capture_output=True)
    errs = []
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page()
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto((ANH6 / "web" / "index.html").resolve().as_uri())
        d = pg.evaluate(DUMP)
        b.close()
    assert not errs, f"lỗi JS: {errs}"
    return d


def test_an_dung_cho(data):
    # M2: câu kho đề thi thử (và câu cùng đoạn văn) rút khỏi ITEMS sang MOCK_ITEMS (mock_pool.js) — vẫn là câu "được giữ"
    vis = {i["id"] for i in data["items"]} | set(data["pooled"])
    bad = []
    for i, why in data["hidden"].items():
        if i not in data["all"]:
            bad.append((i, "không có trong BYID"))
        elif i in vis:
            bad.append((i, "vẫn nằm trong ITEMS"))
        elif data["kind"][i]:
            bad.append((i, "câu luyện kiến thức không được ẩn"))
        for k in re.findall(r"trùng với ([A-Z0-9_]+-\d+)\)", why):
            if k not in vis:
                bad.append((i, "câu giữ " + k + " không hiện"))
    assert not bad, bad[:10]
    kc = [i for i in data["all"] if i.startswith("KC-")]   # bộ xác nhận 120 câu: chỉ ở BYID (knowledge_check_items.js)
    assert len(data["items"]) + len(data["hidden"]) + len(data["pooled"]) + len(kc) == len(data["all"])


def test_khong_con_cau_lap(data):
    dups = find_dups(data["items"], data["passages"])
    assert not dups, f"{len(dups)} cặp lặp, ví dụ: {dups[:10]}"


def test_so_sanh_hon_tro_troi(data):
    bare = bare_comp(data["items"])
    assert len(bare) <= 15, [b["id"] for b in bare]
    covered = [(b["id"], bare_covered(b, data["items"])) for b in bare]
    assert not [c for c in covered if c[1]], covered


def test_moi_dang_con_du_cau(data):
    n = {}
    for i in data["items"]:
        n[i["s"]] = n.get(i["s"], 0) + 1
    low = {s: n.get(s, 0) for s in data["exam"] if n.get(s, 0) < FEW.get(s, 10)}
    assert not low, low


def test_trang_chi_cung_an():
    page = (ANH6 / "web" / "chi.html").read_text(encoding="utf-8")
    assert "const HIDDEN_IDS=" in page and page.index("const HIDDEN_IDS=") < page.index("function pickItem")
