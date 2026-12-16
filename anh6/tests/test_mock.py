"""M2 · đề thi thử có giờ (M2_CONTRACT §1–3, §5) trên bản em, không mạng.

Kho đề thi thử không bao giờ ra ở ITEMS / KP_EXTRA / nhiệm vụ / bộ đề; ghép đề phủ mọi phần, chỉ câu chưa gặp, ô đọc hiểu từ một đoạn;
chấm điểm theo điểm phần; màn làm bài không báo đúng sai / gợi ý / tra từ; nộp → event answer (mode mock) + mock_submit + xin sao;
trang chủ: thẻ Đề thi thử, điểm dự đoán = trung bình 2 đề gần nhất, thẻ "Phần em mất nhiều điểm nhất".
Đồng bộ giả (SYNC.on, SYNC.blocked) như test_v4.py; anh_mock_start giả bằng cách thay rpc."""
import pytest

from test_v4 import pg, setup, evs, claims, toasts  # noqa: F401  (fixture + trợ giúp dùng chung)

POOL_SRCS = ["tvhl-bo10-de04", "vj-hat-mon-2526", "vj-duc-giang-2526"]
# anh_mock_start giả: server bắt đầu bây giờ, hạn 60 phút
FAKE_RPC = """()=>{window.__rpc0=window.__rpc0||rpc;window.rpc=async(fn,a)=>{if(fn==="anh_mock_start"){window.__mockArgs=a;const t=Date.now();
 return{ok:true,mock_id:a.p_mock.mock_id,started_at:new Date(t).toISOString(),deadline:new Date(t+3600e3).toISOString(),minutes:60,server_time:new Date(t).toISOString()};}
 if(fn==="anh_mocks")return window.__mocks||{daily:2,minutes:60,stars:5,today_count:0,mocks:[],structure:null};
 if(fn==="anh_today")return MIS.data;throw{code:"offline"};};}"""


def compose(pg, seen="()=>false"):
    return pg.evaluate(f"(()=>{{const s={seen};return mkCompose(MOCK_DEF,id=>s(id));}})()")


# ---------------- kho đề thi thử ----------------
def test_kho_de_thi_thu_rut_khoi_items(pg):
    setup(pg)
    r = pg.evaluate("""(srcs)=>{const S2=new Set(srcs),P=MOCK_POOL;
     const all=Object.values(BYID).filter(i=>S2.has(i.src)&&!HIDDEN_IDS[i.id]).map(i=>i.id);
     return{n:MOCK_ITEMS.length,all:all.length,same:all.every(id=>P.has(id)),
      inItems:ITEMS.filter(i=>P.has(i.id)||S2.has(i.src)).length,
      pasInItems:ITEMS.filter(i=>(i.pas&&MOCK_PASSAGES.has(i.pas))||(i.pas2&&MOCK_PASSAGES.has(i.pas2))).length,
      byid:MOCK_ITEMS.every(i=>BYID[i.id]===i),
      kpExtra:Object.keys(KPS).flatMap(k=>skPool(k).map(i=>i.id)).filter(id=>P.has(id)).length,
      setPick:EXAM_SK.flatMap(sk=>pickTiers(sk,'set').flat().map(i=>i.id)).filter(id=>P.has(id)).length,
      pracPick:EXAM_SK.concat(Object.keys(KPS)).flatMap(sk=>pickTiers(sk,'prac').flat().map(i=>i.id)).filter(id=>P.has(id)).length,
      fresh:Object.keys(KPS).flatMap(k=>v4Fresh(k).map(i=>i.id)).filter(id=>P.has(id)).length,
      excl:[...P].every(id=>v4Excl(id)),
      kpRefs:Object.values(KP_EXTRA).flat().filter(id=>P.has(id)).length}}""", POOL_SRCS)
    assert r["n"] == 61 and r["all"] == 61 and r["same"], r
    assert r["inItems"] == 0 and r["pasInItems"] == 0, "câu kho và câu cùng đoạn văn không còn trong ITEMS"
    assert r["byid"], "BYID giữ câu kho (chấm, xem lại)"
    assert r["kpRefs"] == 0, "KP_EXTRA không còn trỏ tới câu kho"
    for k in ("kpExtra", "setPick", "pracPick", "fresh"):
        assert r[k] == 0, k
    assert r["excl"], "mission.js v4Excl nhận ra câu kho"


