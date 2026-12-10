
/* ============ ĐỘ CHẮC TỪNG MỤC (10/12, chị: "tối ưu accuracy, không tối ưu thời gian") ============
   Thay luật "đúng 3 câu liền là thạo" bằng độ chắc 0–100% cho mỗi mục/dạng:
   - đúng ngay câu MỚI (chưa gặp bao giờ), không vội → tăng nhiều (câu tự viết tăng nhiều hơn trắc nghiệm, vì trắc nghiệm đoán được);
   - đúng lại câu đã gặp → tăng rất ít (có thể chỉ nhớ đáp án); đúng mà làm vội → không tăng;
   - sai rồi tự sửa được → giảm nhẹ; sai hẳn → giảm; xem lời giải / "Em không hiểu" → giảm mạnh;
     sai mà làm vội → giảm mạnh nhất; lặp lại đúng lỗi cũ → giảm thêm;
   - đạt CONF.pass (90%) thì thạo. Số câu cần làm vì thế co giãn theo từng em.
   - Câu dạng đề gắn với một mục (KP_EXTRA): làm sai trong bộ đề cũng kéo độ chắc của mục đó xuống;
     mục đã thạo mà xuống dưới CONF.unmaster (60%) thì mất thạo, quay lại phần luyện (không trừ sao).
   Bài dò, chấm điểm, luật sao server không đổi. Độ chắc lưu trong S.mastery[sk].conf (đồng bộ qua save_state). */
const CONF={pass:.9,unmaster:.6,seed:{VUNG:.85,AU:.5,CHUA:.35,HONG:.15},seedNone:.35,
 gain:{txt:.45,ord:.45,mcq:.3,err:.3},seenGain:.08,fix:.85,wrong:.65,sol:.6,rushWrong:.5,repeatCause:.85,asked:.75,crossWrong:.85,crossGain:.5};
const KP_OF={};if(typeof KP_EXTRA!=="undefined")for(const k in KP_EXTRA)KP_EXTRA[k].forEach(id=>{KP_OF[id]=k;});
function rushMs(it){try{return typeof rushLimit==="function"?rushLimit(it.xs||it.s):3000;}catch(e){return 3000;}}
// chặn nút Kiểm tra vài giây đầu: theo độ dài câu, tối đa 60% ngưỡng "làm vội" của dạng (khoảng giữa vẫn bị tính là vội)
function lockMs(it){const txt=String(it.sent||it.q||"")+" "+(it.opts?it.opts.join(" "):"");const w=txt.trim().split(/\s+/).length;
 return Math.min(Math.round(.6*rushMs(it)),Math.max(1500,700+110*w));}
