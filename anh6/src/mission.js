
/* ============ NHIỆM VỤ HÔM NAY (T-027 §3, mới 14/12) ============
   Chị giao mỗi em vài mục (bảng assignments, kênh web). Web chỉ làm đúng việc chị giao:
   - Phần 1 · câu kiểm (mode 'web_check'): mỗi mục 1 câu chưa gặp, tự gõ (mục ngữ âm được trắc nghiệm);
     không gợi ý, không lý thuyết, không làm lại, chưa báo đúng/sai cho tới hết phần kiểm.
   - Phần 2 · luyện: chỉ mục kiểm sai hoặc mức thạo < 2; câu chưa gặp, không lặp trong nhiệm vụ; câu đã gặp chỉ dùng lại
     sau ≥ 2 ngày (không tính thạo); câu khó trước (viết lại → sửa lỗi → điền); xen kẽ các mục; sai thì vòng sửa lỗi cũ.
   - Dừng khi đủ spec.minutes phút làm thật hoặc spec.max_items câu (tính cả câu kiểm); hết câu thì kết thúc sớm.
     Bản 3: không dừng trước khi phần luyện đủ mission_rules.min_items câu hoặc min_minutes phút (điều kiện server 2.2).
   - Bản 3 §2.4: câu ôn đến hạn nằm trong phần câu kiểm (review true), xin sao 'review' đúng hay sai; sai → mất thạo, không trừ sao.
   - Xong: mission_finish (cid ev:mission:<ngày VN>) rồi xin sao 'mission' (số sao theo reward_rules, một lần mỗi ngày).
   - Chưa xong nhiệm vụ hôm nay thì khoá luyện tự do và kiểm tra bài cũ (không có nhiệm vụ thì để mở). Bộ đề: v3.js hỏi trước.
   - Gộp 14/12: thẻ bài học, màn "đọc lại bài"/"tạm dừng mục" (adaptive.js) và lượt kiểm tra bài cũ/ôn lại dở không chen vào phần luyện.
   Không sửa code học: móc vào hàm có sẵn (home, nextPrac, pickSkill, pickItem, record, emit…). */
const MIS={data:null,at:0,loading:null,live:false,next:null,code:null};
const MISKEY="anh6_mis";
const MIS_REUSE=2*DAY;          // câu đã gặp chỉ dùng lại sau ≥ 2 ngày
STATUS.VUNG.t="Làm tốt trên web, chị sẽ kiểm tra trên lớp";   // trang em: web chỉ "nghi thạo", lớp mới xác nhận (D-024)
if(STAR_RULES.mission==null)STAR_RULES.mission=0;

