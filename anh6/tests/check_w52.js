// Run: node anh6/tests/check_w52.js. w52 (HUONG_DAN_TECH_w52 §1–3, chị duyệt 18/12): mục ART, 103 câu mới, chấm câu "1 lỗi",
// câu gõ rác / quá ngắn (rush + cờ RUSH), sửa bộ câu xác nhận + chấm lại / mở lại bài 17/12. Nội dung + engine thật; DOM/server giả.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=path.join(__dirname,'../src'),root=path.join(__dirname,'../..');
const c=vm.createContext({console,location:{search:''},localStorage:{getItem:()=>null,setItem:()=>{}},window:{},
 document:{addEventListener:()=>{},getElementById:()=>({}),querySelector:()=>null,querySelectorAll:()=>[]},setTimeout:()=>{},
 assert,crypto:require('node:crypto').webcrypto});
const run=s=>vm.runInContext(s,c),blk=s=>vm.runInContext('{'+s+'\n}',c);   // blk: let/const riêng từng khối
// chỉ móc thật hàm emit (mission.js gắn rush + cờ RUSH ở đó); các móc khác bỏ qua như check_knowledge.js
run(`var events=[];function emit(kind,p,cid){const id=cid||('ev'+events.length);events.push({kind,p,cid:id});return id;}
 function hook(name,fn){if(name!=='emit')return;const o=emit;emit=function(){return fn.call(this,o,arguments);};}`);
for(const f of ['content.js','stub_notes.js','content2.js','wordfam_kp.js','wordfam.js','vocab_kp.js','vocab_pas_a.js','vocab_pas_b.js',
 'items_tail.js','dedup.js','mock_pool.js','kpmap.js','item_kps.js','extra_items.js','engine.js','app.js','lessons.js','mission.js',
 'knowledge_check_items.js','knowledge_check.js'])
 vm.runInContext(fs.readFileSync(path.join(src,f),'utf8'),c,{filename:f});
run(`var clock=Date.UTC(2026,11,19,3,0,0),html='';Date.now=()=>clock;var SYNC={on:true,q:[]};
 function uuid(){return 'u'+(++clock);} function render(s){html=s;} function bindItem(){} function activeMs(){return 9000;}
 function mainDone(){return true;} function respOK(){return sel!=null&&String(sel).trim()!=='';} function toast(){}
 function itemPayload(it){return {id:it.id,kp:SKILLS[it.s]&&SKILLS[it.s].kp?it.s:null,skill:it.s,q:it.q,key:answerText(it)};}`);

// ---- §1 ART: mục kiến thức web, không đổi bài dò ----
blk(`assert.ok(KPS.ART&&SKILLS.ART&&SKILLS.ART.kp);assert.equal(KPS.ART.n,'Mạo từ: a / an / the / không dùng');
 assert.ok(!KP_ORDER.includes('ART')&&!KP_CLC.includes('ART'),'ART không vào bài dò / mainDone');
 assert.ok(LESSONS.ART&&LESSONS.ART.rule.some(x=>/countryside/.test(x)));`);

// ---- §1 103 câu: validator thật, không lỗi, không trùng BYID / câu xác nhận; file chờ nhập = đúng bản chuyển đổi ----
c.__w52=JSON.parse(fs.readFileSync(path.join(__dirname,'../t027-v2/w52/items_w52_all.json'),'utf8'));
c.__pending=JSON.parse(fs.readFileSync(path.join(root,'supabase/pending/w52/extra_items_w52.json'),'utf8'));
blk(`const res=xiCheckAll(__w52);assert.equal(res.length,103);
 res.forEach(r=>assert.deepEqual(r.errs,[],r.it&&r.it.id));
 const kc=new Set(Object.values(KC_ITEMS).flat().map(i=>i.id));assert.ok(res.every(r=>!kc.has(r.it.id)));
 assert.equal(res.filter(r=>r.it.s==='ART'&&r.it.kind==='kp').length,12);
 assert.equal(JSON.stringify(res.map(r=>r.rec)),JSON.stringify(__pending),'supabase/pending/w52/extra_items_w52.json = xiCheckAll(items_w52_all.json)');`);

// ---- §2.1 "Câu có 1 lỗi": khúc đúng của câu đã sửa, có phần sửa, không còn chữ sai → đúng ----
const T=(id,r)=>{c.__id=id;c.__r=r;return run('grade(BYID[__id],__r).ok');};
for(const [id,r] of [['ADV-27','usually crowded'],['ADV-30','go'],['INT-29','far more peaceful'],['SUP-29','cheapest'],  // ví dụ của chị (bài làm thật)
 ['ADV-27','is usually'],['ADV-30',"doesn't usually go"],['ADV-30','doesnt usually go'],['INT-29','far'],['SUP-29','the cheapest'],
 ['DO-28','like'],['DIR2-28','go past'],['DIR2-29','on your left'],['CONJ-29','Although'],['INT-29','The village is far more peaceful than the city.'],
 ['KC-20261217-DO-07','collect stamps'],['KC-20261217-ADJ-10','played badly']])assert.equal(T(id,r),true,id+' '+r);
