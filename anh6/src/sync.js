
/* ============ ĐỒNG BỘ P0.5 (mới) ============
   Em đăng nhập bằng mã + mật khẩu (Supabase Auth, chị chốt 07/12): bài làm lưu lên server, mọi hành động thành sự kiện (PLAN mục 5).
   Chưa đăng nhập: chỉ hiện màn đăng nhập.
   Code học (engine, màn hình) giữ nguyên; file này chỉ "móc" vào các hàm có sẵn. */
const SYNC={on:false,token:null,code:null,sid:null,q:[],busy:false,timer:null,backoff:0,saveTimer:null,srv:null,blocked:false,screen:null,lastPred:undefined,prev:{},evEmitted:null};
const QKEY="anh6_q",AUTHKEY="anh6_session",SRVKEY="anh6_srv",METAKEY="anh6_meta",EMAIL_DOMAIN="@anh6.example.com";
function lsGet(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v);}catch(e){return d;}}
function lsSet(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}
function uuid(){if(window.crypto&&crypto.randomUUID)return crypto.randomUUID();const b=crypto.getRandomValues(new Uint8Array(16));b[6]=b[6]&15|64;b[8]=b[8]&63|128;const h=[...b].map(x=>x.toString(16).padStart(2,"0")).join("");return h.slice(0,8)+"-"+h.slice(8,12)+"-"+h.slice(12,16)+"-"+h.slice(16,20)+"-"+h.slice(20);}

/* ---- đăng nhập (Supabase Auth, gọi thẳng REST, không cần thư viện) ---- */
function codeFromInput(v){v=String(v||"").trim().toUpperCase().replace(/\s+/g,"");if(/^\d{1,2}$/.test(v))return"A6-"+v.padStart(2,"0");const m=v.match(/^A6-?(\d{1,2})$/);if(m)return"A6-"+m[1].padStart(2,"0");return v;}
async function authCall(grant,body){
 let r;
 try{r=await fetch(CONFIG.supabase_url+"/auth/v1/token?grant_type="+grant,{method:"POST",headers:{"apikey":CONFIG.supabase_anon_key,"Content-Type":"application/json"},body:JSON.stringify(body)});}
 catch(e){throw{code:"offline"};}
 const j=await r.json().catch(()=>({}));
 if(!r.ok)throw{code:r.status===429?"too_many":r.status>=500?"http_"+r.status:"bad_login",http:r.status};
 const ses={access_token:j.access_token,refresh_token:j.refresh_token,expires_at:j.expires_at||Math.floor(Date.now()/1000)+(j.expires_in||3600)};
 lsSet(AUTHKEY,ses);return ses;
}
let refreshing=null;
async function jwt(force){
 const ses=lsGet(AUTHKEY,null);
 if(!ses||!ses.refresh_token)throw{code:"not_logged_in",http:401};
 if(!force&&ses.expires_at-60>Date.now()/1000)return ses.access_token;
 if(!refreshing)refreshing=authCall("refresh_token",{refresh_token:ses.refresh_token}).finally(()=>{refreshing=null;});
 try{return(await refreshing).access_token;}
 catch(e){if(e.code==="offline"||(e.http&&e.http>=500))throw{code:"offline"};lsSet(AUTHKEY,null);throw{code:"not_logged_in",http:401};}
}
/* ---- gọi RPC ---- */
async function rpc(fn,args,opt,retried){
 const keep=!!(opt&&opt.keepalive);
 const tok=keep?(lsGet(AUTHKEY,{})||{}).access_token:await jwt();
 let r;
 try{r=await fetch(CONFIG.supabase_url+"/rest/v1/rpc/"+fn,{method:"POST",keepalive:keep,
   headers:{"apikey":CONFIG.supabase_anon_key,"Authorization":"Bearer "+tok,"Content-Type":"application/json"},body:JSON.stringify(args)});}
 catch(e){throw{code:"offline"};}
 if(r.status===401&&!retried&&!keep){await jwt(true);return rpc(fn,args,opt,true);}   // phiên hết hạn: gia hạn rồi gọi lại
 const txt=await r.text();let j=null;try{j=txt?JSON.parse(txt):null;}catch(e){}
 if(!r.ok)throw{code:(j&&j.message)||("http_"+r.status),http:r.status,hint:(j&&j.hint)||null};
 return j;
}
const ERR_VI={
 offline:"Cần có mạng để đổi quà. Bài làm của em vẫn được lưu.",
 insufficient_stars:"Em chưa đủ sao cho món này. Em tải lại trang để xem số sao mới nhất nhé.",
 gift_not_found:"Món quà này không còn trong danh sách. Em tải lại trang để xem danh sách mới nhé.",
 gift_no_price:"Chị đang định giá món này nên chưa đổi được. Em cứ kiếm sao trước nhé.",
 not_pending:"Yêu cầu này chị đã xử lý rồi. Em tải lại trang để xem nhé.",
 has_pending:"Món này đang chờ chị trao. Em huỷ yêu cầu đổi trước rồi mới xoá được.",
 gift_limit:"Em đã có 20 món quà riêng. Em xoá bớt một món rồi thêm món mới nhé.",
 bad_url:"Link cần bắt đầu bằng https://",
 bad_price:"Em điền giá món quà nhé (chỉ ghi số, ví dụ 85000).",
 rate_limited:"Em bấm nhanh quá. Em đợi một phút rồi bấm lại nhé.",
 not_logged_in:"Em cần đăng nhập lại. Em tải lại trang rồi đăng nhập bằng mã và mật khẩu chị đưa nhé.",
 not_student:"Tài khoản này chưa được gắn với em nào. Em nhắn chị nhé."
};
function errVI(e){const c=e&&e.code||"";return ERR_VI[c]||("Máy chủ báo lỗi ("+c+"). Em chụp màn hình gửi chị nhé.");}

