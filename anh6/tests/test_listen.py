"""Câu NGHE (14/12, dạng LISTEN, src/listen.js + khối NGHE cuối content2.js; âm thanh ở web/audio/).
Kho:  mọi câu LISTEN có file âm thanh thật, clip (nếu có) nằm trong độ dài file; đáp án được grade() chấm đúng;
      đề / đoạn văn (lệnh + bảng) không chứa lời bài nghe (so cụm 6 từ với lời bài nghe ở tests/listen_scripts.json);
      từ điển tắt; số câu theo đề; phần "Nghe" có trong menu dạng đề; bộ đề giữ các câu của một bài nghe liền nhau.
Trình phát (Playwright, web/ phục vụ qua HTTP với đúng header Vercel kể cả CSP): bấm ▶ thì phát, Nghe lại về đầu đoạn,
      event audio_play, rời câu thì tắt tiếng, chấm câu; maxPlays; thiếu file → báo lỗi tiếng Việt, không lỗi JS (cả file://)."""
import functools, http.server, json, pathlib, re, shutil, subprocess, sys, threading, time
import pytest
from playwright.sync_api import sync_playwright

ANH6 = pathlib.Path(__file__).resolve().parent.parent
WEB = ANH6 / "web"
SCRIPTS = json.loads((ANH6 / "tests" / "listen_scripts.json").read_text(encoding="utf-8"))
VERCEL = json.loads((WEB / "vercel.json").read_text(encoding="utf-8"))
HEADERS = VERCEL["headers"][0]["headers"]

# số câu giữ theo đề (bỏ: đề 2 câu 15, đề 9 câu 20 — xem PLAN "Ghi chú triển khai" 14/12 Nghe)
COUNTS = {"lgh-hk1-de01": 10, "lgh-hk1-de02": 9, "lgh-hk1-de03": 12, "lgh-hk1-de08": 5, "lgh-hk1-de09": 4, "lgh-hk1-de10": 6}
# câu nhận định của đề gốc vốn trùng nguyên văn lời bài nghe (đề in như vậy) — được phép trùng ở phần câu hỏi
Q_SAME_AS_SOURCE = {
    "Đúng (TRUE) hay sai (FALSE) theo bài nghe?\nPhu Quoc is a very beautiful island in Viet Nam.",
    "Đúng (TRUE) hay sai (FALSE) theo bài nghe?\nPeople can buy interesting things at the markets.",
    "Đúng (TRUE) hay sai (FALSE) theo bài nghe?\nNew York City gets very cold in the winter and warm in the summer.",
    "Đúng (TRUE) hay sai (FALSE) theo bài nghe?\nMore than ninety million people visit New York City every year.",
    "It also has resorts, hotels and ____.",
}

ITEMS_JS = """() => ITEMS.filter(i => i.s === "LISTEN").map(i => Object.assign({}, i, {
  pas_text: PASSAGES[i.pas] || null, okAns: (i.t === "txt" ? i.ans : [i.ans]).every(a => grade(i, a).ok),
  wrongOpts: (i.opts || []).filter(o => o !== i.ans && grade(i, o).ok), blankOk: i.t === "txt" && grade(i, "").ok,
  dict: dictPolicy(i).off || null, idx: ITEMS.indexOf(i)}))"""

SETUP = """() => {
 S=fresh("A6-99");S.onboarded=true;ensure();SETST=null;force=null;PR=null;
 const res={};activeKPs().forEach(k=>res[k]={probes:[],status:"VUNG"});
 S.kd={queue:[],pos:0,res,used:{},cur:null,done:true,started:0,mainAt:1};save();return true;}"""


def words(s):
    s = str(s).lower().replace("viet nam", "vietnam").replace("’", "'")
    return re.findall(r"[a-z0-9']+", s)


def grams(s, n=6):
    w = words(s)
    return {" ".join(w[i:i + n]) for i in range(len(w) - n + 1)}


def duration(path):
    if shutil.which("ffprobe"):
        out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
                             capture_output=True, text=True).stdout.strip()
        return float(out)
    if shutil.which("afinfo"):
        m = re.search(r"estimated duration: ([0-9.]+)", subprocess.run(["afinfo", str(path)], capture_output=True, text=True).stdout)
        return float(m.group(1)) if m else None
    pytest.skip("không có ffprobe/afinfo")


