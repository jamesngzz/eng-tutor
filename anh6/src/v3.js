/* ============ BẢN 3 (14/12): luật sao, mục tiêu, màn đổi luật (T027_v3_SAO_VA_MUC_TIEU.md §4) ============
   Mọi con số đọc từ server: SYNC.srv.rules (reward_rules), SYNC.srv.settings (app_settings), today_cap, rate_change;
   anh_goals (mục tiêu tuần/lớp), anh_recommend (2 bộ gợi ý trong ngày). Không viết cứng số sao.
   - §4.1 màn "luật mới" (một lần, rules_ack; xem lại ở Quà › Cách kiếm sao). Trang 3 (nhân đôi sao) chỉ hiện khi có rate_change.
   - §4.2 trang "Cách kiếm sao". §4.3 thẻ trang chủ: Nhiệm vụ → Mục tiêu tuần → Mục tiêu lớp → Gợi ý hôm nay.
   - §4.4 bộ đề khi chưa xong nhiệm vụ: hỏi trước (không khoá); thông báo sao theo kết quả server (star_toast).
   - Không còn màn ôn riêng: câu ôn nằm trong câu kiểm của nhiệm vụ (mission.js); canPick(…,'review') tắt khi online. */
const V3={goals:null,rec:null,at:0,code:null,loading:false,viewed:{},force:false,ri:0,reopen:false};
const V3KEY="anh6_v3";
function v3R(k){const r=SYNC.srv&&SYNC.srv.rules;return r&&typeof r[k]==="number"?r[k]:0;}
function v3S(k,d){const s=SYNC.srv&&SYNC.srv.settings;return s&&s[k]!=null?s[k]:d;}
function v3On(){return+v3S("rules_version",0)>=3;}
function v3Cap(){const tc=(SYNC.srv&&SYNC.srv.today_cap)||{};return{used:+tc.used||0,cap:tc.cap!=null?+tc.cap:+v3S("daily_cap",STAR_RULES.dailyCap)};}
function v3CapText(){const c=v3Cap();return`Hôm nay: ${c.used}/${c.cap} sao luyện đề`;}
function v3WeekDays(){const m=v3S("mission_rules",{})||{};return+m.week_days||+((v3S("week_goals",{})||{}).mission_days)||4;}
function v3IsRec(sk){const r=V3.rec;return!!(r&&r.day===vnDay()&&(r.skills||[]).includes(sk));}
function v3MisState(){
 if(typeof misToday==="function"){misCache();const m=misToday();if(m)return misDoneToday(m)?"done":"todo";if(MIS.data&&MIS.data.today===vnDay())return"none";}
 return(V3.rec&&V3.rec.day===vnDay()&&V3.rec.mission)||"none";
}
function v3Date(d){const p=String(d||"").split("-");return p.length===3?(+p[2])+"/"+(+p[1]):"";}
function v3Style(){
 if(document.getElementById("v3Css"))return;
 const s=document.createElement("style");s.id="v3Css";
 s.textContent=`#v3Cards{display:contents}
.goal-row{display:flex;justify-content:space-between;gap:8px;margin-top:10px;font-size:14px}.goal-nudge{margin-top:8px}
.v3-badge{margin-top:10px;font-weight:800;color:#B7791F}.v3-dim{opacity:.55}.v3-lock{margin-top:8px;font-weight:700}
.v3-recs{display:grid;gap:8px;margin-top:8px}.mis-star{font-weight:700;margin-top:4px}
.v3-rules{position:fixed;inset:0;z-index:40;background:var(--bg,#FFFBF3);display:flex;flex-direction:column}
.v3-track{flex:1;display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none}.v3-track::-webkit-scrollbar{display:none}
.v3-page{flex:0 0 100%;scroll-snap-align:start;overflow-y:auto;padding:28px 22px;box-sizing:border-box}
.v3-page>div{max-width:560px;margin:0 auto;font-size:17px;line-height:1.55}.v3-page h2{font-size:22px;margin:6px 0 14px}
.v3-nav{padding:12px 22px 22px;max-width:560px;width:100%;margin:0 auto;box-sizing:border-box}
.v3-nav .dots{display:flex;gap:6px;justify-content:center;margin-bottom:10px}.v3-nav .dots i{width:8px;height:8px;border-radius:50%;background:#ddd}.v3-nav .dots i.on{background:var(--leaf,#1f9d63)}
.v3-earn .hist .n{white-space:nowrap}.v3-cap{margin:10px 0 4px;font-weight:800}.v3-notes div{margin:4px 0}`;
 document.head.appendChild(s);
}