function vnDay(t){return new Date((t==null?now():t)+7*3600000).toISOString().slice(0,10);}
function misKpName(kp){const d=MIS.data;return KPS[kp]?KPS[kp].n:(d&&d.kp_info&&d.kp_info[kp]&&d.kp_info[kp].name)||kp;}
function misKind(kp){const d=MIS.data,k=d&&d.kp_info&&d.kp_info[kp];return k&&k.kind?k.kind:(isBtnKP(kp)?"phon":null);}
function misSpec(m){const s=Object.assign({minutes:10,max_items:12},(m&&m.spec)||{});s.minutes=+s.minutes||10;s.max_items=+s.max_items||12;return s;}
function misDoneToday(m){return!!m&&(!!m.done_today||!!(S&&S.misDone&&S.misDone[m.id]===vnDay()));}
/* nhiệm vụ web hôm nay (dữ liệu của đúng em này, đúng ngày VN) */
function misToday(){
 const d=MIS.data;if(!d||!S||MIS.code!==S.code||d.today!==vnDay())return null;
 const web=(d.missions||[]).filter(m=>m.channel==="web");
 return web.find(m=>!misDoneToday(m))||web[0]||null;
}
function misLocked(){const m=misToday();return!!m&&!misDoneToday(m);}
/* câu dùng được trong nhiệm vụ: tự gõ; trắc nghiệm chỉ cho mục ngữ âm. Không dùng câu xếp thẻ */
function misTyped(it,kp){return it.t==="txt"||(it.t==="mcq"&&misKind(kp)==="phon");}
/* độ khó: 0 viết lại cả câu · 1 sửa lỗi · 2 điền · 3 trắc nghiệm */
function misTier(it){
 if(it.t==="mcq")return 3;if(it.t==="err")return 1;
 const q=String(it.q||"");
 if(it.pre||(q.indexOf("____")<0&&String(it.ans[0]).trim().split(/\s+/).length>=4))return 0;
 if(/câu có (1|một) lỗi|sửa phần sai|sửa lỗi/i.test(q))return 1;
 return 2;
}
function misLastLocal(id){let t=null;(S.attempts||[]).forEach(a=>{if(a.id===id&&(t==null||a.ts>t))t=a.ts;});return t;}
/* ứng viên của một mục: câu chưa gặp; hết thì câu đã gặp ≥ 2 ngày (thời điểm biết trên máy) */
function misCands(kp,used,t){
 const c=ITEMS.filter(i=>i.s===kp&&misTyped(i,kp)&&!used.has(i.id));
 const fresh=c.filter(i=>!seenBefore(i.id));
 if(fresh.length)return{pool:fresh,seen:false};
 return{pool:c.filter(i=>{const l=misLastLocal(i.id);return l!=null&&t-l>=MIS_REUSE;}),seen:true};
}
function misHardest(pool){const m=Math.min(...pool.map(misTier));return shuffle(pool.filter(i=>misTier(i)===m))[0];}

/* ---- tải nhiệm vụ (anh_missions) ---- */
function misApply(d){
 MIS.data=d;MIS.code=S?S.code:null;
 SEEN_SRV.clear();((d&&d.seen_items)||[]).forEach(x=>{if(x)SEEN_SRV.add(x);});
}
async function misLoad(){
 if(!SYNC.on||!S)return;
 if(MIS.loading)return MIS.loading;
 MIS.loading=(async()=>{
  try{const d=await rpc("anh_missions",{p_token:SYNC.token});MIS.at=now();misApply(d);lsSet(MISKEY,{code:S.code,data:d});
   if(document.getElementById("homeMain"))misHomeCard();}
  catch(e){MIS.at=now();}   // mất mạng / server chưa có hàm: dùng bản lưu trên máy (nếu đúng ngày), không có thì không khoá gì
  finally{MIS.loading=null;}
 })();
 return MIS.loading;
}
function misCache(){
 if(MIS.data||!S)return;
 const c=lsGet(MISKEY,null);if(c&&c.code===S.code&&c.data&&c.data.today===vnDay())misApply(c.data);
}

/* ---- thẻ trang chủ ---- */
function misStyle(){
 if(document.getElementById("misCss"))return;
 const s=document.createElement("style");s.id="misCss";
 s.textContent=`.mis-kps{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.mis-kp{background:#fff;border:1px solid var(--line,#e5e0d8);border-radius:999px;padding:4px 10px;font-size:13px}
.mis-done{color:var(--leaf,#1f9d63);font-weight:700;margin-top:6px}.mis-tbl td{vertical-align:top;padding:6px 4px}.mis-ok{color:var(--leaf,#1f9d63);font-weight:700}.mis-bad{color:#c0392b;font-weight:700}
.mis-paper{text-align:left;max-width:520px;margin:12px auto}`;
 document.head.appendChild(s);
}
function misCardHTML(){
 const m=misToday();if(!m)return"";
 const sp=misSpec(m),done=misDoneToday(m),r=S.mis,resume=!done&&r&&r.aid===m.id&&r.day===vnDay()&&r.step!=="done";
 return`<div class="card goal-card" id="misCard"><div class="card-h">📌 Nhiệm vụ hôm nay</div>
 <div class="mis-kps">${(m.kps||[]).map(k=>`<span class="mis-kp">${esc(misKpName(k))}</span>`).join("")}</div>
 <div class="mut small">Khoảng ${sp.minutes} phút, tự gõ câu trả lời. Đầu tiên là ${(m.kps||[]).length} câu kiểm, sau đó luyện đúng mục em cần.</div>${STAR_RULES.mission?`<div class="small mis-star">Xong được ${STAR_RULES.mission} sao</div>`:""}
 ${!done&&S.misFail&&S.misFail[m.id]&&S.misFail[m.id].day===vnDay()?`<div class="small mis-bad">${esc(S.misFail[m.id].msg)}</div>`:""}
 ${done?`<div class="mis-done">✓ Đã xong hôm nay</div><button class="link small" onclick="misStart(true)">Làm thêm câu mới (không có sao)</button>`
  :`<button class="pri big" style="margin-top:8px" onclick="misStart()">${resume?"Làm tiếp":"Bắt đầu"}</button>`}</div>`;
}
function misHomeCard(){
 if(!S)return;const host=document.getElementById("homeMain");if(!host)return;
 misStyle();const old=document.getElementById("misCard");const h=misCardHTML();
 if(!h){if(old)old.remove();return;}
 const box=document.createElement("div");box.innerHTML=h;const el=box.firstElementChild;
 if(old)old.replaceWith(el);else host.prepend(el);
}

