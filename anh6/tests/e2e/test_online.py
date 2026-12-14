"""e2e chế độ mở bằng link (PLAN 9.3), chạy trên Supabase local + build/local/index.html.
Cần `supabase start` và seed.local.sql (chị test chi@test.local). Bỏ qua nếu Supabase local không chạy."""
import functools, http.server, json, random, string, subprocess, sys, threading, time, urllib.error, urllib.request
import pytest
from playwright.sync_api import sync_playwright

from legacy_runner import ANH6

API = "http://127.0.0.1:54321"
KEY = "sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH"
# khoá service DEMO mặc định của `supabase start` (công khai, chỉ chạy trên máy local) — chỉ để tạo user test
LOCAL_SERVICE = ("eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0"
                 ".EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU")


# ---------- REST (vai chị) ----------
def rest(method, path, body=None, jwt=None, key=KEY):
    h = {"apikey": key, "Content-Type": "application/json"}
    if jwt:
        h["Authorization"] = "Bearer " + jwt
    req = urllib.request.Request(API + path, json.dumps(body).encode() if body is not None else None, h, method=method)
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            t = r.read()
            return json.loads(t) if t else None
    except urllib.error.HTTPError as e:
        raise AssertionError(f"{path}: {e.code} {e.read()[:300]}")


@pytest.fixture(scope="session")
def chi():
    try:
        jwt = rest("POST", "/auth/v1/token?grant_type=password", {"email": "chi@test.local", "password": "matkhau-test"})["access_token"]
    except Exception:
        pytest.skip("Supabase local chưa chạy")

    class Chi:
        def rpc(self, fn, **kw):
            return rest("POST", "/rest/v1/rpc/" + fn, kw, jwt)

        def get(self, q):
            return rest("GET", "/rest/v1/" + q, None, jwt)

        def new_student(self, clc=False):
            code = "E2E-" + "".join(random.choices(string.ascii_uppercase + string.digits, k=6))
            pw = "pw-" + "".join(random.choices(string.ascii_lowercase, k=8))
            rest("POST", "/auth/v1/admin/users", {"email": code.lower() + "@anh6.example.com", "password": pw, "email_confirm": True},
                 LOCAL_SERVICE, LOCAL_SERVICE)
            self.rpc("anh_create_student", p_code=code, p_clc=clc)
            return code, pw

        def answers(self, code):
            return self.get(f"events?student_code=eq.{code}&kind=eq.answer&select=cid,payload")

        def ledger(self, code):
            return {r["reason_key"]: r["delta"] for r in self.get(f"star_ledger?student_code=eq.{code}&select=reason_key,delta")}
    return Chi()


@pytest.fixture(scope="module")
def site():
    subprocess.run([sys.executable, str(ANH6 / "build.py"), "--env", "local"], check=True, capture_output=True)
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ANH6 / "build" / "local"))
    h.log_message = lambda *a: None
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    yield f"http://127.0.0.1:{srv.server_port}/index.html"
    srv.shutdown()


@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as p:
        b = p.chromium.launch()
        yield b
        b.close()


@pytest.fixture
def page(browser):
    ctxs, errs = [], []

    def make():
        c = browser.new_context(viewport={"width": 390, "height": 844}, timezone_id="Asia/Ho_Chi_Minh")
        # Font Google (@import trong shell.html) đi qua mạng ngoài: khi mạng chập chờn, sự kiện "load" treo tới 30s
        # → goto/click timeout. Test không cần font thật: trả CSS rỗng, trang dùng font dự phòng (display=swap như máy em mất mạng).
        c.route("https://fonts.googleapis.com/**", lambda r: r.fulfill(status=200, content_type="text/css", body=""))
        c.route("https://fonts.gstatic.com/**", lambda r: r.abort())
        pg = c.new_page()
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("console", lambda m: m.type == "error" and "favicon" not in m.text and "Failed to load resource" not in m.text and errs.append(m.text))
        pg.on("dialog", lambda d: d.accept())
        ctxs.append(c)
        return pg
    yield make
    for c in ctxs:
        c.close()
    assert errs == [], errs