/* ---- dữ liệu mục tiêu + gợi ý (anh_goals, anh_recommend); lưu trên máy theo em ---- */
function v3Cache(){
 if(!S||V3.code===S.code)return;
 V3.goals=null;V3.rec=null;V3.at=0;V3.code=S.code;V3.viewed={};
 const c=lsGet(V3KEY,null);if(c&&c.code===S.code){V3.goals=c.goals||null;V3.rec=c.rec||null;}
}
async function v3Load(){
 if(!SYNC.on||!SYNC.ready||!S||V3.loading)return;
 V3.loading=true;V3.at=now();
 try{
  const [g,r]=await Promise.all([rpc("anh_goals",{p_token:SYNC.token}).catch(()=>null),rpc("anh_recommend",{p_token:SYNC.token}).catch(()=>null)]);
  if(g)V3.goals=g;if(r)V3.rec=r;V3.code=S.code;
  lsSet(V3KEY,{code:S.code,goals:V3.goals,rec:V3.rec});
  if(document.getElementById("homeMain"))v3HomeCards();
  const w=document.getElementById("misWeek");if(w&&g)w.innerHTML=v3WeekLine(false);
 }finally{V3.loading=false;}
}

/* ---- §4.3 thẻ trang chủ ---- */
function v3Bar(label,a,b,unit){a=+a||0;b=+b||0;const pct=Math.min(100,Math.round(100*a/Math.max(1,b)));
 return`<div class="goal-row"><span>${label}</span><b>${a} / ${b}${unit?" "+unit:""}</b></div><div class="bar"><i style="width:${pct}%"></i></div>`;}