function confSeed(sk){const st=kpStatus(sk);return st&&CONF.seed[st]!=null?CONF.seed[st]:CONF.seedNone;}
function confStep(p,e){
 if(e.ok1){if(e.rush)return p;return p+(1-p)*(e.fresh?(CONF.gain[e.t]||.3):CONF.seenGain);}
 let f=e.sol?CONF.sol:(e.final?(e.asked?CONF.asked:CONF.fix):CONF.wrong);
 if(e.rush)f=Math.min(f,CONF.rushWrong);
 if(e.repeat)f*=CONF.repeatCause;
 return p*f;
}
// lần đầu gặp mục (dữ liệu cũ chưa có độ chắc): tính lại từ lịch sử bài làm
function confGet(sk){
 const m=mas(sk);if(m.conf!=null)return m.conf;
 let p=confSeed(sk);const seen=new Set(),causes=new Set();
 (S.attempts||[]).forEach(a=>{
  if(a.s===sk&&a.mode!=="diag"){const it=BYID[a.id]||{};
   p=confStep(p,{t:it.t,fresh:!seen.has(a.id),ok1:!!a.first,final:!!a.correct,sol:!!a.sol,rush:a.ms!=null&&a.ms<rushMs(it),repeat:!!a.cause&&causes.has(a.cause)});
   if(a.cause)causes.add(a.cause);}
  seen.add(a.id);
 });
 if(m.mastered)p=Math.max(p,CONF.pass);
 return m.conf=p;
}
function confGainOf(sk){const pool=skPool(sk);if(!pool.length)return .3;return pool.reduce((s,i)=>s+(CONF.gain[i.t]||.3),0)/pool.length;}
function confNeed(sk){let p=confGet(sk),n=0;const g=confGainOf(sk);while(p<CONF.pass&&n<20){p+=(1-p)*g;n++;}return n;}
function confPct(p){return Math.round(100*p);}
function confLine(sk,mode){
 const p=confGet(sk),need=confNeed(sk),m=mas(sk);
 return `<div class="mut small confline">Độ chắc <span class="streak">${confPct(p)}%</span><span class="confbar" aria-hidden="true"><i style="width:${confPct(p)}%"></i><b style="left:${confPct(CONF.pass)}%"></b></span>${mode==="review"?"":m.mastered?"đã thạo":`còn ~<b>${need}</b> câu đúng`}</div>`;
}
// gọi trong record(), trước khi ghi attempt
function confRecord(it,ok1,sol){
 const sk=it.s,m=mas(sk),p0=confGet(sk);
 const fresh=!(S.attempts||[]).some(a=>a.id===it.id);
 const rush=PR.t1!=null&&PR.t1-cur.t0<rushMs(it);
 const repeat=!!PR.cause&&(S.attempts||[]).some(a=>a.s===sk&&a.cause===PR.cause);
 const p1=confStep(p0,{t:it.t,fresh,ok1,final:!!PR.finalOK,sol:!!sol,rush,repeat,asked:!!PR.asked});
 m.conf=p1;
 PR.conf={p0,p1,rush,fresh,repeat,ok1};
 // câu dạng đề gắn với một mục kiến thức: cập nhật cả mục đó
 const k=KP_OF[it.id];
 if(k&&k!==sk&&KPS[k]){const mk=mas(k),q=confGet(k);
  if(ok1&&!rush&&fresh)mk.conf=q+(1-q)*(CONF.gain[it.t]||.3)*CONF.crossGain;
  else if(!ok1){mk.conf=q*(rush?CONF.rushWrong:CONF.crossWrong);
   if(mk.mastered&&mk.conf<CONF.unmaster){mk.mastered=null;mk.stage=0;mk.streak=0;PR.lost=k;}}}
 return PR.conf;
}

