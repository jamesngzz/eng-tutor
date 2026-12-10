"""Họ từ (10/12): bảng họ từ, mục luyện WFX, từ điển hiện họ từ (không lộ đáp án), lưu và ôn theo họ."""
import pathlib, subprocess, sys
import pytest
from playwright.sync_api import sync_playwright
from test_pick_norep import SETUP

ANH6 = pathlib.Path(__file__).resolve().parent.parent


@pytest.fixture(scope="module")
def pg():
    subprocess.run([sys.executable, str(ANH6 / "build.py")], check=True, capture_output=True)
    with sync_playwright() as p:
        b = p.chromium.launch()
        page = b.new_page()
        errs = []
        page.on("pageerror", lambda e: errs.append(str(e)))
        page.route("https://**", lambda r: r.abort())
        page.goto((ANH6 / "web" / "index.html").resolve().as_uri())
        page.wait_for_function("typeof wfKey==='function'&&typeof WFAM==='object'")
        yield page
        b.close()
        assert not errs, errs


def test_bang_ho_tu_va_cau_luyen(pg):
    r = pg.evaluate("""()=>{const its=ITEMS.filter(i=>i.s==='WFX');const bad=[];
      its.forEach(it=>{const base=(it.q.match(/\\(([^)]+)\\)/)||[])[1];const a=String(it.ans[0]);
        const kb=wfKey(base),ka=wfKey(a);if(!kb||kb!==ka)bad.push(it.id+' '+base+'→'+a);
        if(grade(it,a).ok!==true)bad.push(it.id+' không chấm đúng đáp án');});
      const aff=new Set();Object.values(WFAM).forEach(f=>f.forms.forEach(x=>{if(x.aff&&!AFFIX[x.aff])bad.push('phụ tố lạ '+x.aff);}));
      return{fam:Object.keys(WFAM).length,n:its.length,bad};}""")
    assert r["fam"] >= 60 and r["n"] >= 100, r
    assert not r["bad"], r["bad"][:10]


def test_ho_tu_cua_cac_cau_tu_loai_cu(pg):
    miss = pg.evaluate("""()=>ITEMS.filter(i=>['WF','WF4','ADJ'].includes(i.s)).map(i=>answerText(i).split(/\\s*\\/\\s*/)[0]).filter(a=>!wfKey(a))""")
    assert not miss, miss


def test_muc_WFX_khong_vao_bai_do_va_bat_sau_bai_do(pg):
    assert pg.evaluate("!KP_ORDER.includes('WFX')&&!KP_CLC.includes('WFX')")
    pg.evaluate(SETUP, {"st": {}})
    pg.evaluate("delete S.kd.res.WFX")
    assert pg.evaluate("activeKPs().includes('WFX')") and pg.evaluate("kpStatus('WFX')") == "AU"      # vững WF4, ADJ vẫn luyện
    pg.evaluate("S.kd.res.WF4.status='HONG'")
    assert pg.evaluate("kpStatus('WFX')") == "HONG"
    pg.evaluate("S.kd={queue:[],pos:0,res:{},used:{}}")
    assert pg.evaluate("kpStatus('WFX')") is None                                                     # chưa làm bài dò


def test_sau_cau_tu_loai_hien_ho_tu_va_luu_theo_ho(pg):
    pg.evaluate(SETUP, {"st": {"WFX": "HONG"}})
    pg.evaluate("S.words=[];practiceSkill('WFX')")
    if pg.locator("#lsgo").count():
        pg.evaluate("lessonDone('WFX')")
    assert pg.evaluate("PR.it.s") == "WFX"
    assert pg.evaluate("DX.pol&&!!DX.pol.off")                                                       # không tra từ trong câu từ loại
    pg.evaluate("""()=>{const it=PR.it;cur.t0=Date.now()-9000;PR.unlockAt=0;const ti=document.getElementById('ti');ti.value=it.ans[0];sel=it.ans[0];pracCheck();}""")
    pg.wait_for_selector(".wf-after .wf")
    pg.click("#wfSaveBtn")
    w = pg.evaluate("S.words.at(-1)")
    assert w["fam"] and w["src"] == "fam"
    pg.evaluate("wordsPage()")
    assert pg.locator(".wf-mini").count() == 1
    pg.evaluate("wordReview()")
    pg.click("#wrvFlip")
    assert pg.locator("#wrvBack .wf").count() == 1


def test_goi_y_theo_ho_tu(pg):
    h = pg.evaluate("""()=>{const it=ITEMS.find(i=>i.s==='WFX'&&(()=>{const a=i.ans[0],k=wfKey(a),f=wfForm(k,a);return WFAM[k].forms.some(x=>x.pos!==f.pos&&!(i.pats||[]).some(p=>p[0]===x.w));})());
      const a=it.ans[0],k=wfKey(a),f=wfForm(k,a),o=WFAM[k].forms.find(x=>x.pos!==f.pos&&!(it.pats||[]).some(p=>p[0]===x.w));
      return hintFor(it,o.w);}""")
    assert h.startswith("Em viết")