def test_nhiem_vu_o2_khong_ra_cau_kho(pg):
    # mục có câu kho trong KP_EXTRA: ô ② chạy hết mà không gặp câu kho
    # mục mà kpmap.js gắn câu kho (trước khi mock.js lọc): SUP (G_COMP-95…), COMP1, COMP2
    kps = ["SUP", "COMP1", "COMP2"]
    assert kps
    setup(pg, today={"practice": kps})
    pg.evaluate("S.v4={day:vnDay(),sent:{},fail:{},p1:{step:'done',q:[],res:[],empty:[]}};save();misGo(2)")
    ids = pg.evaluate("""(()=>{const out=[];let k=0;while(k<60&&document.querySelector('#chk')&&PR&&!PR.done){out.push(PR.it.id);
      const it=PR.it,right=it.t==='mcq'||it.t==='err'?it.ans:it.ans[0];const ti=document.getElementById('ti');if(ti)ti.value=right;sel=right;
      cur.t0=Date.now()-9000;PR.unlockAt=0;pracCheck();k++;nextPrac();}return out;})()""")
    assert ids and not pg.evaluate("ids=>ids.filter(id=>MOCK_POOL.has(id))", ids)


# ---------------- ghép đề ----------------
def test_ghep_de_phu_moi_phan_cau_chua_gap_doan_van(pg):
    setup(pg)
    m = compose(pg)
    keys = [s["key"] for s in m["sections"]]
    assert keys == ["listen", "phon", "lexgr", "comm", "read", "err", "write"], "189: phần Nghe đứng đầu"
    want = {"listen": 4, "phon": 4, "lexgr": 10, "comm": 4, "read": 10, "err": 2, "write": 6}
    for s in m["sections"]:
        assert len(s["ids"]) == want[s["key"]], s
    assert len(m["items"]) == 40 and len(set(m["items"])) == 40 and m["minutes"] == 60
    info = pg.evaluate("ids=>ids.map(id=>({id,s:BYID[id].s,pas:BYID[id].pas||null,pool:MOCK_POOL.has(id),hid:!!HIDDEN_IDS[id]}))", m["items"])
    assert not any(x["hid"] for x in info), "không có câu ẩn"
    by = {}
    for x in info:
        by.setdefault(x["s"], []).append(x)
    assert len(by["PRON"]) == 2 and all(x["pool"] for x in by["PRON"]), "ưu tiên câu kho đề thi thử"
    for sk in ("R_CLOZE", "R_COMP"):
        assert len(by[sk]) == 5 and len({x["pas"] for x in by[sk]}) == 1, (sk, by[sk])
    assert by["R_CLOZE"][0]["pool"], "đoạn đọc điền từ trong kho có ≥ 5 câu → lấy đoạn kho"
    slot = [x["s"] for x in info if x["s"] in ("G_PREP", "G_THERE", "G_WILL")]
    assert len(slot) == 1 and len([x for x in info if x["s"] in ("G_MOD", "G_QTY")]) == 1
    # Nghe: một bài, 4 câu đầu theo thứ tự đề
    li = by["LISTEN"]
    assert len(li) == 4 and len({x["pas"] for x in li}) == 1
    order = pg.evaluate("p=>ITEMS.filter(i=>i.pas===p).map(i=>i.id)", li[0]["pas"])
    assert [x["id"] for x in li] == order[:4]
    assert abs(pg.evaluate("MOCK_DEF.sections.reduce((a,s)=>a+s.pts,0)") - 10) < 1e-9