# ---------- thao tác như em ----------
def answer(pg, it, correct=True):
    if it["t"] in ("mcq", "err"):
        if correct:
            pg.locator(f'.opt[data-v="{it["ans"]}"]').first.click()
        else:
            en = pg.locator(".opt:not([disabled])")
            for j in range(en.count()):
                if en.nth(j).get_attribute("data-v") != it["ans"]:
                    en.nth(j).click()
                    break
    elif it["t"] == "txt":
        pg.fill("#ti", it["ans"][0] if correct else (it["pats"][0][0] if it.get("pats") else "zzz"))
    else:
        if pg.locator("#slot .tile").count():
            pg.click("text=Xếp lại")
        tl = pg.evaluate("curOpts.order")
        s, used = it["ans"][0], set()
        if correct:
            while s:
                for k, w in enumerate(tl):
                    if k not in used and (s.startswith(w + " ") or s == w):
                        pg.locator(f'.tile[data-k="{k}"]').click(); used.add(k); s = s[len(w):].lstrip(); break
                else:
                    break
        else:
            for k in reversed(range(len(tl))):
                pg.locator(f'.tile[data-k="{k}"]').click()
            if pg.evaluate("isCorrect(BYID[S.kd?S.kd.cur:PR.it.id],sel)"):
                pg.click("text=Xếp lại")
                for k in range(len(tl)):
                    pg.locator(f'.tile[data-k="{k}"]').click()


def login(pg, site, code, pw, goto=True):
    if goto:
        pg.goto(site)
    pg.fill("#lc", code); pg.fill("#lp", pw); pg.click("#lbtn")
    pg.wait_for_function("typeof SYNC!=='undefined'&&SYNC.ready")


def onboard(pg):
    pg.click("button:has-text('Tiếp')"); pg.click("button:has-text('Tiếp')"); pg.click("text=Em hiểu rồi")


def diag(pg, wrong=(), limit=200):
    """Làm bài dò; mục trong `wrong` trả lời sai và giữ nguyên. Trả số câu đã nộp."""
    pg.click("button:has-text('Bắt đầu')")
    n = 0
    while pg.locator("#chk").count() and n < limit:
        it = pg.evaluate("BYID[S.kd.cur]")
        answer(pg, it, it["s"] not in wrong)
        pg.click("#chk")
        # kdStage là biến toàn cục, engine không đặt lại khi bài dò kết thúc → chỉ tin nó khi còn đang dò.
        if pg.evaluate("!!(S.kd&&!S.kd.done)&&kdStage===2"):
            # nút nằm trong #act; "text=Em giữ nguyên" khớp cả lời gợi ý trong #fb (đứng trước) nên sẽ bấm nhầm vào chữ
            keep = pg.locator("#act button:has-text('Em giữ nguyên')")
            assert keep.count() == 1, (it, pg.evaluate("document.getElementById('app').innerText.slice(0,600)"))
            keep.click()
        n += 1
    return n


def synced(pg, timeout=20000):
    pg.evaluate("SYNC.backoff=0;flush()")
    pg.wait_for_function("SYNC.q.length===0&&!SYNC.busy", timeout=timeout)


def slow_clock(pg):
    """Cho đồng hồ trong trang chạy nhanh hơn theo ý test (giả lập em đọc kỹ mỗi câu)."""
    pg.evaluate("(()=>{if(window.__skip)return;const o=Date.now.bind(Date);let off=0;window.__skip=ms=>{off+=ms};Date.now=()=>o()+off;})()")


def give_up(pg):
    """10/12: "Em không hiểu" khi chưa thử thì chưa cho đáp án → thử sai một lần rồi mới có lời giải."""
    pg.click("text=Em không hiểu")
    if not pg.evaluate("PR.done"):   # 10/12: không còn bước "Em sai vì sao?": sai lần 2 là ghi bài, hiện lời giải
        answer(pg, pg.evaluate("PR.it"), False); pg.click("#chk")
    assert pg.evaluate("PR.done")


def do_set(pg, sk, skip_ms=0, correct=True):
    pg.evaluate(f"startSet('{sk}')")
    while pg.evaluate("!!SETST"):
        if skip_ms:
            pg.evaluate(f"__skip({skip_ms})")
        answer(pg, pg.evaluate("PR.it"), correct); pg.click("#chk")
        if not correct and pg.locator("#chk").count():
            give_up(pg)
        if pg.evaluate("!!SETST"):
            pg.evaluate("nextPrac()")


