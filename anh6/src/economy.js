/* ============ KINH TẾ SAO · phần web (bản 3, 14/12; bản 4: sao chờ thay cho "chưa xong nhiệm vụ thì 0 sao") ============
   Server quyết định số sao (anh_claim_stars, reward_rules). File này: đặt khoá đúng vòng cho thạo/ôn, ước lượng sao bộ đề để
   giải thích ngay khi xong bộ, và chữ trên menu dạng đề. Bản 3 bỏ: thưởng đúng ≥ 80%, bậc theo điểm, phạt làm vội, trần riêng
   cho Từ vựng mỗi ngày (mirror SET_RULES của 180), thẻ "ôn lại" riêng, thẻ mục tiêu 300★. Ôn nằm trong câu kiểm (mission.js),
   mục tiêu tuần/lớp + gợi ý + thông báo sao ở v3.js. */
const ECON={reviewOnly:false,lastSet:null,lastEval:null};
function econSet(k,d){const s=SYNC.srv&&SYNC.srv.settings;return s&&s[k]!=null?s[k]:d;}
function econToast(html,ms){toast(html,ms||5000);const t=[...document.querySelectorAll(".toast")].pop();if(t)t.classList.add("toast-wrap");}
function econStyle(){
 if(document.getElementById("econCss"))return;
 const s=document.createElement("style");s.id="econCss";
 s.textContent=`.econ-fresh{font-size:12px;color:var(--mut);margin-top:2px}
.toast.toast-wrap{white-space:normal;width:max-content;max-width:min(92vw,440px);border-radius:16px;font-weight:600;line-height:1.4}`;
 document.head.appendChild(s);
}

/* ---- vòng học: mỗi lần ôn lại sai là bắt đầu vòng mới (server anh__cycle đếm cùng cách: mode 'review', hoặc
   'web_check' + review true — câu ôn trong phần câu kiểm của nhiệm vụ, bản 3) ---- */
function econCycle(sk){return 1+(S.attempts||[]).filter(a=>a.s===sk&&(a.mode==="review"||(a.mode==="web_check"&&a.review))&&!a.first).length;}
function econKey(key){const p=key.split(":");if(p[0]!=="mas"&&p[0]!=="rev")return key;const c=econCycle(p[1]);return c>1?key+":"+c:key;}
// đúng các mục mà pickSkill sẽ hỏi ôn: dạng đề (phạm vi exam) + mục kiến thức chưa "vững" (phạm vi kp)
function reviewable(){return EXAM_SK.concat(activeKPs().filter(k=>kpStatus(k)!=="VUNG"&&!EXAM_SK.includes(k)));}
function dueList(t){t=t||now();return reviewable().filter(k=>{const m=S.mastery&&S.mastery[k];return m&&m.mastered&&m.stage<3&&m.due<=t&&canPick(k,"review");});}
function skName(k){return SKILLS[k]?SKILLS[k].n:k;}
function dayLabel(t){const a=new Date(t),b=new Date();const d0=new Date(b.getFullYear(),b.getMonth(),b.getDate()).getTime(),d=Math.floor((new Date(a.getFullYear(),a.getMonth(),a.getDate()).getTime()-d0)/DAY);
 return d<=0?"Hôm nay, sau "+a.toLocaleTimeString("vi-VN",{hour:"2-digit",minute:"2-digit"}):d===1?"Ngày mai":a.toLocaleDateString("vi-VN",{day:"2-digit",month:"2-digit"});}