def test_ghep_de_chi_cau_chua_gap(pg):
    setup(pg)
    # em đã gặp: mọi câu kho + nửa kho chung (dạng thường; câu nghe giữ để phần Nghe còn bài) (theo máy hoặc theo server)
    pg.evaluate("""(()=>{let k=0;ITEMS.forEach(i=>{if(EXAM_SK.includes(i.s)&&i.s!=='LISTEN'&&k++%2===0)SEEN_SRV.add(i.id);});
      MOCK_ITEMS.slice(0,30).forEach(i=>SEEN_SRV.add(i.id));MOCK_ITEMS.slice(30).forEach(i=>S.attempts.push({id:i.id,s:i.s,mode:'prac',ts:Date.now()-9*DAY,first:true}));})()""")
    m = pg.evaluate("mkCompose(MOCK_DEF)")
    assert len(m["items"]) == 40
    assert pg.evaluate("ids=>ids.filter(id=>seenBefore(id))", m["items"]) == []
    pg.evaluate("SEEN_SRV.clear()")


def test_ghep_de_dang_het_cau_va_doan_thieu(pg):
    setup(pg)
    # G_PS, G_PC hết câu → lấy dạng khác cùng phần (Từ vựng – Ngữ pháp vẫn đủ 10 câu)
    m = compose(pg, "id=>['G_PS','G_PC'].includes(BYID[id].s)")
    lex = next(s for s in m["sections"] if s["key"] == "lexgr")
    sk = pg.evaluate("ids=>ids.map(id=>BYID[id].s)", lex["ids"])
    assert len(lex["ids"]) == 10 and "G_PS" not in sk and "G_PC" not in sk
    # đọc hiểu: chỉ còn 3 câu đoạn A + 2 câu đoạn B chưa gặp → đoạn nhiều câu nhất trước, rồi đoạn thứ hai
    ab = pg.evaluate("""(()=>{const g={};ITEMS.concat(MOCK_ITEMS).filter(i=>i.s==='R_COMP'&&i.pas).forEach(i=>(g[i.pas]=g[i.pas]||[]).push(i.id));
      const ps=Object.keys(g).filter(p=>g[p].length>=3);return[g[ps[0]].slice(0,3),g[ps[1]].slice(0,2)];})()""")
    keep = ab[0] + ab[1]
    m = pg.evaluate("keep=>mkCompose(MOCK_DEF,id=>BYID[id].s==='R_COMP'&&!keep.includes(id))", keep)
    rc = [i for i in m["items"] if i.startswith("R_COMP")] or pg.evaluate("ids=>ids.filter(id=>BYID[id].s==='R_COMP')", m["items"])
    assert sorted(rc) == sorted(keep)
    assert rc[:3] == sorted(ab[0], key=lambda x: int(x.split("-")[-1])), "đoạn nhiều câu nhất trước"
    # phần hết sạch câu: đề ngắn lại, không có phần đó; điểm quy về thang 10
    m = compose(pg, "id=>BYID[id].s==='ERR'")
    assert "err" not in [s["key"] for s in m["sections"]]


def test_ghep_de_phan_nghe_khong_ghep_hai_bai(pg):
    setup(pg)
    # mỗi bài nghe chỉ còn 2 câu chưa gặp (bài A còn 3) → lấy 3 câu của bài A, không ghép bài khác
    g = pg.evaluate("""(()=>{const g={};ITEMS.filter(i=>i.s==='LISTEN').forEach(i=>(g[i.pas]=g[i.pas]||[]).push(i.id));return g;})()""")
    ps = sorted(g)
    keep = set(g[ps[0]][:3])
    for p in ps[1:]:
        keep |= set(g[p][:2])
    m = pg.evaluate("keep=>mkCompose(MOCK_DEF,id=>BYID[id].s==='LISTEN'&&!keep.includes(id))", sorted(keep))
    li = next(s for s in m["sections"] if s["key"] == "listen")
    assert li["ids"] == g[ps[0]][:3]
    # không còn câu nghe chưa gặp → bỏ phần Nghe, điểm quy về thang 10
    m = compose(pg, "id=>BYID[id].s==='LISTEN'")
    assert "listen" not in [s["key"] for s in m["sections"]] and len(m["items"]) == 36
    r = pg.evaluate("""(m)=>{const ans={};m.items.forEach(id=>{const it=BYID[id];ans[id]=it.t==='mcq'||it.t==='err'?it.ans:it.ans[0];});return mkScore(m,mkGrade(m,ans)).score;}""", m)
    assert r == 10