function v3WeekCard(){
 const g=V3.goals&&V3.goals.week;if(!g)return"";
 return`<div class="card goal-card" id="weekCard"><div class="card-h">🗓 Mục tiêu tuần</div>
 <div class="mut small">Tuần này còn ${g.days_left} ngày (đến Chủ nhật ${v3Date(g.end)}).</div>
 ${v3Bar("Xong nhiệm vụ",g.mission_days,g.mission_target,"ngày")}
 ${v3Bar("Nộp bài viết giấy",g.home,g.home_target,"bài")}
 ${v3Bar("Mục tiến bộ trên giấy (lên mức 2)",g.kp_up,g.kp_up_target,"mục")}
 ${g.done?`<div class="v3-badge">🏅 Huy hiệu tuần: em đạt cả 3 mục tiêu!</div>`:""}</div>`;
}
// chỉ số của chính em + số chung của lớp; không bao giờ có số của từng bạn khác (anh_goals cũng không trả)
function v3ClassCard(){
 const k=V3.goals&&V3.goals.klass;if(!k)return"";
 return`<div class="card goal-card" id="classCard"><div class="card-h">${esc(k.emoji||"🍲")} Mục tiêu lớp: đi ăn lẩu</div>
 <div class="mut small">Hạn buổi học Chủ nhật ${v3Date(k.deadline)} · còn ${k.days_left} ngày.</div>
 ${v3Bar("Cả lớp: mục đạt mức 3",k.class_l3,k.class_l3_target,"mục")}
 ${v3Bar("Của em: mục đạt mức 2 trở lên",k.my_l2,k.per_student_l2,"mục")}
 <div class="small goal-nudge">Cả lớp: ${+k.students_ok||0}/${+k.students_total||0} bạn đã đủ ${+k.per_student_l2||0} mục</div>
 ${k.member===false?`<div class="mut small">(Tài khoản thử, không tính vào lớp.)</div>`:""}</div>`;
}
function v3RecCard(){
 const r=V3.rec;if(!r||r.day!==vnDay())return"";
 const sk=(r.skills||[]).filter(k=>SKILLS[k]);if(!sk.length)return"";
 const todo=v3MisState()==="todo",n=v3R("exam_set_rec");
 return`<div class="card goal-card${todo?" v3-dim":""}" id="recCard"><div class="card-h">💡 Gợi ý hôm nay</div>
 <div class="mut small">Hai bộ đề chị gợi ý cho em hôm nay${n?`, mỗi bộ +${n} ⭐`:""}. Chỉ tính câu em chưa làm bao giờ.</div>
 <div class="v3-recs">${sk.map(k=>`<button class="big" onclick="startSet('${k}')">${esc(SKILLS[k].n)}${n?` · +${n} ⭐`:""}</button>`).join("")}</div>
 ${todo?`<div class="v3-lock">🔒 Xong nhiệm vụ để mở sao bộ đề</div>`:""}</div>`;
}
function v3HomeCards(){
 if(!SYNC.on||!S)return;const host=document.getElementById("homeMain");if(!host)return;
 v3Style();v3Cache();
 let box=document.getElementById("v3Cards");
 if(!box){box=document.createElement("div");box.id="v3Cards";}
 const mc=document.getElementById("misCard");
 if(mc){if(mc.nextElementSibling!==box)mc.after(box);}else if(host.firstElementChild!==box)host.prepend(box);
 box.innerHTML=v3WeekCard()+v3ClassCard()+v3RecCard();
 [["week","weekCard"],["class","classCard"]].forEach(([w,id])=>{if(document.getElementById(id)&&!V3.viewed[w]){V3.viewed[w]=1;emit("goal_view",{which:w});}});
 // lộ trình: dòng sao của "Luyện theo dạng đề thi" theo luật bản 3
 document.querySelectorAll("#homeMain .stop").forEach(st=>{const b=st.querySelector("b"),rw=st.querySelector(".rw");
  if(b&&rw&&b.textContent==="Luyện theo dạng đề thi"){const f=v3R("exam_set_free"),c=v3R("exam_set_rec");
   if(f||c)rw.textContent=`${f===c?"+"+c:"+"+f+"–"+c} ⭐ mỗi bộ, sau khi xong nhiệm vụ hôm nay`;}});
}
hook("misHomeCard",function(o,a){const r=o.apply(this,a);try{if(document.getElementById("v3Cards"))v3HomeCards();}catch(e){}return r;});