/* ---- hàng chờ: sự kiện + xin sao. Lưu trong máy, mất mạng không mất ---- */
function qSave(){lsSet(QKEY,SYNC.q);indicator();}
function emit(kind,payload,cid){
 if(!SYNC.on)return null;
 const e=Object.assign({cid:cid||uuid(),sid:SYNC.sid,t:now(),k:kind,app:"anh6-hk1",v:CONFIG.v,cv:CONFIG.cv},payload||{});
 SYNC.q.push({type:"ev",e});if(SYNC.q.length>5000)SYNC.q.splice(0,SYNC.q.length-5000);
 qSave();schedule(2000);return e.cid;
}
function claimQ(kind,key,evid,n,why){SYNC.q.push({type:"claim",kind,key,ev:evid,n,why,t:now()});qSave();schedule(2000);}
function schedule(ms){if(!SYNC.on||SYNC.blocked)return;clearTimeout(SYNC.timer);SYNC.timer=setTimeout(flush,ms);}
async function flush(){
 if(!SYNC.on||SYNC.busy||SYNC.blocked)return;
 SYNC.busy=true;indicator();
 try{
  for(;;){
   const evs=SYNC.q.filter(x=>x.type==="ev").slice(0,400);
   if(!evs.length)break;
   await rpc("anh_log_events",{p_token:SYNC.token,p_events:evs.map(x=>x.e)});
   SYNC.q=SYNC.q.filter(x=>!evs.includes(x));qSave();
  }
  for(const c of SYNC.q.filter(x=>x.type==="claim")){
   try{const r=await rpc("anh_claim_stars",{p_token:SYNC.token,p_kind:c.kind,p_reason_key:c.key,p_evidence_cid:c.ev});srvStars(r,c);
    try{if(typeof claimResult==="function")claimResult(r,c);}catch(x){}}   // bản 3: thông báo theo kết quả server (v3.js)
   catch(e){if(e.code==="offline"||e.code==="rate_limited"||!e.http||e.http>=500||e.code==="not_logged_in"||e.code==="not_student")throw e;
    emit("error",{msg:"claim "+c.key+": "+e.code+(e.hint?" ("+e.hint+")":""),screen:SYNC.screen});   // luật từ chối: bỏ, không kẹt hàng chờ
    try{if(typeof claimFail==="function")claimFail(c,e);}catch(x){}}
   SYNC.q=SYNC.q.filter(x=>x!==c);qSave();
  }
  SYNC.backoff=0;
 }catch(e){
  if(e.code==="not_logged_in"||e.code==="not_student"){SYNC.blocked=true;toast(ERR_VI[e.code],6000);}
  else{SYNC.backoff=Math.min(60000,Math.max(2000,SYNC.backoff*2));SYNC.busy=false;indicator();schedule(SYNC.backoff);return;}
 }
 SYNC.busy=false;indicator();
 if(SYNC.q.length)schedule(2000);
}
function srvStars(r,c){
 const st=SYNC.srv.stars;
 ["balance","start","earned","held","spent","today_practice"].forEach(k=>{if(r&&r[k]!=null)st[k]=r[k];});
 if(r&&!r.duplicate)st.recent.unshift({delta:r.delta,requested:r.requested,kind:c.kind,reason:r.reason,reason_key:c.key,at:new Date().toISOString()});
 lsSet(SRVKEY,SYNC.srv);try{dock();}catch(e){}
}