def test_cham_diem_theo_diem_phan(pg):
    setup(pg)
    r = pg.evaluate("""(()=>{const m=mkCompose(MOCK_DEF),ans={};m.items.forEach(id=>{const it=BYID[id];ans[id]=it.t==='mcq'||it.t==='err'?it.ans:it.ans[0];});
      const all=mkScore(m,mkGrade(m,ans));
      const a2=Object.assign({},ans);m.sections.find(s=>s.key==='read').ids.forEach(id=>delete a2[id]);   // bỏ trống cả phần đọc
      const r2=mkScore(m,mkGrade(m,a2));
      const m3=JSON.parse(JSON.stringify(m)),lx=m3.sections.find(s=>s.key==='lexgr');lx.ids=lx.ids.slice(0,5);m3.items=m3.sections.flatMap(s=>s.ids);  // phần ngắn lại
      const r3=mkScore(m3,mkGrade(m3,ans));
      return{all:all.score,secs:all.sections.map(s=>[s.key,s.got,s.pts]),r2:r2.score,read:r2.sections.find(s=>s.key==='read'),r3:r3.score,lex3:r3.sections.find(s=>s.key==='lexgr')};})()""")
    assert r["all"] == 10
    assert [x[1] for x in r["secs"]] == [x[2] for x in r["secs"]]
    assert r["r2"] == 7.5 and r["read"]["blank"] == 10 and r["read"]["got"] == 0
    assert r["r3"] == 10 and r["lex3"]["got"] == 2.5 and r["lex3"]["n"] == 5, "điểm phần giữ nguyên khi phần ngắn lại"


# ---------------- làm bài + nộp ----------------
def start_mock(pg):
    pg.evaluate(FAKE_RPC)
    pg.evaluate("SYNC.srv.rules.mock=5")   # reward_rules mock (migration 187)
    # 190: tối đa 2 đề/ngày → mỗi test bắt đầu với danh sách đề trống (các test trước đã làm đề trong cùng trang)
    pg.evaluate("MKS.data={daily:2,minutes:60,stars:5,today_count:0,mocks:[],structure:null};MKS.code=S.code;MKS.at=Date.now()")
    pg.evaluate("try{localStorage.removeItem('anh6_mock')}catch(e){};MK=null;mockIntro()")
    assert "không báo đúng sai" in pg.inner_text("#mkIntro")
    pg.click("#mkStart")
    pg.wait_for_selector("#mkQ")


