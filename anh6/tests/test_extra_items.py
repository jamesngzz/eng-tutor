"""M2 §6 "Nhập câu mới" (extra_items.js): chuyển file items_*.json sang dạng web, kiểm bằng engine, nạp vào bản em.
- Golden: 140 câu w51 đã có trong bản dựng (content2.js, chuyển tay) → xiConvert phải ra ĐÚNG từng câu BYID (mọi trường);
  kiểm hợp lệ (cho phép mã đã có) không lỗi; kiểm thật thì cả 140 báo "đã có trong bản dựng".
- Từng dạng mcq/txt/ord/err, đoạn văn, kps, các lỗi phải bắt.
- Bản em: xiApply thêm vào ITEMS/BYID/PASSAGES/ITEM_KPS/KP_EXTRA, bỏ mã có sẵn và câu kho đề thi thử;
  xiLoad mất mạng → dùng bản lưu trên máy, không có thì bỏ qua (không lỗi); câu đã tắt chỉ còn trong BYID."""
import json, pathlib, subprocess, sys
import pytest
from playwright.sync_api import sync_playwright

ANH6 = pathlib.Path(__file__).resolve().parent.parent
W51 = json.loads((ANH6 / "t027-v2" / "seed" / "items_w51.json").read_text(encoding="utf-8"))


@pytest.fixture(scope="module")
def pages():
    subprocess.run([sys.executable, str(ANH6 / "build.py")], check=True, capture_output=True)
    errs = []
    with sync_playwright() as p:
        b = p.chromium.launch()
        out = {}
        for name in ("index.html", "chi.html"):
            ctx = b.new_context(timezone_id="Asia/Ho_Chi_Minh")
            pg = ctx.new_page()
            pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.route("https://**", lambda r: r.abort())
            pg.goto((ANH6 / "web" / name).resolve().as_uri())
            out[name] = pg

        def fresh():
            pg = b.new_context(timezone_id="Asia/Ho_Chi_Minh").new_page()
            pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.route("https://**", lambda r: r.abort())
            pg.goto((ANH6 / "web" / "index.html").resolve().as_uri())
            return pg
        out["fresh"] = fresh
        yield out
        b.close()
    assert not errs, errs


GOLD_JS = r"""(data) => {
  const sorted = o => JSON.stringify(Object.keys(o).sort().map(k => [k, o[k]]));
  const rows = xiCheckAll(data, {allowBuilt: true});
  const diff = rows.filter(r => !BYID[r.it.id] || sorted(r.it) !== sorted(BYID[r.it.id])).map(r => [r.it.id, sorted(r.it), BYID[r.it.id] ? sorted(BYID[r.it.id]) : null]);
  const strict = xiCheckAll(data).map(r => r.errs);
  return {n: rows.length, diff, errs: rows.filter(r => r.errs.length).map(r => [r.it.id, r.errs]),
          strict_all_built: strict.every(e => e.length === 1 && /đã có trong bản dựng/.test(e[0])),
          recs_plain: rows.every(r => !("pas_text" in r.rec) && !("kps" in r.rec))};
}"""


@pytest.mark.parametrize("name", ["index.html", "chi.html"])
def test_w51_chuyen_dung_nhu_ban_dung(pages, name):
    r = pages[name].evaluate(GOLD_JS, W51)
    assert r["n"] == 140
    assert r["diff"] == [], r["diff"][:3]
    assert r["errs"] == [], r["errs"][:5]
    assert r["strict_all_built"]
    assert r["recs_plain"]


def base(**kw):
    d = {"id": "XT-01", "skill": "VOC", "type": "mcq", "loai": "dang_de", "unit": 4, "nguon": "xt-test",
         "de": "We use a ____ to find the way.", "lua_chon": "compass | calculator | sun cream | tent", "dap_an": "compass",
         "doan_van": None, "giai_thich": "compass = la bàn."}
    d.update(kw)
    return d