/* ---- giao diện: khoá nút, cú gõ búa, dòng độ chắc sau mỗi câu ---- */
function adaptStyle(){
 if(document.getElementById("adaptCss"))return;
 const s=document.createElement("style");s.id="adaptCss";
 s.textContent=`.confline{white-space:nowrap}.confbar{display:inline-block;position:relative;width:64px;height:8px;border-radius:4px;background:#E6E2F5;vertical-align:middle;margin:0 4px;overflow:visible}
.confbar i{display:block;height:100%;border-radius:4px;background:linear-gradient(90deg,#8B7CF6,#3CCB8C);transition:width .4s}
.confbar b{position:absolute;top:-3px;width:2px;height:14px;background:#5B4BC4;border-radius:1px}
#chk.locked{opacity:.55;cursor:wait;position:relative;overflow:hidden}
#chk.locked:after{content:"";position:absolute;left:0;bottom:0;height:4px;width:var(--lk,0%);background:rgba(255,255,255,.85)}
.confnote{margin-top:8px;font-size:14px}.confnote .up{color:#1E9E66;font-weight:700}.confnote .dn{color:#D9534F;font-weight:700}
.owl{display:flex;gap:12px;align-items:center;background:#FFF6E0;border:2px solid #F4D58D;border-radius:16px;padding:10px 14px;margin:12px 0 4px}
.owl svg{flex:0 0 auto;width:78px;height:78px;overflow:visible}
.owl .t{font-size:15px;line-height:1.45}.owl .t b{display:block;font-size:17px;margin-bottom:2px}
@media (prefers-reduced-motion:no-preference){
 .owl .ham{transform-origin:62px 58px;animation:hamSwing .7s ease-in 1 both}
 .owl .body{transform-origin:40px 70px;animation:owlBonk .7s ease-out 1 both}
 .owl .pow{animation:pow .7s ease-out 1 both}
 @keyframes hamSwing{0%{transform:rotate(-70deg)}55%{transform:rotate(18deg)}70%{transform:rotate(8deg)}100%{transform:rotate(-20deg)}}
 @keyframes owlBonk{0%,50%{transform:scale(1,1)}62%{transform:scale(1.08,.86)}80%{transform:scale(.97,1.05)}100%{transform:scale(1,1)}}
 @keyframes pow{0%,50%{opacity:0;transform:scale(.4)}65%{opacity:1;transform:scale(1.15)}100%{opacity:1;transform:scale(1)}}
 #chk.shake{animation:shake .35s}
 @keyframes shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
}`;
 document.head.appendChild(s);
}
// cú tự vẽ (nhân vật riêng của web), cầm búa hơi đồ chơi
function owlSVG(hammer){return `<svg viewBox="0 0 90 90" aria-hidden="true">
 <g class="body"><ellipse cx="40" cy="58" rx="26" ry="28" fill="#A98BE0"/><ellipse cx="40" cy="64" rx="16" ry="18" fill="#E8DDFB"/>
 <path d="M18 36 L24 22 L32 34 Z M62 36 L56 22 L48 34 Z" fill="#8E6FD1"/>
 <circle cx="31" cy="46" r="10" fill="#fff"/><circle cx="49" cy="46" r="10" fill="#fff"/>
 ${hammer?`<path d="M25 44 L37 48 M43 48 L55 44" stroke="#3A2A6B" stroke-width="3" stroke-linecap="round"/>`:`<circle cx="32" cy="47" r="4.5" fill="#3A2A6B"/><circle cx="48" cy="47" r="4.5" fill="#3A2A6B"/>`}
 <path d="M37 54 L43 54 L40 60 Z" fill="#F5A623"/></g>
 ${hammer?`<g class="ham"><rect x="58" y="22" width="5" height="40" rx="2" fill="#C98B4E" transform="rotate(20 60 58)"/><rect x="62" y="12" width="26" height="15" rx="6" fill="#F26D6D" transform="rotate(20 60 58)"/></g>
 <g class="pow"><path d="M30 14 l4 8 9 -3 -6 7 6 7 -9 -2 -4 8 -2 -9 -9 -1 8 -5 z" fill="#FFD23F" stroke="#F5A623" stroke-width="1.5"/></g>`:""}</svg>`;}