def test_lam_bai_khong_bao_dung_sai_nhay_cau_danh_dau_nop(pg):
    setup(pg)
    start_mock(pg)
    args = pg.evaluate("window.__mockArgs")
    assert args["p_mock"]["mock_id"].startswith("mock:") and len(args["p_mock"]["items"]) == 40 and len(args["p_mock"]["sections"]) == 7
    txt = pg.inner_text("#app")
    for s in ("Kiểm tra", "Em không hiểu", "Xem lý thuyết", "Em gặp từ mới", "Gợi ý", "Mẹo:"):
        assert s not in txt, s
    assert pg.locator("#mkClock").count() == 1 and any(x in pg.inner_text("#mkClock") for x in ("60:00", "59:"))
    n = pg.evaluate("MK.items.length")
    # trả lời 34 câu (đúng trừ 4 câu sai), bỏ trống 6; câu đầu đánh dấu
    pg.check("#mkFlag")
    for k in range(n):
        if k < 34:
            pg.evaluate("""(k)=>{const it=BYID[MK.items[MK.i]];const right=it.t==='mcq'||it.t==='err'?it.ans:it.ans[0];
              const wrong=it.t==='mcq'?it.opts.find(x=>x!==it.ans):it.t==='err'?['A','B','C','D'].find(x=>x!==it.ans):'zzz';
              sel=k<30?right:wrong;const ti=document.getElementById('ti');if(ti)ti.value=sel;}""", k)
            assert pg.locator("#fb, .fb.ok, .fb.bad, .confnote").count() == 0, "không báo đúng sai"
        pg.evaluate("MK.t-=20000")   # em nghĩ 20 giây mỗi câu
        if k < n - 1:
            pg.click("#chk")
    assert pg.evaluate("Object.keys(MK.flag).length") == 1
    pg.evaluate("mkJump(0)")
    assert pg.evaluate("document.getElementById('mkFlag').checked") and pg.evaluate("sel!=null"), "nhảy về câu cũ: còn câu trả lời + cờ"
    assert pg.locator(".mk-n.done").count() == 34 and pg.locator(".mk-n.fl").count() == 1
    # localStorage giữ bài: tải lại MK từ máy
    pg.evaluate("MK=null;mkLocal();mkShow()")
    assert pg.evaluate("Object.keys(MK.ans).length") == 34
    pg.click("#mkSubmitBtn")
    assert "6 câu chưa trả lời" in pg.inner_text(".sheet")
    pg.click("#mkConfirm")
    app = pg.inner_text("#app")
    assert "Kết quả đề thi thử" in app and "/ 10" in app and "Xem lại từng câu" in app and "Đáp án:" in app
    assert "6 câu bỏ trống" in app
    ans = evs(pg, "answer")
    mock = [e for e in ans if e.get("mode") == "mock"]
    assert len(mock) == n
    e0 = mock[0]
    for k in ("mock_id", "id", "s", "item_t", "kps", "ok", "first", "blank", "ms", "ans"):
        assert k in e0, k
    assert e0["seen_before"] is False and "part" not in e0 and "mission_id" not in e0
    assert sum(1 for e in mock if e["blank"]) == 6 and sum(1 for e in mock if e["ok"]) == 30
    sub = evs(pg, "mock_submit")[-1]
    assert sub["cid"] == "ev:" + sub["mock_id"] and sub["n"] == n and sub["answered"] == 34
    assert len(sub["sections"]) == 7 and len(sub["blanks"]) == 6 and len(sub["wrong"]) == 4
    li = [e["id"] for e in mock if e["s"] == "LISTEN"]
    assert len(li) == 4 and list(sub["plays"]) == [pg.evaluate(f"BYID['{li[0]}'].pas")], "lượt nghe theo bài vào mock_submit"
    assert abs(sub["score"] - sum(s["got"] for s in sub["sections"])) < 0.02
    assert [c for c in claims(pg) if c["kind"] == "mock"] == [{"kind": "mock", "key": sub["mock_id"], "ev": "ev:" + sub["mock_id"], "n": 5}]
    assert pg.evaluate("localStorage.getItem('anh6_mock')") is None
    assert pg.evaluate("S.attempts.filter(a=>a.mode==='mock').length") == n
    # sao theo server: chờ / cap / thiếu câu
    pg.evaluate("(k)=>claimResult({delta:0,requested:5,pending:true,kind:'mock',reason:'x'},{kind:'mock',key:k})", sub["mock_id"])
    assert "chờ: xong nhiệm vụ hôm nay" in pg.inner_text("#mkStar")
    pg.evaluate("(k)=>claimFail({kind:'mock',key:k},{code:'no_evidence',hint:'rush'})", sub["mock_id"])
    assert "nộp bài sớm quá" in pg.inner_text("#mkStar")
    toasts(pg)