/* ---- bộ đề (bản 3 §2.3): ước lượng giống server (anh__set_eval3 + anh__claim) để giải thích ngay; server mới là số thật ---- */
function rushLimit(sk){const r=econSet("rush_ms",{})||{};return+(r[sk]!=null?r[sk]:r.default!=null?r.default:3000);}
function freshDays(){return+econSet("set_fresh_days",3);}   // chọn câu không lặp (engine), không còn dùng cho sao
function econRule(k){const r=SYNC.srv&&SYNC.srv.rules;return r&&typeof r[k]==="number"?r[k]:0;}
function setIsRec(sk){return typeof v3IsRec==="function"&&v3IsRec(sk);}
function setEval(s){
 const lim=rushLimit(s.sk),all=S.attempts||[];
 const inSet=all.filter(a=>a.s===s.sk&&a.scope==="exam"&&a.mode!=="diag"&&a.mode!=="review"&&a.ts>=s.t0).slice(-s.n);
 const seen=new Set();let fresh=0,rushed=0,q=0,first=0;
 // câu tính được: chưa từng gặp ở bất kỳ chế độ nào trước khi bộ bắt đầu, và không làm vội
 inSet.forEach(a=>{const f=!seen.has(a.id)&&!all.some(b=>b.id===a.id&&b.ts<s.t0);seen.add(a.id);
  const r=a.ms!=null&&a.ms<lim;if(f)fresh++;if(r)rushed++;if(f&&!r)q++;if(a.first)first++;});
 const n=inSet.length,min=+((econSet("set_rules_v3",{})||{}).counted_min||.7);
 const rec=setIsRec(s.sk);
 // bản 4 §1.6: bộ đề luôn làm được; chưa xong nhiệm vụ hôm nay (chưa có rương) thì sao là "sao chờ" (server ghi delta 0, pending)
 const pend=typeof allDone==="function"&&!allDone();
 let why=null,stars=0;
 if(!n||q<Math.ceil(min*n))why="few_new";
 else{stars=econRule(rec?"exam_set_rec":"exam_set_free");const c=typeof v3Cap==="function"?v3Cap():null;
  if(c){const room=Math.max(0,c.cap-c.used);if(room<stars){stars=room;why="cap";}}
  if(stars>0&&pend)why="pending";}
 return{n,fresh,rushed,q,first,stars,why,rec,min,lim,pend,
  why_text:"Xong bộ "+skName(s.sk)+" ("+(rec?"bộ chị gợi ý":"bộ em tự chọn")+", "+q+"/"+n+" câu mới)"};
}
function vnDay(t){return new Date((t||now())+7*3600e3).toISOString().slice(0,10);}
// số bộ cùng dạng em đã làm xong trong ngày (giờ VN), trước bộ bắt đầu lúc t0
function setsToday(sk,t0){const d=vnDay(t0);return(S.sets||[]).filter(x=>x.sk===sk&&x.ts<t0&&vnDay(x.ts)===d).length;}
// sao của một bộ theo luật bản 3: không theo điểm đúng; bộ gợi ý / bộ tự chọn (Từ vựng mỗi ngày thường là bộ tự chọn)
function setStarsNext(sk){return"+"+econRule(setIsRec(sk)?"exam_set_rec":"exam_set_free");}
function freshAvail(sk){const days=freshDays(),t=now(),pool=skPool(sk);
 const last={};const h=itemHist(sk);for(const id in h)last[id]=h[id].last;
 const n=pool.filter(i=>!last[i.id]||last[i.id]<t-days*DAY).length;
 const back=pool.filter(i=>last[i.id]&&last[i.id]>=t-days*DAY).map(i=>last[i.id]+days*DAY).sort((a,b)=>a-b)[0]||null;
 return{n,back,size:pool.length};}
function setExplain(s,ev){
 let h=`Em đúng ngay <b>${ev.first}/${ev.n}</b> câu.`;
 if(ev.why==="pending")h+=` <span class="pend-star" id="pendStar">+${ev.stars} ⭐ (chờ: xong nhiệm vụ hôm nay để nhận)</span>`;
 else if(ev.why==="few_new")h+=` Bộ này nhiều câu em làm rồi nên chưa có sao. Thử bộ gợi ý nhé.`;
 else if(ev.why==="cap")h+=` Hôm nay em đủ ${typeof v3Cap==="function"?v3Cap().cap:STAR_RULES.dailyCap} sao luyện đề rồi. Làm tiếp vẫn được, mai lại có sao nhé.`;
 else h+=` ${ev.rec?"Bộ chị gợi ý":"Bộ em tự chọn"}: <b>+${ev.stars} ⭐</b>.`;
 if(ev.rushed)h+=`<br><span class="small">${ev.rushed} câu em làm dưới ${Math.round(ev.lim/1000)} giây: câu làm vội không tính là câu mới làm kỹ.</span>`;
 return h;
}

