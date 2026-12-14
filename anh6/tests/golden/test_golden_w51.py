"""Golden cho 140 câu mới tuần 51 (T-027, `src: "w51"`): đầu vào cố định → kết quả chấm cố định.
- mọi đáp án chuẩn và đáp án tương đương (cả dạng viết thường, bỏ dấu câu) được chấp nhận;
- bỏ trống / gõ bừa không được chấp nhận; trắc nghiệm: chỉ đúng lựa chọn đáp án.
golden_w51.json sinh một lần từ bản build (sau khi kiểm đáp án chuẩn đều đúng); muốn sinh lại: ANH6_REGEN_W51=1.
Câu cũ vẫn do test_golden.py giữ (chỉ được đổi sai → đúng)."""
import json, os, subprocess, sys
from common import ANH6, HERE, run_probe_js

GOLD = HERE / "golden_w51.json"
PROBE = r"""() => {
  const out = {};
  Object.values(BYID).filter(it => it.src === "w51").forEach(it => {
    const r = {}, g = x => { const v = grade(it, x); r[x === null ? "null" : "k:" + x] = !!v.ok; };
    if (it.t === "mcq") { it.opts.forEach(g); }
    else { it.ans.forEach(a => { g(a); g(a.toLowerCase().replace(/[.,!?]/g, "")); }); g(""); g("zzz"); }
    g(null);
    out[it.id] = {t: it.t, s: it.s, answerText: answerText(it), grade: r};
  });
  return out;
}"""


def built():
    subprocess.run([sys.executable, str(ANH6 / "build.py")], check=True, capture_output=True)
    return run_probe_js(ANH6 / "web" / "index.html", PROBE)


def test_golden_w51():
    res = built()
    assert len(res) == 140
    # đáp án chuẩn luôn đúng, đầu vào sai luôn sai (độc lập với file golden)
    for i, x in res.items():
        for k, ok in x["grade"].items():
            if k in ("k:", "k:zzz", "null"):
                assert not ok, (i, k)
    if os.environ.get("ANH6_REGEN_W51") or not GOLD.exists():
        bad = [(i, k) for i, x in res.items() if x["t"] == "txt" for k, ok in x["grade"].items() if k not in ("k:", "k:zzz", "null") and not ok]
        assert not bad, f"đáp án chuẩn bị chấm sai: {bad[:10]}"
        GOLD.write_text(json.dumps(res, ensure_ascii=False, indent=1, sort_keys=True), encoding="utf-8")
    gold = json.loads(GOLD.read_text(encoding="utf-8"))
    assert res == gold
