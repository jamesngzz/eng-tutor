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
        pg.fill("#ti", it["ans"][0] if correct else (it["pats"][0][0] if it.get("pats") else it["ans"][0][::-1] + "q"))  # w52: câu sai thật, không phải gõ rác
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
    try:
        pg.wait_for_function("SYNC.q.length===0&&!SYNC.busy", timeout=timeout)
    except Exception:
        raise AssertionError("hàng chờ chưa gửi hết: " + json.dumps(pg.evaluate(
            "({q:SYNC.q.map(x=>x.type==='ev'?x.e.k:x.kind+' '+x.key),busy:SYNC.busy,blocked:SYNC.blocked,backoff:SYNC.backoff})"), ensure_ascii=False)[:1500])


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
    """Số sao theo reward_rules hiện tại của server (bản 3, migration 184). Test không ghim số."""
    return pg.evaluate("SYNC.srv.rules")


def vn_day():
    import datetime
    from zoneinfo import ZoneInfo
    return datetime.datetime.now(ZoneInfo("Asia/Ho_Chi_Minh")).date().isoformat()


def server_rec(code):
    """2 dạng đề server gợi ý hôm nay cho em (event recommend_shown, cid rec:<ngày>)."""
    r = db("select payload->'skills' from events where student_code=%s and cid=%s", code, "rec:" + vn_day())
    return r[0][0] if r else None


def set_rows(code):
    return db("select reason_key, kind, delta, reason from star_ledger where student_code=%s and reason_key like 'set:%%' order by created_at, id", code)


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

    R = rules(pg)
    # bản 4: không còn "thạo" theo độ chắc trên máy (mục chắc trên web do server đếm). Bộ đề 10 câu chưa từng gặp, làm kỹ
    # (5 giây/câu); em chưa mở rương hôm nay → sao chờ (dòng sổ sao delta 0, requested = bộ gợi ý / tự chọn, pending)
    slow_clock(pg)
    do_set(pg, "VOC", skip_ms=5000)
    assert "(chờ: xong nhiệm vụ hôm nay để nhận)" in pg.inner_text("#app")
    synced(pg)
    rec = server_rec(code) or []
    full = R["exam_set_rec"] if "VOC" in rec else R["exam_set_free"]
    rows = db("select kind, delta, requested, pending from star_ledger where student_code=%s and reason_key like 'set:%%'", code)
    assert rows == [("exam_set_rec" if "VOC" in rec else "exam_set_free", 0, full, True)], rows
    assert not any(k.startswith("mas:") for k in chi.ledger(code))
    pg.reload(); pg.wait_for_function("SYNC.ready")
    assert pg.evaluate("stars()") == 5
    assert pg.locator("#starCard .h2-st b").first.inner_text() == "★ 5"
    pg.wait_for_selector("#misPend")
    assert f"+{full} ⭐" in pg.inner_text("#misPend")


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
    pg.click("#starCard button:has-text('Đổi quà')")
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
    pg.click("#starCard button:has-text('Đổi quà')")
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
    """Bản 3: bộ có < 70% câu chưa từng gặp (làm lại câu cũ / làm vội) → 0 sao, thông báo "nhiều câu em làm rồi";
    đủ trần ngày → 0, thông báo trần. Server tự chấm từ câu trả lời, ghi lịch sử cả khi 0 sao."""
    code, pw = chi.new_student()
    pg = page()
    login(pg, site, code, pw); onboard(pg); diag(pg)
    slow_clock(pg)
    R = rules(pg)
    # dạng có ít câu (G_PREP 11 câu hiện sau dedup.js) để bộ thứ hai chỉ còn 1 câu mới
    do_set(pg, "G_PREP", skip_ms=12000)
    pg.wait_for_selector("text=Xong bộ")
    synced(pg)
    toast = lambda txt: pg.wait_for_selector(f".toast:has-text('{txt}')", timeout=15000)
    rec = server_rec(code) or []
    paid = R["exam_set_rec"] if "G_PREP" in rec else R["exam_set_free"]
    if paid:   # bản 4: chưa có rương hôm nay → sao chờ
        toast(f"+{paid} ⭐ (chờ: xong nhiệm vụ hôm nay để nhận)")
    # 09/12 chọn câu không lặp: còn 2 câu mới < 5 → máy không mở bộ, báo em, không ra câu cũ
    pg.evaluate("startSet('G_PREP')")
    pg.wait_for_selector("text=Dạng này em đã làm hết câu mới")
    assert pg.evaluate("SETST") is None
    # server vẫn tự chấm: giả lập bộ lỡ ra câu cũ (ví dụ máy khác chưa tải bài mới) → 0 sao (few_new)
    pg.evaluate("""()=>{const q=[...new Set(S.attempts.filter(a=>a.s==='G_PREP'&&a.mode!=='diag').map(a=>a.id))];
      window.__pc0=pickCount;window.__pi0=pickItem;
      window.pickCount=(sk,m)=>sk==='G_PREP'&&m==='set'?q.length:__pc0(sk,m);
      window.pickItem=(sk,m)=>sk==='G_PREP'&&m==='set'?BYID[q.shift()]:__pi0(sk,m);}""")
    do_set(pg, "G_PREP", skip_ms=12000)     # làm lại ngay: toàn câu cũ
    pg.wait_for_selector("text=Bộ này nhiều câu em làm rồi nên chưa có sao")
    pg.evaluate("window.pickCount=__pc0;window.pickItem=__pi0")
    synced(pg)
    toast("Bộ này nhiều câu em làm rồi nên chưa có sao. Thử bộ gợi ý nhé.")
    pg.evaluate("document.querySelectorAll('.toast').forEach(x=>x.remove())")
    do_set(pg, "SIGN")                       # câu mới nhưng bấm liền tay (< 3 giây/câu) → không tính là câu mới làm kỹ
    pg.wait_for_selector("text=Bộ này nhiều câu em làm rồi nên chưa có sao")
    synced(pg)
    toast("Bộ này nhiều câu em làm rồi nên chưa có sao")
    rows = set_rows(code)
    assert [r[2] for r in rows] == [0, 0, 0] and "(chờ:" in rows[0][3], rows
    assert all("chưa đủ 70%" in r[3] for r in rows[1:]), rows
    # đủ trần ngày (giả lập: đã có 9 sao luyện đề hôm nay) → bộ mới làm kỹ vẫn 0, có ghi lịch sử, thông báo trần
    cap = pg.evaluate("v3Cap().cap")
    db("insert into star_ledger(student_code, app, delta, requested, kind, reason, reason_key, cap_day, created_by) "
       "values (%s,'anh6-hk1',%s,%s,'review','test trần ngày','rev:TESTCAP:2',(now() at time zone 'Asia/Ho_Chi_Minh')::date,'system')", code, cap, cap)
    pg.evaluate("document.querySelectorAll('.toast').forEach(x=>x.remove())")
    do_set(pg, "COMM", skip_ms=12000)
    synced(pg)
    toast(f"Hôm nay em đủ {cap} sao bộ đề rồi. Làm tiếp vẫn được, mai lại có sao nhé.")
    last = set_rows(code)[-1]
    assert last[2] == 0 and f"đủ {cap} sao luyện đề hôm nay" in last[3], last
    st = [r[0]["kind"] for r in db("select payload from events where student_code=%s and kind='star_toast'", code)]
    assert st.count("exam_set") + st.count("exam_set_free") + st.count("exam_set_rec") >= 3, st
    ss = [r[0] for r in db("select payload from events where student_code=%s and kind='set_start'", code)]
    assert ss and all("recommended" in x for x in ss)
    pg.evaluate("examMenu()")
    assert "câu mới" in pg.locator("button.sk:has-text('Đọc hiểu') .econ-fresh").inner_text().lower()
    t = pg.inner_text("#app")
    assert "80%" not in t and f"Bộ em tự chọn: +{R['exam_set_free']} ⭐" in t