def db(q, *args):
    """SQL thẳng vào Supabase local (chỉ để giả lập 'đã qua vài ngày' theo giờ server)."""
    psycopg2 = pytest.importorskip("psycopg2")
    c = psycopg2.connect("postgresql://postgres:postgres@127.0.0.1:54322/postgres")
    try:
        with c, c.cursor() as cur:
            cur.execute(q, args)
            return cur.fetchall() if cur.description else None
    finally:
        c.close()


def rules(pg):
    """Số sao theo reward_rules hiện tại của server (T-027/182 đổi số: thạo, bộ đề, nhớ lâu = 0). Test không ghim số cũ."""
    return pg.evaluate("SYNC.srv.rules")


def master(pg, sk, limit=25):
    # 10/12: thạo theo độ chắc; câu làm vội không tính → giả lập em nghĩ 9 giây mỗi câu
    slow_clock(pg)
    for _ in range(limit):
        if pg.evaluate(f"!!(S.mastery['{sk}']&&S.mastery['{sk}'].mastered)"):
            return
        pg.evaluate(f"S.lessonSeen=Object.assign(S.lessonSeen||{{}},{{'{sk}':1}});practiceSkill('{sk}')")
        pg.evaluate("__skip(9000)")
        answer(pg, pg.evaluate("PR.it")); pg.click("#chk")
    raise AssertionError("không thạo được " + sk)


# ---------- tests ----------
def test_link_diag_mastery_set_stars(page, site, chi):
    code, pw = chi.new_student()
    pg = page()
    login(pg, site, code, pw)
    assert pg.locator("button:has-text('Chị xem')").count() == 0, "không có nút vào trang chị"
    onboard(pg)
    n = diag(pg, wrong={"SVA"})
    # bài tự lưu lên server: không còn nút copy JSON "Gửi kết quả cho chị" (màn kết quả dò + trang chủ)
    assert pg.locator('[onclick="exportData()"]').count() == 0 and pg.locator("text=Gửi kết quả cho chị").count() == 0
    pg.evaluate("home()")
    assert pg.locator('[onclick="exportData()"]').count() == 0 and pg.locator("text=Gửi kết quả cho chị").count() == 0
    assert pg.evaluate("S.kd.res.SVA.status") == "HONG"
    synced(pg)
    assert len(chi.answers(code)) == pg.evaluate("S.attempts.length") > 0
    st = {r["payload"]["kp"]: r["payload"]["status"] for r in chi.get(f"events?student_code=eq.{code}&kind=eq.diag_kp_result&select=payload")}
    assert st["SVA"] == "HONG" and len(st) == 33
    assert chi.ledger(code) == {"diag": 5}

    # luyện chỗ hổng đến thạo → +1 (thạo tạm, luật 160; 10/12: thạo theo độ chắc, không làm vội)
    master(pg, "SVA")
    synced(pg)
    R = rules(pg)
    assert chi.ledger(code).get("mas:SVA") == R["kp_mastered"]

    # bộ đề 10 câu mới, làm kỹ (5 giây/câu), đúng hết → đủ sao bộ + thưởng (luật hiện tại: 0)
    slow_clock(pg)
    do_set(pg, "VOC", skip_ms=5000)
    synced(pg)
    sets = [v for k, v in chi.ledger(code).items() if k.startswith("set:")]
    full = R["exam_set"] + R["exam_set_bonus"]
    assert sets == [full]
    assert chi.ledger(code).get("mas:VOC") == R["kp_mastered"], "đúng 3 câu liền của dạng đề cũng là thạo (có lịch ôn lại)"
    pg.reload(); pg.wait_for_function("SYNC.ready")
    total = 5 + R["kp_mastered"] + full + R["kp_mastered"]
    assert pg.evaluate("stars()") == total
    assert pg.locator(".starbox .num").first.inner_text() == f"★ {total}"


