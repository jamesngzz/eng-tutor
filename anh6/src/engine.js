/* ============ Tiện ích ============ */
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const ul=s=>esc(s).replace(/\[(.+?)\]/g,"<u>$1</u>");
const now=()=>Date.now();
const DAY=86400000;
function rng(seed){let x=0;for(const ch of String(seed))x=(x*31+ch.charCodeAt(0))>>>0;x=x||1;return()=>{x^=x<<13;x>>>=0;x^=x>>17;x^=x<<5;x>>>=0;return x/4294967296;};}
function shuffle(a,r){a=a.slice();r=r||Math.random;for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function norm(s){
 s=String(s).toLowerCase().replace(/[’‘`´]/g,"'").trim();
 s=s.replace(/\b(do|does|did|is|are|was|were|has|have|must|should|could|would)nt\b/g,"$1n't").replace(/\bwont\b/g,"won't").replace(/\bcant\b/g,"can't").replace(/\bim\b/g,"i'm");
 s=s.replace(/\bwon't\b/g,"will not").replace(/\bcan't\b/g,"cannot").replace(/\bshan't\b/g,"shall not");
 s=s.replace(/n't\b/g," not");
 s=s.replace(/'m\b/g," am").replace(/'re\b/g," are").replace(/'ll\b/g," will").replace(/'ve\b/g," have").replace(/'d\b/g," would");
 s=s.replace(/\b(it|he|she|there|that|what|where|who|here)'s\b/g,"$1 is");
 s=s.replace(/'s (\w+ing)\b/g," is $1");
 s=s.replace(/\bcan not\b/g,"cannot");
 s=s.replace(/[.,!?;:"()–—\-→…]/g," ").replace(/\s+/g," ").trim();
 return s;
}
function lev(a,b){const m=a.length,n=b.length;if(Math.abs(m-n)>1)return 9;const d=[];for(let i=0;i<=m;i++){d[i]=[i];}for(let j=0;j<=n;j++)d[0][j]=j;for(let i=1;i<=m;i++)for(let j=1;j<=n;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));return d[m][n];}
/* Bỏ phần em chép lại từ câu (ví dụ gõ "bigger than" hay "it will rain") */
function stripCtx(q,r){
 if(q.indexOf("____")<0)return r;
 const parts=q.split("____");const b=parts[0].replace(/^.*?:\s/,""),a=parts[1].replace(/\(.*?\)/g,"");
 const bw=norm(b).split(" ").filter(Boolean),aw=norm(a).split(" ").filter(Boolean);
 let w=r.split(" ");
 for(let k=Math.min(3,aw.length);k>=1;k--){if(w.length>k&&w.slice(-k).join(" ")===aw.slice(0,k).join(" ")){w=w.slice(0,-k);break;}}
 for(let k=Math.min(3,bw.length);k>=1;k--){if(w.length>k&&w.slice(0,k).join(" ")===bw.slice(-k).join(" ")){w=w.slice(k);break;}}
 return w.join(" ");
}
/* Mọi cách đọc "X's" (sau danh từ/tên) thành "X is" — tối đa 4 chỗ "'s" trong câu */
function sIsAlts(s){const w=s.split(" ");const idx=w.map((t,i)=>/^[a-z0-9]+'s$/.test(t)?i:-1).filter(i=>i>=0).slice(0,4);const out=[];for(let m=1;m<(1<<idx.length);m++){const v=w.slice();idx.forEach((i,j)=>{if(m>>j&1)v[i]=v[i].slice(0,-2)+" is";});out.push(v.join(" "));}return out;}
/* ---- Cách gõ khác mà vẫn đúng (10/12) ---- */
const US_UK=[["color","colour"],["neighbor","neighbour"],["favorite","favourite"],["center","centre"],["theater","theatre"],["traveling","travelling"],["traveled","travelled"],["gray","grey"],["meter","metre"],["liter","litre"],["realize","realise"],["organize","organise"],["behavior","behaviour"],["canceled","cancelled"],["jewelry","jewellery"]];
const NUMW=["zero","one","two","three","four","five","six","seven","eight","nine","ten","eleven","twelve","thirteen","fourteen","fifteen","sixteen","seventeen","eighteen","nineteen","twenty"];
function toUK(x){US_UK.forEach(([u,k])=>{x=x.replace(new RegExp("\\b"+u,"g"),k);});return x;}
function toWords(x){return x.replace(/\b(\d{1,2})\b/g,(m,d)=>+d<=20?NUMW[+d]:m);}
const SL=x=>x.replace(/\s*\/\s*/g," / ");
const FULLQ={};
function fullAns(it){ // câu đầy đủ: điền đáp án vào chỗ trống (bỏ gợi ý trong ngoặc, bỏ lệnh trước dấu ":")
 if(FULLQ[it.id])return FULLQ[it.id];
 const q=String(it.q).split("\n")[0].replace(/^[^:]*:\s/,""),n=q.split("____").length-1,out=[];
 if(n>=1)it.ans.forEach(a=>{const parts=n>1?a.split(/\s*\/\s*/):[a];if(parts.length!==n)return;let k=0;out.push(norm(q.replace(/____/g,()=>parts[k++]).replace(/\([^)]*\)/g," ")));});
 return FULLQ[it.id]=out;
}
function altOK(it,resp,A){
 const fix=x=>SL(toUK(x));
 const AA=A.map(fix).concat(fullAns(it).map(fix));
 const base=norm(resp),vs=[base,toWords(base)];
 for(const v0 of vs){
  const c=[v0];if(it.pre&&v0.indexOf(norm(it.pre))!==0)c.push(norm(it.pre+" "+v0));
  if(String(it.q).indexOf("____")>=0){const q2=String(it.q).replace(/\([^)]*\)\s*/g,"");c.slice().forEach(x=>{c.push(stripCtx(it.q,x));c.push(stripCtx(q2,x));});}
  if(c.some(x=>AA.includes(fix(x))))return true;
 }
 return false;
}
function grade(it,resp){
 if(resp==null)return{ok:false};
 if(it.t==="mcq"||it.t==="err")return{ok:resp===it.ans};
 if(it.t==="ord"){const ok=it.ans.some(a=>norm(a)===norm(resp));return{ok,cause:ok?null:(it.kind==="kp"&&KPS[it.s].dc)||null};}
 // txt
 let r=norm(resp);
 if(it.pre&&r.indexOf(norm(it.pre))!==0)r=norm(it.pre+" "+resp);
 if(it.kind==="kp")r=stripCtx(it.q,r);
 const A=it.ans.map(norm);
 if(A.includes(r))return{ok:true};
 // Câu nhiều chỗ trống "a / b" (10/12, em gõ "go/read" bị chấm sai): khoảng trắng quanh dấu / không tính
 const sl=x=>x.replace(/\s*\/\s*/g," / ");
 if(r.indexOf("/")>=0&&A.map(sl).includes(sl(r)))return{ok:true};
 // Cách gõ khác mà vẫn đúng (10/12, rà sau lỗi "go/read"): chép thêm chữ quanh chỗ trống (câu dạng đề),
 // viết cả câu, chính tả Mỹ (color, neighbor, center…), số bằng chữ số (3 = three). Chỉ thêm đường "đúng".
 if(altOK(it,resp,A))return{ok:true};
 // "Lan's shorter" = "Lan is shorter" (chị Trúc 09/12): thử đọc từng "X's" thành "X is"; chỉ đúng khi trùng khít đáp án chuẩn
 if(sIsAlts(norm(resp)).some(x=>{let y=x;if(it.pre&&y.indexOf(norm(it.pre))!==0)y=norm(it.pre+" "+x);if(it.kind==="kp")y=stripCtx(it.q,y);return A.includes(y);}))return{ok:true};
 // "Câu có 1 lỗi, viết lại phần/từ đúng" (w52, chị duyệt HUONG_DAN_TECH_w52 §2.1): em gõ một khúc liền của câu đã sửa,
 // có phần sửa (need) và không còn chữ sai (bad) → đúng (vd "far more peaceful" cho đáp án "far"). Chỉ thêm đường "đúng".
 if(err1OK(it,resp))return{ok:true};
 let cause=null;(it.pats||[]).forEach(([p,c])=>{if(!cause&&norm(p)===r)cause=c;});
 let typo=false;
 if(!cause&&it.kind==="kp"&&A.some(a=>a.length>=4&&lev(a,r)===1)){typo=true;cause="Nghi gõ nhầm (lệch 1 chữ cái)";}
 return{ok:false,cause,typo};
}
/* Câu "Câu có 1 lỗi, viết lại phần / từ đúng": c = câu đã sửa (mọi cách đúng), bad = chữ sai (không được còn), need = chữ phải có.
   Câu có sẵn đáp án ngắn trong it.ans (vẫn chấm như cũ); bảng này chỉ thêm cách gõ dài hơn mà vẫn đúng. */
const ERR1={
 "INT-29":{c:["The village is far more peaceful than the city."],bad:["farther"],need:["far"]},
 "DO-28":{c:["Does your brother like noodles?"],bad:["likes"],need:["like"]},
 "DIR2-28":{c:["Go past the cinema and then turn right."],bad:["to"],need:["past"]},
 "DIR2-29":{c:["The post office is on your left."],bad:["in"],need:["on"]},
 "ADV-27":{c:["The market is usually crowded before Tet."],bad:["be"],need:["usually","crowded"]},
 "ADV-30":{c:["She doesn't usually go to bed late."],bad:["goes"],need:["go"]},
 "CONJ-29":{c:["Although the road is narrow, many people drive on it."],bad:["however"],need:["although"]},
 "SUP-29":{c:["This is the cheapest café in town."],bad:["most"],need:["cheapest"]},
 "KC-20261217-DO-07":{c:["Does your sister collect stamps?"],bad:["collects"],need:["collect"]},
 "KC-20261217-ADJ-10":{c:["The team played badly yesterday."],bad:["bad"],need:["badly"]}
};
function err1OK(it,resp){
 const e=ERR1[it.id];if(!e||it.t!=="txt"||resp==null)return false;
 const w=norm(resp).split(" ").filter(Boolean);if(!w.length)return false;
 if(e.bad.some(b=>w.includes(norm(b))))return false;
 if(!e.need.every(n=>w.includes(norm(n))))return false;
 const r=" "+w.join(" ")+" ";
 return e.c.some(c=>(" "+norm(c)+" ").indexOf(r)>=0);
}
const isCorrect=(it,resp)=>grade(it,resp).ok;
function answerText(it){
 if(it.t==="mcq")return it.ans.replace(/\[|\]/g,"");
 if(it.t==="err"){const m=it.sent.match(new RegExp("\\{"+it.ans+"\\|(.+?)\\}"));return it.ans+" ("+(m?m[1]:"")+") → sửa: "+it.fix;}
 if(it.t==="txt")return it.ans[0];
 if(it.t==="ord")return it.ans[0].replace(" ?","?")+(it.ans[0].endsWith("?")?"":".");
}

/* ============ Lưu trữ ============ */
const KEY="anh6hk1_v2";
if(/[?&]reset=1/.test(location.search)){try{["anh6hk1_v1","anh6hk1_v2","anh6hk1_teacher","anh6hk1_teacher_v2","anh6_clc"].forEach(k=>localStorage.removeItem(k));}catch(e){}}
let S=load();
const CLC_URL=/[?&]clc=1/.test(location.search);
try{if(CLC_URL)localStorage.setItem("anh6_clc","1");}catch(e){}
function clcFlag(){try{return CLC_URL||localStorage.getItem("anh6_clc")==="1";}catch(e){return CLC_URL;}}
if(S&&clcFlag()&&!S.clc){S.clc=true;try{localStorage.setItem("anh6hk1_v2",JSON.stringify(S))}catch(e){}}
function load(){try{return JSON.parse(localStorage.getItem(KEY))||null}catch(e){return null}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
function fresh(code){return{app:"anh6-hk1",v:2,clc:clcFlag(),code,created:now(),where:"nha",attempts:[],kd:null,mastery:{},flags:[],cool:{}}}

/* ============ BƯỚC 1 · Dò kiến thức ============
   Mỗi mục tối đa 2 câu (A10.8). Câu sai → "Em xem lại" (không cho đáp án) → tự sửa được = dấu hiệu ẩu.
   Kết quả từng câu: R đúng ngay · G đúng nhưng em đánh dấu chưa chắc · F sai rồi tự sửa được · W sai, không tự sửa được */
const STATUS={VUNG:{t:"Vững",c:"s-ok"},AU:{t:"Biết, nhưng ẩu",c:"s-self"},CHUA:{t:"Cần chị/AI đọc thêm",c:"s-mas"},HONG:{t:"Hổng",c:"s-tea"}};
/* Nguyên tắc (founder 07/12):
   - Câu tự viết đúng ngay 1 lần là đủ → Vững, sang mục khác (không hỏi lặp).
   - Chỉ hỏi lại khi nghi ẩu: sai rồi tự sửa được, gõ lệch 1 chữ, hoặc em đánh dấu "chưa chắc".
   - Sai, được bảo xem lại mà không tự sửa, và lỗi khớp một nguyên nhân kiến thức → Hổng ngay.
   - Sai mà không khớp nguyên nhân nào → "Cần đọc lại" (chị hoặc AI đọc), không đoán.
   - Câu bấm nút (phát âm) có thể đoán trúng → cần 2 câu. */
function isBtnKP(kp){return ITEMS.some(i=>i.s===kp&&i.kind==="kp"&&i.t==="mcq");}
function outOf(p,btn){if(p.out==="W"&&p.typo)return"F";if(p.out==="W"&&!btn&&!p.cause)return"U";return p.out;}
function classify(pr,kp){
 const btn=kp&&isBtnKP(kp);
 const o=pr.map(p=>outOf(p,btn));
 if(btn){if(o.length<2)return"CHUA";const s=o[0]+o[1];if(s==="RR")return"VUNG";if(s==="WW")return"HONG";return"CHUA";}
 const a=o[0],b=o[1];
 if(o.length===1)return a==="R"?"VUNG":a==="W"?"HONG":a==="F"?"AU":"CHUA";
 if(b==="R")return a==="G"?"VUNG":"AU";
 if(b==="F")return"AU";
 if(b==="W")return"HONG";
 return"CHUA";
}
function needSecond(o,kp){
 if(isBtnKP(kp))return true;
 return o.out==="F"||o.out==="G"||(o.out==="W"&&!!o.typo);
}
function whyText(pr){
 const m={R:"đúng ngay",G:"đúng nhưng chưa chắc",F:"sai, tự sửa được",W:"sai, không tự sửa được"};
 return pr.map((p,i)=>`Câu ${i+1}: ${m[p.out]}${p.typo?" (nghi gõ nhầm)":""}${p.out==="W"&&!p.cause&&!p.typo&&BYID[p.id]&&BYID[p.id].t!=="mcq"?" (lỗi lạ, cần đọc)":""}`).join(" · ");
}
function kdStart(){
 const r=rng(S.code+"kd");
 const order=shuffle(KP_ORDER,r).concat(S.clc?shuffle(KP_CLC,r):[]);
 S.kd={queue:order.slice(),pos:0,res:{},used:{},cur:null,done:false,started:now()};
 save();
}
function kdPickProbe(kp){
 const used=S.kd.used[kp]||[];
 const pool=ITEMS.filter(i=>i.s===kp&&!used.includes(i.id));
 const r=rng(S.code+kp+used.length);
 return shuffle(pool,r)[0];
}
function kdTotalEstimate(){const L=activeKPs();return L.length+L.filter(isBtnKP).length;}
let kdStage=1,kdFirst=null;
function showKD(){
 const d=S.kd;
 if(d.pos>=d.queue.length){return kdFinish();}
 const kp=d.queue[d.pos];
 let it=d.cur?BYID[d.cur]:null;
 if(!it||it.s!==kp){it=kdPickProbe(kp);d.cur=it.id;save();}
 kdStage=1;kdFirst=null;curOpts=prepOpts(it);
 cur={id:it.id,t0:now(),tabs:0};
 const done=d.pos,total=Math.max(d.queue.length,kdTotalEstimate());
 render(`<div class="top"><b>Bước 1 · Dò kiến thức</b><span class="mut">${done+1}/${total}</span></div>
 <div class="bar"><i style="width:${Math.round(100*done/total)}%"></i></div>
 <div class="card">${itemHTML(it,curOpts,true)}
 <div id="fb"></div>
 <label class="small" id="gsw" style="display:block;margin-top:10px"><input type="checkbox" id="gs"> Em chưa chắc câu này</label>
 <div id="act"><button class="pri big" id="chk" onclick="kdSubmit()">Nộp</button></div></div>
 <div class="mut small">Gõ đúng phần còn thiếu. Viết tắt (don't, isn't) hay viết đầy đủ đều được.</div>
 <button class="link" onclick="home()">Tạm dừng, làm tiếp sau</button>`);
 bindItem(it);
}
function kdSubmit(){
 if(!respOK())return;
 const d=S.kd,it=BYID[d.cur],g=grade(it,sel);
 if(kdStage===1){
  const guess=$("#gs")&&$("#gs").checked;
  if(g.ok)return kdRecord(it,{out:guess?"G":"R",resp:String(sel),guess});
  if(it.t==="mcq")return kdRecord(it,{out:"W",resp:String(sel),guess,cause:null}); // nút chọn: không cho chọn lại (tránh đoán)
  kdFirst={resp:String(sel),cause:g.cause,typo:g.typo,guess,ms1:now()-cur.t0};
  kdStage=2;
  $("#fb").innerHTML=`<div class="fb hint"><b>Câu này chưa đúng.</b> Em đọc lại thật chậm cả câu. Thấy chỗ sai thì sửa, rồi bấm "Nộp lại". Không thấy thì bấm "Em giữ nguyên".</div>`;
  if($("#gsw"))$("#gsw").style.display="none";
  if(it.t==="ord")ordReset();
  $("#act").innerHTML=`<div class="row"><button class="pri big" id="chk" onclick="kdSubmit()">Nộp lại</button><button class="big" onclick="kdKeep()">Em giữ nguyên</button></div>`;
  return;
 }
 kdRecord(it,{out:g.ok?"F":"W",resp:kdFirst.resp,resp2:String(sel),cause:kdFirst.cause,cause2:g.ok?null:g.cause,typo:kdFirst.typo,guess:kdFirst.guess});
}
function kdKeep(){const it=BYID[S.kd.cur];kdRecord(it,{out:"W",resp:kdFirst.resp,resp2:null,cause:kdFirst.cause,typo:kdFirst.typo,guess:kdFirst.guess});}
function kdRecord(it,o){
 const d=S.kd,kp=it.s;
 o.id=it.id;o.ms=now()-cur.t0;o.tabs=cur.tabs;
 (d.res[kp]=d.res[kp]||{probes:[]}).probes.push(o);
 (d.used[kp]=d.used[kp]||[]).push(it.id);
 if(!d.mainAt&&KP_ORDER.every(k=>d.res[k]))d.mainAt=now();
 if(S.clc&&!d.clcAt&&KP_CLC.every(k=>d.res[k]))d.clcAt=now();
 S.attempts.push({id:it.id,s:kp,mode:"diag",ts:now(),first:o.out==="R"||o.out==="G",correct:o.out!=="W",resp:o.resp+(o.resp2!=null&&o.resp2!==undefined?" → "+o.resp2:""),fixed:o.out==="F",cause:o.cause||null,typo:!!o.typo,guess:!!o.guess,hints:0,sol:false,self:null,ms:o.ms,tabs:o.tabs,where:S.where,sup:S.where==="lop"});
 // chỉ hỏi câu thứ 2 khi nghi ẩu / chưa chắc (câu bấm nút luôn cần 2 câu)
 if(d.res[kp].probes.length===1&&needSecond(o,kp)){
  const gap=3+Math.floor(Math.random()*3);
  const at=Math.min(d.queue.length,d.pos+1+gap);
  d.queue.splice(at,0,kp);
 }
 d.pos++;d.cur=null;save();showKD();
}
function clcStart(){const d=S.kd;const r=rng(S.code+"clc");const add=shuffle(KP_CLC.filter(kp=>!d.res[kp]),r);d.queue=d.queue.slice(0,d.pos).concat(add);d.done=false;save();showKD();}
function kdFinish(){
 const d=S.kd;
 Object.keys(KPS).forEach(kp=>{if(d.res[kp])d.res[kp].status=classify(d.res[kp].probes,kp);});
 d.done=true;d.ended=d.ended||now();
 ensure();activeKPs().forEach(kp=>{const r=d.res[kp];if(r&&r.status&&r.status!=="VUNG"&&!S.notes[kp]){const p=r.probes.find(x=>x.out!=="R")||r.probes[0];const it=BYID[p.id];S.notes[kp]={count:1,first:now(),last:now(),ex:{q:it?(it.sent||it.q):"",resp:p.resp2||p.resp,ans:it?answerText(it):""}};}});
 save();
 kdResult();
}
function kpStatus(kp){return S&&S.kd&&S.kd.res[kp]&&S.kd.res[kp].status||null;}
function chip(st){return st?`<span class="chipS ${STATUS[st].c}">${STATUS[st].t}</span>`:'<span class="chipS s-na">Chưa có dữ liệu</span>';}
function kdResult(){
 ensure();if(mainDone()&&!S.kd.t10){S.kd.t10=true;save();setTimeout(()=>starToast(STAR_RULES.diag,"Làm xong bài dò kiến thức"),300);}
 if(S.clc&&clcDone()&&!S.kd.t5){S.kd.t5=true;save();setTimeout(()=>starToast(STAR_RULES.clc,"Làm xong bộ nâng cao"),1200);}
 const rows=activeKPs().filter(kp=>S.kd.res[kp]).map(kp=>({kp,st:kpStatus(kp)}));
 const rank={HONG:0,CHUA:1,AU:2,VUNG:3};rows.sort((a,b)=>(rank[a.st]??4)-(rank[b.st]??4));
 const n=k=>rows.filter(r=>r.st===k).length;
 const wrong=[];activeKPs().forEach(kp=>{const r=S.kd.res[kp];if(r)r.probes.forEach(p=>{if(p.out!=="R")wrong.push(p);});});
 render(`<h1>Xong Bước 1! 🎉</h1>
 <div class="card">Em <b>vững ${n("VUNG")}/${rows.length}</b> mục kiến thức. ${n("HONG")?`<b>${n("HONG")} mục cần học lại</b>, `:""}${n("AU")?`${n("AU")} mục em biết nhưng hay ẩu, `:""}${n("CHUA")?`${n("CHUA")} mục chị sẽ hỏi thêm trên lớp.`:""}
 <div class="mut small" style="margin-top:6px">Nhớ bấm "Gửi kết quả cho chị" nhé.</div></div>
 <div class="card"><b>Bản đồ kiến thức của em</b><table>${rows.map(r=>`<tr><td>${esc(KPS[r.kp].n)}</td><td>${chip(r.st)}</td></tr>`).join("")}</table></div>
 ${wrong.length?`<div class="card"><b>Xem lại các câu em chưa đúng</b><table>${wrong.map(p=>{const it=BYID[p.id];return`<tr><td class="small">${esc(it.q)}<br>Em viết: <b>${esc(p.resp)}</b>${p.resp2?` → <b>${esc(p.resp2)}</b>`:""}<br>Đúng: <b>${esc(answerText(it))}</b> · ${esc(it.ex)}</td></tr>`}).join("")}</table></div>`:""}
 <div class="mut small">Các mục chưa vững đã được lưu vào "Kiến thức em hay sai" ở trang chủ.</div>
 <button class="pri big" onclick="exportData()">Gửi kết quả cho chị</button>
 <button class="big" onclick="home()">Về trang chủ xem điểm dự đoán</button>`);
}

/* ============ Mô hình em (luyện tập) ============ */
function skillStats(sk){
 const at=S.attempts.filter(a=>a.s===sk);
 const n=at.length,c=at.filter(a=>a.first).length;
 return{n,c,acc:(c+1)/(n+2)};
}
function mas(sk){return S.mastery[sk]||(S.mastery[sk]={streak:0,mastered:null,stage:0,due:0});}
function needTeacher(sk){return S.flags.some(f=>f.s===sk&&!f.res);}
let force=null,sessionCount=0,lastSkill=null,pracScope="kp";
function kpGaps(){return activeKPs().filter(kp=>{const st=kpStatus(kp);return st&&st!=="VUNG"&&!mas(kp).mastered;});}
/* ---- Chọn câu không lặp (09/12, chị: "rất không ok việc lặp câu") ----
   Lịch sử = S.attempts (mọi chế độ, cả bài dò; đồng bộ qua save_state), nhận diện câu theo id.
   Luyện (prac): 1) câu chưa làm bao giờ → 2) câu làm lần cuối đã ≥ 3 ngày (câu từng sai trước, rồi câu cũ nhất)
     → 3) câu lần cuối làm sai, đã ≥ 1 ngày (ôn câu sai có khoảng cách). Câu làm trong 24 giờ qua: không bao giờ.
   Bộ đề (set): chỉ 1) và 2) = đúng "câu mới" của luật sao (chưa làm trong set_fresh_days ngày).
   Ôn nhớ lâu (review): 1) câu chưa làm → 2) câu không làm trong vòng luyện tới lúc thạo, không phải câu ôn trước, ≥ 2 ngày
     → 3) câu làm lâu nhất (≥ 2 ngày), không trùng câu ôn trước. Không còn câu nào → trả null (không lặp). */
const NOREP={wrongGap:DAY,reviewGap:2*DAY,setMin:5,note:null,dry:[]};
function freshDaysN(){try{return typeof freshDays==="function"?freshDays():3;}catch(e){return 3;}}
/* Kho câu của một mục/dạng (10/12): câu của chính nó + câu dạng đề gắn thêm (KP_EXTRA, kpmap.js).
   Câu gắn thêm là bản sao mang s = mục đang luyện (để chuỗi đúng, thạo, ôn, sự kiện tính cho mục đó), giữ nguyên id. */
const POOLS={};
function skPool(sk){
 if(POOLS[sk])return POOLS[sk];
 const own=ITEMS.filter(i=>i.s===sk),have=new Set(own.map(i=>i.id)),vis=new Set(ITEMS.map(i=>i.id));
 const extra=(typeof KP_EXTRA!=="undefined"&&KP_EXTRA[sk]||[]).filter(id=>vis.has(id)&&!have.has(id)).map(id=>Object.assign({},BYID[id],{s:sk,xs:BYID[id].s}));
 return POOLS[sk]=own.concat(extra);
}
/* Lịch sử theo mã câu, mọi chế độ: câu làm ở dạng đề thì khi luyện mục (và ngược lại) cũng tính là đã làm. */
function itemHist(sk){
 const ids=new Set(skPool(sk).map(i=>i.id));
 const h={};(S.attempts||[]).forEach(a=>{if(!ids.has(a.id))return;const x=h[a.id]||(h[a.id]={n:0,last:-Infinity,ok:true});x.n++;if(a.ts>=x.last){x.last=a.ts;x.ok=!!a.first;}});
 return h;
}
function pickTiers(sk,mode,t){
 t=t||now();const pool=skPool(sk),h=itemHist(sk),fd=freshDaysN()*DAY;
 const age=i=>t-h[i.id].last,oldest=(a,b)=>h[a.id].last-h[b.id].last,wrongFirst=(a,b)=>(h[a.id].ok-h[b.id].ok)||oldest(a,b);
 const fresh=shuffle(pool.filter(i=>!h[i.id]));
 if(mode==="review"){
  const m=S.mastery[sk]||{},mt=m.mastered||t;
  const rev=(S.attempts||[]).filter(a=>a.s===sk&&a.mode==="review");
  const lapse=rev.filter(a=>a.ts<=mt&&!a.first).reduce((x,a)=>Math.max(x,a.ts),-Infinity);
  const masIds=new Set((S.attempts||[]).filter(a=>a.s===sk&&a.mode!=="review"&&a.mode!=="diag"&&a.ts<=mt&&a.ts>lapse).map(a=>a.id));
  const prevRev=new Set(rev.filter(a=>a.ts>=mt).map(a=>a.id));
  const ok=i=>h[i.id]&&!prevRev.has(i.id)&&age(i)>=NOREP.reviewGap;
  return[fresh,pool.filter(i=>ok(i)&&!masIds.has(i.id)).sort(oldest),pool.filter(i=>ok(i)&&masIds.has(i.id)).sort(oldest)];
 }
 const old=pool.filter(i=>h[i.id]&&age(i)>=fd).sort(wrongFirst);
 if(mode==="set")return[fresh,old];
 return[fresh,old,pool.filter(i=>h[i.id]&&!h[i.id].ok&&age(i)>=NOREP.wrongGap&&age(i)<fd).sort(oldest)];
}
function pickCount(sk,mode){return pickTiers(sk,mode).reduce((n,x)=>n+x.length,0);}
function canPick(sk,mode){return pickTiers(sk,mode).some(x=>x.length);}
function pickSkill(scope){
 const t=now();NOREP.note=null;NOREP.dry=[];
 if(force){const f=force;force=null;if(!parked(f)&&canPick(f,"prac"))return{sk:f,mode:"prac"};NOREP.note=f;}
 const list=scope==="kp"?activeKPs():EXAM_SK;
 for(const sk of list){const m=S.mastery[sk];if(m&&m.mastered&&m.stage<3&&m.due<=t&&(scope==="exam"||kpStatus(sk)!=="VUNG")&&canPick(sk,"review"))return{sk,mode:"review"};}
 let best=null,bp=-1;
 for(const sk of list){
  const m=mas(sk);if(m.mastered)continue;
  if(S.cool[sk]&&S.cool[sk]>sessionCount)continue;
  if(parked(sk))continue;  // 10/12: mục em rối đã báo chị giảng, tạm dừng 1 ngày
  let p;
  if(scope==="kp"){const st=kpStatus(sk);if(!st||st==="VUNG")continue;p={HONG:3,CHUA:2,AU:1}[st]+(1-skillStats(sk).acc);}
  else p=SKILLS[sk].w*(1-skillStats(sk).acc)+(needTeacher(sk)?0.3:0);
  if(!canPick(sk,"prac")){NOREP.dry.push(sk);continue;}
  p+=Math.random()*0.02;
  if(p>bp){bp=p;best=sk;}
 }
 if(!best&&scope==="kp"){const g=kpGaps().filter(k=>!parked(k)&&canPick(k,"prac"));if(g.length)best=g[0];else kpGaps().forEach(k=>{if(!NOREP.dry.includes(k))NOREP.dry.push(k);});}
 return best?{sk:best,mode:"prac"}:null;
}
/* Hạn mức Unit 4 (10/12, chị: "unit 4 nhiều quá"): kho dạng đề lệch về Unit 4 (2 handout đều là Unit 4).
   Trong một bộ đề (hoặc 10 câu luyện dạng đề gần nhất trong 6 giờ) đã có UNITQ.cap câu Unit 4 thì ưu tiên câu unit khác
   cùng tầng; tầng đó chỉ còn câu Unit 4 thì vẫn lấy (không rút ngắn bộ, không lặp câu). Dạng So sánh là ngữ pháp Unit 4 nên không áp. */
const UNITQ={cap:3,per:10,win:6*3600*1000,skip:{G_COMP:1}};
function isU4(it){return!!it&&it.u===4;}
function u4Used(sk){
 const at=S.attempts||[];
 if(SETST&&SETST.sk===sk)return at.filter(a=>a.s===sk&&a.ts>=SETST.t0&&isU4(BYID[a.id])).length;
 const t=now();return at.filter(a=>a.s===sk&&a.mode!=="diag"&&a.mode!=="review"&&t-a.ts<UNITQ.win).slice(-UNITQ.per).filter(a=>isU4(BYID[a.id])).length;
}
function parked(sk){return!!(S&&S.park&&S.park[sk]&&now()-S.park[sk]<DAY);}
/* Câu khó (10/12, chị: "đánh trọng số xuất hiện ít hơn"): câu có it.hard (từ khó, ít gặp). Trong HARDQ.per câu gần nhất
   của mục đã có HARDQ.cap câu khó thì ưu tiên câu không khó cùng tầng (tầng chỉ còn câu khó thì vẫn lấy, không lặp câu).
   Mục "Từ mới trong bài đọc" (VOCR): ưu tiên từ của đoạn em đã đọc. */
const HARDQ={cap:1,per:5};
function hardUsed(sk){return(S.attempts||[]).filter(a=>a.s===sk&&a.mode!=="diag").slice(-HARDQ.per).filter(a=>BYID[a.id]&&BYID[a.id].hard).length;}
function readPas(){const r=new Set();(S.attempts||[]).forEach(a=>{const it=BYID[a.id];if(it&&it.pas)r.add(it.pas);});return r;}
function pickItem(sk,mode){
 mode=mode||"prac";
 const q=mode!=="review"&&EXAM_SK.includes(sk)&&!UNITQ.skip[sk]&&u4Used(sk)>=UNITQ.cap;
 const h=mode!=="review"&&hardUsed(sk)>=HARDQ.cap;
 const rp=sk==="VOCR"?readPas():null;
 for(const tier of pickTiers(sk,mode))if(tier.length){
  let c=tier;
  if(q){const o=c.filter(i=>!isU4(i));if(o.length)c=o;}
  if(h){const o=c.filter(i=>!i.hard);if(o.length)c=o;}
  if(rp&&rp.size){const o=c.filter(i=>rp.has(i.pas2));if(o.length)c=o;}
  return c[0];
 }
 return null;
}