def test_goal_cards_own_and_class_numbers(page, site, chi):
    """§3.2/§4.3: thẻ Mục tiêu tuần + Mục tiêu lớp + Gợi ý hôm nay; em chỉ thấy số của mình và số chung của lớp."""
    had_rec = bool(db("select 1 from events where student_code='A6-99' and cid=%s", "rec:" + vn_day()))
    had_plan = bool(db("select 1 from events where student_code='A6-99' and cid=%s", "plan:" + vn_day()))   # bản 4: trang chủ gọi anh_today
    pg = page()
    login(pg, site, "99", "hs-a6-99")
    sid = pg.evaluate("SYNC.sid")
    try:
        if pg.locator("#rulesScr").count():
            pg.evaluate("v3RulesAck()")
        if not pg.evaluate("S.onboarded"):
            onboard(pg)
        pg.evaluate("V3.at=0;home()")
        pg.wait_for_selector("#weekCard")
        pg.wait_for_selector("#classCard")
        assert pg.locator("#goalCard").count() == 0, "bỏ thẻ 300★ cũ"
        # home2: mục tiêu tuần, mục tiêu lớp ở cột phải (sau điểm dự đoán, sao); bộ gợi ý là dòng trong "Làm thêm" (cột trái)
        ids = pg.evaluate("[...document.querySelectorAll('#homeSide .card')].map(x=>x.id).filter(x=>['predCard','starCard','weekCard','classCard'].includes(x))")
        assert ids == ["predCard", "starCard", "weekCard", "classCard"], ids
        g = pg.evaluate("V3.goals")
        assert set(g["week"]) >= {"mission_days", "mission_target", "home", "home_target", "kp_up", "kp_up_target", "days_left", "done"}
        assert set(g["klass"]) >= {"my_l2", "per_student_l2", "class_l3", "class_l3_target", "students_ok", "students_total", "deadline"}
        assert not any(k.startswith("A6-") for k in json.dumps(g).split('"')), "không có mã/số của bạn khác"
        c = pg.inner_text("#classCard")
        k = g["klass"]
        assert "Mục tiêu lớp: đi ăn lẩu" in c and f"Cả lớp: {k['students_ok']}/{k['students_total']} bạn đã đủ {k['per_student_l2']} mục" in c
        assert f"{k['my_l2']} / {k['per_student_l2']} mục" in c and "Tài khoản thử" in c
        w = pg.inner_text("#weekCard")
        cd = (pg.evaluate("misToday()") or {}).get("week", {}).get("chest_days", 0)   # bản 4: ngày có rương thay "Xong nhiệm vụ"
        assert f"{cd} / 5 ngày" in w and f"{g['week']['home']} / {g['week']['home_target']} bài" in w
        rec = pg.evaluate("V3.rec")
        assert rec["day"] == vn_day() and len(rec["skills"]) == 2 and server_rec("A6-99") == rec["skills"]
        left = pg.evaluate("(h2RecLeft()||[]).map(k=>SKILLS[k].n)")
        assert all(n in pg.inner_text("#homeMain") for n in left), left
        synced(pg)
        gv = [r[0]["which"] for r in db("select payload from events where student_code='A6-99' and sid=%s and kind='goal_view'", sid)]
        assert sorted(gv) == ["class", "week"]
    finally:
        db("delete from events where student_code='A6-99' and sid=%s", sid)
        if not had_rec:
            db("delete from events where student_code='A6-99' and cid=%s", "rec:" + vn_day())
        if not had_plan:
            db("delete from events where student_code='A6-99' and cid=%s", "plan:" + vn_day())