def test_offline_10_answers_no_loss_no_dup(page, site, chi):
    code, pw = chi.new_student()
    pg = page()
    login(pg, site, code, pw)
    onboard(pg)
    pg.click("button:has-text('Bắt đầu')")
    synced(pg)
    pg.route("**/rest/v1/**", lambda r: r.abort())
    for _ in range(10):
        it = pg.evaluate("BYID[S.kd.cur]"); answer(pg, it); pg.click("#chk")
    # lần gửi đầu chạy 2 giây sau câu cuối (schedule(2000)) rồi mới báo chờ mạng: chờ theo điều kiện, không ngủ cố định
    pg.wait_for_function("(document.getElementById('syncdot')||{}).innerText?.includes('Đang chờ mạng')", timeout=10000)
    assert "Đang chờ mạng" in pg.locator("#syncdot").inner_text()
    assert chi.answers(code) == []
    pg.unroute("**/rest/v1/**")
    synced(pg)
    pg.evaluate("SYNC.q.push(...JSON.parse(localStorage.getItem('anh6_q')||'[]'))")  # gửi lại cả thứ đã gửi: không trùng
    synced(pg)
    a = chi.answers(code)
    assert len(a) == 10 and len({x["cid"] for x in a}) == 10


def test_two_devices_same_student(page, site, chi):
    code, pw = chi.new_student()
    a, b = page(), page()
    # đăng nhập cả hai máy trước: nếu máy b đăng nhập sau khi máy a đã tự lưu (debounce 15s) thì b nhận bài của a
    # (đúng thiết kế) và không còn màn chào → onboard(b) hỏng tuỳ tốc độ máy
    for pg in (a, b):
        login(pg, site, code, pw)
    for pg in (a, b):
        onboard(pg); pg.click("button:has-text('Bắt đầu')")
    for pg in (a, b):
        for _ in range(3):
            it = pg.evaluate("BYID[S.kd.cur]"); answer(pg, it); pg.click("#chk")
    for pg in (a, b):
        synced(pg)
    assert len(chi.answers(code)) == 6


LEGACY_STATE = """(code)=>{const T=Date.now()-2*86400000;const res={};KP_ORDER.forEach((k,i)=>res[k]={probes:[{id:ITEMS.find(x=>x.s===k&&x.kind==='kp').id,out:'R'}],status:'VUNG'});
 return {app:'anh6-hk1',v:2,clc:false,code,created:T,where:'nha',onboarded:true,nick:'Meo',
  attempts:[{id:'SVA-01',s:'SVA',mode:'diag',ts:T+1,first:true,correct:true,resp:'goes',ms:5000,tabs:0,where:'nha'},
            {id:'VOC-01',s:'VOC',mode:'prac',scope:'exam',ts:T+2,first:false,correct:true,resp:'a | b',hints:1,ms:9000,tabs:0,where:'nha'}],
  kd:{queue:KP_ORDER.slice(),pos:KP_ORDER.length,res,used:{},done:true,mainAt:T+100,ended:T+100},
  mastery:{SVA:{streak:3,mastered:T+200,stage:1,due:T+200+2*86400000}},flags:[],cool:{},
  starLog:[{t:T+200,n:2,why:'Thạo mục SVA',key:'mas:SVA'},{t:T+300,n:3,why:'Xong bộ',key:'set:'+(T+300)}],
  sets:[{sk:'VOC',n:10,first:8,ts:T+300}],
  myGifts:[{id:'c'+(T+400),name:'Gấu',link:'https://shopee.vn/x',price:85000,stars:22,emoji:'🎁',custom:true,ts:T+400}],
  redeem:[{gid:'sticker',name:'Sticker',stars:3,ts:T+500,status:'cho'},{gid:'truyen',name:'Truyện',stars:5,ts:T+600,status:'huy'}],
  notes:{SVA:{count:1,first:T,last:T,ex:{q:'q',resp:'r',ans:'a'}}},words:[{w:'quiet',m:'yên tĩnh',pas:Object.keys(GLOSS)[0],ts:T}]};}"""


