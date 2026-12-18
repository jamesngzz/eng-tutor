"""Câu nhập từ đề thi/handout (09/12, khối cuối content2.js; câu mới = mã không có trong golden.json, M/T có thêm `src`):
- đáp án chính và mọi đáp án tương đương được grade() chấm đúng;
- trắc nghiệm/tìm lỗi: đáp án nằm trong lựa chọn, ≤ 4 lựa chọn, không trùng nhau; câu đọc có đoạn văn;
- không có hai câu cùng dạng trùng nội dung (câu mới với nhau và với câu cũ) trong các câu còn hiện;
- câu bị ẩn vì lặp (dedup.js) vẫn được kiểm như mọi câu (duyệt BYID);
- T-027 (14/12): 140 câu mục kiến thức tuần 51 (`src: "w51"`, `kind: "kp"`, mã ghi sẵn) kiểm cùng luật;
- mã câu cũ (golden.json mục grade) vẫn tồn tại và trỏ đúng câu cũ: answerText khớp golden, đề q khớp bản gốc legacy."""
import json, pathlib, subprocess, sys
import pytest
from playwright.sync_api import sync_playwright

ANH6 = pathlib.Path(__file__).resolve().parent.parent
GOLDEN = json.loads((ANH6 / "tests" / "golden" / "golden.json").read_text(encoding="utf-8"))

PROBE = r"""(oldIds) => {
  const OLD = new Set(oldIds);
  const nq = s => norm(String(s).replace(/\[|\]/g, ""));
  const out = {items: {}, newIds: [], errors: [], counts: {}};
  // mọi câu (kể cả câu bị ẩn vì lặp trong dedup.js: vẫn nằm trong BYID, cùng thứ tự ITEMS gốc)
  // trừ bộ xác nhận KC-* (knowledge_check_items.js): kiểm riêng ở tests/check_knowledge.js
  const ALL = Object.values(BYID).filter(it => !/^KC-/.test(it.id));
  ALL.forEach(it => {
    out.items[it.id] = {q: it.q, answerText: answerText(it), src: it.src || null, s: it.s, kind: it.kind || null, isNew: !OLD.has(it.id)};
    out.counts[it.s] = (out.counts[it.s] || 0) + 1;
  });
  const fresh = ALL.filter(it => !OLD.has(it.id));
  fresh.forEach(it => {
    out.newIds.push(it.id);
    const bad = m => out.errors.push(it.id + ": " + m);
    if (!SKILLS[it.s]) bad("mã dạng không có trong SKILLS");
    const kp = it.kind === "kp" && (it.s === "WFX" || it.s === "VOCR" || it.src === "w51");  // 10/12 Họ từ / Từ mới bài đọc; 14/12 T-027: 140 câu w51
    if ((it.t === "mcq" || it.t === "txt") && !it.src && !kp) bad("câu mới thiếu src");
    if (it.kind && !kp) bad("câu đề thi không được có kind");
    if (it.src === "w51" && (it.kind !== "kp" || !KPS[it.s])) bad("câu w51 phải là câu mục kiến thức");
    if (!it.ex || it.ex.length < 3) bad("thiếu ex");
    if (it.pas && !PASSAGES[it.pas]) bad("không có đoạn văn " + it.pas);
    if (it.t === "mcq") {
      if (!(it.opts.length >= 2 && it.opts.length <= 4)) bad("số lựa chọn " + it.opts.length);
      if (!it.opts.includes(it.ans)) bad("đáp án không nằm trong lựa chọn");
      if (new Set(it.opts.map(nq)).size !== it.opts.length) bad("lựa chọn trùng nhau");
      if (!grade(it, it.ans).ok) bad("đáp án chính bị chấm sai");
      it.opts.filter(o => o !== it.ans).forEach(o => { if (grade(it, o).ok) bad("lựa chọn sai được chấm đúng: " + o); });
    } else if (it.t === "err") {
      const L = (it.sent.match(/\{([A-D])\|/g) || []).map(x => x[1]).join("");
      if (L !== "ABCD") bad("câu tìm lỗi không đủ A–D: " + L);
      if (!"ABCD".includes(it.ans) || it.ans.length !== 1) bad("đáp án tìm lỗi không phải A–D");
      if (!grade(it, it.ans).ok) bad("đáp án chính bị chấm sai");
      if (!it.fix) bad("thiếu cách sửa");
    } else if (it.t === "txt") {
      if (!Array.isArray(it.ans) || !it.ans.length) bad("thiếu đáp án");
      it.ans.forEach(a => { if (!grade(it, a).ok) bad("đáp án không được chấm đúng: " + a); });
      if (it.pre) it.ans.forEach(a => { if (norm(a).indexOf(norm(it.pre)) !== 0) bad("đáp án không bắt đầu bằng phần cho sẵn: " + a); });
      if (grade(it, "").ok) bad("bỏ trống vẫn đúng");
    } else if (it.t === "ord") {
      const tw = norm(it.tiles.join(" ")).split(" ").sort().join(" ");
      it.ans.forEach(a => {
        if (!grade(it, a).ok) bad("đáp án sắp xếp không được chấm đúng: " + a);
        if (norm(a).split(" ").sort().join(" ") !== tw) bad("đáp án không ghép được từ các thẻ: " + a);
      });
    } else bad("dạng lạ " + it.t);
  });
  // trùng nội dung cùng dạng (ít nhất một bên là câu mới) — trên các câu em còn gặp (ITEMS sau dedup.js)
  const key = it => it.t === "mcq" ? nq(it.q) + " # " + it.opts.map(nq).sort().join("|") + " # " + (it.pas ? PASSAGES[it.pas].slice(0, 60) : "") + (it.sign || "")
    : it.t === "err" ? nq(it.sent.replace(/\{[A-D]\|/g, "").replace(/\}/g, ""))
    : it.t === "ord" ? norm(it.tiles.join(" ")).split(" ").sort().join(" ")
    : nq(it.q) + " # " + (it.pas || "");
  const seen = {};
  ITEMS.forEach(it => {
    const k = it.s + " :: " + it.t + " :: " + key(it);
    if (seen[k] && (!OLD.has(it.id) || !OLD.has(seen[k].id))) out.errors.push("trùng nội dung: " + seen[k].id + " = " + it.id);
    if (!seen[k]) seen[k] = it;
  });
  return out;
}"""