/* ---- bắt đầu / làm tiếp ---- */
function misStart(again){
 misCache();const m=misToday();if(!m)return home();
 const day=vnDay();let r=S.mis;
 if(!(r&&r.aid===m.id&&r.day===day&&r.step!=="done")){
  const used=new Set(),checks=[],noCheck=[];
  (m.kps||[]).forEach(kp=>{
   const fresh=ITEMS.filter(i=>i.s===kp&&misTyped(i,kp)&&!seenBefore(i.id)&&!used.has(i.id));
   if(!fresh.length){noCheck.push(kp);return;}   // hết câu chưa gặp: không có câu kiểm (phần luyện vẫn có thể dùng câu ≥ 2 ngày)
   const it=shuffle(fresh)[0];used.add(it.id);checks.push(it.id);
  });
  // bản 3 §2.4: câu ôn đến hạn nằm trong phần câu kiểm (mode web_check, review true). Mục được giao mà đến hạn ôn:
  // chính câu kiểm của mục đó là câu ôn. Mục khác: thêm 1 câu tự gõ chưa gặp của đúng mục (hết câu thì để hôm sau).
  const rev={};
  misDueReviews().forEach(({kp,stage})=>{
   if((m.kps||[]).includes(kp)){if(checks.some(id=>BYID[id].s===kp))rev[kp]=stage;return;}
   const fresh=ITEMS.filter(i=>i.s===kp&&misTyped(i,kp)&&!seenBefore(i.id)&&!used.has(i.id));
   if(!fresh.length)return;
   const it=shuffle(fresh)[0];used.add(it.id);checks.push(it.id);rev[kp]=stage;
  });
  r=S.mis={aid:m.id,day,kps:(m.kps||[]).slice(),spec:misSpec(m),again:!!again||misDoneToday(m),step:"A",checkQ:checks,ci:0,checks:[],
   used:[],n:0,first:0,active:0,t0:now(),weak:[],empty:[],noCheck,rr:0,lastWrong:null,rev,lapsed:[],pn:0,pact:0,newN:0,last:{}};
  emit("mission_start",{assignment_id:m.id,kps:r.kps,day,again:r.again});
  save();
 }
 if(r.step==="A")return misShowCheck();
 MIS.live=true;return nextPrac();
}
function misPoolEmpty(r,kp,step){
 if(r.empty.includes(kp))return;r.empty.push(kp);
 emit("mission_pool_empty",{assignment_id:r.aid,kp,step,day:r.day});
}