def test_legacy_import_no_double_stars(page, site, chi):
    code, pw = chi.new_student()
    pg = page()
    pg.goto(site)  # không link: như bản cũ
    old = pg.evaluate(f"JSON.stringify(({LEGACY_STATE})({json.dumps(code)}))")  # cùng một bản dữ liệu cũ cho cả 2 lần
    pg.evaluate("s=>localStorage.setItem('anh6hk1_v2',s)", old)
    login(pg, site, code, pw, goto=False)
    synced(pg)
    # bài "cũ" trong fixture có giờ = bây giờ (sau legacy_cutoff) → server tính theo luật hiện tại, không theo legacy_amounts
    R = rules(pg)
    # bộ cũ: câu trả lời của bộ không nằm trong events dưới set_cid của bộ → server tự chấm ra 0 (từ khi qua legacy_cutoff)
    mas, st = R["kp_mastered"], 0
    assert chi.ledger(code) == {"diag": 5, "mas:SVA": mas, pg.evaluate("'set:'+S.sets[0].ts"): st}
    assert pg.evaluate("stars()") == 5 + mas + st - 3  # sticker đang chờ trao
    assert pg.evaluate("S.myGifts.map(g=>[g.name,g.stars])") == [["Gấu", 22]]
    assert len(chi.answers(code)) == 2
    # chạy lại chuyển dữ liệu (máy còn bản cũ chưa đánh dấu) → không cộng trùng
    pg.evaluate("s=>localStorage.setItem('anh6hk1_v2',s)", old)
    pg.goto(site); pg.wait_for_function("SYNC.ready&&S.legacy_imported")
    synced(pg)
    assert sum(chi.ledger(code).values()) == 5 + mas + st
    assert len(chi.get(f"redemptions?student_code=eq.{code}&select=id")) == 1
    assert len(chi.answers(code)) == 2


def test_gift_add_redeem_teacher_gives(page, site, chi):
    code, pw = chi.new_student()
    chi.rpc("anh_adjust_stars", p_code=code, p_delta=10, p_reason="sao test")
    pg = page()
    login(pg, site, code, pw); onboard(pg)
    pg.click(".starbox button:has-text('Đổi quà')")
    pg.click("text=+ Thêm quà mới")
    pg.fill("#gl1", "https://shopee.vn/Gau-bong-Kuromi-i.1.2"); pg.fill("#gl3", "85000")
    pg.click("text=Lưu vào danh sách quà của em")
    pg.wait_for_selector("button.gift:has-text('Gau bong Kuromi')")
    g = chi.get(f"gifts?owner_code=eq.{code}&select=name,stars,url_ok")
    assert g == [{"name": "Gau bong Kuromi", "stars": 22, "url_ok": True}]
    pg.click("button.gift:has-text('Sticker')"); pg.click("text=Xin đổi quà")
    pg.wait_for_selector("text=Đang chờ chị trao")
    assert pg.evaluate("stars()") == 7
    rid = chi.get(f"redemptions?student_code=eq.{code}&select=id")[0]["id"]
    chi.rpc("anh_decide_redemption", p_id=rid, p_status="given")
    pg.reload(); pg.wait_for_function("SYNC.ready")
    assert pg.evaluate("stars()") == 7, "đã trao không trừ thêm"
    pg.route("**/rest/v1/**", lambda r: r.abort())
    pg.click(".starbox button:has-text('Đổi quà')")
    msgs = []
    pg.on("dialog", lambda d: msgs.append(d.message))
    pg.click("button.gift:has-text('Sticker')"); pg.click("text=Xin đổi quà")
    off = "Cần có mạng để đổi quà. Bài làm của em vẫn được lưu."
    for _ in range(100):  # chờ hộp thoại báo lỗi mạng (sau hộp xác nhận), tối đa 5s, thay vì ngủ cố định 500ms
        if off in msgs:
            break
        pg.wait_for_timeout(50)
    assert off in msgs, msgs


def test_login_required_and_errors(page, site, chi):
    code, pw = chi.new_student()
    pg = page()
    pg.goto(site + "?t=abc")  # link cũ: không còn tác dụng
    assert "t=" not in pg.url
    assert pg.locator("#lc").count() == 1 and pg.locator("#cd").count() == 0
    assert pg.evaluate("S") is None
    pg.fill("#lc", code); pg.fill("#lp", "sai-mat-khau"); pg.click("#lbtn")
    pg.wait_for_selector("text=Sai mã hoặc mật khẩu. Em kiểm tra lại, hoặc nhắn chị.")
    login(pg, site, code, pw, goto=False)
    assert pg.evaluate("S.code") == code


def test_session_remembered_and_logout(page, site, chi):
    code, pw = chi.new_student()
    pg = page()
    login(pg, site, code, pw); onboard(pg)
    pg.goto(site)  # mở lại: không phải đăng nhập
    pg.wait_for_function("SYNC.ready")
    assert pg.evaluate("S.code") == code
    pg.click("button:has-text('Đăng xuất')")
    pg.wait_for_selector("#lc")
    assert pg.evaluate("localStorage.getItem('anh6_session')") is None


