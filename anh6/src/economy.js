/* ============ KINH TẾ SAO (luật 160) · MỤC TIÊU CHUNG · NHẮC (mới, 07/12 tối) ============
   Sao đi theo cái em nhớ được:
   - thạo trong phiên +1; ôn đúng khi đến hạn ("nhớ lâu") +2, không tính trần; ôn đến hạn mà quên −2 (server tự ghi);
   - bộ đề chỉ tính câu mới (chưa làm trong 3 ngày) và không làm vội; server tự chấm lại từ câu trả lời.
   Server quyết định số sao; file này chỉ đặt key đúng vòng, giải thích cho em, và nhắc.
   Giao diện: chèn thẻ vào đầu #homeSide nếu có (bố cục mới), không thì ngay sau .sky. Không sửa code học. */
const ECON={reviewOnly:false,lastSet:null,lastEval:null,teamAt:0,lapseWait:new Map(),seenLapse:null};
function econSet(k,d){const s=SYNC.srv&&SYNC.srv.settings;return s&&s[k]!=null?s[k]:d;}
function econToast(html,ms){toast(html,ms||5000);const t=[...document.querySelectorAll(".toast")].pop();if(t)t.classList.add("toast-wrap");}
function econStyle(){
 if(document.getElementById("econCss"))return;
 const s=document.createElement("style");s.id="econCss";
 s.textContent=`#econCards{display:contents}
.goal-top{display:flex;gap:10px;align-items:center}.goal-emo{font-size:30px;line-height:1}
.goal-row{display:flex;justify-content:space-between;gap:8px;margin-top:10px;font-size:14px}
.goal-nudge{margin-top:8px}.econ-fresh{font-size:12px;color:var(--mut);margin-top:2px}
.toast.toast-wrap{white-space:normal;width:max-content;max-width:min(92vw,440px);border-radius:16px;font-weight:600;line-height:1.4}`;
 document.head.appendChild(s);
}

/* ---- vòng học: mỗi lần ôn lại sai là bắt đầu vòng mới (server đếm cùng cách từ event answer) ---- */
function econCycle(sk){return 1+(S.attempts||[]).filter(a=>a.s===sk&&a.mode==="review"&&!a.first).length;}
function econKey(key){const p=key.split(":");if(p[0]!=="mas"&&p[0]!=="rev")return key;const c=econCycle(p[1]);return c>1?key+":"+c:key;}
// đúng các mục mà pickSkill sẽ hỏi ôn: dạng đề (phạm vi exam) + mục kiến thức chưa "vững" (phạm vi kp)
function reviewable(){return EXAM_SK.concat(activeKPs().filter(k=>kpStatus(k)!=="VUNG"&&!EXAM_SK.includes(k)));}
function dueList(t){t=t||now();return reviewable().filter(k=>{const m=S.mastery&&S.mastery[k];return m&&m.mastered&&m.stage<3&&m.due<=t&&canPick(k,"review");});}
function soonList(h){const t=now();return reviewable().filter(k=>{const m=S.mastery&&S.mastery[k];return m&&m.mastered&&m.stage<3&&m.due>t&&m.due<=t+h;}).sort((a,b)=>S.mastery[a].due-S.mastery[b].due);}
function skName(k){return SKILLS[k]?SKILLS[k].n:k;}
function names(list,n){const x=list.slice(0,n).map(skName);return x.join(", ")+(list.length>n?` và ${list.length-n} mục khác`:"");}
function dayLabel(t){const a=new Date(t),b=new Date();const d0=new Date(b.getFullYear(),b.getMonth(),b.getDate()).getTime(),d=Math.floor((new Date(a.getFullYear(),a.getMonth(),a.getDate()).getTime()-d0)/DAY);
 return d<=0?"Hôm nay, sau "+a.toLocaleTimeString("vi-VN",{hour:"2-digit",minute:"2-digit"}):d===1?"Ngày mai":a.toLocaleDateString("vi-VN",{day:"2-digit",month:"2-digit"});}

