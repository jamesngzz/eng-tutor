/* ============ BẢN 4 (14/12): trang chủ, luật sao, sao chờ, màn luật mới (T027_v4_HAI_TRU §3, §5, §6; V4_CONTRACT.md) ============
   Thay v3.js. Mọi con số đọc từ server (SYNC.srv.rules = reward_rules, SYNC.srv.settings, today_cap, rate_change), không viết cứng.
   - Trang chủ: thẻ nhiệm vụ 3 ô (mission.js) → Mục tiêu tuần (ngày có rương) → Mục tiêu lớp → Gợi ý hôm nay → Bộ đề / luyện thêm.
     Bỏ (§5): "Lộ trình của em" (còn thẻ nhỏ mở bộ CLC khi chưa làm), "Kiểm tra bài cũ", thẻ "Từ vựng mỗi ngày" đứng riêng,
     "Luyện kiến thức" tự do (thành nút "Luyện thêm chỗ hổng" sau khi xong nhiệm vụ), chữ "thạo" / số % độ chắc.
   - Bộ đề luôn làm được (bỏ hộp "làm nhiệm vụ trước"); chưa có rương hôm nay → sao chờ (xám), xong nhiệm vụ trong ngày thì được cộng.
   - Màn luật mới bản 4 (rules_version 4), trang "Cách kiếm sao" theo bảng sao bản 4, thông báo sao theo kết quả server
     (ô +1, rương +2 có hiệu ứng, chuỗi tuần, sao chờ được cộng).
   - "Để máy chọn dạng": dạng theo trọng số × tỉ lệ sai ở câu mới gần đây (bỏ "thạo" dạng đề). */
const V3={goals:null,rec:null,at:0,code:null,loading:false,viewed:{},ri:0,reopen:false};
const V3KEY="anh6_v3";
function v3R(k){return v4R(k);}
function v3S(k,d){return v4Set(k,d);}
function v3On(){return+v4Set("rules_version",0)>=3;}
function v3Cap(){
 const tc=(SYNC.srv&&SYNC.srv.today_cap)||{},cap=tc.cap!=null?+tc.cap:+v4Set("daily_cap",STAR_RULES.dailyCap);
 const pend=(typeof misPending==="function"?misPending().today:[]).reduce((a,x)=>a+(+x.requested||0),0);   // trần tính cả sao chờ
 return{used:(+tc.used||0)+pend,cap};
}
function v3CapText(){const c=v3Cap();return`Hôm nay: ${c.used}/${c.cap} sao bộ đề`;}
function v3IsRec(sk){const r=V3.rec;return!!(r&&r.day===vnDay()&&(r.skills||[]).includes(sk));}
function v3Date(d){const p=String(d||"").split("-");return p.length===3?(+p[2])+"/"+(+p[1]):"";}
function v4Toast(kind,delta,reason,html,ms){
 toast(html,ms||4500);const t=[...document.querySelectorAll(".toast")].pop();if(t)t.classList.add("toast-wrap");
 emit("star_toast",{kind,delta,reason});
}
function v3Style(){
 if(document.getElementById("v3Css"))return;
 const s=document.createElement("style");s.id="v3Css";
 s.textContent=`#v3Cards{display:contents}
.goal-row{display:flex;justify-content:space-between;gap:8px;margin-top:10px;font-size:14px}.goal-nudge{margin-top:8px}
.v3-badge{margin-top:10px;font-weight:800;color:#B7791F}.v3-recs{display:grid;gap:8px;margin-top:8px}
.v3-rules{position:fixed;inset:0;z-index:40;background:var(--bg,#FFFBF3);display:flex;flex-direction:column}
.v3-track{flex:1;display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none}.v3-track::-webkit-scrollbar{display:none}
.v3-page{flex:0 0 100%;scroll-snap-align:start;overflow-y:auto;padding:28px 22px;box-sizing:border-box}
.v3-page>div{max-width:560px;margin:0 auto;font-size:17px;line-height:1.55}.v3-page h2{font-size:22px;margin:6px 0 14px}
.v3-nav{padding:12px 22px 22px;max-width:560px;width:100%;margin:0 auto;box-sizing:border-box}
.v3-nav .dots{display:flex;gap:6px;justify-content:center;margin-bottom:10px}.v3-nav .dots i{width:8px;height:8px;border-radius:50%;background:#ddd}.v3-nav .dots i.on{background:var(--leaf,#1f9d63)}
.v3-earn .hist .n{white-space:nowrap}.v3-cap{margin:10px 0 4px;font-weight:800}.v3-notes div{margin:4px 0}
.pend-star{color:#8a8f9c;font-weight:700}.v4-more{display:grid;gap:8px;margin-top:8px}`;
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
 }finally{V3.loading=false;}
}