def test_short_code_login(page, site):
    pg = page()
    login(pg, site, "99", "hs-a6-99")  # em test A6-99 (seed local): gõ "99" là đủ
    assert pg.evaluate("S.code") == "A6-99"


def test_expired_access_token_refreshes(page, site, chi):
    code, pw = chi.new_student()
    pg = page()
    login(pg, site, code, pw); onboard(pg)
    pg.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('anh6_session'));s.expires_at=1;s.access_token='hong';localStorage.setItem('anh6_session',JSON.stringify(s));})()")
    pg.click("button:has-text('Bắt đầu')")
    it = pg.evaluate("BYID[S.kd.cur]"); answer(pg, it); pg.click("#chk")
    synced(pg)
    assert len(chi.answers(code)) == 1


def test_student_bundle_has_no_private_data():
    html = (ANH6 / "web" / "index.html").read_text(encoding="utf-8")
    legacy = (ANH6 / "legacy" / "anh6-on-hk1.html").read_text(encoding="utf-8")
    import re
    paper = re.search(r"const PAPER=\{(.*?)\n\};", legacy, re.S).group(1)
    for s in re.findall(r'note:"([^"]{20,})"', paper):
        assert s not in html
    assert "STARS_START={\"A6" not in html and '"A6-01":51' not in html


def test_set_old_or_rushed_items_few_stars(page, site, chi):
    """Bộ đề: làm lại câu cũ ngay / làm vội → 0 sao, có giải thích; server tự chấm từ câu trả lời."""
    code, pw = chi.new_student()
    pg = page()
    login(pg, site, code, pw); onboard(pg); diag(pg)
    slow_clock(pg)
    # dạng có ít câu (G_PREP 11 câu hiện sau dedup.js) để bộ thứ hai chỉ còn 1 câu mới; R_COMP từ 09/12 có >100 câu nên bộ 2 toàn câu mới
    do_set(pg, "G_PREP", skip_ms=12000)
    pg.wait_for_selector("text=Xong bộ")
    # 09/12 chọn câu không lặp: còn 2 câu mới < 5 → máy không mở bộ, báo em, không ra câu cũ
    pg.evaluate("startSet('G_PREP')")
    pg.wait_for_selector("text=Dạng này em đã làm hết câu mới")
    assert pg.evaluate("SETST") is None
    # server vẫn tự chấm: giả lập bộ lỡ ra câu cũ (ví dụ máy khác chưa tải bài mới) → 0 sao, có giải thích
    pg.evaluate("""()=>{const q=[...new Set(S.attempts.filter(a=>a.s==='G_PREP'&&a.mode!=='diag').map(a=>a.id))];
      window.__pc0=pickCount;window.__pi0=pickItem;
      window.pickCount=(sk,m)=>sk==='G_PREP'&&m==='set'?q.length:__pc0(sk,m);
      window.pickItem=(sk,m)=>sk==='G_PREP'&&m==='set'?BYID[q.shift()]:__pi0(sk,m);}""")
    R = rules(pg)
    paid = R["exam_set"] + R["exam_set_bonus"] > 0   # 182: bộ đề 0 sao → màn xong bộ chỉ nói "không có sao", lý do vẫn ghi ở server
    do_set(pg, "G_PREP", skip_ms=12000)     # làm lại ngay: toàn câu cũ
    pg.wait_for_selector("text=câu em đã làm trong 3 ngày qua" if paid else "text=Bộ dạng đề không có sao")
    pg.evaluate("window.pickCount=__pc0;window.pickItem=__pi0")
    do_set(pg, "SIGN")                       # câu mới nhưng bấm liền tay (< 3 giây/câu)
    pg.wait_for_selector("text=làm vội" if paid else "text=Bộ dạng đề không có sao")
    synced(pg)
    rows = {r["reason_key"]: r for r in chi.get(f"star_ledger?student_code=eq.{code}&kind=eq.exam_set&select=reason_key,delta,reason,created_at&order=created_at")}
    deltas = [r["delta"] for r in sorted(rows.values(), key=lambda r: r["created_at"])]
    assert deltas == [R["exam_set"] + R["exam_set_bonus"], 0, 0], rows
    assert any("câu đã làm trong 3 ngày qua" in r["reason"] for r in rows.values())
    assert any("câu làm vội" in r["reason"] for r in rows.values())
    pg.evaluate("examMenu()")
    assert "câu mới" in pg.locator("button.sk:has-text('Đọc hiểu') .econ-fresh").inner_text().lower()