/* ---- §4.1 màn thông báo luật mới ---- */
function v3RulesPages(){
 const R=v3R,rc=SYNC.srv&&SYNC.srv.rate_change,vnd=+((rc&&rc.star_vnd)||v3S("star_vnd",STAR_VND));
 const p=[`<h2>Vì sao chị đổi</h2>
<p>Tuần qua các em làm rất nhiều bài trên web, chị rất vui.</p>
<p>Nhưng hôm Chủ nhật, khi làm câu mới trên giấy, nhiều phần web báo "thạo" thì các em vẫn chưa nhớ. Làm lại câu cũ, hay chọn bộ dễ, thì web tưởng là em đã biết.</p>
<p>Nên từ hôm nay, sao sẽ đi theo việc <b>nhớ được thật</b>, không theo số câu.</p>`,
`<h2>Từ hôm nay</h2>
<p>⭐ Mỗi ngày có <b>nhiệm vụ riêng</b> chị chọn cho em, khoảng 10 phút. Xong là được ${R("mission")} sao. Đủ ${v3WeekDays()} ngày trong tuần thêm ${R("mission_week")} sao.</p>
<p>⭐ <b>Bộ đề vẫn có sao</b>, nhưng chỉ sau khi em xong nhiệm vụ hôm nay. Bộ đề chị gợi ý: ${R("exam_set_rec")} sao. Bộ em tự chọn: ${R("exam_set_free")} sao. Chỉ tính câu em chưa làm bao giờ.</p>
<p>⭐ Trên lớp: làm đúng trên giấy không cần lý thuyết thì được ${R("paper_level2")} sao mỗi phần. Tuần sau vẫn đúng thì thêm ${R("paper_level3")} sao.</p>
<p>💛 <b>Quên thì không bị trừ sao nữa.</b> Quên là bình thường, mình học lại.</p>`];
 // trang 3 chỉ khi server đã đổi tỉ giá cho em (event rules:3, migration 185); chưa đổi thì không nói chuyện nhân đôi
 if(rc&&rc.from!=null&&rc.to!=null)p.push(`<h2>Sao của em được nhân đôi</h2>
<p>Chị đổi cách tính: 1 sao bây giờ = ${fmtVND(vnd)}.</p>
<p>Để quà của em không bị thiệt, <b>sao cũ của em được nhân đôi</b>: ${+rc.from} → <b>${+rc.to} sao</b>.</p>
<p>Giá quà cũng được tính lại theo cách mới.</p>`);
 return p;
}
function v3RulesShow(reopen){
 v3Style();document.querySelectorAll(".sheet").forEach(x=>x.remove());
 const old=document.getElementById("rulesScr");if(old)old.remove();
 const pages=v3RulesPages();V3.ri=0;V3.reopen=!!reopen;
 const d=document.createElement("div");d.id="rulesScr";d.className="v3-rules";d.setAttribute("role","dialog");d.setAttribute("aria-modal","true");d.setAttribute("aria-label","Luật sao mới");
 d.innerHTML=`<div class="v3-track" id="rulesTrack">${pages.map((h,i)=>`<section class="v3-page" data-i="${i}"><div>${h}</div></section>`).join("")}</div>
 <div class="v3-nav"><div class="dots" aria-hidden="true">${pages.map((_,i)=>`<i class="${i?"":"on"}"></i>`).join("")}</div>
 <button class="pri big" id="rulesNext" onclick="v3RulesNext()">${pages.length>1?"Tiếp":"Em hiểu rồi"}</button></div>`;
 document.body.appendChild(d);
 const tr=d.querySelector("#rulesTrack");
 // em vuốt ngang: trang theo vị trí cuộn (bỏ qua lúc nút "Tiếp" đang cuộn tới trang sau)
 tr.addEventListener("scroll",()=>{if(Date.now()<(V3.autoScroll||0))return;const i=Math.round(tr.scrollLeft/Math.max(1,tr.clientWidth));if(i!==V3.ri){V3.ri=i;v3RulesNav();}},{passive:true});
 if(SYNC.on)emit("view",{screen:"rules_v3",reopen:!!reopen});
}
function v3RulesNav(){
 const d=document.getElementById("rulesScr");if(!d)return;const n=d.querySelectorAll(".v3-page").length;
 d.querySelectorAll(".dots i").forEach((x,i)=>x.classList.toggle("on",i===V3.ri));
 const b=d.querySelector("#rulesNext");if(b)b.textContent=V3.ri>=n-1?"Em hiểu rồi":"Tiếp";
}
function v3RulesNext(){
 const d=document.getElementById("rulesScr");if(!d)return;const n=d.querySelectorAll(".v3-page").length,tr=d.querySelector("#rulesTrack");
 if(V3.ri>=n-1)return v3RulesAck();
 V3.ri++;v3RulesNav();V3.autoScroll=Date.now()+800;
 try{tr.scrollTo({left:V3.ri*tr.clientWidth,behavior:RM?"auto":"smooth"});}catch(e){tr.scrollLeft=V3.ri*tr.clientWidth;}
}
function v3RulesAck(){
 const v=+v3S("rules_version",0)||0,d=document.getElementById("rulesScr");if(d)d.remove();
 if(S&&(S.rulesAck||0)<v){S.rulesAck=v;save();emit("rules_ack",{version:v});}
}
// hiện một lần: em đã học trên web trước ngày đổi luật mà chưa bấm "Em hiểu rồi" cho version này.
// Em mới (chưa làm câu nào, chưa có sao trên web) không cần màn "vì sao chị đổi": ghi nhận luôn, không hiện, không gửi rules_ack.
function v3RulesCheck(){
 const v=+v3S("rules_version",0)||0;
 if(!v||!S||!S.onboarded||!SYNC.on||!SYNC.ready||(S.rulesAck||0)>=v||document.getElementById("rulesScr"))return;
 if(!(S.attempts||[]).length&&!(S.starLog||[]).length){S.rulesAck=v;save();return;}
 v3RulesShow(false);
}