/* ---- Phần 1: câu kiểm ---- */
function misShowCheck(){
 const r=S.mis;MIS.live=false;
 if(r.ci>=r.checkQ.length)return misCheckSummary();
 const it=BYID[r.checkQ[r.ci]];curOpts=prepOpts(it);cur={id:it.id,t0:now(),tabs:0};
 const tot=r.checkQ.length;
 render(`<div class="top"><b>Nhiệm vụ hôm nay · Phần 1: câu kiểm</b><span class="mut">${r.ci+1}/${tot}</span></div>
 <div class="bar"><i style="width:${Math.round(100*r.ci/tot)}%"></i></div>
 <div class="card" id="misCheck">${itemHTML(it,curOpts,true)}
 <div id="act"><button class="pri big" id="chk" onclick="misCheckSubmit()">Nộp</button></div></div>
 <div class="mut small">Câu kiểm em tự làm: không gợi ý, không làm lại. Làm hết phần kiểm, chị mới cho xem đúng sai.</div>
 <button class="link" onclick="home()">Tạm dừng, làm tiếp sau</button>`);
 bindItem(it);
}
function misCheckSubmit(){
 if(!respOK())return;
 const r=S.mis,it=BYID[r.checkQ[r.ci]],g=grade(it,sel),ok=!!g.ok,resp=String(sel),act=activeMs(),seen=seenBefore(it.id);
 const rv=r.rev&&r.rev[it.s]?+r.rev[it.s]:0;
 // khoá ôn tính vòng TRƯỚC khi ghi câu này (server: anh__cycle đếm câu ôn sai, so với vòng trước câu sai đó)
 const rkey=rv?(()=>{const c=econCycle(it.s);return"rev:"+it.s+":"+rv+(c>1?":"+c:"");})():null;
 emit("answer",Object.assign({mode:"web_check",set_cid:null},itemPayload(it),{kp:it.s,resps:[resp],out:ok?"R":"W",first:ok,correct:ok,
   cause:g.cause||null,typo:!!g.typo,unsure:false,hints:0,sol:false,self:null,active_ms:act,wall_ms:now()-cur.t0,tabs:cur.tabs,where:S.where,
   seen_before:seen,mission_id:r.aid},rv?{review:true,stage:rv}:{}));
 S.attempts.push(Object.assign({id:it.id,s:it.s,mode:"web_check",scope:"mission",ts:now(),first:ok,correct:ok,resp,cause:g.cause||null,typo:!!g.typo,hints:0,sol:false,self:null,guess:false,ms:now()-cur.t0,tabs:cur.tabs,where:S.where,sup:S.where==="lop"},rv?{review:true,stage:rv}:{}));
 if(!ok)mas(it.s).streak=0;            // câu kiểm sai: chuỗi đúng của mục về 0 (mức thạo trên server cũng bị xoá)
 if(rv)misReviewDone(r,it.s,rv,ok,rkey);
 r.checks.push(Object.assign({id:it.id,kp:it.s,ok,resp},rv?{review:true}:{}));r.used.push(it.id);r.n++;if(ok)r.first++;r.active+=act;r.ci++;
 if(!seen)r.newN=(r.newN||0)+1;r.last=r.last||{};r.last[it.s]=ok;
 save();misShowCheck();
}
/* ---- ôn trong phần câu kiểm (bản 3 §2.4) ---- */
const MIS_REV_MAX=5;   // tối đa 5 câu ôn mỗi nhiệm vụ (đến hạn lâu nhất trước); còn lại để hôm sau, server không có hạn trên
function misDueReviews(){
 const t=now();
 return activeKPs().filter(k=>SKILLS[k]&&SKILLS[k].kp).map(k=>[k,S.mastery&&S.mastery[k]])
  .filter(([k,m])=>m&&m.mastered&&m.stage>=1&&m.stage<3&&m.due<=t)
  .sort((a,b)=>a[1].due-b[1].due).slice(0,MIS_REV_MAX).map(([kp,m])=>({kp,stage:m.stage+1}));
}
function misReviewDone(r,kp,stage,ok,key){
 const m=mas(kp),nm=misKpName(kp);
 if(ok){m.stage=stage;m.due=now()+(stage===2?5*DAY:0);}
 else{m.mastered=null;m.stage=0;m.streak=0;if(typeof confGet==="function")m.conf=Math.min(confGet(kp),CONF.unmaster);
  r.lapsed=r.lapsed||[];if(!r.lapsed.includes(kp))r.lapsed.push(kp);}   // quên: quay lại phần luyện, mất thạo, KHÔNG trừ sao
 ensure();
 if(!SYNC.on||S.starLog.some(e=>e.key===key))return;
 const n=(SYNC.srv&&SYNC.srv.rules&&+SYNC.srv.rules.review)||0,why="Ôn đúng hạn: "+nm;
 S.starLog.push({t:now(),n,why,key});
 emit("review_done",{key,kp,stage:String(stage),ok:!!ok,kp_name:nm},"ev:"+key);
 if(ok&&stage<3)emit("review_scheduled",{kp,stage:m.stage,due:m.due});
 claimQ("review",key,"ev:"+key,n,why);
}
function misCheckSummary(){
 const r=S.mis,lv=(MIS.data&&MIS.data.levels)||{};
 const wrong=new Set(r.checks.filter(c=>!c.ok).map(c=>c.kp));
 let weak=r.kps.filter(kp=>wrong.has(kp)||!(+lv[kp]>=2));
 (r.lapsed||[]).forEach(kp=>{if(!weak.includes(kp))weak.push(kp);});   // ôn sai: mục quay lại phần luyện
 // bản 3: server cần ≥ mission_rules.min_items câu luyện (hoặc đủ phút) → các mục đều ổn thì vẫn luyện các mục được giao
 if(!weak.length)weak=r.kps.slice();
 r.weak=weak;r.step=weak.length?"B":"A";save();
 const nOk=r.checks.filter(c=>c.ok).length;
 render(`<div class="top"><h1>Phần 1 xong: câu kiểm</h1></div>
 <div class="card"><b>Em đúng ${nOk}/${r.checks.length} câu kiểm.</b>
 ${r.checks.length?`<table class="mis-tbl">${r.checks.map(c=>{const it=BYID[c.id];return`<tr><td>${c.ok?'<span class="mis-ok">✓</span>':'<span class="mis-bad">✗</span>'}</td><td class="small"><b>${esc(misKpName(c.kp))}</b>${c.review?` <span class="mut">(ôn lại)</span>`:""}<br>${ul(it.sent||it.q)}<br>Em viết: <b>${ul(c.resp)}</b>${c.ok?"":`<br>Đúng: <b>${ul(answerText(it))}</b> · ${esc(it.ex)}`}${c.review&&!c.ok?`<br><b>Phần này mình luyện lại nhé</b>`:""}</td></tr>`;}).join("")}</table>`:""}
 ${(r.noCheck||[]).length?`<div class="mut small">Mục ${esc(r.noCheck.map(misKpName).join(", "))} em đã làm hết câu mới nên không có câu kiểm.</div>`:""}</div>
 ${weak.length?`<div class="card"><b>Phần 2: luyện</b><div class="mut small">Chị cho em luyện: ${esc(weak.map(misKpName).join(", "))}. Câu mới, câu khó trước. Sai thì em xem gợi ý và làm lại.</div></div>
 <button class="pri big" id="nxt" onclick="misToB()">Sang phần luyện →</button>`
 :`<button class="pri big" id="nxt" onclick="misFinish()">Xong nhiệm vụ →</button>`}`);
 setTimeout(()=>{const b=$("#nxt");if(b)try{b.focus({preventScroll:true});}catch(e){}},30);
 if((r.lapsed||[]).length&&!r.lapseToast){r.lapseToast=true;save();toast("Phần này mình luyện lại nhé",4000);}   // §4.4: không có thông báo trừ sao
}
function misToB(){const r=S.mis;if(!r)return home();r.step="B";save();MIS.live=true;nextPrac();}