/* ---- bộ đề: chấm giống server (anh__set_eval) để giải thích ngay cho em ---- */
function rushLimit(sk){const r=econSet("rush_ms",{})||{};return+(r[sk]!=null?r[sk]:r.default!=null?r.default:3000);}
function freshDays(){return+econSet("set_fresh_days",3);}
function setEval(s){
 const days=freshDays(),lim=rushLimit(s.sk),all=S.attempts||[];
 const inSet=all.filter(a=>a.s===s.sk&&a.scope==="exam"&&a.mode!=="diag"&&a.mode!=="review"&&a.ts>=s.t0).slice(-s.n);
 const seen=new Set();let fresh=0,rushed=0,q=0,first=0;
 inSet.forEach(a=>{const f=!seen.has(a.id)&&!all.some(b=>b.id===a.id&&b.ts<s.t0&&b.ts>=s.t0-days*DAY);seen.add(a.id);
  const r=a.ms!=null&&a.ms<lim;if(f)fresh++;if(r)rushed++;if(f&&!r)q++;if(a.first)first++;});
 const R=setRules(),n=inSet.length;let bonus=n>0&&q>=Math.ceil(R.counted_min*n)&&first>=Math.ceil(R.bonus_first*n);
 const accLow=n>0&&q>=Math.ceil(R.counted_min*n)&&first<Math.ceil(R.acc_min*n);
 let stars=n===0?0:q>=Math.ceil(R.counted_min*n)&&!accLow?STAR_RULES.examSet+(bonus?STAR_RULES.examSetBonus:0):q>=Math.ceil(R.half_min*n)?1:0;
 const nth=setsToday(s.sk,s.t0)+1,full=R.repeat_full_by_skill[s.sk]!=null?R.repeat_full_by_skill[s.sk]:R.repeat_full,rep=nth>full;
 if(rep&&stars>R.repeat_max){stars=R.repeat_max;bonus=false;}
 const why="Xong bộ "+skName(s.sk)+" (đúng ngay "+first+"/"+n+(fresh<n?", "+(n-fresh)+" câu đã làm trong "+days+" ngày qua":"")+(rushed?", "+rushed+" câu làm vội":"")+")"+(rep?" · bộ thứ "+nth+" dạng này hôm nay":"");
 return{n,fresh,rushed,q,first,stars,bonus,days,lim,why,accLow,nth,rep,full,R};
}
/* luật 180 (11/12): giống app_settings.set_rules trên server — đổi ở đó thì sửa cả đây */
const SET_RULES={counted_min:.7,half_min:.3,acc_min:.6,bonus_first:.8,repeat_full:2,repeat_full_by_skill:{TUVUNG:1},repeat_max:1};
const CAP_SCHEDULE=[{from:"2026-12-14",cap:14},{from:"2026-12-17",cap:13},{from:"2026-12-20",cap:12}];
function setRules(){return SET_RULES;}
function vnDay(t){return new Date((t||now())+7*3600e3).toISOString().slice(0,10);}
// số bộ cùng dạng em đã làm xong trong ngày (giờ VN), trước bộ bắt đầu lúc t0
function setsToday(sk,t0){const d=vnDay(t0);return(S.sets||[]).filter(x=>x.sk===sk&&x.ts<t0&&vnDay(x.ts)===d).length;}
function setStarsNext(sk){const R=SET_RULES,full=R.repeat_full_by_skill[sk]!=null?R.repeat_full_by_skill[sk]:R.repeat_full;
 return setsToday(sk,now())>=full?`+${R.repeat_max}`:`+${STAR_RULES.examSet}–${STAR_RULES.examSet+STAR_RULES.examSetBonus}`;}
function capFor(base){const d=vnDay();let c=base,best="";CAP_SCHEDULE.forEach(e=>{if(e.from<=d&&e.from>=best){best=e.from;c=e.cap;}});return c;}
function freshAvail(sk){const days=freshDays(),t=now(),pool=skPool(sk);
 const last={};const h=itemHist(sk);for(const id in h)last[id]=h[id].last;
 const n=pool.filter(i=>!last[i.id]||last[i.id]<t-days*DAY).length;
 const back=pool.filter(i=>last[i.id]&&last[i.id]>=t-days*DAY).map(i=>last[i.id]+days*DAY).sort((a,b)=>a-b)[0]||null;
 return{n,back,size:pool.length};}