/* ---- §4.2 trang "Cách kiếm sao" (trong trang Quà) ---- */
function v3EarnPage(){
 const R=v3R,ms=v3MisState();
 const row=(t,n,sub,id)=>`<div class="hist"${id?` id="${id}"`:""}><span class="w"><b>${t}</b>${sub?`<div class="mut small">${sub}</div>`:""}</span><span class="n">+${n} ⭐</span></div>`;
 render(`<div class="top"><h1>⭐ Cách kiếm sao</h1><button class="link" onclick="giftsPage()">Về trang Quà</button></div>
 <div class="pagegrid v3-earn"><div>
 <div class="card"><div class="card-h">Mỗi ngày</div>
  ${row("Xong nhiệm vụ hôm nay",R("mission"),ms==="done"?"✓ Hôm nay em đã xong":ms==="todo"?"Hôm nay em chưa xong":"Hôm nay chị chưa giao nhiệm vụ","earnMis")}
  ${row("Bộ đề chị gợi ý",R("exam_set_rec"),"Chỉ tính câu em chưa làm bao giờ.")}
  ${row("Bộ đề em tự chọn",R("exam_set_free"),"Chỉ tính câu em chưa làm bao giờ.")}
  ${row("Câu ôn đúng hạn",R("review"),"Nằm trong câu kiểm của nhiệm vụ. Đúng hay sai đều được.")}
  <div class="v3-cap" id="capLine">${v3CapText()}</div>
  ${row("Nộp bài viết",R("paper_home"),"Chị bấm \"Đã nhận bài viết\".")}
 </div>
 <div class="card"><div class="card-h">Mỗi tuần</div>
  ${row(`Xong nhiệm vụ đủ ${v3WeekDays()} ngày`,R("mission_week"),"Tuần tính từ thứ 2 đến Chủ nhật.")}
 </div>
 <div class="card"><div class="card-h">Trên lớp</div>
  ${row("Phiếu cuối buổi",R("paper_exit"),"Đúng từ 2/3 số câu.")}
  ${row("Một phần lên mức 2",R("paper_level2"),"Làm đúng trên giấy, không cần lý thuyết.")}
  ${row("Một phần lên mức 3",R("paper_level3"),"Tuần sau vẫn đúng.")}
  ${row("Làm đủ đề thi thử",R("paper_mock"),"")}
 </div>
 <div class="card v3-notes"><div>Quên không bị trừ sao.</div><div>Bộ đề chỉ có sao sau khi xong nhiệm vụ.</div></div>
 <button class="link" onclick="v3RulesShow(true)">Xem lại thông báo luật mới</button></div></div>`);
 v3Style();
 if(SYNC.on)emit("view",{screen:"earn_v3"});
}
hook("giftsPage",function(o,a){
 const r=o.apply(this,a);
 if(SYNC.on&&S){const w=document.querySelector("#app .pagegrid .card");
  if(w&&!document.getElementById("earnBtn")){const b=document.createElement("button");b.className="big";b.id="earnBtn";b.style.marginTop="10px";
   b.textContent="⭐ Cách kiếm sao";b.onclick=()=>v3EarnPage();w.appendChild(b);}}
 return r;
});
hook("giftDetail",function(o,a){
 const r=o.apply(this,a);
 if(SYNC.on)document.querySelectorAll(".sheet .in > .mut.small").forEach(x=>{if(/Luyện thêm|Luyện tập được tối đa/.test(x.textContent))x.textContent="Bộ đề chỉ có sao sau khi xong nhiệm vụ. "+v3CapText()+".";});
 return r;
});
hook("earnWays",function(o,a){
 let w=o.apply(this,a);
 if(!SYNC.on||!S||!mainDone())return w;
 w=w.filter(x=>x.go!=="examMenu()");
 const ms=v3MisState(),rec=v3R("exam_set_rec"),free=v3R("exam_set_free"),after=ms==="todo"?"Sau khi xong nhiệm vụ hôm nay. ":"";
 if(rec)w.push({t:"Làm bộ đề chị gợi ý",n:rec,go:"v3RecStart()",sub:after+"Chỉ tính câu em chưa làm bao giờ."});
 if(free)w.push({t:"Làm bộ đề em tự chọn",n:free,go:"examMenu()",sub:after+"Chỉ tính câu em chưa làm bao giờ."});
 return w;
});
// lời trong màn chào (app.js onboarding gọi nếu có luật bản 3)
function v3OnbPrac(){if(!v3On())return"";const n=v3R("review");return`Luyện tự do không có sao. Mục em đã thạo, vài ngày sau chị hỏi lại trong câu kiểm của nhiệm vụ${n?`: +${n} sao mỗi câu ôn, đúng hay sai đều được`:""}. Quên không bị trừ sao.`;}
function v3OnbSets(){if(!v3On())return"";return`Bộ đề chị gợi ý: +${v3R("exam_set_rec")} sao. Bộ em tự chọn: +${v3R("exam_set_free")} sao. Chỉ có sao sau khi xong nhiệm vụ hôm nay, và chỉ tính câu em chưa làm bao giờ.`;}