/* ---- lưu state: debounce 15 giây, gửi ngay khi rời trang ---- */
function scheduleSave(){if(!SYNC.on)return;const m=lsGet(METAKEY,{});m.dirty=true;m.code=SYNC.code;lsSet(METAKEY,m);clearTimeout(SYNC.saveTimer);SYNC.saveTimer=setTimeout(saveState,15000);}
async function saveState(keep){
 if(!SYNC.on||!S||SYNC.blocked)return;
 clearTimeout(SYNC.saveTimer);
 try{const u=await rpc("anh_save_state",{p_token:SYNC.token,p_state:S},{keepalive:!!keep});lsSet(METAKEY,{code:SYNC.code,dirty:false,server_upd:u});indicator();}
 catch(e){if(e.code==="not_logged_in"||e.code==="not_student")SYNC.blocked=true;else SYNC.saveTimer=setTimeout(saveState,30000);}
}
function indicator(){
 if(!SYNC.on)return;let d=document.getElementById("syncdot");
 if(!d){d=document.createElement("div");d.id="syncdot";d.setAttribute("aria-live","polite");
  document.body.appendChild(d);}  // kiểu dáng: #syncdot trong shell.html
 const n=SYNC.q.length,off=navigator.onLine===false||SYNC.backoff;
 d.className=SYNC.blocked?"err":n?"wait":"";
 d.textContent=SYNC.blocked?"Cần đăng nhập lại":n?(off?"Đang chờ mạng ("+n+")":"Đang lưu…"):"Đã lưu";
}

/* ---- đo thời gian làm thật: trừ lúc ẩn tab và các khoảng không thao tác quá 60 giây (PLAN 5.3) ---- */
const ACT={cur:null,active:0,last:0};
function actTick(){const t=now();if(cur!==ACT.cur){ACT.cur=cur;ACT.active=0;ACT.last=t;return;}if(!document.hidden){const d=t-ACT.last;if(d>0&&d<=60000)ACT.active+=d;}ACT.last=t;}
["pointerdown","keydown","input"].forEach(ev=>document.addEventListener(ev,actTick,true));
function activeMs(){actTick();return ACT.active;}

/* ---- móc vào hàm có sẵn ---- */
function hook(name,fn){const o=window[name];window[name]=function(){return fn.call(this,o,arguments);};}
function itemPayload(it){return{id:it.id,kp:SKILLS[it.s]&&SKILLS[it.s].kp?it.s:null,skill:it.s,q:it.sent||it.q,key:answerText(it)};}