/* ---- Phần 2: luyện (chọn câu cho nextPrac) ---- */
/* bản 3 §2.2: server cần ≥ min_items câu luyện HOẶC ≥ min_minutes phút làm thật ở phần luyện (không tính câu kiểm).
   Dừng theo spec (max_items gồm câu kiểm, hoặc đủ phút) nhưng không trước khi phần luyện đạt mức tối thiểu đó. */
function misMin(){const mr=(SYNC.srv&&SYNC.srv.settings&&SYNC.srv.settings.mission_rules)||{};return{items:+mr.min_items||8,ms:(+mr.min_minutes||8)*60000};}
function misPn(r){return r.pn!=null?r.pn:Math.max(0,r.n-r.checks.length);}
function misTarget(r){return Math.max(r.spec.max_items,r.checks.length+misMin().items);}
function misStop(r){const mm=misMin(),pn=misPn(r),pa=r.pact!=null?r.pact:r.active;
 return r.n>=misTarget(r)||(r.active>=r.spec.minutes*60000&&(pn>=mm.items||pa>=mm.ms));}
function misPick(r){
 const used=new Set(r.used),t=now();
 const order=[];
 if(r.lastWrong&&r.weak.includes(r.lastWrong))order.push([r.lastWrong,false]);   // vừa sai: câu tiếp cùng mục để chốt cách làm
 for(let k=0;k<r.weak.length;k++)order.push([r.weak[(r.rr+k)%r.weak.length],true]);   // xen kẽ các mục
 for(const [kp,rr] of order){
  if(r.empty.includes(kp))continue;
  const c=misCands(kp,used,t);
  if(!c.pool.length){misPoolEmpty(r,kp,"practice");continue;}
  if(rr)r.rr=(r.weak.indexOf(kp)+1)%r.weak.length;
  return{it:misHardest(c.pool),seen:c.seen};
 }
 return null;
}
hook("nextPrac",function(o,a){
 const r=S&&S.mis;
 if(!(MIS.live&&r&&r.step==="B"))return o.apply(this,a);
 if(misStop(r))return misFinish();
 const pk=misPick(r);r.lastWrong=null;save();
 if(!pk)return misFinish(true);
 MIS.next=pk;SETST=null;force=null;pracScope="kp";
 if(typeof CHKST!=="undefined")CHKST=null;if(typeof ECON!=="undefined")ECON.reviewOnly=false;   // gộp 14/12: lượt kiểm tra bài cũ / ôn lại dở không chen vào
 const res=o.apply(this,a);
 MIS.next=null;
 const tl=document.querySelector("#app .qtitle b");if(tl)tl.textContent="Nhiệm vụ · câu "+(r.n+1)+"/"+misTarget(r);
 const sl=document.querySelector("#app .qtitle .mut");if(sl&&pk.seen)sl.textContent="Câu em đã gặp từ trước: làm để ôn, không tính thạo.";
 const ft=document.querySelector("#app .qfoot .mut");if(ft){const left=Math.max(1,Math.ceil((r.spec.minutes*60000-r.active)/60000));ft.textContent=`Nhiệm vụ: còn tối đa ${misTarget(r)-r.n} câu · khoảng ${left} phút`;}
 return res;
});
// gộp 14/12: thẻ bài học (adaptive.js lessonGate) không chen vào giữa nhiệm vụ; nhiệm vụ đo phần em nhớ được
if(typeof lessonGate==="function")hook("lessonGate",function(o,a){if(MIS.next)return false;return o.apply(this,a);});
// gộp 14/12: màn "đọc lại bài" / "tạm dừng mục, chị giảng" (adaptive.js relearnGate) cũng không chen vào nhiệm vụ:
// nhiệm vụ chỉ ra câu của mục chị giao, kể cả mục đang tạm dừng. stuckCheck vẫn chạy (sự kiện "stuck", cờ cho chị);
// màn đọc lại hiện ở lần luyện tự do tiếp theo của mục đó.
if(typeof relearnGate==="function")hook("relearnGate",function(o,a){if(MIS.next)return false;return o.apply(this,a);});
hook("pickSkill",function(o,a){if(MIS.next){NOREP.note=null;NOREP.dry=[];return{sk:MIS.next.it.s,mode:"prac"};}return o.apply(this,a);});
hook("pickItem",function(o,a){if(MIS.next&&a[0]===MIS.next.it.s)return MIS.next.it;return o.apply(this,a);});
hook("record",function(o,a){
 const r=S&&S.mis,on=MIS.live&&r&&r.step==="B"&&PR&&PR.it,act=on?activeMs():0,it=on?PR.it:null,seen=on?seenBefore(it.id):true;
 const res=o.apply(this,a);
 if(on){r.used.push(it.id);r.n++;if(a[0])r.first++;r.active+=act;r.lastWrong=a[0]?null:it.s;
  r.pn=misPn(r)+1;r.pact=(r.pact||0)+act;if(!seen)r.newN=(r.newN||0)+1;r.last=r.last||{};r.last[it.s]=!!a[0];save();}
 return res;
});
// mọi câu trả lời trong phần luyện của nhiệm vụ mang mission_id (server đếm ≥ 3 câu để cho sao)
hook("emit",function(o,a){
 const r=S&&S.mis;
 if(a[0]==="answer"&&MIS.live&&r&&r.step==="B"&&a[1]&&!a[1].mission_id)a[1]=Object.assign({},a[1],{mission_id:r.aid});
 return o.apply(this,a);
});