PAS = "My town is small. There is a big park and a river. People are friendly."
CASES = [
    base(),                                                                                    # 0 ok
    base(id="XT-02", dap_an="B", lua_chon="red | compass | blue | green"),                    # 1 ok: đáp án bằng chữ cái
    base(id="XT-03", lua_chon="a | b | c | d | compass"),                                     # 2 >4 lựa chọn
    base(id="XT-04", lua_chon="compass | Compass | tent"),                                    # 3 trùng lựa chọn
    base(id="XT-05", dap_an="map"),                                                           # 4 đáp án ngoài lựa chọn
    base(id="XT-06", type="txt", skill="W_RW", de="It is a bad idea to stay up late.\n→ You …",
         lua_chon=None, dap_an="You shouldn't stay up late. | You should not stay up late.", giai_thich="bad idea → shouldn't."),  # 5 ok, pre tự suy
    base(id="XT-07", type="txt", skill="W_RW", de="Rewrite.", lua_chon=None, dap_an="Yes, I do.", pre="No", giai_thich="sai pre"),  # 6 pre sai
    base(id="XT-08", type="err", skill="ERR", de="", sent="There {A|aren't} {B|some} {C|apples} in the fridge {D|now}.",
         lua_chon=None, dap_an="B", fix="any", giai_thich="Phủ định → any."),               # 7 ok
    base(id="XT-09", type="err", skill="ERR", de="", sent="There {A|aren't} {B|some} {C|apples} now.",
         lua_chon=None, dap_an="B", fix="any", giai_thich="thiếu D"),                       # 8 thiếu D
    base(id="XT-10", type="ord", skill="W_ORDER", de="", tiles=["my", "is", "This", "school"], lua_chon=None,
         dap_an="This is my school.", giai_thich="S + be + N."),                            # 9 ok
    base(id="XT-11", type="ord", skill="W_ORDER", de="", tiles="my / is / This / house", lua_chon=None,
         dap_an="This is my school.", giai_thich="không ghép được"),                        # 10 không ghép được từ thẻ
    base(id="XT-12", skill="R_COMP", de="The town is ____.", lua_chon="small | big | noisy", dap_an="small",
         doan_van=PAS, giai_thich="My town is small."),                                      # 11 ok, đoạn văn
    base(id="XT-13", skill="R_COMP", de="What is in the town?", lua_chon="a park | a zoo | a beach", dap_an="a park",
         doan_van=PAS, giai_thich="There is a big park.", kps=["THERE"]),                    # 12 ok, cùng đoạn, kps
    base(id="XT-14", skill="R_COMP", de="No passage?", lua_chon="a | b", dap_an="a", giai_thich="thiếu đoạn"),  # 13 thiếu đoạn
    base(id="XT-15", skill="ZZZ"),                                                            # 14 skill lạ
    base(id="XT-16", kps=["NOPE"]),                                                           # 15 kps lạ
    base(id="XT-01"),                                                                         # 16 lặp mã trong file
    base(id="XT-17", skill="VOC", loai="kien_thuc"),                                          # 17 "kiến thức" mà không phải mục
    base(id="XT-18", type="txt", skill="SUP", loai="kien_thuc", unit=None, lua_chon=None,
         de="Lan is ____ (tall) girl in my class.", dap_an="the tallest", giai_thich="tall → the tallest."),  # 18 ok, câu mục
    base(id="PHV-21"),                                                                        # 19 mã đã có trong bản dựng
    base(id="XT-19", type="xyz"),                                                             # 20 dạng lạ
    base(id="XT-20", nguon=""),                                                               # 21 thiếu nguồn
]
OK = {0, 1, 5, 7, 9, 11, 12, 18}


@pytest.fixture(scope="module")
def checked(pages):
    return pages["chi.html"].evaluate("d => xiCheckAll(d).map(r => ({it: r.it, rec: r.rec, errs: r.errs}))", CASES)


def test_hop_le_va_loi(checked):
    got = {i for i, r in enumerate(checked) if not r["errs"]}
    assert got == OK, [(i, r["errs"]) for i, r in enumerate(checked) if (i in OK) == bool(r["errs"])]
    want = {2: "2–4 lựa chọn", 3: "trùng", 4: "không nằm trong lựa chọn", 6: "phần cho sẵn", 8: "đủ 4 phần", 10: "ghép được",
            13: "cần doan_van", 14: "skill ZZZ", 15: "NOPE", 16: "lặp trong file", 17: "không phải mã mục", 19: "đã có trong bản dựng",
            20: "type phải là", 21: "thiếu nguon"}
    for i, s in want.items():
        assert any(s in e for e in checked[i]["errs"]), (i, checked[i]["errs"])


def test_chuyen_dang_web(checked):
    c = checked
    assert c[0]["it"] == {"id": "XT-01", "s": "VOC", "t": "mcq", "q": "We use a ____ to find the way.", "opts": ["compass", "calculator", "sun cream", "tent"],
                          "ans": "compass", "ex": "compass = la bàn.", "src": "xt-test", "u": 4}
    assert c[1]["it"]["ans"] == "compass"
    assert c[5]["it"]["pre"] == "You" and c[5]["it"]["ans"] == ["You shouldn't stay up late.", "You should not stay up late."]
    assert c[7]["it"]["q"] == "Chọn phần gạch chân cần sửa." and c[7]["it"]["fix"] == "any"
    assert c[9]["it"]["q"] == "Sắp xếp thành câu đúng."
    p11, p12 = c[11]["it"]["pas"], c[12]["it"]["pas"]
    assert p11 == p12 and p11.startswith("x-xt-test-")
    assert c[11]["rec"]["pas_text"] == PAS and "pas_text" not in c[11]["it"]
    assert c[12]["rec"]["kps"] == ["THERE"]
    assert c[18]["it"]["kind"] == "kp" and c[18]["it"]["pats"] == [] and "u" not in c[18]["it"]