def test_tu_dien_khong_lo_dap_an_qua_ho_tu(pg):
    r = pg.evaluate("""()=>{const k=Object.keys(WFAM)[0],ws=wfWords(k);PR={it:{id:'x'},done:false};
      DX.pol={block:new Set([ws.at(-1)]),phr:[]};const a=wfSafe(k);DX.pol={block:new Set(),phr:[]};const b=wfSafe(k);PR=null;return[a,b];}""")
    assert r == [False, True]


def test_tra_tu_trong_bai_doc_hien_ho_tu(pg):
    r = pg.evaluate("""()=>{
      const cand=ITEMS.filter(i=>i.pas&&(i.s==='R_COMP'||i.s==='R_CLOZE'));
      for(const it of cand){const pol=dictPolicy(it);if(pol.off)continue;
        const toks=dictScan(PASSAGES[it.pas],{id:it.id,pas:it.pas},pol);
        for(const t of toks){if(t.cls!=='w'||!t.hit)continue;const k=wfKey(t.hit.lem||t.hit.k);
          if(k&&!wfWords(k).some(w=>pol.block.has(w)))return{id:it.id,w:t.w,k};}}
      return null;}""")
    assert r, "không tìm thấy từ thuộc họ từ trong đoạn đọc"
    pg.evaluate(SETUP, {"st": {}})
    pg.evaluate("(id)=>{const it=BYID[id];SETST={sk:it.s,n:10,done:0,first:0,ids:[]};PR={it,mode:'prac',tries:0,hints:0};bindItem&&0;}", r["id"])
    h = pg.evaluate("""(o)=>{DX.pol=dictPolicy(BYID[o.id]);PR={it:BYID[o.id],done:false};
      const hit=dictFind(o.w.toLowerCase(),{id:o.id,pas:BYID[o.id].pas});return dictEntryHTML(o.w,hit,0);}""", r)
    assert 'class="wf"' in h and "Lưu cả họ từ" in h
    pg.evaluate("PR=null;SETST=null")


def test_cau_kho_ra_it_hon(pg):
    pg.evaluate(SETUP, {"st": {"WFX": "HONG"}})
    n = pg.evaluate("""()=>{const hard=ITEMS.filter(i=>i.s==='WFX'&&i.hard).length;let k=0,seq=[];
      while(k<40){const it=pickItem('WFX','prac');if(!it)break;seq.push(!!it.hard);
        S.attempts.push({id:it.id,s:'WFX',mode:'prac',ts:Date.now()-1,first:true,correct:true});k++;}
      return{hard,seq};}""")
    assert n["hard"] >= 5
    seq = n["seq"]
    assert all(sum(seq[i:i + 5]) <= 1 for i in range(len(seq) - 4)), seq                       # tối đa 1 câu khó / 5 câu


def test_tu_moi_trong_bai_doc(pg):
    r = pg.evaluate("""()=>{const its=ITEMS.filter(i=>i.s==='VOCR');
      const bad=its.filter(i=>i.opts.length!==4||!i.opts.includes(i.ans)||!grade(i,i.ans).ok||i.opts.filter(o=>o!==i.ans).some(o=>grade(i,o).ok)).map(i=>i.id);
      return{n:its.length,hard:its.filter(i=>i.hard).length,bad,pas:new Set(its.map(i=>i.pas2)).size};}""")
    assert r["n"] >= 250 - 21 and r["pas"] >= 60 and not r["bad"], r
    pg.evaluate(SETUP, {"st": {}})
    pg.evaluate("delete S.kd.res.VOCR")
    assert pg.evaluate("activeKPs().includes('VOCR')") and pg.evaluate("kpStatus('VOCR')") == "CHUA"
    assert pg.evaluate("dictPolicy(ITEMS.find(i=>i.s==='VOCR')).off")                                 # không tra từ trong câu hỏi nghĩa
    # đã đọc một đoạn → ưu tiên từ của đoạn đó
    p = pg.evaluate("""()=>{const it=ITEMS.find(i=>i.s==='R_COMP'&&ITEMS.some(v=>v.s==='VOCR'&&v.pas2===i.pas&&!v.hard));
      S.attempts.push({id:it.id,s:it.s,mode:'set',ts:Date.now()-3*DAY,first:true,correct:true});return[it.pas,pickItem('VOCR','prac').pas2];}""")
    assert p[0] == p[1]


def test_luu_tu_moi_sau_cau(pg):
    pg.evaluate(SETUP, {"st": {"VOCR": "CHUA"}})
    pg.evaluate("S.words=[];practiceSkill('VOCR')")
    if pg.locator("#lsgo").count():
        pg.evaluate("lessonDone('VOCR')")
    pg.evaluate("()=>{cur.t0=Date.now()-9000;PR.unlockAt=0;sel=PR.it.ans;pracCheck();}")
    pg.wait_for_selector("#vrSaveBtn")
    pg.click("#vrSaveBtn")
    w = pg.evaluate("S.words.at(-1)")
    assert w["src"] == "vocr" and w["m"] and w["pas"]