/* ---- kết thúc ---- */
function misFinish(empty){
 const r=S.mis;if(!r)return home();
 MIS.live=false;
 const m=(MIS.data&&(MIS.data.missions||[]).find(x=>x.id===r.aid))||null;
 const day=vnDay(),key="mission:"+day,already=!!(m&&m.done_today)||!!(S.misDone&&S.misDone[r.aid]===day);
 r.step="done";r.end=now();
 S.misDone=S.misDone||{};S.misDone[r.aid]=day;
 if(S.misFail)delete S.misFail[r.aid];
 const chk=r.checks.length,chkOk=r.checks.filter(c=>c.ok).length;
 emit("mission_finish",{assignment_id:r.aid,done:true,n:r.n,first:r.first,first_pct:r.n?Math.round(1000*r.first/r.n)/1000:0,active_ms:r.active,
   key,day,check_n:chk,check_first:chkOk,ended_early:!!empty,practice_n:misPn(r),practice_ms:r.pact||0},"ev:"+key);
 ensure();
 let claimed=false;
 if(SYNC.on&&!already&&STAR_RULES.mission>0&&!S.starLog.some(e=>e.key===key)){
  claimed=true;S.starLog.push({t:now(),n:STAR_RULES.mission,why:"Xong nhiệm vụ hôm nay",key});
  claimQ("mission",key,"ev:"+key,STAR_RULES.mission,"Xong nhiệm vụ hôm nay");   // gửi sau mission_finish; sao + thông báo theo kết quả server (v3.js)
 }
 if(m)m.done_today=true;
 save();
 const fp=(r.spec&&r.spec.finish_prompt)||"";
 // bản 3 §4.5: "{n} câu mới, {k} phần tiến bộ" — k = số phần (mục) mà câu cuối cùng em làm trong nhiệm vụ đúng ngay
 const nNew=r.newN!=null?r.newN:r.n,k=Object.keys(r.last||{}).filter(x=>r.last[x]).length,rec=+(SYNC.srv&&SYNC.srv.rules&&SYNC.srv.rules.exam_set_rec)||0;
 render(`<div class="onb done"><div class="emo">🎯</div><h1>Xong nhiệm vụ hôm nay!</h1>
 <p>Hôm nay em làm <b>${nNew}</b> câu mới, <b>${k}</b> phần tiến bộ.</p>
 <p class="mut small">Em đúng ngay ${r.first}/${r.n} câu${chk?` (câu kiểm: ${chkOk}/${chk})`:""}.</p>
 ${empty?`<p class="mut small">Các mục hôm nay em đã làm hết câu mới nên nhiệm vụ kết thúc sớm. Chị sẽ thêm câu mới.</p>`:""}
 <p id="misStar">${claimed?(navigator.onLine===false?`<span class="mut small">Sao nhiệm vụ sẽ được ghi khi máy có mạng.</span>`:`<span class="mut small">Chị đang ghi sao nhiệm vụ…</span>`)
   :already||r.again?`<span class="mut small">Hôm nay em đã nhận sao nhiệm vụ rồi. Làm thêm vẫn tốt, nhưng không có thêm sao.</span>`:""}</p>
 <p id="misWeek">${typeof v3WeekLine==="function"?v3WeekLine(claimed):""}</p>
 <div class="card mis-paper" id="misPaper"><b>✍️ Viết ra giấy</b>${fp?`<p style="white-space:pre-line">${esc(fp)}</p>`:""}<p><b>Chụp gửi chị qua Zalo trước 21:00.</b></p></div>
 ${rec?`<button class="gold big" id="misRec" onclick="v3RecStart()">Làm bộ đề gợi ý (+${rec} ⭐)</button>`:""}
 <button class="${rec?"":"pri "}big" onclick="home()">Về trang chủ</button></div>`);
 misStyle();
}