for(const [id,r] of [['ADV-27','usually'],['ADV-27','is usually be crowded'],['ADV-30','goes'],['ADV-30','usually goes'],['INT-29','farther more peaceful'],
 ['INT-29','more peaceful'],['SUP-29','the'],['SUP-29','most cheapest'],['DO-28','do'],['DO-28','likes noodles'],['DIR2-28','to the cinema'],
 ['CONJ-29','The road is narrow. However, many people drive on it'],['SUP-29','cheapest café in the town']])assert.equal(T(id,r),false,id+' '+r);
blk(`Object.keys(ERR1).forEach(id=>{const it=BYID[id];assert.ok(it,id);it.ans.forEach(a=>assert.ok(grade(it,a).ok,id+' '+a));
 ERR1[id].c.forEach(s=>assert.ok(grade(it,s).ok,id+' câu đã sửa'));assert.ok(!grade(it,'').ok);});`);

// ---- §2.2 câu gõ rác / quá ngắn ----
blk(`const rw=BYID['W_RW-01']||ITEMS.find(i=>i.s==='W_RW'&&i.t==='txt'&&i.pre);
 assert.ok(junkResp(BYID['RWC-01']||ITEMS.find(i=>i.s==='RWC'&&i.t==='txt'),'df'),'df ở câu viết lại → rác');
 assert.ok(junkResp(rw,'df'));assert.ok(!junkResp(rw,rw.ans[0]),'đáp án đúng không bao giờ là rác');
 assert.ok(!junkResp(rw,rw.ans[0].slice(0,-3)),'câu đủ dài mà sai: sai thật, không phải rác');
 assert.ok(!junkResp(BYID['DIR2-29'],'at'),'đáp án ngắn (on): gõ 2 chữ sai vẫn là sai thật');
 assert.ok(!junkResp(BYID['ADV-30'],"isn't")&&!junkResp(BYID['ADV-27'],'are'),'lỗi kiến thức thật (export 18/12) không phải rác');
 assert.ok(junkResp(BYID['RWC-22'],'df'),'A6-01 18/12: df ở RWC-22');
 assert.ok(!junkResp(ITEMS.find(i=>i.t==='mcq'),'A'),'trắc nghiệm không xét');`);
// payload câu trả lời: rush + cờ RUSH cho chị; câu xác nhận 10 câu (check_id) và bài dò không gắn
blk(`events=[];const it=ITEMS.find(i=>i.s==='RWC'&&i.t==='txt');
 emit('answer',{mode:'kp',id:it.id,kp:'RWC',skill:'RWC',resps:['df'],first:false,correct:false});
 assert.equal(events[0].p.rush,true);assert.equal(events[0].p.rush_why,'short');
 assert.equal(events[1].kind,'flag');assert.equal(events[1].p.reason,'RUSH');assert.equal(events[1].p.id,it.id);assert.equal(events[1].p.answer_cid,events[0].cid);
 events=[];emit('answer',{mode:'kp',id:it.id,kp:'RWC',resps:[it.ans[0]],first:true});assert.equal(events.length,1);assert.equal(events[0].p.rush,undefined);
 events=[];emit('answer',{mode:'diag',id:it.id,kp:'RWC',resps:['df']});assert.equal(events[0].p.rush,undefined);
 events=[];emit('answer',{mode:'web_check',check_id:'x',id:it.id,kp:'RWC',resps:['df']});assert.equal(events.length,1);assert.equal(events[0].p.rush,undefined);`);
// chuỗi trên máy: câu rác không đếm, không làm đứt
blk(`S=fresh('A6-99');MIS.data={day:vnDay(),practice:['RWC'],kp_state:{RWC:{chain:2,need:3,days:2,solid:false,breaks7:0}},checks:[]};MIS.loc=[];
 const it=ITEMS.find(i=>i.s==='RWC'&&i.t==='txt');
 v4Count(it,{ok1:false,seen:false,junk:true,mode:'prac',kp:'RWC'});assert.equal(kpNow('RWC').chain,2,'câu rác không làm đứt chuỗi');
 v4Count(it,{ok1:false,seen:false,mode:'prac',kp:'RWC'});assert.equal(kpNow('RWC').chain,0,'câu sai thật vẫn đứt');`);

// ---- §3 bộ câu xác nhận ----
blk(`const K=id=>BYID['KC-20261217-'+id];
 assert.equal(K('BE-04').q,'Điền một từ (is / are / do / does): Where ____ the school bus usually stop?');
 assert.ok(grade(K('BE-04'),'does').ok);assert.ok(!grade(K('BE-04'),'is').ok);
 ['BE-06','BE-08','DO-01','DO-03','DO-08'].forEach(id=>{assert.ok(K(id).q.includes('(is / are / do / does)'),id);assert.ok(grade(K(id),K(id).ans[0]).ok);});
 ['CONJ-05','CONJ-06','CONJ-09','CONJ-10'].forEach(id=>{const it=K(id);assert.ok(it.q.startsWith('Viết lại CẢ CÂU, nối bằng'),id);
  assert.ok(it.ans.every(a=>a.split(' ').length>=6),id);assert.ok(!grade(it,'Although').ok&&!grade(it,'so').ok&&!grade(it,'because').ok);});
 assert.ok(grade(K('CONJ-06'),'Because our train was late, we stayed at the station.').ok);`);