function owlBox(title,text,hammer){return `<div class="owl" role="status">${owlSVG(hammer)}<div class="t"><b>${title}</b>${text}</div></div>`;}
function rushSecs(){return Math.max(1,Math.round((PR.t1-cur.t0)/1000));}
// khoá nút "Kiểm tra" cho tới khi em có thời gian đọc câu (theo đồng hồ của trang)
let LOCK=null;
function lockStart(it){
 adaptStyle();if(LOCK)clearInterval(LOCK);
 const ms=lockMs(it);PR.unlockAt=cur.t0+ms;
 const b=$("#chk");if(!b)return;b.classList.add("locked");b.disabled=true;b.title="Em đọc hết câu đã nhé";
 const mine=PR;
 LOCK=setInterval(()=>{const bb=$("#chk");
  if(!bb||!PR||PR!==mine||PR.done){clearInterval(LOCK);return;}
  const left=PR.unlockAt-now();
  if(left<=0){bb.classList.remove("locked");bb.disabled=false;bb.removeAttribute("title");bb.style.removeProperty("--lk");clearInterval(LOCK);}
  else bb.style.setProperty("--lk",Math.round(100*(1-left/ms))+"%");},100);
}
function lockBlocks(){
 if(PR&&PR.unlockAt&&now()<PR.unlockAt){const b=$("#chk");if(b){b.classList.remove("shake");void b.offsetWidth;b.classList.add("shake");}
  toast("Em đọc hết câu đã nhé. Nút Kiểm tra mở sau vài giây.",1800);return true;}
 return false;
}
// sau lần sai đầu: làm vội thì cú gõ búa
function rushOnWrong(){
 if(!PR||PR.t1==null||PR.t1-cur.t0>=rushMs(PR.it))return;
 const fb=$("#fb");if(!fb)return;
 fb.insertAdjacentHTML("afterbegin",owlBox("Bốp! Chậm lại nào!",`Em làm câu này trong <b style="display:inline;font-size:inherit">${rushSecs()} giây</b>, chưa kịp đọc hết câu và nghĩa của câu. Sai vì vội làm độ chắc của mục giảm mạnh, em sẽ phải làm thêm nhiều câu hơn. Đọc kỹ rồi hãy chọn nhé.`,true));
}
function confNote(){
 const c=PR&&PR.conf;if(!c)return;const fb=$("#fb");if(!fb)return;
 const d=confPct(c.p1)-confPct(c.p0),sk=PR.it.s,m=mas(sk),need=confNeed(sk);
 let h;
 if(c.ok1&&c.rush)h=owlBox("Đúng, nhưng nhanh quá!",`Em làm trong ${rushSecs()} giây. Câu làm vội không được tính vào độ chắc, dù đúng. Đọc kỹ từng câu thì mới lên thạo được.`,false);
 else{
  const why=c.ok1?(c.fresh?"câu mới, em làm đúng ngay":"câu em đã gặp, chỉ tăng một chút"):c.rush?"sai vì làm vội":c.repeat?"lặp lại lỗi cũ":PR.finalOK?"sai rồi tự sửa được":"chưa làm được";
  h=`<div class="confnote">Độ chắc mục này: <span class="${d>=0?"up":"dn"}">${d>=0?"+":"−"}${Math.abs(d)}%</span> (${why}) → <b>${confPct(c.p1)}%</b>${m.mastered?"":` · còn khoảng ${need} câu đúng ngay nữa là thạo`}.</div>`;
 }
 if(PR.lost)h+=`<div class="confnote">Mục <b>${esc(SKILLS[PR.lost].n)}</b> em vừa làm sai lại nên chưa chắc nữa, mục này quay lại phần luyện.</div>`;
 const old=fb.querySelector(".confnote,.owl:not([data-k])");if(old&&c.ok1&&c.rush)old.remove();
 fb.insertAdjacentHTML("beforeend",h);
}
hook("record",function(o,a){const r=o.apply(this,a);try{stuckCheck();}catch(e){}setTimeout(confNote,0);return r;});

/* ---- Em đang rối (10/12, chị: "lý thuyết trên web có thể không work, vẫn cần người giảng") ----
   Trong một mục kiến thức: STUCK.run câu liền chưa đúng ngay →
   lần 1: bắt đọc lại bài học (nút làm tiếp mở sau STUCK.readMs), ghi sự kiện "stuck" cho chị;
   lần 2 (sau khi đã đọc lại vẫn sai liền, hoặc đã làm ≥ 8 câu mà độ chắc < 30%): nếu do rối (không phải vội) →
   tạm dừng mục 1 ngày, gắn cờ "cần chị giảng", báo em là chị Trúc sẽ giảng trên lớp. Do vội → nhắc mạnh, không dừng. */