def test_rules_screen_once_ack_reopen(page, site, chi):
    """§4.1/§7.6: màn luật mới hiện một lần cho em đã học trước ngày đổi luật, có rules_ack, xem lại ở Quà › Cách kiếm sao.
    Số trên màn lấy từ reward_rules (test đổi số trên máy: test_v3.py)."""
    code, pw = chi.new_student()
    pg = page()
    login(pg, site, code, pw); onboard(pg)
    assert pg.locator("#rulesScr").count() == 0, "em mới không cần màn vì sao chị đổi"
    pg.click("button:has-text('Bắt đầu')")
    for _ in range(3):
        it = pg.evaluate("BYID[S.kd.cur]"); answer(pg, it); pg.click("#chk")
    pg.evaluate("delete S.rulesAck;save();home()")   # giả lập em đã học trên web trước ngày đổi luật
    R = rules(pg)
    pg.wait_for_selector("#rulesScr")
    t = pg.inner_text("#rulesScr")
    assert f"mỗi ô +{R['mis_p1']} sao" in t and f"mở rương +{R['chest']} sao" in t   # bản 4
    assert f"bộ chị gợi ý +{R['exam_set_rec']} sao, bộ em tự chọn +{R['exam_set_free']} sao" in t and "sao chờ" in t
    rc = pg.evaluate("SYNC.srv.rate_change")
    assert (pg.locator("#rulesScr .v3-page").count() == 3) == bool(rc)
    while pg.locator("#rulesScr").count():
        pg.click("#rulesNext")
    synced(pg)
    ack = db("select payload from events where student_code=%s and kind='rules_ack'", code)
    assert len(ack) == 1 and ack[0][0]["version"] == pg.evaluate("SYNC.srv.settings.rules_version") == 4
    pg.evaluate("saveState()")
    pg.wait_for_function("!(JSON.parse(localStorage.getItem('anh6_meta')||'{}').dirty)")
    pg.reload(); pg.wait_for_function("SYNC.ready")
    pg.evaluate("home()")
    assert pg.locator("#rulesScr").count() == 0, "chỉ hiện một lần"
    pg.click("#starCard button:has-text('Đổi quà')")
    pg.click("#earnBtn")
    e = pg.inner_text("#app")
    cap = pg.evaluate("SYNC.srv.today_cap")
    assert f"Hôm nay: {cap['used']}/{cap['cap']} sao bộ đề" in e and "Quên không bị trừ sao." in e
    pg.click("text=Xem lại thông báo luật mới")
    pg.wait_for_selector("#rulesScr")
    while pg.locator("#rulesScr").count():
        pg.click("#rulesNext")
    synced(pg)
    assert len(db("select 1 from events where student_code=%s and kind='rules_ack'", code)) == 1