const _save0=save; // save gốc: lưu máy mà không kích hoạt đồng bộ (khi chỉ cập nhật bản sao của server)
hook("save",function(o,a){
 const r=o.apply(this,a);
 if(SYNC.on&&S){
  scheduleSave();
  const p=SYNC.prev;
  if(S.nick!==p.nick&&S.nick!=null){emit("nick_set",{nick:S.nick});}
  if(S.where!==p.where&&p.where!==undefined){emit("where_set",{where:S.where});}
  if(S.clc&&p.clc===false){emit("clc_unlock",{source:"server"});}
  const nf=(S.flags||[]).length;if(p.flags!=null&&nf>p.flags)S.flags.slice(p.flags).forEach(f=>emit("flag",{kp:f.s,id:f.id,reason:f.reason}));
  SYNC.prev={nick:S.nick,where:S.where,clc:!!S.clc,flags:nf};
 }
 return r;
});
hook("render",function(o,a){
 const r=o.apply(this,a);
 // Trang chị chỉ vào bằng URL riêng (không có lối vào từ đây): bản cho em không có nút "Chị xem" (chị dặn 07/12)
 document.querySelectorAll('#app [onclick="teacher()"]').forEach(b=>b.remove());
 // Bài đã tự lưu lên server: bỏ nút copy JSON gửi Zalo (chị dặn 08/12). Màn kết quả dò nằm trong engine.js (khoá) nên gỡ sau khi vẽ.
 document.querySelectorAll('#app [onclick="exportData()"]').forEach(b=>b.remove());
 document.querySelectorAll('#app .mut').forEach(d=>{if(d.textContent.trim()==='Nhớ bấm "Gửi kết quả cho chị" nhé.')d.textContent="Kết quả đã tự lưu cho chị Trúc xem.";});
 document.querySelectorAll('a[target=_blank]').forEach(x=>x.rel="noopener noreferrer"); // không lộ địa chỉ trang qua Referer
 if(SYNC.on)document.querySelectorAll('#app button').forEach(b=>{if(/localStorage\.removeItem\(KEY\)/.test(b.getAttribute("onclick")||"")){b.textContent="Đăng xuất";b.setAttribute("onclick","logout()");}}); // "Đổi mã em" → đăng xuất (mã theo tài khoản)
 return r;
});
["home","giftsPage","notesPage","wordsPage","starsHistory","examMenu","results","kdResult"].forEach(n=>hook(n,function(o,a){
 const r=o.apply(this,a);
 if(SYNC.on&&S){SYNC.screen=n;emit("view",{screen:n});
  if(n==="home"){const pr=mainDone()?predict(S):null;if(pr!==SYNC.lastPred){SYNC.lastPred=pr;const pl=plan9();emit("predict",{score:pr,plan9:pl.acts.map(x=>x.t),reach:pl.reach||null});}}}
 return r;
}));
hook("onboarding",function(o,a){emit("onboarding_step",{step:a[0]});SYNC.screen="onboarding";return o.apply(this,a);});
hook("kdStart",function(o,a){const r=o.apply(this,a);emit("diag_start",{order:S.kd.queue.slice()});return r;});
hook("kdRecord",function(o,a){
 const it=a[0],x=a[1],d=S.kd,main0=!!d.mainAt,clc0=!!d.clcAt;
 if(SYNC.on)emit("answer",Object.assign({mode:"diag",set_cid:null},itemPayload(it),{kp:it.s,
   resps:[x.resp,x.resp2].filter(v=>v!=null),out:x.out,first:x.out==="R"||x.out==="G",correct:x.out!=="W",
   cause:x.cause||null,typo:!!x.typo,unsure:!!x.guess,hints:0,sol:false,self:null,
   active_ms:activeMs(),wall_ms:now()-cur.t0,tabs:cur.tabs,where:S.where,seen_before:seenBefore(it.id)}));
 const before=S;const r=o.apply(this,a);
 if(SYNC.on&&S===before){
  if(!main0&&d.mainAt){emit("diag_finish",{key:"diag",counts:diagCounts(KP_ORDER)},"ev:diag");claimQ("diag","diag","ev:diag",STAR_RULES.diag,"Làm xong bài dò kiến thức");}
  if(!clc0&&d.clcAt){emit("clc_finish",{key:"clc",counts:diagCounts(KP_CLC)},"ev:clc");claimQ("clc","clc","ev:clc",STAR_RULES.clc,"Làm xong bộ nâng cao CLC");}
 }
 return r;
});
function diagCounts(list){const c={};list.forEach(k=>{const r=S.kd.res[k];if(r){const s=r.status||classify(r.probes,k);c[s]=(c[s]||0)+1;}});return c;}
hook("kdFinish",function(o,a){
 const old={};Object.keys(S.kd.res).forEach(k=>old[k]=S.kd.res[k].status);
 const r=o.apply(this,a);
 if(SYNC.on)Object.keys(S.kd.res).forEach(k=>{const x=S.kd.res[k];if(x.status&&x.status!==old[k])emit("diag_kp_result",{kp:k,status:x.status,probes:x.probes.map(p=>({id:p.id,out:p.out}))});});
 return r;
});
hook("clcStart",function(o,a){emit("clc_start",{});return o.apply(this,a);});
hook("record",function(o,a){
 const it=PR.it,m0=Object.assign({},mas(it.s)),ok1=a[0];SYNC.evEmitted=new Set();
 const mode=PR.mode==="review"?"review":(pracScope==="exam"?"exam":"kp"),setc=SETST?String(SETST.t0):null;
 const p=Object.assign({mode,set_cid:setc},itemPayload(it),{resps:PR.resps.slice(),out:ok1?"R":(PR.finalOK?"F":"W"),first:!!ok1,correct:!!PR.finalOK,
   cause:PR.cause||null,typo:false,unsure:false,hints:PR.hints,sol:!!a[1],self:a[2]||null,
   active_ms:activeMs(),wall_ms:now()-cur.t0,tabs:cur.tabs,where:S.where,seen_before:seenBefore(it.id)});   // T-027: câu đã gặp (tính trước khi ghi lần này)
 const r=o.apply(this,a);
 if(SYNC.on){
  emit("answer",p);
  const m1=mas(it.s);
  if(!m0.mastered&&m1.mastered){if(!SYNC.evEmitted.has("kp_mastered"))emit("kp_mastered",{kp:it.s});emit("review_scheduled",{kp:it.s,stage:m1.stage,due:m1.due});}
  if(PR.mode==="review"){if(!SYNC.evEmitted.has("review_done"))emit("review_done",{kp:it.s,stage:String(m1.stage),ok:!!ok1});
   if(ok1&&m1.stage<3)emit("review_scheduled",{kp:it.s,stage:m1.stage,due:m1.due});}
 }
 SYNC.evEmitted=null;
 return r;
});
hook("startSet",function(o,a){const r=o.apply(this,a);if(SETST)emit("set_start",{set_cid:String(SETST.t0),skill:SETST.sk,n:SETST.n,recommended:typeof v3IsRec==="function"&&v3IsRec(SETST.sk)});return r;});
hook("lookWord",function(o,a){const r=o.apply(this,a);const g=GLOSS[a[0]]&&GLOSS[a[0]][a[1]];if(g)emit("word_lookup",{passage:a[0],word:g[0],gloss:g[1],item:PR&&PR.it?PR.it.id:null});return r;});
hook("saveNote",function(o,a){emit("note_saved",{kp:a[0],example:a[1]||null});return o.apply(this,a);});
hook("showSolution",function(o,a){if(PR&&PR.it)emit("solution_view",{id:PR.it.id});return o.apply(this,a);});
hook("theory",function(o,a){emit("theory_open",{kp:a[0]});return o.apply(this,a);});
hook("giftDetail",function(o,a){emit("gift_view",{gift_id:a[0]});const r=o.apply(this,a);document.querySelectorAll('a[target=_blank]').forEach(x=>x.rel="noopener noreferrer");return r;});
hook("exportData",function(o,a){emit("export_zalo",{});return o.apply(this,a);});