const STUCK={run:3,readMs:10000,lowConf:.3,lowN:8,rushWin:5,rushN:4};
function stuckCheck(){
 if(!PR||SETST||PR.mode!=="prac"||pracScope!=="kp")return;
 const sk=PR.it.s;S.stuck=S.stuck||{};const st=S.stuck[sk]||(S.stuck[sk]={lv:0,since:0,n:0});
 const at=S.attempts.filter(x=>x.s===sk&&x.mode!=="diag"&&x.mode!=="review"&&x.ts>st.since);
 const tail=[];for(let i=at.length-1;i>=0&&!at[i].first;i--)tail.unshift(at[i]);
 const low=st.lv>=1&&at.length>=STUCK.lowN&&confGet(sk)<STUCK.lowConf;
 const w=at.slice(-STUCK.rushWin),rushy=w.length>=STUCK.rushWin&&w.filter(x=>x.rush).length>=STUCK.rushN;  // vội liên tục (kể cả câu đúng)
 if(tail.length<STUCK.run&&!low&&!rushy)return;
 const last=(tail.length>=STUCK.run?tail:rushy?w:at).slice(-Math.max(STUCK.run,rushy?STUCK.rushWin:0));
 const why=rushy||last.slice(-STUCK.run).filter(x=>x.rush).length>=2?"vội":"rối";
 st.lv=Math.min(2,st.lv+1);st.since=now();st.at=now();st.why=why;st.n=(st.n||0)+1;
 const ans=last.map(x=>{const it=BYID[x.id];return{id:x.id,q:it?(it.sent||it.q):"",resp:x.resp,key:it?answerText(it):"",rush:!!x.rush,sol:!!x.sol};});
 const park=st.lv>=2&&why==="rối";
 if(park){S.park=S.park||{};S.park[sk]=now();addFlag(sk,PR.it.id,"cần chị giảng: vẫn sai liền sau khi đã đọc lại bài");}
 else if(st.lv>=2&&why==="vội")addFlag(sk,PR.it.id,"cần chị nhắc: làm vội liên tục dù đã bị nhắc");
 S.relearn=S.relearn||{};S.relearn[sk]={lv:st.lv,why,park,ans};
 PR.stuck={lv:st.lv,why,park};
 save();
 if(typeof emit==="function"&&typeof SYNC!=="undefined"&&SYNC.on)
  emit("stuck",{kp:sk,kp_name:SKILLS[sk].n,level:st.lv,why,parked:park,conf:Math.round(100*confGet(sk)),n_wrong:tail.length,low_conf:low,answers:ans});
}
function relearnHTML(sk,r){
 const rows=(r.ans||[]).map(a=>`<li><span class="small">${ul(a.q)}</span><br>Em viết: <b>${esc(a.resp||"(trống)")}</b>${a.rush?" <span class=\"mut small\">(làm vội)</span>":""} · Đúng: <b>${ul(a.key)}</b></li>`).join("");
 const head=r.park?owlBox("Mục này chị Trúc sẽ giảng cho em",`Em đã đọc lại bài mà vẫn chưa làm được. Không sao cả: có những bài cần chị giảng trực tiếp. Chị đã báo chị Trúc. Mục <b style="display:inline;font-size:inherit">${esc(SKILLS[sk].n)}</b> tạm dừng đến mai, em sang mục khác nhé.`,false)
  :r.why==="vội"?owlBox("Em đang làm vội đấy!",`Mấy câu vừa rồi em làm rất nhanh, chưa kịp đọc hết câu. Câu làm vội không được tính, dù đúng. Đọc lại bài học, rồi làm chậm lại: đọc hết câu, hiểu nghĩa rồi mới chọn.`,true)
  :owlBox("Mục này em đang rối",`${STUCK.run} câu liền em chưa đúng. Mình dừng lại đọc kỹ bài học đã, rồi làm tiếp. Chị Trúc cũng sẽ biết để giảng thêm cho em.`,false);
 const lesson=typeof LESSONS!=="undefined"&&LESSONS[sk]?lessonHTML(sk):`<div class="card"><b>${esc(SKILLS[sk].n)}</b><p>${esc(SKILLS[sk].hint)}</p></div>`;
 return `${head}${rows?`<div class="card"><b>Các câu em vừa làm</b><ul>${rows}</ul></div>`:""}${r.park?"":lesson}`;
}
function relearnGate(sk){
 const r=S.relearn&&S.relearn[sk];if(!r)return false;
 render(`<div class="qtop"><button class="back" onclick="home()">Về trang chủ</button><div class="qtitle"><b>${r.park?"Tạm dừng mục này":"Đọc lại trước khi làm tiếp"}</b></div></div>${relearnHTML(sk,r)}
 <button class="pri big" id="rlgo" ${r.park?"":"disabled"} onclick="relearnDone('${sk}')">${r.park?"Sang mục khác →":"Em đã đọc lại, làm tiếp →"}</button>`);
 if(!r.park){const t0=now(),b=$("#rlgo");adaptStyle();b.classList.add("locked");
  const iv=setInterval(()=>{const bb=$("#rlgo");if(!bb){clearInterval(iv);return;}const left=t0+STUCK.readMs-now();
   if(left<=0){bb.disabled=false;bb.classList.remove("locked");bb.style.removeProperty("--lk");clearInterval(iv);}else bb.style.setProperty("--lk",Math.round(100*(1-left/STUCK.readMs))+"%");},200);}
 if(typeof emit==="function"&&typeof SYNC!=="undefined"&&SYNC.on)emit("lesson_view",{kp:sk,auto:true,relearn:r.lv});
 return true;
}
hook("nextPrac",function(o,a){
 if(!SETST&&pracScope==="kp"&&S&&S.relearn){const sk=Object.keys(S.relearn).find(k=>S.relearn[k].park);if(sk&&relearnGate(sk))return;}
 return o.apply(this,a);
});
function relearnDone(sk){const r=S.relearn&&S.relearn[sk];if(S.relearn)delete S.relearn[sk];save();force=r&&r.park?null:sk;nextPrac();}