/* ---- móc ---- */
hook("giveStars",function(o,a){
 let [n,why,key]=a;
 if(!SYNC.on||!key)return o.apply(this,a);
 if(/^(mas|rev):/.test(key)){key=econKey(key);if(key.startsWith("rev:"))why=why.replace(/^Ôn lại đúng hạn: /,"Ôn đúng hạn: ");}
 else if(key.startsWith("set:")&&ECON.lastSet){
  const last=(S.sets||[])[S.sets.length-1];if(last&&"set:"+last.ts===key)last.t0=ECON.lastSet.t0;  // để server tìm câu trả lời của bộ (set_cid)
  const ev=setEval(ECON.lastSet);ECON.lastEval=ev;n=ev.stars;why=ev.why_text;
 }
 return o.call(this,n,why,key);
});
hook("finishSet",function(o,a){
 ECON.lastSet=SETST?Object.assign({},SETST):null;ECON.lastEval=null;
 const r=o.apply(this,a);
 const s=ECON.lastSet,ev=ECON.lastEval;ECON.lastSet=null;
 if(SYNC.on&&s&&ev){const p=document.querySelector("#app .onb p");if(p)p.innerHTML=setExplain(s,ev);
 const e=document.querySelector("#app .onb .emo");if(e)e.textContent=ev.stars>0?"🌟":"⭐";}
 return r;
});
// không còn màn "ôn lại" riêng — câu ôn nằm trong ô ① của nhiệm vụ. Hàm giữ tên để lời gọi cũ không lỗi.
function startReview(){if(typeof misToday==="function"&&misToday())return misStart();home();}
hook("examMenu",function(o,a){
 const r=o.apply(this,a);
 if(SYNC.on&&S)document.querySelectorAll('#app button.sk').forEach(b=>{
  const m=(b.getAttribute("onclick")||"").match(/startSet\('([A-Z0-9_]+)'\)/);if(!m)return;
  const f=freshAvail(m[1]),d=document.createElement("div");d.className="econ-fresh";
  const bk=f.n<NOREP.setMin?setBack(m[1]):null;   // dưới 5 câu mới thì bộ không mở (không lặp câu) → báo ngày có lại
  d.textContent=f.n<NOREP.setMin?(bk?`Hết câu mới · có lại: ${dayLabel(bk)}`:"Hết câu mới"):f.n>=Math.min(SET_N,f.size)*.7?`Còn ${f.n} câu mới`:f.back?`Còn ${f.n} câu mới · thêm câu từ: ${dayLabel(f.back)}`:`Còn ${f.n} câu mới`;
  b.appendChild(d);});
 econStyle();
 return r;
});
// số sao hiện trên giao diện theo đúng luật server đang dùng (chị đổi reward_rules / daily_cap thì chữ tự đổi theo)
hook("applySrv",function(o,a){
 const r=o.apply(this,a),v=SYNC.srv;
 if(v&&v.rules){const R=v.rules,m={diag:"diag",clc:"clc",kp_mastered:"kpMastered",exam_set:"examSet",exam_set_bonus:"examSetBonus",review:"review"};
  Object.keys(m).forEach(k=>{if(typeof R[k]==="number")STAR_RULES[m[k]]=R[k];});if(typeof R.lapse==="number")STAR_RULES.lapse=-R.lapse;}
 if(v&&v.settings&&v.settings.daily_cap!=null)STAR_RULES.dailyCap=+v.settings.daily_cap;
 return r;
});