window.addEventListener("error",e=>{emit("error",{msg:String(e.message||e.error||"").slice(0,500),stack:String(e.error&&e.error.stack||"").slice(0,2000),screen:SYNC.screen});});
window.addEventListener("unhandledrejection",e=>{const x=e.reason||{};emit("error",{msg:String(x.message||x.code||x).slice(0,500),stack:String(x.stack||"").slice(0,2000),screen:SYNC.screen});});
let hiddenAt=null;
document.addEventListener("visibilitychange",()=>{
 if(document.hidden){actTick();hiddenAt=now();emit("vis",{s:"hidden"});flushKeepalive();}
 else{ACT.last=now();emit("vis",{s:"visible",away_ms:hiddenAt?now()-hiddenAt:null});hiddenAt=null;}
});
window.addEventListener("pagehide",()=>{emit("close",{reason:"pagehide"});flushKeepalive();});
window.addEventListener("online",()=>{SYNC.backoff=0;schedule(200);});
function flushKeepalive(){
 if(!SYNC.on||SYNC.blocked)return;
 const evs=SYNC.q.filter(x=>x.type==="ev").slice(0,100);
 if(evs.length){const body=JSON.stringify({p_token:SYNC.token,p_events:evs.map(x=>x.e)});
  if(body.length<60000)rpc("anh_log_events",JSON.parse(body),{keepalive:true}).then(()=>{SYNC.q=SYNC.q.filter(x=>!evs.includes(x));qSave();},()=>{});}
 if(lsGet(METAKEY,{}).dirty&&JSON.stringify(S||{}).length<60000)saveState(true);
}