class Handler(http.server.SimpleHTTPRequestHandler):
    """Phục vụ web/ với đúng header của vercel.json (CSP có media-src 'self') và Range (như Vercel; không có Range
    thì trình duyệt không tua được âm thanh)."""
    def send_head(self):
        rng = self.headers.get("Range")
        path = pathlib.Path(self.translate_path(self.path))
        if not rng or not path.is_file():
            return super().send_head()
        size = path.stat().st_size
        a, _, z = rng.replace("bytes=", "").partition("-")
        a = int(a or 0); z = min(int(z) if z else size - 1, size - 1)
        f = open(path, "rb"); f.seek(a)
        self.send_response(206)
        self.send_header("Content-Type", self.guess_type(str(path)))
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Range", f"bytes {a}-{z}/{size}")
        self.send_header("Content-Length", str(z - a + 1))
        self.end_headers()
        import io
        data = f.read(z - a + 1); f.close()
        return io.BytesIO(data)

    def end_headers(self):
        for h in HEADERS:
            self.send_header(h["key"], h["value"])
        super().end_headers()

    def log_message(self, *a):
        pass


@pytest.fixture(scope="module")
def env():
    subprocess.run([sys.executable, str(ANH6 / "build.py")], check=True, capture_output=True)
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Handler, directory=str(WEB)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--mute-audio"])
        errs, csp = [], []

        def new_page(url=None):
            pg = b.new_context(timezone_id="Asia/Ho_Chi_Minh").new_page()
            pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.on("console", lambda m: csp.append(m.text) if "Content Security Policy" in m.text else None)
            pg.route("https://**", lambda r: r.abort())
            pg.goto(url or f"http://127.0.0.1:{srv.server_address[1]}/index.html")
            for _ in range(100):
                if pg.evaluate("typeof audioPlayer==='function'&&typeof startSet==='function'"):
                    break
                time.sleep(.05)
            return pg
        pg = new_page()
        yield {"pg": pg, "new_page": new_page, "items": pg.evaluate(ITEMS_JS), "errs": errs, "csp": csp}
        b.close()
    srv.shutdown()
    assert not errs, errs


def wait(fn, timeout=8.0):
    """Chờ bằng vòng lặp Python (CSP chặn wait_for_function)."""
    t = time.time()
    while time.time() - t < timeout:
        v = fn()
        if v:
            return v
        time.sleep(.1)
    return fn()


# ---------------- kho câu ----------------
def test_so_cau_theo_de(env):
    got = {}
    for it in env["items"]:
        got[it["src"]] = got.get(it["src"], 0) + 1
    assert got == COUNTS


def test_file_am_thanh_va_clip(env):
    for f in {it["audio"] for it in env["items"]}:
        assert re.fullmatch(r"[a-z0-9-]+\.mp3", f), f
        assert (WEB / "audio" / f).is_file(), f
    dur = {f: duration(WEB / "audio" / f) for f in {it["audio"] for it in env["items"]}}
    for it in env["items"]:
        d = dur[it["audio"]]
        assert d and d > 5, (it["id"], d)
        if it.get("clip") is not None:
            a, z = it["clip"]
            assert 0 <= a < z <= d + 0.05, (it["id"], it["clip"], d)
    src_of = {}
    for it in env["items"]:
        src_of.setdefault(it["audio"], set()).add(it["src"])
    assert all(len(v) == 1 for v in src_of.values()), src_of      # mỗi bài nghe một bản (không nhập trùng giữa đề)
    assert {p.name for p in (WEB / "audio").glob("*.mp3")} == set(src_of)   # không có file thừa
    total = sum(p.stat().st_size for p in (WEB / "audio").glob("*.mp3"))
    assert total < 4_000_000, total            # giữ nhẹ cho điện thoại (hiện ~2,4 MB)
    assert set(SCRIPTS) == set(dur), "mỗi file âm thanh phải có lời bài nghe trong listen_scripts.json để kiểm lộ đáp án"


def test_dap_an_duoc_cham_dung(env):
    for it in env["items"]:
        assert it["okAns"], it["id"]
        assert not it["wrongOpts"], (it["id"], it["wrongOpts"])
        assert not it["blankOk"], it["id"]
        assert it["ex"] and len(it["ex"]) > 10, it["id"]
        assert re.fullmatch(r"lgh-hk1-de\d\d", it["src"]) and it["pas_text"], it["id"]
        if it["t"] == "mcq":
            assert 2 <= len(it["opts"]) <= 4 and it["ans"] in it["opts"], it["id"]


def test_khong_lo_loi_bai_nghe(env):
    for it in env["items"]:
        g = grams(SCRIPTS[it["audio"]])
        leak = grams(it["pas_text"]) & g
        assert not leak, (it["id"], "đoạn văn chứa lời bài nghe", leak)
        if it["q"] not in Q_SAME_AS_SOURCE:
            leak = grams(it["q"] + " " + " ".join(it.get("opts") or [])) & g
            assert not leak, (it["id"], "câu hỏi chứa lời bài nghe", leak)
        assert "audio" not in it["pas_text"].lower()