def test_review_due_reward_and_lapse_penalty(page, site, chi):
    """Thạo +1; 'qua 3 ngày' (giờ server lùi lại) → thẻ ôn lại; nhớ đúng +2; quên −2 do server tự ghi; luyện lại → vòng 2."""
    code, pw = chi.new_student()
    pg = page()
    login(pg, site, code, pw); onboard(pg)
    diag(pg, wrong={"SVA", "DO"})
    master(pg, "SVA"); master(pg, "DO")
    synced(pg)
    R = rules(pg)
    assert chi.ledger(code) == {"diag": 5, "mas:SVA": R["kp_mastered"], "mas:DO": R["kp_mastered"]}
    # chưa đến hạn: thẻ chỉ báo "sắp đến hạn"
    pg.evaluate("home()")
    assert pg.locator("#reviewCard:has-text('Sắp đến hạn ôn lại')").count() == 1
    assert pg.locator("#reviewCard button").count() == 0
    # qua 3 ngày: lùi giờ server của dòng "thạo" và hạn ôn trên máy em
    db("update star_ledger set created_at = created_at - interval '3 days' where student_code = %s and reason_key like 'mas:%%'", code)
    # bài đã làm cũng lùi 3 ngày (09/12 chọn câu không lặp: câu làm trong 2–3 ngày qua không được hỏi ôn / luyện lại)
    pg.evaluate("S.attempts.forEach(a=>{a.ts-=3*DAY});['SVA','DO'].forEach(k=>{S.mastery[k].mastered-=3*DAY;S.mastery[k].due=Date.now()-1000});save();home()")
    pg.wait_for_selector("#reviewCard:has-text('2 mục đến hạn ôn lại')")
    assert pg.locator("#goalCard").count() == 1
    pg.click("#reviewCard button:has-text('Ôn ngay')")
    seen = []
    for _ in range(6):
        if pg.locator("text=Xong phần ôn lại").count():
            break
        sk, mode = pg.evaluate("[PR.it.s, PR.mode]")
        if mode == "review":
            seen.append(sk)
            assert "quên" in pg.locator(".mut:has-text('Ôn lại mục em đã thạo')").first.inner_text()
        if sk == "DO" and mode == "review":
            give_up(pg)
            synced(pg)
            pg.wait_for_selector(".toast:has-text('em quên mất rồi')")
        else:  # nhớ đúng SVA; câu luyện lại DO (cùng mục, sau khi sai) làm đúng
            answer(pg, pg.evaluate("PR.it")); pg.click("#chk")
        pg.click("button:has-text('Câu tiếp')")
    assert sorted(seen) == ["DO", "SVA"]
    pg.wait_for_selector("text=Xong phần ôn lại")
    synced(pg)
    L = chi.ledger(code)
    assert L["rev:SVA:2"] == R["review"] and L["lapse:DO:1"] == R["lapse"]
    assert pg.evaluate("stars()") == 5 + 2 * R["kp_mastered"] + R["review"] + R["lapse"]
    # luyện lại DO cho thạo → vòng 2, lại +1
    master(pg, "DO")
    synced(pg)
    assert chi.ledger(code)["mas:DO:2"] == R["kp_mastered"]
    pg.evaluate("starsHistory()")
    assert pg.locator(".hist:has-text('Quên mục')").count() == 1 and pg.locator(".hist .n.neg:has-text('−2')").count() == 1


def test_team_goal_card(page, site, chi):
    pg = page()
    login(pg, site, "99", "hs-a6-99")
    if not pg.evaluate("S.onboarded"):
        onboard(pg)
    pg.evaluate("home()")
    card = pg.locator("#goalCard")
    card.wait_for()
    t = card.inner_text()
    assert "Đi ăn lẩu cả lớp" in t and "/ 300 ★" in t and "Tài khoản thử" in t
    team = pg.evaluate("SYNC.srv.team")
    assert set(team) >= {"stars_total", "my_stars", "n_reached", "score_need", "days_left"}
    assert "A6-0" not in json.dumps(team)