function setExplain(s,ev){
 const need=Math.ceil(.8*ev.n),rd=/^R_/.test(s.sk);
 let h=`Em đúng ngay <b>${ev.first}/${ev.n}</b> câu. Bộ này: <b>★ +${ev.stars}</b>.`;
 if(ev.stars>=STAR_RULES.examSet)h+=ev.bonus?" Có cả sao thưởng vì em đúng ngay nhiều câu mới.":` ${ev.q}/${ev.n} câu mới, làm kỹ. Đúng ngay từ ${need} câu là có thêm ${STAR_RULES.examSetBonus} sao.`;
 const why=[];
 if(ev.accLow&&!ev.rep)why.push(`Đúng ngay từ ${Math.ceil(ev.R.acc_min*ev.n)} câu là bộ được ${STAR_RULES.examSet} sao. Em đọc kỹ từng câu nhé.`);
 if(ev.rep)why.push(s.sk==="TUVUNG"?`Từ vựng mỗi ngày: bộ đầu tiên trong ngày được đủ sao, các bộ sau +${ev.R.repeat_max}. Mai em làm tiếp nhé.`:`Đây là bộ thứ ${ev.nth} dạng này hôm nay: từ bộ thứ ${ev.full+1} được +${ev.R.repeat_max}. Đổi sang dạng khác để được đủ sao.`);
 if(ev.fresh<ev.n)why.push(`${ev.n-ev.fresh} câu em đã làm trong ${ev.days} ngày qua. Làm lại ngay thì em dễ nhớ đáp án hơn là hiểu bài, nên câu đó không tính sao. Sau ${ev.days} ngày làm lại, câu đó tính là câu mới (và đó là lúc ôn có ích nhất).`);
 if(ev.rushed)why.push(`${ev.rushed} câu em làm dưới ${Math.round(ev.lim/1000)} giây. ${rd?"Bài đọc cần đọc kỹ":"Em đọc kỹ đề"} rồi mới chọn nhé, câu làm vội không tính sao.`);
 if(why.length)h+=`<br><span class="small">${why.join("<br>")}</span>`;
 const alt=EXAM_SK.filter(k=>k!==s.sk&&!(SKILLS[k]&&SKILLS[k].kp)).map(k=>[k,freshAvail(k).n]).filter(x=>x[1]>=5).sort((a,b)=>b[1]-a[1]).slice(0,2);
 if(ev.stars<STAR_RULES.examSet&&alt.length)h+=`<br><span class="small">Dạng còn nhiều câu mới: ${alt.map(x=>`${esc(skName(x[0]))} (${x[1]} câu)`).join(", ")}.</span>`;
 const t=SYNC.srv&&SYNC.srv.team;if(t)h+=`<br><span class="small">${esc(t.emoji||"🎯")} Cả lớp: ${Math.max(0,t.stars_total)}/${t.stars_target} ★ cho buổi ${esc((t.title||"").toLowerCase())}.</span>`;
 return h;
}