def test_tu_dien_tat(env):
    assert all(it["dict"] for it in env["items"])


def test_menu_co_phan_nghe(env):
    pg = env["pg"]
    pg.evaluate(SETUP)
    r = pg.evaluate("""() => ({ex: EXAM_SK.includes("LISTEN"), p: SKILLS.LISTEN.p, part: PARTS[7], w: SKILLS.LISTEN.w,
      six: EXAM_SK.filter(k => k !== "LISTEN").length})""")
    assert r == {"ex": True, "p": 7, "part": "Nghe", "w": 0.5, "six": 20}
    pg.evaluate("examMenu()")
    heads = pg.evaluate("[...document.querySelectorAll('h2.parth')].map(h=>h.textContent)")
    assert len(heads) == 7 and heads[-1].endswith("Nghe"), heads
    assert pg.locator("button.sk[onclick=\"startSet('LISTEN')\"]").count() == 1


def test_bo_de_giu_bai_nghe_lien_nhau(env):
    """Làm hết các bộ Nghe (đúng hết): câu của mỗi bài nghe ra liền nhau và đúng thứ tự đề."""
    pg = env["pg"]
    pg.evaluate(SETUP)
    seq = pg.evaluate("""() => { const ids = [];
      for (let s = 0; s < 8; s++) { startSet("LISTEN"); if (!SETST) break;
        for (let k = 0; k < 12 && SETST && PR && !PR.done && document.querySelector("#chk"); k++) {
          ids.push(PR.it.id); PR.finalOK = true; PR.done = true; record(true, false, null); nextPrac(); } }
      return ids.map(id => [id, BYID[id].pas, ITEMS.indexOf(BYID[id])]); }""")
    assert len(seq) == len(env["items"]) and len({x[0] for x in seq}) == len(seq)
    order = []
    for _, pas, _ in seq:
        if not order or order[-1] != pas:
            order.append(pas)
    assert len(order) == len(set(order)), order          # mỗi bài nghe chỉ một đoạn liền
    for a, b in zip(seq, seq[1:]):
        if a[1] == b[1]:
            assert b[2] > a[2], (a, b)                    # đúng thứ tự câu trong đề


# ---------------- trình phát (HTTP + CSP như Vercel) ----------------
def test_phat_nghe_lai_cham_cau(env):
    pg = env["pg"]
    pg.evaluate(SETUP)
    pg.evaluate("LP.log.length=0;startSet('LISTEN')")
    it = pg.evaluate("PR.it")
    assert it["s"] == "LISTEN"
    assert pg.locator("#ic .lp .lp-play").count() == 1
    # thứ tự: lệnh của đề (đoạn văn) → trình phát → câu hỏi
    assert pg.evaluate("""(()=>{const p=document.querySelector('#ic .qpas'),l=document.querySelector('#ic .lp'),q=document.querySelector('#ic div.q');
      return !!(p.compareDocumentPosition(l)&4)&&!!(l.compareDocumentPosition(q)&4);})()""")
    assert pg.evaluate("document.querySelector('#ic .lp audio').getAttribute('preload')") == "metadata"
    assert pg.evaluate("document.querySelector('#ic .lp audio').paused") is True     # không tự phát
    assert pg.evaluate("document.querySelector('#ic .dict-off')!==null")              # từ điển tắt trên câu nghe
    pg.click("#ic .lp-play")
    assert wait(lambda: pg.evaluate("(()=>{const a=document.querySelector('#ic .lp audio');return !a.paused&&a.currentTime>0.4;})()"))
    assert pg.evaluate("LP.log.length") == 1
    ev = pg.evaluate("LP.log[0]")
    assert ev["item"] == it["id"] and ev["n"] == 1 and ev["replay"] is False and ev["ctx"] == "set"
    # tạm dừng rồi nghe tiếp: không tính lượt
    pg.click("#ic .lp-play")
    assert pg.evaluate("document.querySelector('#ic .lp audio').paused") is True
    pg.click("#ic .lp-play")
    assert wait(lambda: pg.evaluate("!document.querySelector('#ic .lp audio').paused"))
    assert pg.evaluate("LP.log.length") == 1
    # Nghe lại: về đầu đoạn, tính lượt mới
    wait(lambda: pg.evaluate("document.querySelector('#ic .lp audio').currentTime>1.5"))
    pg.click("#ic .lp-re")
    assert wait(lambda: pg.evaluate("LP.log.length===2"))
    assert pg.evaluate("document.querySelector('#ic .lp audio').currentTime") < 1.2
    assert pg.evaluate("LP.log[1].replay===true&&LP.log[1].n===2")
    # trả lời + chấm (mở khoá nút Kiểm tra cho nhanh)
    if it["t"] == "mcq":
        pg.click(f"#ic .opt[data-v=\"{it['ans']}\"]")
    else:
        pg.fill("#ti", it["ans"][0])
    pg.evaluate("PR.unlockAt=0")
    pg.click("#chk")
    assert "Đúng rồi" in pg.inner_text("#fb")
    # sang câu sau: tiếng câu trước tắt, trình phát mới chưa phát
    old_playing = pg.evaluate("(()=>{window.__oldA=document.querySelector('#ic .lp audio');return !__oldA.paused;})()")
    assert old_playing
    pg.evaluate("nextPrac()")
    assert pg.evaluate("__oldA.paused") is True
    assert pg.evaluate("LP.all.length") == 1
    assert pg.evaluate("document.querySelector('#ic .lp audio').paused") is True
    pg.evaluate("render('<p>x</p>')")
    assert pg.evaluate("LP.all.length") == 0
    assert not [c for c in env["csp"] if "media" in c.lower()], env["csp"]