/* ---- §2.3/§4.4 bộ đề: chưa xong nhiệm vụ thì hỏi trước (không khoá) ---- */
function v3SetLocked(){return SYNC.on&&!V3.force&&typeof misLocked==="function"&&(misCache(),misLocked());}
function v3SetDialog(sk){
 const nm=sk==="TUVUNG"?"Từ vựng mỗi ngày":SKILLS[sk]?SKILLS[sk].n:sk;
 sheet(`<h1>${esc(nm)}</h1><p id="setAsk">Bộ này chưa có sao vì em chưa xong nhiệm vụ hôm nay.</p>
 <button class="pri big" onclick="this.closest('.sheet').remove();misStart()">Làm nhiệm vụ trước</button>
 <button class="big" style="margin-top:8px" onclick="this.closest('.sheet').remove();v3SetAnyway('${sk}')">Vẫn làm bộ này</button>`);
}
function v3SetAnyway(sk){V3.force=true;try{startSet(sk);}finally{V3.force=false;}}
hook("startSet",function(o,a){if(v3SetLocked())return v3SetDialog(a[0]);return o.apply(this,a);});
if(typeof startVocab==="function")hook("startVocab",function(o,a){if(v3SetLocked())return v3SetDialog("TUVUNG");return o.apply(this,a);});
function v3RecStart(){
 const r=V3.rec,sk=r&&r.day===vnDay()&&(r.skills||[]).find(k=>SKILLS[k]&&pickCount(k,"set")>=NOREP.setMin);
 if(sk)return startSet(sk);return examMenu();
}
hook("examMenu",function(o,a){
 const r=o.apply(this,a);if(!SYNC.on||!S)return r;
 const rec=v3R("exam_set_rec"),free=v3R("exam_set_free"),pct=Math.round(100*+((v3S("set_rules_v3",{})||{}).counted_min||.7));
 const intro=document.querySelector("#app > .mut");
 if(intro)intro.innerHTML=`Bộ đề chị gợi ý: <b>+${rec} ⭐</b>. Bộ em tự chọn: <b>+${free} ⭐</b>. Chỉ tính câu em chưa làm bao giờ và làm kỹ (không vội): từ ${pct}% số câu của bộ trở lên mới có sao. Sao không tính theo số câu đúng.
 <br><b>Bộ đề chỉ có sao sau khi xong nhiệm vụ.</b>${v3MisState()==="todo"?" Hôm nay em chưa xong nhiệm vụ.":""} ${esc(v3CapText())}.`;
 document.querySelectorAll("#app button.sk").forEach(b=>{const m=(b.getAttribute("onclick")||"").match(/startSet\('([A-Z0-9_]+)'\)/);const rw=b.querySelector(".rw");
  if(m&&rw)rw.textContent=v3IsRec(m[1])?`+${rec} ⭐ (gợi ý)`:`+${free} ⭐`;});
 return r;
});