/* ---- thẻ bài học (LESSONS, lessons.js): hiện trước câu luyện đầu tiên của mục, mở lại bằng "Xem lý thuyết" ---- */
function lessonHTML(sk){
 const L=LESSONS[sk];if(!L)return null;
 const li=a=>a.map(x=>`<li>${x}</li>`).join("");
 return `<h1>📘 ${esc(SKILLS[sk].n)}</h1>
 <div class="card"><b>Quy tắc</b><ul>${li(L.rule)}</ul></div>
 ${L.steps?`<div class="card"><b>Cách làm từng bước</b><ol>${li(L.steps)}</ol></div>`:""}
 ${L.ex?`<div class="card"><b>Ví dụ</b><ul>${li(L.ex)}</ul></div>`:""}
 ${L.pairs?`<div class="card"><b>Đúng hay sai?</b><ul>${L.pairs.map(([ok,bad,why])=>`<li>✅ ${ok}<br>❌ <s>${bad}</s> <span class="mut small">${why}</span></li>`).join("")}</ul></div>`:""}
 ${L.trap?`<div class="fb hint small">${L.trap}</div>`:""}`;
}
function lessonGate(sk){
 if(pracScope!=="kp")return false;
 if(relearnGate(sk))return true;
 if(typeof LESSONS==="undefined"||!LESSONS[sk])return false;
 S.lessonSeen=S.lessonSeen||{};if(S.lessonSeen[sk])return false;
 render(`<div class="qtop"><button class="back" onclick="home()">Về trang chủ</button><div class="qtitle"><b>Học trước khi luyện</b><div class="mut small">Đọc kỹ thẻ này rồi mới vào câu luyện nhé.</div></div></div>
 ${lessonHTML(sk)}<button class="pri big" id="lsgo" onclick="lessonDone('${sk}')">Em đã đọc, bắt đầu luyện →</button>`);
 if(typeof emit==="function"&&typeof SYNC!=="undefined"&&SYNC.on)emit("lesson_view",{kp:sk,auto:true});
 return true;
}
function lessonDone(sk){S.lessonSeen=S.lessonSeen||{};S.lessonSeen[sk]=now();save();force=sk;nextPrac();}
hook("theory",function(o,a){const sk=a[0];if(typeof LESSONS==="undefined"||!LESSONS[sk])return o.apply(this,a);
 sheet(lessonHTML(sk));if(typeof emit==="function"&&typeof SYNC!=="undefined"&&SYNC.on)emit("lesson_view",{kp:sk,auto:false});});