/* ---- khoá menu dạng đề / luyện tự do tới khi xong nhiệm vụ ---- */
function misLockScreen(){
 const m=misToday(),sp=misSpec(m);
 render(`<div class="onb"><div class="emo">🔒</div><h1>Em làm nhiệm vụ hôm nay trước nhé</h1>
 <p>Xong nhiệm vụ (khoảng ${sp.minutes} phút), phần luyện tự do sẽ mở. Luyện tự do không có sao.</p>
 <button class="pri big" onclick="misStart()">Làm nhiệm vụ</button><button class="link" onclick="home()">Về trang chủ</button></div>`);
}
// gộp 14/12: thêm kiểm tra bài cũ (recheck.js startChk) và Từ vựng mỗi ngày (vocab_daily.js startVocab, nút ở trang chủ
// gọi thẳng, không qua startSet) vào danh sách khoá, cho cùng luật "làm nhiệm vụ trước"
// bản 3 (§2.3): bộ đề (startSet, Từ vựng mỗi ngày) không khoá nữa: v3.js hỏi trước "Bộ này chưa có sao…" rồi cho làm.
["startPrac","practiceSkill","startReview","startChk"].filter(n=>typeof window[n]==="function").forEach(n=>hook(n,function(o,a){
 MIS.live=false;misCache();
 if(misLocked()){if(SYNC.on)emit("mission_lock",{from:n});return misLockScreen();}
 return o.apply(this,a);
}));