/* ---- §4.4 thông báo sao theo kết quả server (sync.js flush gọi) ---- */
function v3Toast(kind,delta,reason,html,ms){
 toast(html,ms||4500);const t=[...document.querySelectorAll(".toast")].pop();if(t)t.classList.add("toast-wrap");
 emit("star_toast",{kind,delta,reason});
}
function claimResult(r,c){
 if(!r||!SYNC.srv)return;
 const kind=r.kind||c.kind,d=+r.delta||0;
 if(!r.duplicate&&d>0&&["exam_set_rec","exam_set_free","review"].includes(kind)){
  const tc=SYNC.srv.today_cap||(SYNC.srv.today_cap={used:0,cap:v3Cap().cap});tc.used=(+tc.used||0)+d;lsSet(SRVKEY,SYNC.srv);}
 const cl=document.getElementById("capLine");if(cl)cl.textContent=v3CapText();
 if(c.kind==="mission")v3MisResult(r);
 if(r.duplicate)return;
 const cap=v3Cap().cap,capMsg=`Hôm nay em đủ ${cap} sao luyện đề rồi. Làm tiếp vẫn được, mai lại có sao nhé.`;
 if(c.kind==="exam_set"){
  if(r.why==="no_mission")v3Toast(kind,0,r.reason,"Bộ này chưa có sao vì em chưa xong nhiệm vụ hôm nay.");
  else if(r.why==="few_new")v3Toast(kind,0,r.reason,"Bộ này nhiều câu em làm rồi nên chưa có sao. Thử bộ gợi ý nhé.");
  else if(d>0)v3Toast(kind,d,r.reason,`+${d} ⭐ ${esc(r.reason||c.why)}`);
  else if(r.why==="cap")v3Toast(kind,0,r.reason,capMsg);
 }else if(c.kind==="review"){
  // lý do phía máy ("Ôn đúng hạn: <mục>"): không lộ đúng/sai khi em còn đang ở phần câu kiểm
  if(d>0)v3Toast(kind,d,c.why,`+${d} ⭐ ${esc(c.why)}`);else if(r.why==="cap")v3Toast(kind,0,r.reason,capMsg);
 }else if(c.kind==="mission"){
  if(d>0)v3Toast("mission",d,"Xong nhiệm vụ hôm nay",`+${d} ⭐ Xong nhiệm vụ hôm nay`);
 }
 if(+r.week_bonus>0)setTimeout(()=>v3Toast("mission_week",+r.week_bonus,"Đủ ngày nhiệm vụ trong tuần",`+${+r.week_bonus} ⭐ Em làm đủ ${v3WeekDays()} ngày tuần này!`),1500);
 if(c.kind==="mission"){V3.at=0;v3Load();}
}
function v3MisResult(r){
 const el=document.getElementById("misStar");if(!el)return;
 const d=+r.delta||0;
 el.innerHTML=r.duplicate?`<span class="mut small">Hôm nay em đã nhận sao nhiệm vụ rồi.</span>`:d>0?`<span class="s">+${d} ⭐</span> Xong nhiệm vụ hôm nay.`:"";
}
// nhiệm vụ bị server từ chối (điều kiện 2.2): không có "+3" giả; nói rõ thiếu gì và mở lại nhiệm vụ để em làm tiếp
function claimFail(c,e){
 if(c.kind!=="mission"||!S)return;
 const mr=v3S("mission_rules",{})||{},h=e&&e.hint;
 const msg=h==="few"?`Chưa có sao nhiệm vụ: phần luyện cần ít nhất ${mr.min_items||8} câu hoặc ${mr.min_minutes||8} phút làm bài. Em làm tiếp nhiệm vụ nhé.`
  :h==="rush"?`Chưa có sao nhiệm vụ: nhiều câu em làm vội quá (từ ${Math.round(100*(+mr.max_rush||.2))}% số câu trở lên). Em làm tiếp vài câu, đọc kỹ từng câu nhé.`
  :h==="check"?"Chưa có sao nhiệm vụ: chị chưa nhận đủ câu kiểm hôm nay. Em nhắn chị nhé."
  :"Chưa có sao nhiệm vụ: máy chủ chưa nhận phần làm của em. Em nhắn chị nhé.";
 const day=vnDay(),r=S.mis;
 S.starLog=(S.starLog||[]).filter(x=>x.key!==c.key);
 let reopen=false;
 if(r&&r.day===day&&(h==="few"||h==="rush")){
  reopen=true;if(S.misDone)delete S.misDone[r.aid];
  r.step="B";r.again=false;r.spec=Object.assign({},r.spec,{max_items:Math.max(r.spec.max_items,r.n+5),minutes:Math.max(r.spec.minutes,Math.ceil((r.active||0)/60000)+3)});
  const m=MIS.data&&(MIS.data.missions||[]).find(x=>x.id===r.aid);if(m)m.done_today=false;
  S.misFail=S.misFail||{};S.misFail[r.aid]={day,msg};
 }
 save();
 emit("star_toast",{kind:"mission",delta:0,reason:msg});
 const el=document.getElementById("misStar");
 if(el)el.innerHTML=`<span class="mis-bad">${esc(msg)}</span>${reopen?`<br><button class="pri big" style="margin-top:8px" onclick="misStart()">Làm tiếp nhiệm vụ</button>`:""}`;
 else{toast(esc(msg),6000);const t=[...document.querySelectorAll(".toast")].pop();if(t)t.classList.add("toast-wrap");}
 if(document.getElementById("misCard"))misHomeCard();
}
// màn xong nhiệm vụ: "Tuần này: d/4 ngày." (từ anh_goals; vừa xin sao thì cộng tạm hôm nay, cập nhật lại khi server trả lời)
function v3WeekLine(pending){
 const g=V3.goals&&V3.goals.week;if(!g)return"";
 const t=vnDay();if(!(g.start<=t&&t<=g.end))return"";
 const d=(+g.mission_days||0)+(pending?1:0);
 return`Tuần này: ${Math.min(7,d)}/${v3WeekDays()} ngày.`;
}