def probe(path):
    errs = []
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page()
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto(pathlib.Path(path).resolve().as_uri())
        res = pg.evaluate(PROBE, sorted(GOLDEN["grade"]))
        b.close()
    assert not errs, f"lỗi JS: {errs}"
    return res


@pytest.fixture(scope="module")
def built():
    subprocess.run([sys.executable, str(ANH6 / "build.py")], check=True, capture_output=True)
    return {"web": probe(ANH6 / "web" / "index.html"), "legacy": probe(ANH6 / "legacy" / "anh6-on-hk1.html")}


def test_co_cau_moi(built):
    assert len(built["web"]["newIds"]) > 0
    assert not built["legacy"]["newIds"]


def test_cau_moi_hop_le(built):
    errs = built["web"]["errors"]
    assert not errs, f"{len(errs)} lỗi, ví dụ: {errs[:15]}"


def test_ma_cau_cu_giu_nguyen(built):
    web, leg = built["web"]["items"], built["legacy"]["items"]
    bad = []
    for i, g in GOLDEN["grade"].items():
        w = web.get(i)
        if w is None:
            bad.append((i, "mất câu"))
            continue
        if w["src"] or w["isNew"]:
            bad.append((i, "mã cũ trỏ sang câu mới"))
        if w["answerText"] != g["answerText"]:
            bad.append((i, "answerText khác golden", w["answerText"], g["answerText"]))
        if i in leg and w["q"] != leg[i]["q"]:
            bad.append((i, "đề khác bản gốc"))
    assert not bad, bad[:10]


def test_so_cau_chi_tang(built):
    web, leg = built["web"]["counts"], built["legacy"]["counts"]
    assert all(web.get(s, 0) >= n for s, n in leg.items())
    assert sum(web.values()) == sum(leg.values()) + len(built["web"]["newIds"])