/* ---- trang chủ, kết quả dò, luật sao ---- */
hook("home",function(o,a){
 MIS.live=false;
 if(S&&MIS.code&&MIS.code!==S.code){MIS.data=null;MIS.at=0;}
 misCache();
 const r=o.apply(this,a);
 try{misHomeCard();if(SYNC.on&&SYNC.ready&&now()-MIS.at>60000)misLoad();}catch(e){}
 return r;
});
hook("kdResult",function(o,a){
 const r=o.apply(this,a);
 const c=document.querySelector("#app .card");
 if(c)c.innerHTML=c.innerHTML.replace(/Em <b>vững (\d+\/\d+)<\/b> mục kiến thức\./,"Em <b>làm tốt trên web $1</b> mục kiến thức (chị sẽ kiểm tra trên lớp).");
 return r;
});
hook("earnWays",function(o,a){
 const w=o.apply(this,a).filter(x=>x.n&&x.n!=="0–0"&&x.n!==0);   // việc 0 sao không nằm trong "cách kiếm sao"
 const m=misToday();
 if(m&&!misDoneToday(m)&&STAR_RULES.mission>0)w.unshift({t:"Làm nhiệm vụ hôm nay",n:STAR_RULES.mission,go:"misStart()",sub:`Mỗi ngày một lần, khoảng ${misSpec(m).minutes} phút`});
 return w;
});
hook("applySrv",function(o,a){
 const r=o.apply(this,a),v=SYNC.srv;
 if(v&&v.rules&&typeof v.rules.mission==="number")STAR_RULES.mission=v.rules.mission;
 return r;
});