def test_maxplays_va_mot_am_thanh_mot_luc(env):
    pg = env["pg"]
    pg.evaluate(SETUP)
    r = pg.evaluate("""() => { render('<div id="m1"></div><div id="m2"></div>');
      const it = ITEMS.find(i => i.s === "LISTEN");
      window.__p1 = audioPlayer(document.getElementById("m1"), it, {maxPlays: 1, key: "t:max", ctx: "mock"});
      window.__p2 = audioPlayer(document.getElementById("m2"), Object.assign({}, it, {clip: [2, 4]}), {key: "t:clip"});
      return LP.all.length; }""")
    assert r == 2
    pg.click("#m1 .lp-play")
    assert wait(lambda: pg.evaluate("!__p1.audio.paused"))
    assert wait(lambda: pg.evaluate("LP.plays['t:max']===1"))
    assert pg.is_disabled("#m1 .lp-re")
    assert "Em đã nghe đủ 1 lần." in pg.inner_text("#m1")
    # phát cái thứ hai → cái thứ nhất dừng; clip bắt đầu ở giây 2 và tự dừng ở giây 4
    pg.click("#m2 .lp-play")
    assert wait(lambda: pg.evaluate("!__p2.audio.paused&&LP.plays['t:clip']===1"))
    assert pg.evaluate("__p1.audio.paused") is True
    assert pg.evaluate("__p2.audio.currentTime") >= 1.9
    assert wait(lambda: pg.evaluate("__p2.audio.paused"), timeout=6)
    assert 3.8 <= pg.evaluate("__p2.audio.currentTime") <= 4.6
    assert pg.evaluate("LP.log.slice(-2).map(e=>e.ctx)") == ["mock", "prac"]
    # hết lượt: nghe nốt được (đang dở), nhưng xong rồi thì không phát lại
    pg.evaluate("__p1.audio.currentTime=__p1.audio.duration-0.3;__p1.audio.play()")
    assert wait(lambda: pg.evaluate("__p1.audio.ended"))
    assert pg.is_disabled("#m1 .lp-play")
    pg.evaluate("audioStop()")


def test_thieu_file_bao_loi(env):
    for url in (None, (WEB / "index.html").resolve().as_uri()):
        pg = env["new_page"](url)
        pg.evaluate("""() => { document.getElementById("app").innerHTML = '<div id="mx"></div>';
          window.__px = audioPlayer(document.getElementById("mx"), {id: "LISTEN-x", s: "LISTEN", audio: "khong-co-file.mp3"}, {}); }""")
        msg = "Chưa tải được âm thanh. Em kiểm tra mạng rồi bấm lại."
        assert wait(lambda: msg in pg.inner_text("#mx"))
        pg.click("#mx .lp-play")          # bấm lại: thử tải lại, vẫn báo, không lỗi JS
        time.sleep(.5)
        assert msg in pg.inner_text("#mx")
        assert pg.evaluate("LP.log.length") == 0
        # file:// có file thật: phát được (bản mở bằng file HTML không crash)
        if url:
            pg.evaluate("""() => { document.getElementById("app").innerHTML = '<div id="my"></div>';
              window.__py = audioPlayer(document.getElementById("my"), ITEMS.find(i => i.s === "LISTEN"), {}); }""")
            pg.click("#my .lp-play")
            assert wait(lambda: pg.evaluate("!__py.audio.paused"))
            pg.evaluate("audioStop()")