def test_phan_nghe_trinh_phat_toi_da_2_luot(pg):
    setup(pg)
    start_mock(pg)
    assert pg.evaluate("BYID[MK.items[MK.i]].s") == "LISTEN", "câu 1 là phần Nghe"
    assert "Phần 1: Nghe" in pg.inner_text(".mk-top")
    assert pg.locator("#mkQ .lp").count() == 1 and "còn 2 lượt nghe" in pg.inner_text("#mkQ .lp")
    pas = pg.evaluate("BYID[MK.items[0]].pas")
    key = pg.evaluate("mkAudioKey(BYID[MK.items[0]])")
    assert key == pg.evaluate("'mock:'+MK.mock_id+':'+BYID[MK.items[0]].pas")
    # nghe 2 lượt ở câu 1 → sang câu 2 cùng bài: hết lượt, nút mờ; lời bài nghe không có trên màn
    pg.evaluate("k=>{LP.plays[k]=2;}", key)
    pg.click("#chk")
    assert pg.evaluate("BYID[MK.items[MK.i]].pas") == pas
    assert "Em đã nghe đủ 2 lần" in pg.inner_text("#mkQ .lp") and pg.evaluate("document.querySelector('#mkQ .lp-re').disabled")
    assert pg.evaluate(f"MK.plays['{pas}']") == 2, "số lượt nghe lưu trong bài làm"
    # tải lại trang (LP.plays mất) → số lượt lấy lại từ bài làm đã lưu
    pg.evaluate("k=>{delete LP.plays[k];MK=null;mkLocal();mkShow();}", key)
    assert "Em đã nghe đủ 2 lần" in pg.inner_text("#mkQ .lp")
    # rời phần Nghe: không còn trình phát
    pg.evaluate("mkJump(MK.items.findIndex(id=>BYID[id].s!=='LISTEN'))")
    assert pg.locator(".lp").count() == 0
    pg.evaluate("MK.deadline=Date.now()-1000;mkSave();home()")
    assert evs(pg, "mock_submit")[-1]["plays"] == {pas: 2}
    toasts(pg)


def test_het_gio_tu_nop(pg):
    setup(pg)
    start_mock(pg)
    pg.evaluate("sel=null;mkPause()")   # thoát ra trang chủ: đồng hồ vẫn chạy
    assert "Em đang làm dở một đề" in pg.inner_text("#mockCard")
    pg.evaluate("MK.deadline=Date.now()-1000;mkSave()")
    pg.evaluate("home()")   # mở lại sau hạn → tự nộp
    assert "Hết giờ: chị đã tự nộp bài" in pg.inner_text("#app")
    sub = evs(pg, "mock_submit")[-1]
    assert sub["auto"] is True and sub["answered"] == 0
    toasts(pg)