/* ---- móc ---- */
hook("giveStars",function(o,a){
 let [n,why,key]=a;
 if(!SYNC.on||!key)return o.apply(this,a);
 if(/^(mas|rev):/.test(key)){key=econKey(key);if(key.startsWith("rev:"))why=why.replace(/^Ôn lại đúng hạn: /,"Nhớ lâu: ");}
 else if(key.startsWith("set:")&&ECON.lastSet){
  const last=(S.sets||[])[S.sets.length-1];if(last&&"set:"+last.ts===key)last.t0=ECON.lastSet.t0;  // để server tìm câu trả lời của bộ (set_cid)
  const ev=setEval(ECON.lastSet);ECON.lastEval=ev;n=ev.stars;why=ev.why;
 }
 return o.call(this,n,why,key);
});
hook("finishSet",function(o,a){
 ECON.lastSet=SETST?Object.assign({},SETST):null;ECON.lastEval=null;
 const r=o.apply(this,a);
 const s=ECON.lastSet,ev=ECON.lastEval;ECON.lastSet=null;
 if(SYNC.on&&s&&ev){const p=document.querySelector("#app .onb p");if(p)p.innerHTML=setExplain(s,ev);
  const e=document.querySelector("#app .onb .emo");if(e)e.textContent=ev.stars>=STAR_RULES.examSet+STAR_RULES.examSetBonus?"🌟":ev.stars?"⭐":"🔁";}
 return r;
});
hook("record",function(o,a){
 const it=PR&&PR.it,review=PR&&PR.mode==="review",ok1=a[0];
 const r=o.apply(this,a);
 if(SYNC.on&&it&&review&&!ok1){
  if(!ECON.seenLapse)ECON.seenLapse=new Set(((SYNC.srv&&SYNC.srv.stars.recent)||[]).filter(x=>x.kind==="lapse").map(x=>x.reason_key));
  ECON.lapseWait.set(it.s,skName(it.s));
 }
 return r;
});
// sau khi gửi xong câu ôn sai: hỏi server có ghi trừ sao không rồi mới báo em (đúng số thật)
hook("flush",async function(o,a){
 const r=await o.apply(this,a);
 if(ECON.lapseWait.size&&!SYNC.busy&&!SYNC.q.some(x=>x.type==="ev"))econLapseCheck();
 return r;
});
async function econLapseCheck(){
 const wait=new Map(ECON.lapseWait);ECON.lapseWait.clear();
 try{await refreshSrv();}catch(e){wait.forEach((v,k)=>ECON.lapseWait.set(k,v));return;}
 const rec=SYNC.srv.stars.recent||[];
 wait.forEach((nm,sk)=>{
  const row=rec.find(x=>x.kind==="lapse"&&x.reason_key.startsWith("lapse:"+sk+":")&&!ECON.seenLapse.has(x.reason_key));
  if(row){ECON.seenLapse.add(row.reason_key);
   econToast(`<span class="s">★ −${-row.delta}</span> · Mục ${esc(nm)} em quên mất rồi. Không sao: luyện lại cho thạo (+${STAR_RULES.kpMastered} ★), 2 ngày sau ôn đúng +${STAR_RULES.review} ★, 5 ngày sau thêm +${STAR_RULES.review} ★. Lấy lại nhiều hơn số vừa mất.`,7000);}
  else econToast(`Mục ${esc(nm)} em chưa nhớ, mục này quay lại phần luyện. Thạo lại: +${STAR_RULES.kpMastered} ★, rồi ôn đúng hạn: +${STAR_RULES.review} ★ mỗi lần.`,6000);
 });
 try{dock();}catch(e){}
}
hook("nextPrac",function(o,a){
 if(SYNC.on&&ECON.reviewOnly&&!SETST){const d=dueList();if(!d.length){ECON.reviewOnly=false;force=null;return reviewDone();}
  pracScope=EXAM_SK.includes(d[0])?"exam":"kp";}   // mục kiến thức chỉ được hỏi ôn trong phạm vi kp, dạng đề trong exam
 const r=o.apply(this,a);
 if(SYNC.on&&PR&&PR.mode==="review"){const el=document.querySelector("#app .streak"),line=el&&el.closest(".mut");
  if(line)line.innerHTML=`Ôn lại mục em đã thạo · nhớ đúng <b>+${STAR_RULES.review} ★</b> · quên <b>−${STAR_RULES.lapse} ★</b> và luyện lại`;}
 return r;
});
function startReview(){pracScope="exam";sessionCount=0;force=null;SETST=null;ECON.reviewOnly=true;nextPrac();}
function reviewDone(){
 const soon=soonList(7*DAY);
 render(`<div class="onb" style="min-height:50vh"><div class="emo">🧠</div><h1>Xong phần ôn lại!</h1>
 <p>${soon.length?`Lần ôn tới: ${esc(dayLabel(S.mastery[soon[0]].due))} (${esc(names(soon,2))}). Em quay lại hôm đó để giữ sao nhé.`:"Không còn mục nào đến hạn ôn trong tuần này."}</p>
 <button class="pri big" onclick="startPrac('kp')">Luyện tiếp</button><button class="link" onclick="home()">Về trang chủ</button></div>`);
}
hook("earnWays",function(o,a){
 const w=o.apply(this,a);
 if(SYNC.on&&S&&mainDone()){const d=dueList();if(d.length)w.unshift({t:`Ôn lại ${d.length} mục đến hạn`,n:STAR_RULES.review*d.length,go:"startReview()",sub:`+${STAR_RULES.review} ★ mỗi mục nhớ đúng, không tính trần ngày`});}
 return w;
});
hook("examMenu",function(o,a){
 const r=o.apply(this,a);
 if(SYNC.on&&S)document.querySelectorAll('#app button.sk').forEach(b=>{
  const m=(b.getAttribute("onclick")||"").match(/startSet\('([A-Z0-9_]+)'\)/);if(!m)return;
  const f=freshAvail(m[1]),d=document.createElement("div");d.className="econ-fresh";
  const bk=f.n<NOREP.setMin?setBack(m[1]):null;   // dưới 5 câu mới thì bộ không mở (không lặp câu) → báo ngày có lại
  d.textContent=f.n<NOREP.setMin?(bk?`Hết câu mới · có lại: ${dayLabel(bk)}`:"Hết câu mới"):f.n>=Math.min(SET_N,f.size)*.7?`Còn ${f.n} câu mới`:f.back?`Còn ${f.n} câu mới · thêm câu từ: ${dayLabel(f.back)}`:`Còn ${f.n} câu mới`;
  b.appendChild(d);});
 return r;
});