/* ---- chuyển dữ liệu bản cũ (PLAN mục 8): idempotent, chạy lại không trùng ---- */
function legacyEvents(L){
 const ev=[],lg={legacy:true,app:"anh6-hk1",v:CONFIG.v,cv:CONFIG.cv},E=(cid,t,k,p)=>ev.push(Object.assign({cid:cid.slice(0,64),sid:"legacy",t:t||L.created||now(),k},lg,p));
 (L.attempts||[]).forEach(a=>{const it=BYID[a.id];E("lg:a:"+a.id+":"+a.ts,a.ts,"answer",{mode:a.mode==="diag"?"diag":a.mode==="review"?"review":a.scope==="exam"?"exam":"kp",
  id:a.id,kp:SKILLS[a.s]&&SKILLS[a.s].kp?a.s:null,skill:a.s,q:it?(it.sent||it.q):null,key:it?answerText(it):null,resps:String(a.resp||"").split(/ \| | → /),
  out:a.mode==="diag"?(a.first?(a.guess?"G":"R"):a.fixed?"F":"W"):(a.first?"R":a.correct?"F":"W"),first:!!a.first,correct:!!a.correct,cause:a.cause||null,typo:!!a.typo,unsure:!!a.guess,
  hints:a.hints||0,sol:!!a.sol,self:a.self||null,active_ms:null,wall_ms:a.ms||null,tabs:a.tabs||0,where:a.where||null});});
 if(L.kd)Object.keys(L.kd.res||{}).forEach(k=>{const r=L.kd.res[k];E("lg:k:"+k,L.kd.ended||L.kd.mainAt||L.created,"diag_kp_result",{kp:k,status:r.status||classify(r.probes,k),probes:r.probes.map(p=>({id:p.id,out:p.out}))});});
 (L.words||[]).forEach(w=>E("lg:w:"+w.pas+":"+w.w,w.ts,"word_lookup",{passage:w.pas,word:w.w,gloss:w.m,item:w.item||null}));
 Object.keys(L.notes||{}).forEach(k=>E("lg:n:"+k,L.notes[k].last,"note_saved",{kp:k,example:L.notes[k].ex||null,count:L.notes[k].count}));
 if(mainDone(L))E("ev:diag",L.kd.mainAt||L.kd.ended,"diag_finish",{key:"diag"});
 if(L.clc&&clcDone(L))E("ev:clc",L.kd.clcAt||L.kd.ended,"clc_finish",{key:"clc"});
 (L.starLog||[]).forEach(s=>{if(!s.key)return;const ev2=evidenceFor(s.key,L,true);if(ev2)E("ev:"+s.key,s.t,ev2.kind,ev2.p);});
 return ev;
}
function evidenceFor(key,d,legacy){
 const [pre,a,b]=key.split(":");
 if(pre==="mas")return{kind:"kp_mastered",claim:"kp_mastered",p:{key,kp:a,kp_name:SKILLS[a]?SKILLS[a].n:a}};
 if(pre==="rev")return{kind:"review_done",claim:"review",p:{key,kp:a,stage:b,ok:true,kp_name:SKILLS[a]?SKILLS[a].n:a}};
 if(pre==="set"){const s=(d.sets||[]).find(x=>String(x.ts)===a)||(legacy?null:(d.sets||[])[d.sets.length-1]);if(!s)return null;
  return{kind:"set_finish",claim:"exam_set",p:{key,set_cid:String(s.t0||a),skill:s.sk,skill_name:SKILLS[s.sk]?SKILLS[s.sk].n:s.sk,n:s.n,first:s.first,first_pct:s.n?s.first/s.n:0}};}
 return null;
}
async function importLegacy(L){
 const evs=legacyEvents(L);
 for(let i=0;i<evs.length;i+=400)await rpc("anh_log_events",{p_token:SYNC.token,p_events:evs.slice(i,i+400)});
 let got=0;
 const claims=[];
 if(mainDone(L))claims.push(["diag","diag"]);
 if(L.clc&&clcDone(L)&&SYNC.srv.clc)claims.push(["clc","clc"]);
 (L.starLog||[]).forEach(s=>{if(s.key){const e=evidenceFor(s.key,L,true);if(e)claims.push([e.claim,s.key]);}});
 for(const [k,key] of claims){try{const r=await rpc("anh_claim_stars",{p_token:SYNC.token,p_kind:k,p_reason_key:key,p_evidence_cid:"ev:"+key});if(!r.duplicate)got+=r.delta;}
  catch(e){if(e.code==="offline")throw e;emit("error",{msg:"legacy claim "+key+": "+e.code,screen:"import"});}}
 const ids={};
 for(const g of (L.myGifts||[])){
  const add=u=>rpc("anh_add_gift",{p_token:SYNC.token,p_name:g.name,p_url:u,p_price_vnd:g.price,p_legacy_id:g.id});
  try{ids[g.id]=(await add(g.link||null).catch(e=>{if(e.code==="bad_url")return add(null);throw e;})).id;}
  catch(e){if(e.code==="offline")throw e;emit("error",{msg:"legacy gift "+g.id+": "+e.code,screen:"import"});}
 }
 const boot=await rpc("anh_boot",{p_token:SYNC.token});
 for(const r of (L.redeem||[]).filter(x=>x.status==="cho")){
  const gid=ids[r.gid]||(boot.gifts.find(g=>!g.mine&&g.legacy_id===r.gid)||{}).id;
  if(!gid){emit("error",{msg:"legacy redeem: không thấy quà "+r.gid,screen:"import"});continue;}
  try{await rpc("anh_request_redeem",{p_token:SYNC.token,p_gift_id:gid,p_legacy_key:r.gid+":"+r.ts});}
  catch(e){if(e.code==="offline")throw e;emit("error",{msg:"legacy redeem "+r.gid+": "+e.code,screen:"import"});}
 }
 emit("legacy_import",{attempts:(L.attempts||[]).length,stars:got});
 return got;
}