/* ---- thẻ trang chủ ---- */
function v3Bar(label,a,b,unit){a=+a||0;b=+b||0;const pct=Math.min(100,Math.round(100*a/Math.max(1,b)));
 return`<div class="goal-row"><span>${label}</span><b>${a} / ${b}${unit?" "+unit:""}</b></div><div class="bar"><i style="width:${pct}%"></i></div>`;}
function v3WeekCard(){
 const g=V3.goals&&V3.goals.week;if(!g)return"";
 const d=typeof misToday==="function"&&misToday(),wk=(d&&d.week)||{};
 return`<div class="card goal-card" id="weekCard"><div class="card-h">🗓 Mục tiêu tuần</div>
 <div class="mut small">Tuần này còn ${g.days_left} ngày (đến Chủ nhật ${v3Date(g.end)}).</div>
 ${v3Bar(`Ngày có rương${v4R("streak3")?` (đủ 3 ngày +${v4R("streak3")} ⭐, đủ 5 ngày thêm +${v4R("streak5")} ⭐)`:""}`,wk.chest_days,5,"ngày")}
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
 const n=v4R("exam_set_rec"),pend=!allDone();
 return`<div class="card goal-card" id="recCard"><div class="card-h">💡 Gợi ý hôm nay</div>
 <div class="mut small">Hai bộ đề chị gợi ý cho em hôm nay${n?`, mỗi bộ +${n} ⭐`:""}. Chỉ tính câu em chưa làm bao giờ.</div>
 <div class="v3-recs">${sk.map(k=>`<button class="big" onclick="startSet('${k}')">${esc(SKILLS[k].n)}${n?` · +${n} ⭐`:""}</button>`).join("")}</div>
 ${pend?`<div class="mut small" style="margin-top:8px">Em chưa xong nhiệm vụ hôm nay: làm bộ đề bây giờ thì sao là <b>sao chờ</b>, xong nhiệm vụ trong hôm nay mới được cộng.</div>`:""}</div>`;
}
// bộ đề theo dạng + luyện thêm từ vựng (thay "Lộ trình"): bộ đề luôn làm được; luyện thêm không có sao
function v4MoreCard(){
 if(!mainDone())return"";
 const rec=v4R("exam_set_rec"),free=v4R("exam_set_free"),p3=!misToday()||partFinishedLocal(3)||!misParts().includes(3);
 return`<div class="card" id="moreCard"><div class="card-h">📝 Bộ đề theo dạng</div>
 <div class="mut small">${rec||free?`Bộ chị gợi ý +${rec} ⭐, bộ em tự chọn +${free} ⭐, tối đa ${v3Cap().cap} sao bộ đề mỗi ngày. `:""}Mỗi bộ 10 câu, chỉ tính câu em chưa làm bao giờ.</div>
 <div class="v4-more"><button class="pri big" onclick="examMenu()">Chọn dạng đề</button>
 ${p3?`<button class="big" id="vocabMore" onclick="startVocab()">Luyện thêm từ vựng (không có sao)</button>`:""}</div></div>`;
}
// bài dò / bộ nâng cao CLC chưa làm: thẻ nhỏ đầu trang (thay "Lộ trình")
function v4StartCard(){
 if(!mainDone())return`<div class="card goal-card" id="v4Start"><div class="card-h">🚀 Bài dò kiến thức</div>
 <div class="mut small">${S.kd?`Em đã làm ${S.kd.pos} câu. `:""}Khoảng 20 phút, tự làm, không mở vở. Không tính điểm, chỉ để biết em cần luyện gì${v4R("diag")?`. Làm xong: +${v4R("diag")} ⭐`:""}.</div>
 <button class="pri big" style="margin-top:8px" onclick="goDiag()">${S.kd?"Làm tiếp":"Bắt đầu"}</button></div>`;
 if(!S.clc||clcDone())return"";
 return`<div class="card goal-card" id="v4Start"><div class="card-h">🚀 Bộ nâng cao (lớp CLC)</div>
 <div class="mut small">So sánh bằng, so sánh kép, biến đổi câu, phrasal verbs, từ nối. Khoảng 5 phút${v4R("clc")?`. Làm xong: +${v4R("clc")} ⭐`:""}.</div>
 <button class="pri big" style="margin-top:8px" onclick="clcStart()">Làm bộ nâng cao</button></div>`;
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
 const mo=document.getElementById("moreCard"),mh=v4MoreCard();
 if(mo)mo.outerHTML=mh;else if(mh)host.insertAdjacentHTML("beforeend",mh);
}
hook("misHomeCard",function(o,a){const r=o.apply(this,a);try{if(document.getElementById("v3Cards"))v3HomeCards();}catch(e){}return r;});
function v4HomeTidy(){
 const host=document.getElementById("homeMain");if(!host)return;
 // §5: bỏ "Lộ trình của em"
 const path=host.querySelector(".path");if(path){const c=path.closest(".card");if(c)c.remove();}
 // thẻ "Để lên 9 điểm": không còn chữ "thạo", không hứa "+1–3 ★"; nút luyện mục đi vào nhiệm vụ / luyện thêm (practiceSkill)
 host.querySelectorAll(".todo").forEach(t=>{const b=t.querySelector(".txt b");if(b)b.textContent=b.textContent.replace(/^Thạo mục: /,"Luyện mục: ");
  const sm=t.querySelector(".gain small");if(sm&&mainDone())sm.remove();});
 // chưa dò: thẻ "🚀 Việc đầu tiên" trùng với thẻ bài dò bên dưới → bỏ
 if(!mainDone())host.querySelectorAll(".card").forEach(c=>{const h=c.querySelector(".card-h");if(h&&/Việc đầu tiên/.test(h.textContent))c.remove();});
 if(!document.getElementById("v4Start")){const h=v4StartCard();if(h){const mc=document.getElementById("misCard");if(mc)mc.insertAdjacentHTML("beforebegin",h);else host.insertAdjacentHTML("afterbegin",h);}}
}

/* ---- §6 màn thông báo luật mới (bản 4) ---- */
function v3RulesPages(){
 const R=v4R,rc=SYNC.srv&&SYNC.srv.rate_change,vnd=+((rc&&rc.star_vnd)||v4Set("star_vnd",STAR_VND));
 const cap=v3Cap().cap;
 const p=[`<h2>Vì sao chị đổi</h2>
<p>Chị muốn mỗi phần em luyện trên web là <b>chắc thật</b>, không phải nhớ tạm.</p>
<p>Đúng 3 câu liền trong một buổi có khi chỉ là vừa đọc lý thuyết xong. Nên từ hôm nay, một phần chỉ được tính là <b>chắc trên web</b> khi em đúng ngay 3 câu mới liên tiếp, tự gõ, không vội, ở ít nhất <b>2 ngày khác nhau</b>. Sai một câu thì đếm lại.</p>
<p>Web sẽ nói em còn mấy câu nữa, ví dụ: "Còn 2 câu đúng nữa (ở ngày khác) là chắc phần này".</p>`,
`<h2>Từ hôm nay</h2>
<p>📌 <b>Mỗi ngày có nhiệm vụ riêng</b>, không cần chờ chị giao: 3 ô <b>① Kiểm và ôn · ② Luyện chỗ hổng · ③ Từ vựng</b>, mỗi ô +${R("mis_p1")} sao. Em làm từng ô lúc nào cũng được.</p>
<p>🎁 Xong cả 3 ô: <b>mở rương +${R("chest")} sao</b>. Thứ 7, Chủ nhật nhẹ hơn: chỉ ô ① và ③.</p>
<p>🔥 <b>Chuỗi tuần:</b> có rương 3 ngày trong tuần +${R("streak3")} sao, đủ 5 ngày thêm +${R("streak5")} sao.</p>
<p>📝 <b>Bộ đề</b> lúc nào cũng làm được: bộ chị gợi ý +${R("exam_set_rec")} sao, bộ em tự chọn +${R("exam_set_free")} sao, tối đa ${cap} sao mỗi ngày. Chưa xong nhiệm vụ thì sao bộ đề là <b>sao chờ</b> (màu xám): xong nhiệm vụ trong ngày là được cộng, qua 12 giờ đêm thì mất.</p>
<p>💛 <b>Quên không bị trừ sao.</b> ✍️ Bài viết trên giấy: web nhắc em, không có sao trên web.</p>`];
 // trang 3 chỉ khi server đã đổi tỉ giá cho em (event rules:3, migration 185); giữ như bản 3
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
 tr.addEventListener("scroll",()=>{if(Date.now()<(V3.autoScroll||0))return;const i=Math.round(tr.scrollLeft/Math.max(1,tr.clientWidth));if(i!==V3.ri){V3.ri=i;v3RulesNav();}},{passive:true});
 if(SYNC.on)emit("view",{screen:"rules_v4",reopen:!!reopen});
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
 const v=+v4Set("rules_version",0)||0,d=document.getElementById("rulesScr");if(d)d.remove();
 if(S&&(S.rulesAck||0)<v){S.rulesAck=v;save();emit("rules_ack",{version:v});}
}
// hiện một lần khi rules_version (bản 4 = 4) > bản em đã bấm "Em hiểu rồi". Em mới (chưa làm câu nào, chưa có sao) thì ghi nhận luôn.
function v3RulesCheck(){
 const v=+v4Set("rules_version",0)||0;
 if(!v||!S||!S.onboarded||!SYNC.on||!SYNC.ready||(S.rulesAck||0)>=v||document.getElementById("rulesScr"))return;
 if(!(S.attempts||[]).length&&!(S.starLog||[]).length){S.rulesAck=v;save();return;}
 v3RulesShow(false);
}

/* ---- trang "Cách kiếm sao" (trong trang Quà), bảng sao bản 4 ---- */
function v3EarnPage(){
 const R=v4R;
 const row=(t,n,sub,id)=>n?`<div class="hist"${id?` id="${id}"`:""}><span class="w"><b>${t}</b>${sub?`<div class="mut small">${sub}</div>`:""}</span><span class="n">+${n} ⭐</span></div>`:"";
 const st=p=>misToday()?(partState(p)==="done"?"✓ Hôm nay em đã xong":"Hôm nay em chưa xong"):"";
 render(`<div class="top"><h1>⭐ Cách kiếm sao</h1><button class="link" onclick="giftsPage()">Về trang Quà</button></div>
 <div class="pagegrid v3-earn"><div>
 <div class="card"><div class="card-h">Nhiệm vụ hôm nay (mỗi ngày)</div>
  ${row("Ô ① Kiểm và ôn",R("mis_p1"),st(1),"earnP1")}
  ${row("Ô ② Luyện chỗ hổng",R("mis_p2"),(st(2)?st(2)+". ":"")+"Thứ 7, Chủ nhật không có ô này.","earnP2")}
  ${row("Ô ③ Từ vựng",R("mis_p3"),st(3),"earnP3")}
  ${row("Mở rương: xong cả các ô của ngày",R("chest"),"","earnChest")}
 </div>
 <div class="card"><div class="card-h">Mỗi tuần (thứ 2 đến Chủ nhật)</div>
  ${row("Có rương 3 ngày",R("streak3"),"")}
  ${row("Có rương 5 ngày",R("streak5"),"Cộng thêm, sau phần 3 ngày.")}
 </div>
 <div class="card"><div class="card-h">Bộ đề theo dạng</div>
  ${row("Bộ đề chị gợi ý",R("exam_set_rec"),"Chỉ tính câu em chưa làm bao giờ, làm kỹ.")}
  ${row("Bộ đề em tự chọn",R("exam_set_free"),"Chỉ tính câu em chưa làm bao giờ, làm kỹ.")}
  <div class="v3-cap" id="capLine">${v3CapText()}</div>
  <div class="mut small">Chưa xong nhiệm vụ hôm nay thì sao bộ đề là sao chờ (màu xám): xong nhiệm vụ trong ngày là được cộng, qua 12 giờ đêm thì mất.</div>
 </div>
 <div class="card"><div class="card-h">Một lần</div>
  ${row("Bài dò kiến thức",R("diag"),"")}
  ${S&&S.clc?row("Bộ nâng cao (lớp CLC)",R("clc"),""):""}
 </div>
 <div class="card"><div class="card-h">Trên lớp</div>
  ${row("Phiếu cuối buổi",R("paper_exit"),"Đúng từ 2/3 số câu.")}
  ${row("Một phần lên mức 2",R("paper_level2"),"Làm đúng trên giấy, không cần lý thuyết.")}
  ${row("Một phần lên mức 3",R("paper_level3"),"Tuần sau vẫn đúng.")}
  ${row("Làm đủ đề thi thử",R("paper_mock"),"")}
 </div>
 <div class="card v3-notes"><div>Quên không bị trừ sao.</div><div>Bài viết trên giấy: web nhắc em, không có sao trên web.</div></div>
 <button class="link" onclick="v3RulesShow(true)">Xem lại thông báo luật mới</button></div></div>`);
 v3Style();
 if(SYNC.on)emit("view",{screen:"earn_v4"});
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
 if(SYNC.on)document.querySelectorAll(".sheet .in > .mut.small").forEach(x=>{if(/Luyện thêm|Luyện tập được tối đa/.test(x.textContent))x.textContent=`Bộ đề tối đa ${v3Cap().cap} sao mỗi ngày; chưa xong nhiệm vụ hôm nay thì là sao chờ. Luyện thêm không có sao.`;});
 return r;
});
// "Cách kiếm sao nhanh nhất" (chi tiết quà): ô tiếp theo của nhiệm vụ, rương, bộ đề
hook("earnWays",function(o,a){
 const w=o.apply(this,a).filter(x=>x.go==="goDiag()"||x.go==="clcStart()");
 if(!SYNC.on||!S||!mainDone())return w;
 const open=misToday()&&!allDone(),nx=open?misNext():null;
 if(nx&&v4R("mis_p"+nx))w.push({t:`Làm ô ${CIRC[nx]} ${PART_NAME[nx]} của nhiệm vụ hôm nay`,n:v4R("mis_p"+nx),go:`misGo(${nx})`,sub:"Mỗi ô một lần mỗi ngày."});
 if(open&&v4R("chest"))w.push({t:"Xong cả nhiệm vụ hôm nay: mở rương",n:v4R("chest"),go:"misStart()",sub:"Mỗi ngày một rương."});
 const rec=v4R("exam_set_rec"),free=v4R("exam_set_free"),pend=open?"Chưa xong nhiệm vụ thì là sao chờ. ":"";
 if(rec)w.push({t:"Làm bộ đề chị gợi ý",n:rec,go:"v3RecStart()",sub:pend+"Chỉ tính câu em chưa làm bao giờ."});
 if(free)w.push({t:"Làm bộ đề em tự chọn",n:free,go:"examMenu()",sub:pend+"Chỉ tính câu em chưa làm bao giờ."});
 return w;
});
// màn chào (app.js onboarding bước 2): cách kiếm sao bản 4; giá quà đọc từ danh sách quà thật (không còn "sticker 3 sao…")
hook("onboarding",function(o,a){
 const r=o.apply(this,a);
 if(a[0]===1&&SYNC.on){const ol=document.querySelector("#app .steps3");
  if(ol){const g=allGifts().filter(x=>x.stars!=null).sort((x,y)=>x.stars-y.stars).slice(0,3);
   ol.innerHTML=`<li><b>Dò kiến thức</b><div class="mut small">Khoảng 20 phút. Làm xong: +${v4R("diag")} sao, đúng hay sai cũng được.</div></li>
<li><b>Nhiệm vụ hôm nay</b><div class="mut small">Mỗi ngày 3 ô: ① Kiểm và ôn, ② Luyện chỗ hổng, ③ Từ vựng. Mỗi ô +${v4R("mis_p1")} sao, xong cả 3 ô mở rương +${v4R("chest")} sao.</div></li>
<li><b>Bộ đề theo dạng</b><div class="mut small">Bộ chị gợi ý +${v4R("exam_set_rec")} sao, bộ em tự chọn +${v4R("exam_set_free")} sao. Chỉ tính câu em chưa làm bao giờ.</div></li>
<li><b>Đổi quà</b><div class="mut small">${g.length?g.map(x=>`${esc(x.name)} ${x.stars} sao`).join(", ")+"…":"Quà của chị và quà em tự thêm."}</div></li>`;}}
 return r;
});

/* ---- bộ đề: luôn làm được; menu dạng đề ---- */
function v3RecStart(){
 const r=V3.rec,sk=r&&r.day===vnDay()&&(r.skills||[]).find(k=>SKILLS[k]&&pickCount(k,"set")>=NOREP.setMin);
 if(sk)return startSet(sk);return examMenu();
}
hook("examMenu",function(o,a){
 const r=o.apply(this,a);if(!SYNC.on||!S)return r;
 const rec=v4R("exam_set_rec"),free=v4R("exam_set_free"),pct=Math.round(100*+((v4Set("set_rules_v3",{})||{}).counted_min||.7));
 const intro=document.querySelector("#app > .mut");
 if(intro)intro.innerHTML=`Bộ đề chị gợi ý: <b>+${rec} ⭐</b>. Bộ em tự chọn: <b>+${free} ⭐</b>. Chỉ tính câu em chưa làm bao giờ và làm kỹ (không vội): từ ${pct}% số câu của bộ trở lên mới có sao. Sao không tính theo số câu đúng.
 <br>${!allDone()?"<b>Em chưa xong nhiệm vụ hôm nay:</b> sao bộ đề là sao chờ, xong nhiệm vụ trong hôm nay mới được cộng. ":""}${esc(v3CapText())}.`;
 document.querySelectorAll("#app button.sk").forEach(b=>{const m=(b.getAttribute("onclick")||"").match(/startSet\('([A-Z0-9_]+)'\)/);const rw=b.querySelector(".rw");
  if(m&&rw)rw.textContent=v3IsRec(m[1])?`+${rec} ⭐ (gợi ý)`:`+${free} ⭐`;});
 const fp=[...document.querySelectorAll("#app button.pri.big")].find(b=>/Để máy chọn dạng/.test(b.textContent));
 if(fp)fp.insertAdjacentHTML("afterend",`<div class="mut small" id="autoNote">Máy chọn dạng nặng điểm mà em hay sai ở câu mới. Phần này không có sao.</div>`);
 return r;
});
// "Để máy chọn dạng": trọng số dạng × tỉ lệ sai ở 20 câu mới gần nhất của dạng (chưa làm = 0,5). Bỏ "thạo" dạng đề.
function v4ErrRate(sk){
 const seen=new Set(),fresh=[];
 (S.attempts||[]).forEach(a=>{if(!seen.has(a.id)&&a.s===sk&&a.mode!=="diag"&&!a.sb)fresh.push(a);seen.add(a.id);});
 const r=fresh.slice(-20);return r.length?r.filter(a=>!a.first).length/r.length:.5;
}
function v4ExamW(sk){const w=v4Set("exam_weights",null);return w&&w[sk]!=null?+w[sk]:(SKILLS[sk].w||1);}
hook("pickSkill",function(o,a){
 if(a[0]!=="exam"||MIS.next||SETST||!SYNC.on)return o.apply(this,a);
 NOREP.note=null;NOREP.dry=[];
 if(force){const f=force;force=null;if(SKILLS[f]&&canPick(f,"prac"))return{sk:f,mode:"prac"};NOREP.note=f;}
 let best=null,bp=-1;
 for(const sk of EXAM_SK){
  if(!SKILLS[sk]||(S.cool[sk]&&S.cool[sk]>sessionCount))continue;
  if(!canPick(sk,"prac")){NOREP.dry.push(sk);continue;}
  const p=v4ExamW(sk)*v4ErrRate(sk)+Math.random()*.02;if(p>bp){bp=p;best=sk;}
 }
 return best?{sk:best,mode:"prac"}:null;
});

/* ---- thông báo sao theo kết quả server (sync.js flush gọi) ---- */
function claimResult(r,c){
 if(!r||!SYNC.srv)return;
 const kind=r.kind||c.kind,d=+r.delta||0,req=+r.requested||0,mis=/^mis_p[123]$/.test(c.kind);
 const pending=!r.duplicate&&c.kind==="exam_set"&&(r.pending===true||r.why==="pending"||(d===0&&req>0&&/chờ/.test(r.reason||"")));
 if(!r.duplicate&&d>0&&["exam_set_rec","exam_set_free"].includes(kind)){
  const tc=SYNC.srv.today_cap||(SYNC.srv.today_cap={used:0,cap:v3Cap().cap});tc.used=(+tc.used||0)+d;lsSet(SRVKEY,SYNC.srv);}
 if(pending){const md=misToday();if(md){md.pending=(md.pending||[]).concat([{reason_key:c.key,requested:req,kind,day:vnDay()}]);if(S)lsSet(MISKEY,{code:S.code,data:md,at:MIS.dataAt});}}
 const cl=document.getElementById("capLine");if(cl)cl.textContent=v3CapText();
 if(mis)misClaimResult(r,c);
 if(r.duplicate)return;
 const cap=v3Cap().cap,capMsg=`Hôm nay em đủ ${cap} sao bộ đề rồi. Làm tiếp vẫn được, mai lại có sao nhé.`;
 if(c.kind==="exam_set"){
  if(pending){v4Toast(kind,0,r.reason,`<span class="pend-star">+${req} ⭐ (chờ: xong nhiệm vụ hôm nay để nhận)</span>`);const ps=document.getElementById("pendStar");if(ps)ps.textContent=`+${req} ⭐ (chờ: xong nhiệm vụ hôm nay để nhận)`;}
  else if(r.why==="few_new")v4Toast(kind,0,r.reason,"Bộ này nhiều câu em làm rồi nên chưa có sao. Thử bộ gợi ý nhé.");
  else if(d>0)v4Toast(kind,d,r.reason,`+${d} ⭐ ${esc(r.reason||c.why)}`);
  else if(r.why==="cap")v4Toast(kind,0,r.reason,capMsg);
 }else if(mis){
  const p=+c.kind.slice(-1);if(d>0)v4Toast(c.kind,d,"Xong ô "+p,`+${d} ⭐ Xong ô ${CIRC[p]} ${PART_NAME[p]}`);
 }
 if(+r.chest>0)setTimeout(()=>{chestFx(+r.chest);emit("star_toast",{kind:"chest",delta:+r.chest,reason:"Rương hôm nay"});},RM?0:900);
 if(+r.converted>0)setTimeout(()=>v4Toast("pending_converted",+r.converted,"Sao chờ",`+${+r.converted} ⭐ Sao chờ hôm nay đã được cộng!`),2200);
 if(+r.streak>0)setTimeout(()=>v4Toast("streak",+r.streak,"Chuỗi tuần",`+${+r.streak} ⭐ Chuỗi tuần: em mở rương nhiều ngày trong tuần này!`),3400);
 if(mis){V3.at=0;v3Load();}
}
function claimFail(c,e){
 if(/^mis_p[123]$/.test(c.kind)&&S)misClaimFail(c,e);
}

/* ---- sổ sao: sao chờ của ngày trước là "đã mất" ---- */
hook("ledger",function(o,a){
 const L=o.apply(this,a);
 if(SYNC.on&&L&&L.ev){const t=vnDay();L.ev.forEach(e=>{if(e.n===0&&/\(chờ:/.test(e.why||"")&&vnDay(e.t)<t)e.why=String(e.why).replace(/\(chờ:[^)]*\)/,"(sao chờ đã mất: hôm đó em chưa xong nhiệm vụ)");});}
 return L;
});

/* ---- luật server vào giao diện cũ; tỉ giá; tắt ôn riêng ---- */
hook("applySrv",function(o,a){
 const r=o.apply(this,a),v=SYNC.srv;
 if(v&&v.settings&&+v.settings.star_vnd>0)STAR_VND=+v.settings.star_vnd;
 if(v&&v.rules){
  // chữ cũ đọc STAR_RULES: thạo / ôn / bộ đề kiểu cũ không còn sao, quên không trừ, nhiệm vụ kiểu cũ (theo bài giao) không còn
  STAR_RULES.kpMastered=0;STAR_RULES.review=0;STAR_RULES.lapse=0;STAR_RULES.examSet=0;STAR_RULES.examSetBonus=0;STAR_RULES.mission=0;
 }
 return r;
});
hook("canPick",function(o,a){if(a[1]==="review"&&SYNC.on)return false;return o.apply(this,a);});   // ôn chỉ trong ô ①
hook("home",function(o,a){
 const r=o.apply(this,a);
 try{if(SYNC.on&&S&&document.getElementById("homeMain")){v3Cache();v4HomeTidy();v3HomeCards();v3RulesCheck();if(SYNC.ready&&now()-V3.at>60000)v3Load();}}catch(e){console.warn("v4",e);}
 return r;
});