/* ---- trang chủ: thẻ ôn lại + mục tiêu chung ---- */
function reviewCardHTML(){
 if(!mainDone())return"";
 const d=dueList(),od=d.filter(k=>S.mastery[k].due<now()-2*DAY).length;
 if(d.length)return`<div class="card review-card" id="reviewCard"><b>⏰ ${d.length} mục đến hạn ôn lại</b><div class="mut small">${esc(names(d,3))}</div>
  <div class="small" style="margin-top:6px">Nhớ đúng: <b>+${STAR_RULES.review} ★</b> mỗi mục, không tính trần ngày. Quên: <b>−${STAR_RULES.lapse} ★</b> (trừ cả vào sao của lớp) và mục đó quay lại phần luyện.${od?` Có ${od} mục quá hạn hơn 2 ngày: để càng lâu càng dễ quên.`:""}</div>
  <button class="pri big" style="margin-top:8px" onclick="startReview()">Ôn ngay (${d.length} câu)</button></div>`;
 const s=soonList(3*DAY);
 if(s.length)return`<div class="card review-card" id="reviewCard"><b>🗓 Sắp đến hạn ôn lại</b><div class="mut small">${esc(dayLabel(S.mastery[s[0]].due))}: ${esc(names(s,3))}. Quay lại hôm đó, nhớ đúng mỗi mục +${STAR_RULES.review} ★.</div></div>`;
 return"";
}
function teamCardHTML(){
 const t=SYNC.srv&&SYNC.srv.team;if(!t)return"";
 const tot=Math.max(0,t.stars_total),pct=Math.min(100,Math.round(100*tot/Math.max(1,t.stars_target))),sp=Math.min(100,Math.round(100*t.n_reached/Math.max(1,t.score_need)));
 const mon=String(t.month||"").split("-")[1],dp=String(t.deadline||"").split("-"),dl=dp.length===3?(+dp[2])+"/"+(+dp[1]):"";
 const ms=mainDone()?predict(S):t.my_score;   // điểm của chính em: tính ngay trên máy (cùng công thức với event predict gửi server)
 const me=ms==null?"Làm xong bài dò để có điểm dự đoán.":ms>=t.score_min?`Điểm dự đoán của em ${fmt1(+ms)}: đã đạt ✓`:`Điểm dự đoán của em ${fmt1(+ms)}: còn ${fmt1(Math.max(.1,t.score_min-ms))} điểm nữa.`;
 let nudge;
 if(t.stars_done&&t.score_done)nudge="Cả lớp đã đạt! Chị Trúc sẽ hẹn ngày đi ăn 🎉";
 else if(t.over)nudge="Đã hết hạn tháng này.";
 else if(!t.stars_done)nudge=`Mỗi ngày cả lớp cần thêm khoảng <b>${t.per_day} ★</b>. Góp nhiều nhất: ôn lại mục đến hạn (+${STAR_RULES.review} ★ mỗi mục, không tính trần).`;
 else nudge=`Sao đủ rồi! Giờ cần thêm ${t.score_need-t.n_reached} bạn có điểm dự đoán từ ${fmt1(+t.score_min)}: luyện đúng mục trong "Để lên 9 điểm".`;
 return`<div class="card goal-card" id="goalCard">
 <div class="goal-top"><span class="goal-emo">${esc(t.emoji||"🎯")}</span><div><b>${esc(t.title)}${mon?` cuối tháng ${+mon}`:""}</b><div class="mut small">${t.over?"Đã hết hạn":`Còn ${t.days_left} ngày (đến ${dl}). Cần đạt cả 2 điều:`}</div></div></div>
 <div class="goal-row"><span>Sao cả lớp kiếm trong tháng</span><b>${tot} / ${t.stars_target} ★</b></div><div class="bar"><i style="width:${pct}%"></i></div>
 <div class="goal-row"><span>Bạn có điểm dự đoán từ ${fmt1(+t.score_min)}</span><b>${t.n_reached} / ${t.score_need} bạn</b></div><div class="bar"><i style="width:${sp}%"></i></div>
 <div class="mut small" style="margin-top:6px">${t.in_team?`Em góp ${t.my_stars} ★ tháng này. `:"(Tài khoản thử, không tính vào lớp.) "}${me}</div>
 <div class="small goal-nudge">${nudge}</div></div>`;
}
function econHome(){
 if(!SYNC.on||!S)return;
 const host=document.getElementById("homeSide"),sky=document.querySelector("#app .sky");if(!host&&!sky)return;
 econStyle();
 let box=document.getElementById("econCards");
 if(!box){box=document.createElement("div");box.id="econCards";if(host)host.prepend(box);else sky.after(box);}
 box.innerHTML=reviewCardHTML()+teamCardHTML();
}
async function refreshTeam(){
 try{const t=await rpc("anh_team_goal",{p_token:SYNC.token});ECON.teamAt=now();if(SYNC.srv){SYNC.srv.team=t;lsSet(SRVKEY,SYNC.srv);}
  if(document.getElementById("econCards"))econHome();}catch(e){}
}
hook("home",function(o,a){
 ECON.reviewOnly=false;
 const r=o.apply(this,a);
 try{econHome();if(SYNC.on&&SYNC.ready&&now()-ECON.teamAt>60000){ECON.teamAt=now();refreshTeam();}}catch(e){}
 return r;
});
// số sao hiện trên giao diện theo đúng luật server đang dùng (chị đổi reward_rules / daily_cap thì chữ tự đổi theo)
hook("applySrv",function(o,a){
 const r=o.apply(this,a),v=SYNC.srv;
 if(v&&v.rules){const R=v.rules,m={diag:"diag",clc:"clc",kp_mastered:"kpMastered",exam_set:"examSet",exam_set_bonus:"examSetBonus",review:"review"};
  Object.keys(m).forEach(k=>{if(typeof R[k]==="number")STAR_RULES[m[k]]=R[k];});if(typeof R.lapse==="number")STAR_RULES.lapse=-R.lapse;}
 if(v&&v.settings&&v.settings.daily_cap!=null)STAR_RULES.dailyCap=+v.settings.daily_cap;
 STAR_RULES.dailyCap=capFor(STAR_RULES.dailyCap);   // trần hạ dần theo lịch (server: daily_cap_schedule)
 return r;
});