// A6-01: BE 8/10 ngày 17/12 (BE-04 gõ "is" với đề cũ) → chấm lại 9/10, đạt
const t17=Date.UTC(2026,11,17,10,16,0);
blk(`S=fresh('A6-01');const ids=KC_ITEMS.BE.map(i=>i.id);
 S.knowledgeChecks={live:null,runs:[{id:'c-be',kp:'BE',stage:'confirm',base:${t17},started:${t17},finished:${t17+60000},right:8,pass:false,q:ids,
  res:ids.map(id=>({id,seen:false,cid:'kc:c-be:'+id,resp:id.endsWith('BE-04')||id.endsWith('BE-09')?'is':BYID[id].ans[0],ok:!(id.endsWith('BE-04')||id.endsWith('BE-09'))}))}]};
 assert.equal(kcLast('BE').right,9);assert.equal(kcLast('BE').pass,true);assert.equal(kcLast('BE').regraded,'w52');
 assert.equal(kcNext('BE').stage,'retention3');assert.equal(S.kcW52,1);
 const before=JSON.stringify(S.knowledgeChecks);kcW52Fix();assert.equal(JSON.stringify(S.knowledgeChecks),before,'chạy lại không đổi gì');`);
// A6-03: CONJ 6/10 (4 câu nối hiểu nhầm) → bài mở lại: giữ 6 câu đã làm, làm lại 4 câu đề mới, 4 lượt cũ không tính "đã gặp"
blk(`S=fresh('A6-03');const ids=KC_ITEMS.CONJ.map(i=>i.id),bad=['05','06','09','10'].map(n=>'KC-20261217-CONJ-'+n);
 S.attempts=ids.map((id,i)=>({id,s:'CONJ',mode:'web_check',scope:'knowledge_check',ts:${t17}+i*5000,first:!bad.includes(id),check_id:'c-cj'}));
 S.knowledgeChecks={live:null,runs:[{id:'c-cj',kp:'CONJ',stage:'confirm',base:${t17},started:${t17},finished:${t17+60000},right:6,pass:false,q:ids,
  res:ids.map(id=>({id,seen:false,cid:'kc:c-cj:'+id,resp:bad.includes(id)?'Although':BYID[id].ans[0],ok:!bad.includes(id)}))}]};
 SEEN_SRV.clear();MIS.data={day:vnDay(),practice:['CONJ'],kp_state:{},checks:[]};
 const live=kcStore().live;assert.ok(live&&live.reopened==='w52');assert.equal(live.res.length,6);assert.deepEqual(live.q.slice(6),bad);
 assert.equal(kcLast('CONJ'),null);assert.equal(S.attempts.length,6);assert.equal(S.voided.length,4);
 assert.ok(bad.every(id=>!seenBefore(id)));
 SEEN_SRV.add(bad[0]);   // server chưa chạy regrade.sql: vẫn không tính "đã gặp" cho bài mở lại
 events=[];for(let i=0;i<4;i++){const it=BYID[live.q[6+i]];kcShow();sel=it.ans[0];kcSubmit();}
 SEEN_SRV.clear();
 const r=kcLast('CONJ');assert.equal(r.right,10);assert.equal(r.pass,true);assert.equal(r.id,'c-cj');
 const fin=events.find(e=>e.kind==='knowledge_check_finish');assert.equal(fin.p.check_id,'c-cj');assert.equal(fin.p.right,10);assert.equal(fin.p.answer_cids.length,10);
 assert.deepEqual(events.filter(e=>e.kind==='answer').map(e=>e.cid),['kc:c-cj:6:w52','kc:c-cj:7:w52','kc:c-cj:8:w52','kc:c-cj:9:w52'],'cid mới, không trùng 10 cid của bài 17/12');
 kcW52Fix();assert.equal(kcStore().live,null,'không mở lại lần hai');`);
// em khác không bị mở lại
blk(`S=fresh('A6-02');S.knowledgeChecks={live:null,runs:[{id:'x',kp:'CONJ',stage:'confirm',started:${t17},finished:${t17},right:6,pass:false,q:[],res:[{id:'KC-20261217-CONJ-05',ok:false,resp:'Although'}]}]};
 assert.equal(kcStore().live,null);`);
console.log('w52: ART, 103 câu mới, chấm câu "1 lỗi", câu gõ rác (rush + cờ RUSH), bộ câu xác nhận + chấm lại / mở lại: passed.');