/* ---- luật server vào giao diện cũ; tỉ giá; tắt ôn riêng ---- */
hook("applySrv",function(o,a){
 const r=o.apply(this,a),v=SYNC.srv;
 if(v&&v.settings&&+v.settings.star_vnd>0)STAR_VND=+v.settings.star_vnd;   // 4000 hay 2000 tuỳ 185 đã chạy chưa
 if(v&&v.rules&&v3On()){
  // chữ cũ (lộ trình, màn chào, giftDetail) đọc STAR_RULES: luyện tự do / thạo / bộ đề theo kiểu cũ không còn sao, quên không trừ
  STAR_RULES.kpMastered=v3R("kp_mastered");STAR_RULES.review=0;STAR_RULES.lapse=0;STAR_RULES.examSet=0;STAR_RULES.examSetBonus=0;
 }
 return r;
});
hook("canPick",function(o,a){if(a[1]==="review"&&SYNC.on)return false;return o.apply(this,a);});   // ôn chỉ trong câu kiểm
hook("home",function(o,a){
 const r=o.apply(this,a);
 try{if(SYNC.on&&S&&document.getElementById("homeMain")){v3Cache();v3HomeCards();v3RulesCheck();if(SYNC.ready&&now()-V3.at>60000)v3Load();}}catch(e){console.warn("v3",e);}
 return r;
});
