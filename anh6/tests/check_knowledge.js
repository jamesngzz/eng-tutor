// Run: node anh6/tests/check_knowledge.js. Actual content/grade + assessment flow; DOM/transport are test doubles.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=path.join(__dirname,'../src');
const c=vm.createContext({console,location:{search:''},localStorage:{getItem:()=>null,setItem:()=>{}},window:{},
 document:{addEventListener:()=>{},getElementById:()=>({}),querySelector:()=>null},hook:()=>{},setTimeout:()=>{},
 assert,crypto:require('node:crypto').webcrypto});
for(const f of ['content.js','stub_notes.js','content2.js','wordfam_kp.js','wordfam.js','vocab_kp.js','vocab_pas_a.js','vocab_pas_b.js',
 'items_tail.js','dedup.js','mock_pool.js','kpmap.js','item_kps.js','engine.js','app.js','mission.js','knowledge_check_items.js','knowledge_check.js'])
 vm.runInContext(fs.readFileSync(path.join(src,f),'utf8'),c,{filename:f});
const run=s=>vm.runInContext(s,c);
run(`
 let clock=1800000000000,html='',events=[],itemN=0;
 Date.now=()=>clock;
 function uuid(){return '00000000-0000-4000-8000-'+String(++itemN).padStart(12,'0');}
 function emit(kind,p,cid){const id=cid||uuid();events.push({kind,p,cid:id});return id;}
 function render(s){html=s;} function bindItem(){} function activeMs(){return 9000;}
 function mainDone(){return true;} function respOK(){return sel!=null&&String(sel).trim()!=='';}
 function itemPayload(it){return {id:it.id,kp:it.s,skill:it.s,q:it.q,key:answerText(it)};}
 function prep(kp='BE'){
  S=fresh('A6-99');events=[];html='';
  MIS.data={day:vnDay(),practice:[kp],kp_state:{},checks:[]};MIS.code=S.code;
 }
 function answer(ok){
  const r=kcStore().live,it=v4Item(r.q[r.res.length],r.kp);
  sel=ok?it.ans[0]:'this is wrong';kcSubmit();
 }
 prep();
`);
// Every reserved item is valid, uniquely identified and accepted by the real grading engine.
assert.equal(run('Object.values(KC_ITEMS).flat().length'),120);
run(`for(const [kp,items] of Object.entries(KC_ITEMS)){
 assert.equal(items.length,10);assert.ok(KPS[kp]);
 for(const it of items){assert.ok(grade(it,it.ans[0]).ok,it.id);assert.ok(!grade(it,'zzz qqq').ok,it.id);}
}`);
run(`
 prep();kcStart('BE');
 assert.equal(kcStore().live.q.length,10);assert.equal(new Set(kcStore().live.q).size,10);
 assert.ok(kcStore().live.q.every(id=>id.startsWith('KC-')));
 assert.ok(!/onclick="(lesson|dict|hint)/.test(html));assert.ok(!html.includes('class="chips"'));
 for(let i=0;i<9;i++)answer(true);
 assert.equal(events.filter(e=>e.kind==='knowledge_check_finish').length,0);
 assert.ok(!html.includes('Đáp án:'));answer(false);
 assert.equal(kcLast('BE').right,9);assert.equal(kcLast('BE').pass,true);
 assert.equal(kcStore().live,null);assert.ok(html.includes('9/10 · Đạt'));
 assert.equal(events.filter(e=>e.kind==='answer').length,10);
 assert.ok(events.filter(e=>e.kind==='answer').every(e=>e.p.theory_visible===false&&e.p.hints===0&&!e.p.sol&&!('part' in e.p)));
 assert.equal(new Set(events.map(e=>e.cid)).size,events.length);
 const base=clock;
 assert.equal(kcNext('BE').stage,'retention3');assert.equal(kcNext('BE').due,base+3*DAY);
 kcStart('BE');assert.equal(kcStore().live,null); // early retest blocked
 clock+=3*DAY;MIS.data.day=vnDay();kcStart('BE');assert.equal(kcStore().live.stage,'retention3');
 assert.ok(kcStore().live.q.every(id=>!kcLast('BE').q.includes(id)));
 for(let i=0;i<10;i++)answer(true);
 assert.equal(kcNext('BE').stage,'retention7');assert.equal(kcNext('BE').due,base+7*DAY);
 clock=base+7*DAY;MIS.data.day=vnDay();kcStart('BE');
 // BE has 26 total questions; cannot pretend remaining six are a ten-question retention test.
 assert.equal(kcStore().live,null);assert.ok(html.includes('Chưa đủ câu mới'));
 prep('DO');kcStart('DO');for(let i=0;i<10;i++)answer(i<8);
 assert.equal(kcLast('DO').pass,false);assert.ok(html.includes('Cần ôn lại'));
 kcStart('DO');assert.equal(kcStore().live,null); // cannot grind same-day tries
 clock+=DAY;assert.equal(kcNext('DO').stage,'confirm');
 prep('HOW');kcStart('HOW');answer(true);
 const original=JSON.stringify(kcStore().live);
 S=JSON.parse(JSON.stringify(S));kcMenu();
 assert.equal(JSON.stringify(kcStore().live),original);assert.ok(html.includes('2/10'));
 const originalQ=kcStore().live.q.slice();kcStart('HOW');assert.deepEqual(kcStore().live.q,originalQ);
 prep();const ids=kcPool('BE').map(i=>i.id);ids.slice(0,-9).forEach(id=>SEEN_SRV.add(id));
 kcStart('BE');assert.equal(kcStore().live,null);assert.ok(html.includes('9/10'));
 SEEN_SRV.clear();prep();kcStart('BE');
 SEEN_SRV.add(kcStore().live.q[0]);for(let i=0;i<10;i++)answer(true);
 assert.equal(kcLast('BE').pass,false);SEEN_SRV.clear();
 prep('RWC');kcStart('RWC');for(let i=0;i<10;i++)answer(true);
 const rwBase=clock;clock+=3*DAY;MIS.data.day=vnDay();kcStart('RWC');
 for(let i=0;i<10;i++)answer(true);
 clock=rwBase+7*DAY;MIS.data.day=vnDay();kcStart('RWC');
 assert.equal(kcStore().live.stage,'retention7');for(let i=0;i<10;i++)answer(true);
 assert.equal(kcNext('RWC').stage,'done');kcStart('RWC');assert.equal(kcStore().live,null);
 prep('RWC');kcStart('RWC');for(let i=0;i<10;i++)answer(true);
 clock+=3*DAY;MIS.data.day=vnDay();kcStart('RWC');for(let i=0;i<10;i++)answer(i<8);
 assert.equal(kcNext('RWC').stage,'confirm');assert.ok(kcNext('RWC').due>clock);
 prep('RWC');kcStart('RWC');for(let i=0;i<10;i++)answer(true);
 clock+=10*DAY;MIS.data.day=vnDay();kcStart('RWC');for(let i=0;i<10;i++)answer(true);
 assert.equal(kcNext('RWC').due,clock+4*DAY); // late first retention cannot unlock both tests on one day
`);
// Teacher page consumes the assessment events rather than inferring mastery from all-mode averages.
const chi=fs.readFileSync(path.join(src,'chi.html'),'utf8');
assert.ok(chi.includes('kind=eq.knowledge_check_finish'));
assert.ok(chi.includes('knowledgeChecksHTML(d)'));
console.log('Knowledge checks: 120 content items, threshold, fresh-only, withheld feedback, resume, retention timing, retry and teacher reporting passed.');