/* ---- mở web ---- */
function applySrv(){
 const v=SYNC.srv;if(!v||!S)return;
 STARS_START[S.code]=v.stars.start||0;
 GIFTS.length=0;v.gifts.filter(g=>!g.mine).forEach(g=>GIFTS.push({id:g.id,name:g.name,note:g.note||undefined,stars:g.stars,emoji:g.emoji||"🎁",link:g.url||undefined}));
 S.myGifts=v.gifts.filter(g=>g.mine).map(g=>({id:g.id,name:g.name,link:g.url||"",price:g.price_vnd,stars:g.stars,emoji:g.emoji||"🎁",custom:true,ts:Date.parse(g.created_at),url_ok:g.url_ok}));
 S.redeem=v.redemptions.map(r=>({id:r.id,gid:r.gift_id,name:r.gift.name,stars:r.stars,ts:Date.parse(r.requested_at),status:{pending:"cho",cancelled:"huy",given:"da"}[r.status]}));
 S.clc=!!v.clc;
}
async function refreshSrv(){SYNC.srv=await rpc("anh_boot",{p_token:SYNC.token});lsSet(SRVKEY,SYNC.srv);applySrv();try{_save0();}catch(e){}}
function bootMsg(h){render(`<h1>Ôn thi HK1 · Tiếng Anh 6</h1><div class="card">${h}</div>`);}
function loginScreen(msg){
 render(`<div class="login"><div class="box">
 <div class="side" aria-hidden="true"><div style="font-size:44px">🚀</div><h2>Ôn đúng chỗ em còn hổng, kiếm sao đổi quà.</h2>
  <ul><li><span>🔍</span>Dò kiến thức 20 phút: biết ngay mình vững chỗ nào.</li><li><span>🎯</span>Luyện đúng mục cần luyện, xem điểm dự đoán tăng lên.</li><li><span>🎁</span>Mỗi việc làm xong được sao, đủ sao thì đổi quà.</li></ul></div>
 <div class="form"><div class="brand"><div class="logo">⭐</div><h1>Ôn thi HK1 · Tiếng Anh 6</h1><div class="mut">Lớp chị Trúc</div></div>
 <div class="card"><div class="card-h" style="margin-top:6px">Đăng nhập</div><div class="mut small">Mã và mật khẩu chị đã gửi riêng cho em qua Zalo.</div>
 <label class="small" for="lc">Mã của em</label><input type="text" id="lc" placeholder="Ví dụ: 01" autocomplete="username" autocapitalize="off" spellcheck="false" inputmode="text">
 <label class="small" for="lp">Mật khẩu</label><div class="pw"><input type="password" id="lp" autocomplete="current-password" placeholder="Mật khẩu chị gửi"><button type="button" id="lpeye" aria-label="Hiện mật khẩu" onclick="const i=$('#lp'),v=i.type==='password';i.type=v?'text':'password';this.textContent=v?'Ẩn':'Hiện';this.setAttribute('aria-label',v?'Ẩn mật khẩu':'Hiện mật khẩu');i.focus()">Hiện</button></div>
 <div id="lerr">${msg?`<div class="fb hint">${esc(msg)}</div>`:""}</div>
 <button class="pri big" style="margin-top:16px" id="lbtn" onclick="doLogin()">Vào học</button></div>
 <div class="help">Quên mật khẩu? Em nhắn chị Trúc để lấy lại nhé.</div></div>
 </div></div>`);
 $("#lp").onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();doLogin();}};
 $("#lc").onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();$("#lp").focus();}};
}
async function doLogin(){
 const code=codeFromInput($("#lc").value),pw=$("#lp").value||"";
 const say=m=>{$("#lerr").innerHTML=`<div class="fb hint">${esc(m)}</div>`;};
 if(!code||!pw)return say("Em điền đủ mã và mật khẩu nhé.");
 $("#lbtn").disabled=true;
 try{await authCall("password",{email:code.toLowerCase()+EMAIL_DOMAIN,password:pw});}
 catch(e){$("#lbtn").disabled=false;
  return say(e.code==="bad_login"?"Sai mã hoặc mật khẩu. Em kiểm tra lại, hoặc nhắn chị.":e.code==="too_many"?"Em thử nhiều lần quá. Em đợi vài phút rồi thử lại nhé.":"Chưa kết nối được. Em kiểm tra mạng (wifi hoặc 4G) rồi bấm Vào học lại.");}
 anh6Start();
}
function logout(){
 if(SYNC.q.length&&!confirm("Còn "+SYNC.q.length+" mục chưa gửi lên cho chị. Đăng xuất bây giờ thì các mục này mất. Vẫn đăng xuất?"))return;
 if(!SYNC.q.length&&!confirm("Đăng xuất khỏi máy này?"))return;
 [AUTHKEY,SRVKEY,METAKEY,QKEY,KEY].forEach(k=>{try{localStorage.removeItem(k);}catch(e){}});
 location.reload();
}
async function anh6Start(){
 const u=new URL(location.href);
 if(u.searchParams.has("t")){u.searchParams.delete("t");history.replaceState(null,"",u.pathname+(u.search||"")+u.hash);} // link cũ: bỏ
 if(!lsGet(AUTHKEY,null))return loginScreen();
 SYNC.on=true;SYNC.sid=uuid();SYNC.q=lsGet(QKEY,[]);
 let boot=null,srvState=null;
 const xp=typeof xiLoad==="function"?xiLoad():Promise.resolve(0); // câu chị nhập thêm (M2 §6): nạp song song, xong trước khi dựng trang chủ; lỗi thì bỏ qua
 try{boot=await rpc("anh_boot",{p_token:SYNC.token});srvState=await rpc("anh_load_state",{p_token:SYNC.token});await xp;}
 catch(e){
  if(e.code==="not_logged_in"||e.code==="not_student"){SYNC.on=false;lsSet(AUTHKEY,null);return loginScreen(ERR_VI[e.code]);}
  const cached=lsGet(SRVKEY,null);
  if(!cached||!S||S.code!==cached.code)return bootMsg(`<b>Chưa kết nối được máy chủ.</b><div class="mut">Em kiểm tra mạng (wifi hoặc 4G) rồi bấm Thử lại.</div><button class="pri big" style="margin-top:10px" onclick="location.reload()">Thử lại</button>`);
  await xp;
  SYNC.srv=cached;SYNC.code=cached.code;  // mất mạng: làm tiếp trên máy, có mạng thì tự gửi
  applySrv();SYNC.prev={nick:S.nick,where:S.where,clc:!!S.clc,flags:(S.flags||[]).length};
  emit("open",{ua:navigator.userAgent,viewport:innerWidth+"x"+innerHeight,clc:!!S.clc,where:S.where,offline:true});
  indicator();SYNC.ready=true;return home();
 }
 SYNC.srv=boot;SYNC.code=boot.code;lsSet(SRVKEY,boot);
 const meta=lsGet(METAKEY,{}),local=load()||S; // đọc lại: em có thể vừa đăng nhập sau khi trang đã tải
 let note=null;
 if(local&&local.code===boot.code&&!local.online_since&&!local.legacy_imported&&(local.attempts||[]).length){
  // máy này có bài làm từ bản cũ (file HTML) → hỏi rồi chuyển lên
  if(confirm("Chị thấy bài em đã làm trên máy này. Đưa lên để không mất nhé?")){
   try{const got=await importLegacy(local);local.legacy_imported=now();toast("Đã chuyển bài cũ lên."+(got?` ★ +${got} sao`:""),3500);}
   catch(e){toast("Chưa chuyển được bài cũ vì mất mạng. Lần sau em mở lại, chị sẽ chuyển tiếp.",5000);}
   boot=SYNC.srv=await rpc("anh_boot",{p_token:SYNC.token}).catch(()=>boot);lsSet(SRVKEY,SYNC.srv);
  }
 }
 if(local&&local.code===boot.code&&(srvState==null||(meta.code===boot.code&&meta.server_upd===boot.state_updated_at))){
  S=local;                                     // server chưa có gì mới hơn bản trên máy
 }else if(srvState){
  if(local&&local.code===boot.code&&meta.dirty)note="Em vừa làm trên máy khác, chị đã tải bài mới nhất.";
  if(local&&local.code!==boot.code)lsSet("anh6hk1_v2_bak_"+local.code,local);
  S=srvState;lsSet(METAKEY,{code:boot.code,dirty:false,server_upd:boot.state_updated_at});
 }else{
  if(local&&local.code!==boot.code)lsSet("anh6hk1_v2_bak_"+local.code,local);
  S=fresh(boot.code);
 }
 S.online_since=S.online_since||now();
 applySrv();_save0();
 SYNC.prev={nick:S.nick,where:S.where,clc:!!S.clc,flags:(S.flags||[]).length};
 emit("open",{ua:navigator.userAgent,viewport:innerWidth+"x"+innerHeight,clc:!!S.clc,where:S.where});
 if(srvState==null||S!==srvState)scheduleSave();
 setInterval(()=>{if(SYNC.q.length)flush();},15000);
 schedule(500);indicator();
 SYNC.ready=true;home();
 if(note)toast(note,4000);
}