# ---------------- trang chủ ----------------
def test_trang_chu_diem_du_doan_va_phan_mat_diem(pg):
    setup(pg)
    pg.evaluate("MKS.data=null;MKS.code=null;localStorage.removeItem('anh6_mocks');localStorage.removeItem('anh6_mock');MK=null;home()")
    # home2 (16/12): chưa có đề thi thử → điểm tạm tính (công thức cũ từ bài dò + bộ đề), predict(S) vẫn null
    pc = pg.inner_text("#predCard")
    est = pg.evaluate("fmt1(predict(S,{}))")
    assert f"Điểm tạm tính {est} (từ bài dò và bộ đề) · làm 1 đề thi thử để biết điểm sát hơn" in pc, pc
    assert pg.evaluate("predict(S)") is None
    assert "Để lên 9 điểm" not in pg.inner_text("#app") and pg.locator("#weakCard").count() == 0
    assert pg.locator("#mockCard #mockBtn").count() == 1
    # 2 đề gần nhất: 6 và 8 → 7; phần Đọc hiểu mất nhiều nhất; câu sai gắn mục SUP → "Luyện thêm chỗ hổng"
    sec = lambda read, lex: [{"key": "phon", "name": "Ngữ âm", "pts": 1, "got": 1}, {"key": "lexgr", "name": "Từ vựng – Ngữ pháp", "pts": 3.5, "got": lex},
                             {"key": "read", "name": "Đọc hiểu", "pts": 2.5, "got": read}]
    data = {"daily": 2, "minutes": 60, "stars": 5, "today_count": 1, "structure": None, "mocks": [
        {"mock_id": "mock:3", "day": "2026-12-14", "started_at": "2026-12-14T10:00:00Z", "submitted_at": "2026-12-14T10:50:00Z", "score": 8,
         "sections": sec(1.0, 3.0), "wrong": ["G_COMP-95"], "blanks": [], "stars": 0, "pending": True, "requested": 5},
        {"mock_id": "mock:2", "day": "2026-12-13", "started_at": "2026-12-13T10:00:00Z", "submitted_at": "2026-12-13T10:50:00Z", "score": 6,
         "sections": sec(0.5, 2.0), "wrong": ["R_COMP-10"], "blanks": [], "stars": 5, "pending": False},
        {"mock_id": "mock:1", "day": "2026-12-12", "started_at": "2026-12-12T10:00:00Z", "submitted_at": "2026-12-12T10:50:00Z", "score": 2,
         "sections": sec(0, 0), "wrong": [], "blanks": [], "stars": 5, "pending": False}]}
    pg.evaluate("(d)=>{d.mocks[0].day=vnDay();MKS.data=d;MKS.code=S.code;MKS.at=Date.now();home();}", data)
    pc = pg.inner_text("#predCard")
    assert "Dựa trên 2 đề" in pc and pg.evaluate("predict(S)") == 7 and "tạm tính" not in pc
    assert pg.inner_text("#predCard .h2-score b") == "7"
    weak = pg.inner_text("#weakCard")
    assert "Đọc hiểu" in weak and "1,75" in weak   # 2,5 − (1 + 0,5)/2
    card = pg.inner_text("#mockCard")
    assert "hôm nay đã làm 1/2 đề" in card and "+5 ⭐" in card
    assert "Sao chờ hôm nay: +5 ⭐" in pg.inner_text("#mockPend") and "đề gần nhất" in pg.inner_text("#mkPred")
    # phần mất nhiều điểm không có câu sai gắn mục → bộ đề dạng em sai nhiều nhất trong phần
    assert "Làm bộ đề: Đọc hiểu" in weak
    data["mocks"][0]["sections"] = sec(2.5, 1.0)
    data["mocks"][1]["sections"] = sec(2.5, 1.5)
    pg.evaluate("(d)=>{d.mocks[0].day=vnDay();MKS.data=d;home();}", data)
    weak = pg.inner_text("#weakCard")
    assert "Từ vựng – Ngữ pháp" in weak and pg.locator("#weakBtn >> text=Luyện thêm chỗ hổng").count() == 1
    pg.evaluate("MKS.data=null;MKS.code=null")


def test_toi_da_2_de_moi_ngay(pg):
    """190 (chị duyệt 16/12): đã bắt đầu đủ 2 đề hôm nay → thẻ trang chủ không còn nút, báo mai làm tiếp; làm từ 15 phút là có sao."""
    setup(pg)
    pg.evaluate("""MKS.data={daily:2,minutes:60,stars:5,min_time:0.25,today_count:1,structure:null,mocks:[
      {mock_id:'mock:1',day:vnDay(),started_at:new Date().toISOString(),submitted_at:new Date().toISOString(),score:8,sections:[]},
      {mock_id:'mock:2',day:vnDay(),started_at:new Date().toISOString(),submitted_at:new Date().toISOString(),score:9,sections:[]}]};
      MKS.code=S.code;MKS.at=Date.now();localStorage.removeItem('anh6_mock');MK=null;home()""")
    card = pg.inner_text("#mockCard")
    assert "đã làm đủ 2 đề thi thử" in card and pg.locator("#mockBtn").count() == 0, card
    # xong nhiệm vụ, còn lượt đề thi thử → việc chính là đề thi thử, ghi luật 15 phút
    pg.evaluate("MKS.data.mocks.pop();misToday().done={p1:true,p2:true,p3:true,chest:true};home()")
    card = pg.inner_text("#mockCard")
    assert pg.locator("#homeMain > #mockCard.h2-next #mockBtn").count() == 1 and "làm từ 15 phút" in card, card
    pg.evaluate("MKS.data=null;MKS.code=null")