APPLY_JS = r"""([recs]) => {
  const n0 = ITEMS.length;
  let mockSrc = "xt-mock";
  if (typeof MOCK_SRCS === "undefined") window.MOCK_SRCS = new Set([mockSrc]);
  else mockSrc = (MOCK_SRCS instanceof Set ? [...MOCK_SRCS] : Array.isArray(MOCK_SRCS) ? MOCK_SRCS : Object.keys(MOCK_SRCS))[0];
  const list = recs.concat([
    {id: "PHV-21", s: "VOC", t: "txt", q: "đè lên câu có sẵn", ans: ["x"], ex: "xxx", src: "xt"},
    Object.assign({}, recs[0], {id: "XT-MOCK", src: mockSrc}),
    {id: "XT-BAD", s: "NOPE", t: "txt", q: "q", ans: ["a"], ex: "eee", src: "xt"}]);
  const retired = [Object.assign({}, recs[0], {id: "XT-OFF"})];
  const added = xiApply(list, retired);
  const again = xiApply(list, retired);
  return {added, again, grew: ITEMS.length - n0,
    inItems: ITEMS.filter(i => /^XT-/.test(i.id)).map(i => i.id).sort(),
    byid: ["XT-01", "XT-OFF", "XT-MOCK", "XT-BAD"].map(i => !!BYID[i]),
    phv: BYID["PHV-21"].s, pas: PASSAGES[BYID["XT-12"].pas] || null,
    kps: ITEM_KPS["XT-13"] || null, extra: (KP_EXTRA.THERE || []).includes("XT-13"),
    pool: skPool("THERE").some(i => i.id === "XT-13"), kpItem: skPool("SUP").some(i => i.id === "XT-18" && !i.xs),
    graded: grade(BYID["XT-06"], "You should not stay up late").ok,
    clean: !("pas_text" in BYID["XT-12"]) && !("kps" in BYID["XT-13"])};
}"""


def test_ban_em_nap_cau(pages, checked):
    recs = [r["rec"] for i, r in enumerate(checked) if i in OK]
    r = pages["index.html"].evaluate(APPLY_JS, [recs])
    assert r["added"] == len(OK) and r["again"] == 0 and r["grew"] == len(OK)
    assert r["inItems"] == sorted(x["it"]["id"] for i, x in enumerate(checked) if i in OK)
    assert r["byid"] == [True, True, False, False]   # câu tắt: chỉ BYID; câu kho thi thử, skill lạ: bỏ
    assert r["phv"] == "PHV"                          # mã có sẵn: giữ bản dựng
    assert r["pas"] == PAS and r["kps"] == ["THERE"] and r["extra"] and r["pool"] and r["kpItem"]
    assert r["graded"] and r["clean"]


LOAD_JS = r"""async ([recs, mode]) => {
  localStorage.removeItem(XI_KEY);
  if (mode === "cache") localStorage.setItem(XI_KEY, JSON.stringify(recs));
  rpc = async () => { if (mode === "online") return recs; throw {code: "offline"}; };
  const n = await xiLoad();
  return {n, err: XI.err, has: !!BYID[recs[0].id], items: ITEMS.some(i => i.id === recs[0].id), cached: localStorage.getItem(XI_KEY)};
}"""


@pytest.mark.parametrize("mode", ["none", "cache", "online"])
def test_xiload_mat_mang(pages, mode):
    rec = {"id": "XL-01", "s": "VOC", "t": "mcq", "q": "Pick.", "opts": ["a", "b"], "ans": "a", "ex": "vì a", "src": "xl"}
    r = pages["fresh"]().evaluate(LOAD_JS, [[rec], mode])
    if mode == "none":
        assert r["n"] == 0 and not r["has"] and r["err"] == "offline" and r["cached"] is None
    elif mode == "cache":
        assert r["n"] == 1 and r["items"] and r["err"] == "offline"
    else:
        assert r["n"] == 1 and r["items"] and r["err"] is None and json.loads(r["cached"])[0]["id"] == "XL-01"
