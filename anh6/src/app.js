const GLOSS={
 P1:[["important","quan trọng"],["holiday","ngày lễ"],["decorate","trang trí"],["peach blossoms","hoa đào"],["kumquat trees","cây quất"],["special food","món ăn đặc biệt (ngày Tết)"],["New Year's Eve","đêm giao thừa"],["fireworks","pháo hoa"],["wish","chúc"],["healthy","khoẻ mạnh"],["lucky money","tiền lì xì"],["red envelopes","bao lì xì màu đỏ"],["sweep the floor","quét nhà"],["break things","làm vỡ đồ"],["bad luck","điều xui xẻo"],["gatherings","những lần sum họp"]],
 P2:[["national park","vườn quốc gia"],["famous for","nổi tiếng về"],["caves","hang động"],["forests","những khu rừng"],["the largest","lớn nhất"],["its own","của riêng nó"],["tourists","khách du lịch"],["explore","khám phá"],["on foot","đi bộ"],["boat trip","chuyến đi bằng thuyền"],["visitors","du khách"],["follow the guide","đi theo hướng dẫn viên"],["leave rubbish","vứt rác lại"],["walking shoes","giày để đi bộ"],["waterproof coat","áo khoác chống nước"]],
 P3:[["favourite","yêu thích nhất"],["get up late","dậy muộn"],["breakfast","bữa sáng"],["badminton","cầu lông"],["together","cùng nhau"],["relaxed","thư giãn"]],
 N1:[["clean-up day","ngày dọn vệ sinh"],["neighbourhood","khu phố"],["gloves","găng tay"],["rubbish bag","túi đựng rác"],["mustn't","không được (cấm)"],["prizes","giải thưởng"],["the cleanest","sạch nhất"]],
 N2:[["centre","trung tâm"],["convenient","thuận tiện"],["supermarket","siêu thị"],["hospital","bệnh viện"],["however","tuy nhiên"],["crowded","đông đúc"],["countryside","vùng nông thôn"],["polluted","bị ô nhiễm"]]
};
function allGifts(){return GIFTS.concat((S&&S.myGifts)||[]);}
function ensure(d){d=d||S;if(!d)return d;d.myGifts=d.myGifts||[];d.notes=d.notes||{};d.words=d.words||[];d.sets=d.sets||[];d.redeem=d.redeem||[];d.starLog=d.starLog||[];return d;}
function dayKey(t){const x=new Date(t);return x.getFullYear()+"-"+(x.getMonth()+1)+"-"+x.getDate();}
/* Sổ sao: diag/CLC suy ra từ bài dò; luyện tập ghi vào starLog (có trần mỗi ngày) */
function ledger(d){
 d=ensure(d);const ev=[];
 if(d.kd&&KP_ORDER.every(k=>d.kd.res[k]))ev.push({t:d.kd.mainAt||d.kd.ended||d.created,n:STAR_RULES.diag,why:"Làm xong bài dò kiến thức",cap:false});
 if(d.kd&&d.clc&&KP_CLC.every(k=>d.kd.res[k]))ev.push({t:d.kd.clcAt||d.kd.ended||d.created,n:STAR_RULES.clc,why:"Làm xong bộ nâng cao CLC",cap:false});
 const byDay={};
 d.starLog.slice().sort((a,b)=>a.t-b.t).forEach(e=>{const k=dayKey(e.t);byDay[k]=byDay[k]||0;const room=Math.max(0,STAR_RULES.dailyCap-byDay[k]);const n=Math.min(room,e.n);byDay[k]+=n;ev.push({t:e.t,n,why:e.why+(n<e.n?" (đủ trần "+STAR_RULES.dailyCap+" sao/ngày)":""),cap:true});});
 const earned=ev.reduce((x,e)=>x+e.n,0);
 const spent=d.redeem.filter(r=>r.status!=="huy").reduce((x,r)=>x+r.stars,0);
 const start=STARS_START[d.code]||0;
 return{ev:ev.sort((a,b)=>b.t-a.t),earned,spent,start,total:start+earned-spent};
}
function stars(){return ledger(S).total;}
function giveStars(n,why,key){
 ensure();if(key&&S.starLog.some(e=>e.key===key))return;
 const before=stars();S.starLog.push({t:now(),n,why,key:key||null});save();
 const got=stars()-before;if(got>0)starToast(got,why);else toast("Hôm nay em đã đủ "+STAR_RULES.dailyCap+" sao luyện tập. Mai làm tiếp nhé!");
}
/* T-027 (14/12): số sao theo luật server (reward_rules qua anh_boot). Việc nào 0 sao thì không hứa sao trên giao diện. */
function starsOn(){return[...arguments].some(k=>+STAR_RULES[k]>0);}
function starsFor(price){return Math.ceil(price/STAR_VND);}
const fmtVND=n=>n.toLocaleString("vi-VN")+"đ";
const fmt1=x=>x.toFixed(1).replace(".",",");

/* ---- Điểm dự đoán (ước tính) ---- */
const PRON_KP=["PRS","PODD","STR"];
const SSCORE={VUNG:.95,AU:.8,CHUA:.6,HONG:.35};
function predict(d,ov){
 d=d||S;ov=ov||{};if(!d||!d.kd)return null;
 const st=kp=>ov[kp]!=null?ov[kp]:(d.kd.res[kp]&&d.kd.res[kp].status?SSCORE[d.kd.res[kp].status]:(d.kd.res[kp]?SSCORE[classify(d.kd.res[kp].probes,kp)]:null));
 const avg=list=>{const v=list.map(st).filter(x=>x!=null);return v.length?v.reduce((a,b)=>a+b,0)/v.length:null;};
 const gram=avg(KP_ORDER.filter(k=>!PRON_KP.includes(k)));const pron=avg(PRON_KP);
 if(gram==null)return null;
 const ex=(sk,def)=>{if(ov[sk]!=null)return ov[sk];const at=d.attempts.filter(a=>a.s===sk);return at.length>=3?(at.filter(a=>a.first).length+1)/(at.length+2):def;};
 const exAvg=(list,def)=>list.reduce((a,s)=>a+ex(s,def),0)/list.length;
 const p=1.0*(pron!=null?pron:.7)
  +2.5*gram+1.0*ex("VOC",.7)
  +1.0*exAvg(["COMM","SIGN"],.75)
  +2.5*exAvg(["R_CLOZE","R_COMP"],.7)
  +0.5*ex("ERR",gram*.9)
  +1.5*exAvg(["W_CUE","W_ORDER","W_RW"],gram*.85);
 return Math.min(10,Math.round(p*10)/10);
}
function plan9(){
 if(!S.kd||!KP_ORDER.every(k=>S.kd.res[k]))return{need:true,acts:[{t:"Làm bài dò kiến thức",sub:"Khoảng 20 phút, tự làm, không mở vở",stars:STAR_RULES.diag,go:"goDiag()"}]};
 const base=predict(S);const acts=[];
 KP_ORDER.forEach(kp=>{const s=kpStatus(kp);if(!s||s==="VUNG"||mas(kp).mastered)return;const o={};o[kp]=.95;acts.push({t:"Thạo mục: "+KPS[kp].n,sub:STATUS[s].t,gain:predict(S,o)-base,stars:STAR_RULES.kpMastered,go:`practiceSkill('${kp}')`});});
 [["R_COMP","Đọc hiểu"],["R_CLOZE","Đọc điền từ"],["VOC","Từ vựng theo unit"],["COMM","Giao tiếp"],["W_CUE","Viết câu từ gợi ý"],["W_RW","Viết lại câu"],["SIGN","Biển báo"],["ERR","Tìm lỗi sai"]].forEach(([sk,n])=>{const o={};o[sk]=.9;const g=predict(S,o)-base;if(g>.05)acts.push({t:"Làm 1 bộ "+SET_N+" câu: "+n,sub:"Luyện dạng đề",gain:g,stars:"1–3",go:`startSet('${sk}')`});});
 acts.sort((a,b)=>b.gain-a.gain);
 const pick=[];let sum=base;for(const a of acts){if(pick.length>=4)break;if(sum>=9&&pick.length>=2)break;pick.push(a);sum+=a.gain;}
 return{need:false,base,acts:pick,reach:Math.min(10,Math.round(sum*10)/10)};
}

/* ---- Sổ kiến thức em hay sai ---- */
function saveNote(sk,ex,fromEl){
 ensure();const n=S.notes[sk]||(S.notes[sk]={count:0,first:now()});n.count++;n.last=now();if(ex)n.ex=ex;save();
 flyNote(fromEl,SKILLS[sk]?SKILLS[sk].n:sk);
}
/* ---- Hiệu ứng ---- */
const RM=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
function toast(html,ms){const t=document.createElement("div");t.className="toast";t.innerHTML=html;document.body.appendChild(t);if(!RM&&t.animate)t.animate([{opacity:0,transform:"translate(-50%,12px)"},{opacity:1,transform:"translate(-50%,0)"}],{duration:220,easing:"ease-out"});setTimeout(()=>t.remove(),ms||2600);}
function starToast(n,why){toast(`<span class="s">★ +${n} sao</span> · ${esc(why)}`,3000);}
function flyNote(fromEl,name){
 const r=(fromEl&&fromEl.getBoundingClientRect)?fromEl.getBoundingClientRect():{left:innerWidth/2-90,top:innerHeight/2};
 const el=document.createElement("div");el.className="flynote";el.textContent="📒 Đã lưu vào Sổ kiến thức: "+name;
 el.style.left=Math.max(8,Math.min(r.left,innerWidth-260))+"px";el.style.top=r.top+"px";el.style.maxWidth="250px";document.body.appendChild(el);
 if(RM||!el.animate){setTimeout(()=>el.remove(),1800);return;}
 const dk=$("#dock"),tr=dk?dk.getBoundingClientRect():{left:innerWidth-60,top:10};
 const dx=tr.left-parseFloat(el.style.left),dy=tr.top-r.top;
 el.animate([{transform:"translate(0,0) scale(1)",opacity:1},{transform:"translate(0,-14px) scale(1.04)",opacity:1,offset:.25},{transform:`translate(${dx}px,${dy}px) scale(.2)`,opacity:.2}],{duration:1300,easing:"cubic-bezier(.5,0,.2,1)",delay:350}).onfinish=()=>el.remove();
}
function sheet(html){const s=document.createElement("div");s.className="sheet";s.innerHTML=`<div class="in" role="dialog" aria-modal="true">${html}<button class="big" onclick="this.closest('.sheet').remove()">Đóng</button></div>`;s.onclick=e=>{if(e.target===s)s.remove();};document.body.appendChild(s);return s;}
function dock(){const d=$("#dock");const v=S?stars():0;if(d)d.innerHTML=`<span class="s">★</span> ${v} · 📒 ${S?Object.keys(ensure().notes).length:0}`;}

/* ---- Tra nghĩa từ trong bài đọc ---- */
function glossBox(pas){
 if(!GLOSS[pas])return"";
 return`<div><button class="link small" onclick="toggleGloss('${pas}')">Em không biết nghĩa 1 từ</button><div id="gl" style="display:none"><div class="mut small">Chạm vào từ em chưa biết. Từ đó sẽ được lưu vào Sổ từ mới.</div><div class="words">${GLOSS[pas].map((w,i)=>`<button class="wchip" onclick="lookWord('${pas}',${i},this)">${esc(w[0])}</button>`).join("")}</div><div id="glm"></div></div></div>`;
}
function toggleGloss(){const g=$("#gl");if(g)g.style.display=g.style.display==="none"?"block":"none";}
function lookWord(pas,i,btn){
 ensure();const [w,m]=GLOSS[pas][i];btn.classList.add("on");
 $("#glm").innerHTML=`<div class="gloss"><b>${esc(w)}</b>: ${esc(m)} <span class="mut small">(nghĩa trong bài này)</span></div>`;
 if(!S.words.some(x=>x.w===w&&x.pas===pas))S.words.push({w,m,pas,ts:now(),item:PR&&PR.it?PR.it.id:null});else S.words.find(x=>x.w===w&&x.pas===pas).again=(S.words.find(x=>x.w===w&&x.pas===pas).again||0)+1;
 save();dock();
}

/* ============ Màn hình ============ */
let cur=null;
document.addEventListener("visibilitychange",()=>{if(document.hidden&&cur)cur.tabs++;});
/* data-view trên <body> để CSS chọn bố cục: quiz (làm bài, tập trung), home (2 cột), onb (thẻ giữa màn), page */
function viewOf(h){return/id="chk"/.test(h)?"quiz":/id="homeMain"/.test(h)?"home":/class="login/.test(h)?"login":/class="onb/.test(h)?"onb":"page";}
function render(h){document.body.dataset.view=viewOf(h);$("#app").innerHTML=h;window.scrollTo(0,0);}
/* Phím tắt khi làm bài: 1–4 hoặc A–D chọn đáp án, Enter để nộp / sang câu tiếp */
document.addEventListener("keydown",e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||document.querySelector(".sheet"))return;
 const t=e.target,tag=t&&t.tagName;
 if(tag==="TEXTAREA"||tag==="SELECT"||(tag==="INPUT"&&!/^(radio|checkbox)$/.test(t.type)))return;
 const opts=[...document.querySelectorAll("#app .opt")],k=String(e.key||"").toUpperCase();
 const i=k.length===1?Math.max("1234".indexOf(k),"ABCD".indexOf(k)):-1;
 if(i>=0&&opts[i]){if(!opts[i].disabled){e.preventDefault();opts[i].click();}return;}
 if(e.key==="Enter"&&(!t||t===document.body||tag==="INPUT"||(t.classList&&t.classList.contains("opt")))){const b=$("#chk")||$("#nxt");if(b&&!b.disabled){e.preventDefault();b.click();}}
});

/* ============ Màn hình: hành trình ============ */
function mainDone(d){d=d||S;return!!(d&&d.kd&&KP_ORDER.every(k=>d.kd.res[k]));}
function clcDone(d){d=d||S;return!!(d&&d.kd&&KP_CLC.every(k=>d.kd.res[k]));}
function goDiag(){if(!S.kd)kdStart();if(S.kd.done&&S.clc&&!clcDone())return clcStart();showKD();}
function onboarding(step){
 const st=stars();
 const dots=`<div class="dots" aria-hidden="true">${[0,1,2].map(i=>`<i class="${i===step?"on":""}"></i>`).join("")}</div>`;
 if(step===0)return render(`<div class="onb"><div class="emo">👋</div><h1>Chào em! Đây là góc tự ôn thi học kỳ I môn Tiếng Anh của lớp chị Trúc.</h1><p class="mut">Ở đây em biết mình vững chỗ nào, hổng chỗ nào, luyện đúng chỗ đó, và kiếm sao để đổi quà.</p><label class="small" for="nk">Em muốn chị gọi em là gì?</label><input type="text" id="nk" placeholder="Ví dụ: Mèo" value="${esc(S.nick||"")}" maxlength="20" onkeydown="if(event.key==='Enter')this.closest('.onb').querySelector('button.pri').click()">${dots}<button class="pri big" onclick="S.nick=($('#nk').value||'').trim();save();onboarding(1)">Tiếp</button></div>`);
 if(step===1)return render(`<div class="onb"><div class="emo">⭐</div><h1>${st?`Em đang có ★ ${st} sao. `:""}Ở đây sao đi theo cái em nhớ được.</h1><ol class="steps3"><li><b>Dò kiến thức</b><div class="mut small">Khoảng 20 phút. Làm xong: +${STAR_RULES.diag} sao, đúng hay sai cũng được.</div></li>${STAR_RULES.mission?`<li><b>Nhiệm vụ hôm nay</b><div class="mut small">Mỗi ngày chị giao vài mục. Làm xong nhiệm vụ: +${STAR_RULES.mission} sao.</div></li>`:""}<li><b>Luyện chỗ hổng</b><div class="mut small">${(typeof v3OnbPrac==="function"&&v3OnbPrac())||(starsOn("kpMastered","review")?`Mỗi mục em làm đúng 3 câu liên tiếp: +${STAR_RULES.kpMastered} sao. Vài ngày sau ôn lại vẫn đúng: +${STAR_RULES.review} sao mỗi lần (quên thì −${STAR_RULES.lapse}).`:`Mỗi mục em làm đúng 3 câu liên tiếp, vài ngày sau máy hỏi lại. Phần này không có sao${STAR_RULES.lapse?` (ôn lại mà quên thì −${STAR_RULES.lapse})`:""}.`)}</div></li><li><b>Luyện dạng đề</b><div class="mut small">${(typeof v3OnbSets==="function"&&v3OnbSets())||(starsOn("examSet")?`Mỗi bộ ${SET_N} câu mới: +${STAR_RULES.examSet} sao, đúng ngay từ 8 câu trở lên thêm +${STAR_RULES.examSetBonus}. Câu vừa làm lại hoặc làm vội không tính.`:`Mỗi bộ ${SET_N} câu mới, mở sau khi xong nhiệm vụ hôm nay. Bộ dạng đề không có sao.`)}</div></li><li><b>Đổi quà</b><div class="mut small">Sticker 3 sao, truyện tranh 5 sao, sổ tay 10–20 sao…</div></li></ol>${dots}<button class="pri big" onclick="onboarding(2)">Tiếp</button></div>`);
 return render(`<div class="onb"><div class="emo">✍️</div><h1>Một luật duy nhất: em tự làm.</h1><p>Không mở vở, không hỏi bạn, không tra mạng. Kết quả gửi về chị, và bố mẹ cũng xem.</p><p class="mut">Em làm thật thì máy mới biết đúng chỗ em cần luyện, và điểm dự đoán mới đúng. ${typeof v3On==="function"&&v3On()?"Luyện sai hay quên đều không bị trừ sao.":"Luyện sai không bị trừ sao. Chỉ khi mục đã thạo mà ôn lại bị quên mới bị trừ."}</p>${dots}<button class="gold big" onclick="S.onboarded=true;save();home()">Em hiểu rồi, bắt đầu</button></div>`);
}
function rulerHTML(pr){
 const pos=pr==null?null:Math.max(3,Math.min(97,pr*10));
 return`<div class="ruler"><div class="lbl">${pr==null?"Điểm học kỳ dự đoán: làm bài dò để biết":"Điểm học kỳ dự đoán (ước tính từ bài làm trên web)"}</div>
 <div class="track"><div class="ticks">${Array.from({length:11},()=>"<i></i>").join("")}</div>${pr!=null?`<div class="fill" style="width:${pos}%"></div><div class="pin" style="left:${pos}%">${fmt1(pr)}</div>`:`<div class="pin" style="left:50%">?</div>`}<div class="flag" style="left:90%"><span>Mục tiêu 9</span></div></div>
 <div class="scale"><span>0</span><span>5</span><span>10</span></div></div>`;
}
function home(){
 if(!S)return pickCode();
 ensure();if(!S.onboarded)return onboarding(0);
 const L=ledger(S),md=mainDone(),pr=md?predict(S):null,pl=plan9(),gaps=md?kpGaps():[];
 const due=[...activeKPs(),...EXAM_SK].filter(k=>{const m=S.mastery[k];return m&&m.mastered&&m.stage<3&&m.due<=now()&&canPick(k,"review");}).length;
 const nNotes=Object.keys(S.notes).length;
 const gl=allGifts().sort((a,b)=>(a.stars??999)-(b.stars??999));
 // quà gợi ý ở cột phụ: món đủ sao đắt nhất + vài món sắp đủ
 const priced=gl.filter(g=>g.stars!=null),okG=priced.filter(g=>g.stars<=L.total),nextG=priced.filter(g=>g.stars>L.total);
 const pick=okG.slice(-1).concat(nextG.slice(0,okG.length?2:3));
 const stop=(cls,i,title,rw,sub,btn)=>`<div class="stop ${cls}"><span class="dot">${cls==="done"?"✓":i}</span><b>${title}</b><div class="rw">${rw}</div><div class="mut small">${sub}</div>${btn||""}</div>`;
 render(`<div class="home">
 <div id="homeMain">
 <div class="sky"><div class="top2"><div><div class="hello">Chào ${esc(S.nick||("bạn số "+S.code.replace("A6-","")))} 👋</div><h1>${pr==null?"Bắt đầu bằng bài dò kiến thức nhé.":pr>=9?"Em đang ở mức 9 điểm. Giữ vững nhé!":"Từ "+fmt1(pr)+" lên 9 điểm: chỉ cần vài việc dưới đây."}</h1></div>
  <div class="starbox"><div><div class="num">★ ${L.total}</div><div class="lbl">sao của em</div></div><button class="gold" onclick="giftsPage()">Đổi quà</button></div></div>
  ${rulerHTML(pr)}</div>
 <div class="card"><div class="card-h">${pl.need?"🚀 Việc đầu tiên":"🎯 Để lên 9 điểm, em làm những việc này"}</div>
  ${pl.acts.length?pl.acts.map(a=>`<div class="todo"><div class="gain">${a.gain!=null?"+"+fmt1(Math.max(.1,a.gain))+"đ":"→"}${a.stars&&a.stars!=="0–0"?`<small>+${a.stars} ★</small>`:""}</div><div class="txt"><b>${esc(a.t)}</b><div class="mut small">${esc(a.sub||"")}</div></div><button class="pri" onclick="${a.go}">Làm</button></div>`).join(""):`<div class="mut">Em đã làm tốt các mục trên web, chị sẽ kiểm tra trên lớp. Ôn lại đúng hạn để giữ điểm.</div>`}
  ${!pl.need&&pl.acts.length?`<div class="mut small" style="margin-top:6px">Làm xong các việc trên: điểm ước tính khoảng <b>${fmt1(pl.reach)}</b>.</div>`:""}
 </div>
 <div class="card"><div class="card-h">🗺️ Lộ trình của em</div><div class="path">
  ${stop(md?"done":"now",1,"Dò kiến thức ngữ pháp và ngữ âm",`+${STAR_RULES.diag} ★ khi làm xong`,md?"Đã xong.":(S.kd?`Em đã làm ${S.kd.pos} câu.`:"Khoảng 20 phút. Không tính điểm, chỉ để biết em cần luyện gì."),md?`<button class="link small" onclick="kdResult()">Xem bản đồ kiến thức</button>`:`<button class="pri big" onclick="goDiag()">${S.kd?"Làm tiếp":"Bắt đầu"}</button>`)}
  ${S.clc?stop(clcDone()?"done":md?"now":"",2,"Bộ nâng cao (lớp CLC)",`+${STAR_RULES.clc} ★ khi làm xong`,clcDone()?"Đã xong.":"So sánh bằng, so sánh kép, biến đổi câu, phrasal verbs, từ nối.",md&&!clcDone()?`<button class="pri big" onclick="clcStart()">Làm bộ nâng cao</button>`:""):""}
  ${stop(md&&!gaps.length?"done":md?"now":"",S.clc?3:2,"Luyện chỗ hổng kiến thức",starsOn("kpMastered","review")?`+${STAR_RULES.kpMastered} ★ mỗi mục thạo, +${STAR_RULES.review} ★ mỗi lần ôn đúng hạn`:"Không có sao" ,!md?"Mở sau bài dò.":gaps.length?`Còn ${gaps.length} mục cần luyện.${due?` ${due} mục đến hạn ôn lại.`:""}`:"Không còn mục nào cần luyện.",md&&(gaps.length||due)?`<button class="pri big" onclick="startPrac('kp')">Luyện kiến thức</button>`:"")}
  ${stop(md?"now":"",S.clc?4:3,"Luyện theo dạng đề thi",starsOn("examSet","examSetBonus")?`+${STAR_RULES.examSet}–${STAR_RULES.examSet+STAR_RULES.examSetBonus} ★ mỗi bộ ${SET_N} câu mới`:"Không có sao" ,md?"Em chọn dạng em thích làm trước.":"Mở sau bài dò.",md?`<button class="${gaps.length?"":"pri "}big" onclick="examMenu()">Chọn dạng đề</button>`:"")}
 </div></div>
 </div>
 <div id="homeSide">
 <div class="card"><div class="card-h">🎁 Quà của em</div>
  ${pick.map(giftMini).join("")}
  <button class="big" style="margin-top:12px" onclick="giftsPage()">Xem tất cả quà</button></div>
 <div class="shelf">
  <button onclick="notesPage()"><b>📒 ${nNotes}</b>Kiến thức em hay sai</button>
  <button onclick="wordsPage()"><b>🔤 ${S.words.length}</b>Sổ từ mới</button>
 </div>
 <div class="card"><div class="card-h">📍 Em đang làm ở đâu?</div><div class="mut small">Bài em làm tự lưu cho chị Trúc xem, em không cần gửi gì.</div>
 <div class="row small" style="margin-top:6px"><label><input type="radio" name="wh" value="nha" ${S.where==="nha"?"checked":""}> Em làm ở nhà</label><label><input type="radio" name="wh" value="lop" ${S.where==="lop"?"checked":""}> Đang ở lớp</label></div></div>
 <div class="links"><button class="link" onclick="starsHistory()">⭐ Lịch sử sao</button><button class="link" onclick="teacher()">Chị xem</button><button class="link" onclick="if(confirm('Đổi mã sẽ xoá dữ liệu trên máy này. Tiếp tục?')){localStorage.removeItem(KEY);S=null;home();}">Đổi mã em</button></div>
 </div>
 </div>`);
 document.querySelectorAll('input[name=wh]').forEach(r=>r.onchange=e=>{S.where=e.target.value;save();});
}
function giftCard(g){
 const t=stars(),ok=g.stars!=null&&t>=g.stars;
 return`<button class="gift ${ok?"ok":""}" onclick="giftDetail('${g.id}')"><div class="pic">${g.emoji||"🎁"}</div><div class="nm">${esc(g.name)}</div><div class="need">${g.stars==null?"Chị đang định giá":`★ ${g.stars}`}</div>${g.stars!=null?`<div class="bar"><i style="width:${Math.min(100,Math.round(100*t/g.stars))}%"></i></div><div class="pr">${ok?"Đủ sao rồi!":`Còn thiếu ${g.stars-t} sao`}</div>`:""}</button>`;
}
function giftMini(g){
 const t=stars(),ok=t>=g.stars;
 return`<button class="gmini ${ok?"ok":""}" onclick="giftDetail('${g.id}')"><span class="e">${g.emoji||"🎁"}</span><span class="i"><b>${esc(g.name)}</b><span class="bar" style="display:block"><i style="width:${Math.min(100,Math.round(100*t/g.stars))}%"></i></span><span class="s">${ok?"Đủ sao rồi! Chạm để đổi":`Còn thiếu ${g.stars-t} sao`}</span></span><span class="p">★ ${g.stars}</span></button>`;
}
function earnWays(){
 const w=[];
 if(!mainDone())w.push({t:"Làm bài dò kiến thức",n:STAR_RULES.diag,go:"goDiag()",sub:"Khoảng 20 phút"});
 if(S.clc&&mainDone()&&!clcDone())w.push({t:"Làm bộ nâng cao CLC",n:STAR_RULES.clc,go:"clcStart()",sub:"Khoảng 5 phút"});
 const g=mainDone()?kpGaps():[];if(g.length)w.push({t:`Luyện cho thạo 1 mục kiến thức (còn ${g.length} mục)`,n:STAR_RULES.kpMastered,go:"startPrac('kp')",sub:"Đúng 3 câu liên tiếp là thạo. Vài ngày sau ôn đúng: +"+STAR_RULES.review+" ★ nữa"});
 if(mainDone())w.push({t:`Làm 1 bộ ${SET_N} câu dạng đề`,n:"1–3",go:"examMenu()",sub:"Câu mới (chưa làm trong 3 ngày), làm kỹ: đúng ngay càng nhiều càng nhiều sao"});
 return w;
}
function giftDetail(id){
 const g=allGifts().find(x=>x.id===id),t=stars();
 const short=g.stars!=null?g.stars-t:null;
 const ways=earnWays();
 const s=sheet(`<div class="gift" style="border:0;padding:0"><div class="pic" style="height:120px;font-size:64px">${g.emoji||"🎁"}</div></div>
 <h1>${esc(g.name)}</h1>${g.note?`<div class="mut">${esc(g.note)}</div>`:""}
 ${g.stars==null?`<p>Chị đang định giá món này. Em cứ kiếm sao trước nhé.</p>`:short<=0?`<p><b>Em đủ sao rồi!</b> Món này cần ★ ${g.stars}, em đang có ★ ${t}.</p><button class="gold big" onclick="redeem('${g.id}')">Xin đổi quà</button>`:
 `<p>Món này cần <b>★ ${g.stars}</b>. Em đang có ★ ${t}, <b>còn thiếu ${short} sao</b>.</p><b>Cách kiếm sao nhanh nhất</b>${ways.length?"":`<div class="mut small">Sao trên web đến từ nhiệm vụ hôm nay (mỗi ngày một lần). Sao còn lại đến từ bài trên lớp chị chấm.</div>`}${ways.map(w=>`<div class="todo"><div class="gain">+${w.n} ★</div><div class="txt"><b>${esc(w.t)}</b><div class="mut small">${esc(w.sub)}</div></div><button class="pri" onclick="this.closest('.sheet').remove();${w.go}">Làm</button></div>`).join("")}<div class="mut small">${starsOn("kpMastered","examSet")?`Luyện tập được tối đa ${STAR_RULES.dailyCap} sao mỗi ngày. Sao ôn lại đúng hạn không tính vào mức này.`:"Luyện thêm (bộ dạng đề, luyện tự do) không có sao."}</div>`}
 ${g.link?`<p><a href="${esc(g.link)}" target="_blank" rel="noopener">Xem món này trên ${/tiktok/i.test(g.link)?"TikTok Shop":/shopee/i.test(g.link)?"Shopee":"trang bán"}</a></p>`:""}
 ${g.custom?`<p class="mut small">Quà em tự thêm: giá ${fmtVND(g.price)} → ★ ${g.stars} (1 sao = ${fmtVND(STAR_VND)}).</p><button class="link" onclick="delGift('${g.id}')">Xoá món này khỏi danh sách của em</button>`:""}`);
}
function redeem(id){
 const g=allGifts().find(x=>x.id===id);if(!g||g.stars==null||stars()<g.stars)return;
 if(!confirm(`Đổi ★ ${g.stars} lấy "${g.name}"? Chị sẽ trao quà trên lớp.`))return;
 ensure();S.redeem.push({gid:g.id,name:g.name,stars:g.stars,ts:now(),status:"cho"});save();
 document.querySelectorAll(".sheet").forEach(x=>x.remove());
 toast(`🎁 Đã gửi yêu cầu đổi "${esc(g.name)}". Chị Trúc sẽ trao quà trên lớp.`,3800);giftsPage();
}

function nameFromLink(u){try{const p=decodeURIComponent(new URL(u).pathname).split("/").filter(Boolean).pop()||"";const m=p.replace(/-i\.\d+\.\d+$/,"").replace(/[-_]+/g," ").trim();return m.length>3?m.slice(0,70):"";}catch(e){return"";}}
function addGiftForm(){
 const s=sheet(`<h1>Thêm quà mới</h1><div class="mut">Dán link Shopee hoặc TikTok Shop, rồi điền giá. Máy tự đổi ra số sao (1 sao = ${fmtVND(STAR_VND)}).</div>
 <label class="small" for="gl1">Link món quà</label><input type="text" id="gl1" placeholder="https://shopee.vn/..." inputmode="url">
 <label class="small" for="gl2">Tên quà (có thể để trống)</label><input type="text" id="gl2" placeholder="Ví dụ: Gấu bông 25cm" maxlength="70">
 <label class="small" for="gl3">Giá (đồng)</label><input type="text" id="gl3" placeholder="Ví dụ: 85000" inputmode="numeric">
 <div id="gl4" class="gloss" style="display:none"></div>
 <button class="gold big" onclick="saveGift()">Lưu vào danh sách quà của em</button>`);
 const upd=()=>{const v=parseInt(($("#gl3").value||"").replace(/\D/g,""),10);const b=$("#gl4");if(v>0){b.style.display="block";b.innerHTML=`${fmtVND(v)} = <b>★ ${starsFor(v)}</b>. Em đang có ★ ${stars()}${stars()>=starsFor(v)?", đủ rồi!":", còn thiếu "+(starsFor(v)-stars())+" sao."}`;}else b.style.display="none";};
 $("#gl3").oninput=upd;$("#gl1").onchange=()=>{if(!$("#gl2").value)$("#gl2").value=nameFromLink($("#gl1").value);};
}
function saveGift(){
 const link=($("#gl1").value||"").trim(),price=parseInt(($("#gl3").value||"").replace(/\D/g,""),10);
 let name=($("#gl2").value||"").trim()||nameFromLink(link);
 if(!(price>0))return alert("Em điền giá món quà nhé (chỉ ghi số, ví dụ 85000).");
 if(link&&!/^https?:\/\//i.test(link))return alert("Link cần bắt đầu bằng https://");
 if(!name)name="Quà em chọn";
 ensure();S.myGifts.push({id:"c"+now(),name,link,price,stars:starsFor(price),emoji:"🎁",custom:true,ts:now()});save();
 document.querySelectorAll(".sheet").forEach(x=>x.remove());toast(`🎁 Đã thêm "${esc(name)}" · ★ ${starsFor(price)}`);giftsPage();
}
function delGift(id){ensure();if(!confirm("Xoá món quà này?"))return;S.myGifts=S.myGifts.filter(g=>g.id!==id);save();document.querySelectorAll(".sheet").forEach(x=>x.remove());giftsPage();}
function cancelRedeem(i){ensure();if(S.redeem[i]&&S.redeem[i].status==="cho"&&confirm("Huỷ yêu cầu này và nhận lại sao?")){S.redeem[i].status="huy";save();giftsPage();}}
function giftsPage(){
 ensure();const t=stars();const req=S.redeem.map((r,i)=>({r,i})).filter(x=>x.r.status==="cho");
 render(`<div class="top"><h1>🎁 Đổi quà</h1><button class="link" onclick="home()">Về trang chủ</button></div>
 <div class="pagegrid"><div class="card">
 <div class="wallet"><div style="font-size:34px">⭐</div><div><div class="num">${t}</div><div class="lbl">sao của em</div></div></div>
 <div class="mut small" style="margin-top:10px">Sao trên lớp và sao kiếm trên web được cộng chung. Chạm vào một món để xem còn thiếu bao nhiêu.</div>
 ${req.length?`<div class="card-h" style="margin-top:16px">Đang chờ chị trao</div>${req.map(x=>`<div class="wait"><div class="txt">${esc(x.r.name)} · <b>★ ${x.r.stars}</b></div><button onclick="cancelRedeem(${x.i})">Huỷ</button></div>`).join("")}`:""}
 <button class="pri big" style="margin-top:14px" onclick="addGiftForm()">+ Thêm quà mới</button></div>
 <div class="gifts">${allGifts().sort((a,b)=>(a.stars??999)-(b.stars??999)).map(giftCard).join("")}</div></div>`);
}
function starsHistory(){
 const L=ledger(S);
 const sign=n=>n<0?"−"+(-n):"+"+n;
 render(`<div class="top"><h1>⭐ Lịch sử sao</h1><button class="link" onclick="home()">Về trang chủ</button></div>
 <div class="stats"><div class="stat"><b>${L.start}</b><span>Sao trên lớp (tính đến 07/12)</span></div><div class="stat"><b>+${L.earned}</b><span>Kiếm được trên web</span></div><div class="stat"><b>−${L.spent}</b><span>Đã xin đổi quà</span></div><div class="stat total"><b>★ ${L.total}</b><span>Còn lại</span></div></div>
 <div class="card">${L.ev.length?L.ev.map(e=>`<div class="hist"><span class="d">${new Date(e.t).toLocaleDateString("vi-VN")}</span><span class="w">${esc(e.why)}</span><span class="n ${e.n<0?"neg":e.n===0?"zero":""}">${sign(e.n)}</span></div>`).join(""):`<div class="mut">Chưa có sao nào trên web. Làm bài dò kiến thức để nhận ★ ${STAR_RULES.diag} đầu tiên.</div>`}</div>`);
}
function notesPage(){
 ensure();const ks=Object.keys(S.notes).sort((a,b)=>S.notes[b].count-S.notes[a].count);
 render(`<div class="top"><h1>📒 Kiến thức em hay sai</h1><button class="link" onclick="home()">Về trang chủ</button></div>
 <div class="mut">Mỗi lần em sai, quy tắc được lưu vào đây. Đọc lại trước khi luyện, và trước hôm thi.</div>
 ${ks.length?`<div class="notes">${ks.map(k=>{const n=S.notes[k],sk=SKILLS[k];if(!sk)return"";const m=S.mastery[k],ok=m&&m.mastered;return`<div class="note ${ok?"ok":""}"><div class="top"><b>${esc(sk.n)}</b><span class="cnt">${ok?"Chắc trên web ✓":"Sai "+n.count+" lần"}</span></div><div style="margin:6px 0">${esc(sk.hint)}</div>${n.ex?`<div class="small mut">Lần sai gần nhất: <i>${esc((n.ex.q||"").slice(0,90))}</i><br>Em viết: <b>${esc(n.ex.resp||"")}</b> · Đúng: <b>${esc(n.ex.ans||"")}</b></div>`:""}<button class="link small" onclick="practiceSkill('${k}')">Luyện mục này →</button></div>`;}).join("")}</div>`:`<div class="card"><div class="mut">Chưa có gì. Câu nào em sai khi luyện sẽ được lưu vào đây.</div></div>`}`);
}
function wordsPage(){
 ensure();
 render(`<div class="top"><h1>🔤 Sổ từ mới</h1><button class="link" onclick="home()">Về trang chủ</button></div>
 <div class="mut">Những từ em đã tra khi đọc bài. Nghĩa ghi theo đúng bài đọc.</div>
 ${S.words.length?`<div class="wordgrid">${S.words.slice().reverse().map(w=>`<div class="wcard"><b>${esc(w.w)}</b><span>${esc(w.m)}</span></div>`).join("")}</div>`:`<div class="card"><div class="mut">Chưa có từ nào. Khi làm bài đọc, bấm "Em không biết nghĩa 1 từ" để tra.</div></div>`}`);
}
function practiceSkill(sk){if(SKILLS[sk]&&SKILLS[sk].kp){pracScope="kp";sessionCount=0;SETST=null;force=sk;nextPrac();}else startSet(sk);}
function theory(sk){const s=SKILLS[sk];sheet(`<h1>${esc(s.n)}</h1><p>${esc(s.hint)}</p>`);}

/* ---- Bước 3: menu dạng đề, mỗi bộ SET_N câu ---- */
let SETST=null;
function examMenu(){
 ensure();
 const tile=sk=>{const ss=S.sets.filter(x=>x.sk===sk);const best=ss.length?Math.max(...ss.map(x=>x.first)):null;const fc=pickCount(sk,"set"),n=Math.min(SET_N,fc),dry=fc<NOREP.setMin;return`<button class="sk ${ss.length?"done":""}" onclick="startSet('${sk}')"><b>${esc(SKILLS[sk].n)}</b><div class="meta">${dry?"Đã làm hết câu mới":ss.length?`Đã làm ${ss.length} bộ · tốt nhất ${best}/${Math.max(...ss.map(x=>x.n))}`:`Bộ ${n} câu`}</div><div class="rw">${starsOn("examSet","examSetBonus")?(typeof setStarsNext==="function"?setStarsNext(sk):"+1–3")+" ★":"Không có sao"}</div></button>`;};
 render(`<div class="top"><h1>📝 Luyện theo dạng đề</h1><button class="link" onclick="home()">Về trang chủ</button></div>
 <div class="mut">${starsOn("examSet","examSetBonus")?`Em thích dạng nào thì làm dạng đó trước. Xong mỗi bộ câu mới được +${STAR_RULES.examSet} sao, đúng ngay từ 80% số câu được thêm +${STAR_RULES.examSetBonus}. Câu em đã làm trong 3 ngày qua và câu làm vội không tính sao.`:"Em thích dạng nào thì làm dạng đó trước. Bộ dạng đề là phần luyện thêm, không có sao. Câu em đã làm trong 3 ngày qua không ra lại."}</div>
 <button class="pri big" style="margin-top:10px" onclick="SETST=null;startPrac('exam')">Để máy chọn dạng em cần nhất</button>
 ${[0,1,2,3,4,5,7].filter(i=>PARTS[i]&&EXAM_SK.some(sk=>SKILLS[sk].p===i)).map(i=>`<h2 class="parth"><span class="e">${["🗣️","🧩","💬","📖","🔍","✍️","","🎧"][i]}</span>${esc(PARTS[i])}</h2><div class="grid2">${EXAM_SK.filter(sk=>SKILLS[sk].p===i).map(tile).join("")}</div>`).join("")}`);
}
function startSet(sk){
 pracScope="exam";sessionCount=0;force=null;
 const fc=pickCount(sk,"set");
 if(fc<NOREP.setMin){SETST=null;return setDry(sk);}
 SETST={sk,n:Math.min(SET_N,fc),done:0,first:0,t0:now()};nextPrac();
}
/* Hết câu mới cho một dạng: không lặp câu cũ, báo em ngày có lại câu mới */
function setBack(sk){
 const fd=freshDaysN()*DAY,h=itemHist(sk),pool=skPool(sk),fc=pickCount(sk,"set");
 const back=pool.filter(i=>h[i.id]&&now()-h[i.id].last<fd).map(i=>h[i.id].last+fd).sort((a,b)=>a-b);
 return back[Math.max(0,NOREP.setMin-fc-1)]||null;
}
function setDry(sk){
 const b=setBack(sk),d=b?new Date(b):null;
 render(`<div class="onb"><div class="emo">🌱</div><h1>${esc(SKILLS[sk].n)}</h1><p>Dạng này em đã làm hết câu mới. Quay lại sau ${freshDaysN()} ngày hoặc chọn dạng khác nhé.</p>
 <p class="mut small">Chị không cho làm lại câu em vừa làm: làm lại ngay thì em nhớ đáp án chứ không phải hiểu bài.${d?` Dạng này có lại câu mới từ ngày ${d.getDate()}/${d.getMonth()+1}.`:""}</p>
 <button class="pri big" onclick="examMenu()">Chọn dạng khác</button><button class="link" onclick="home()">Về trang chủ</button></div>`);
}
function finishSet(){
 const s=SETST;SETST=null;ensure();const ts=now();
 const bonus=s.first>=Math.ceil(.8*s.n)?STAR_RULES.examSetBonus:0;
 S.sets.push({sk:s.sk,n:s.n,first:s.first,ts});save();
 giveStars(STAR_RULES.examSet+bonus,"Xong bộ "+SKILLS[s.sk].n+(bonus?" (đúng ngay "+s.first+"/"+s.n+")":""),"set:"+ts);
 render(`<div class="onb done"><div class="emo">${bonus?"🏆":"⭐"}</div><h1>Xong bộ ${esc(SKILLS[s.sk].n)}!</h1><div class="bar" style="max-width:420px;width:100%;margin:6px auto 4px"><i style="width:${Math.round(100*s.first/s.n)}%;background:linear-gradient(90deg,#3CCB8C,var(--leaf))"></i></div><p>Em đúng ngay <b>${s.first}/${s.n}</b> câu.${!starsOn("examSet","examSetBonus")?" Bộ dạng đề không có sao.":bonus?" Được thêm sao thưởng.":` Đúng ngay từ ${Math.ceil(.8*s.n)} câu là có thêm ${STAR_RULES.examSetBonus} sao.`}</p>
 <button class="pri big" onclick="startSet('${s.sk}')">Làm thêm một bộ</button><button class="big" onclick="examMenu()">Chọn dạng khác</button><button class="link" onclick="home()">Về trang chủ</button></div>`);
}

function pickCode(){
 render(`<h1>Ôn thi HK1 · Tiếng Anh 6</h1>
 <div class="card"><b>Chọn mã của em</b><div class="mut">Chị đã gửi mã riêng cho em qua Zalo.</div>
 <select id="cd"><option value="">— chọn mã —</option>${Object.keys(STUDENTS).map(c=>`<option value="${c}">${c.replace("A6-","")}</option>`).join("")}<option value="KHAC">Mã khác…</option></select>
 <div id="other" style="display:none;margin-top:8px"><input type="text" id="cdo" placeholder="Nhập mã chị đưa, ví dụ 05"></div>
 <button class="pri big" style="margin-top:12px" onclick="setCode()">Vào học</button></div>
 <button class="link" onclick="teacher()">Chị xem</button>`);
 $("#cd").onchange=e=>{$("#other").style.display=e.target.value==="KHAC"?"block":"none";};
}
function setCode(){
 let c=$("#cd").value;if(c==="KHAC"){c=($("#cdo").value||"").trim().toUpperCase();if(/^\d{1,2}$/.test(c))c="A6-"+c.padStart(2,"0");}
 if(!c)return alert("Em chọn mã trước nhé.");
 S=fresh(c);save();home();
}

/* ---- Hiển thị một câu (diag=true: không hiện tên mục kiến thức, tránh gợi ý) ---- */
function itemHTML(it,opts,diag){
 let h=diag?"":`<div class="chips">${(PARTS[SKILLS[it.s].p]!==SKILLS[it.s].n?`<span class="part">${PARTS[SKILLS[it.s].p]}</span>`:"")}<span class="part">${esc(SKILLS[it.s].n)}</span></div>`;
 if(it.pas)h+=`<div class="qpas"><div class="passage">${esc(PASSAGES[it.pas])}</div>${diag?"":glossBox(it.pas)}</div>`;
 if(it.sign)h+=`<div><span class="sign">${esc(it.sign)}</span></div>`;
 const opt=(v,k,html)=>`<button class="opt" data-v="${esc(v)}"><span class="k">${k}</span><span class="t">${html}</span></button>`;
 const tip=`<div class="kbdtip">Mẹo: bấm phím <kbd>1</kbd>–<kbd>4</kbd> (hoặc <kbd>A</kbd>–<kbd>D</kbd>) để chọn, <kbd>Enter</kbd> để ${diag?"nộp":"kiểm tra"}.</div>`;
 if(it.t==="err"){
  h+=`<div class="q">${esc(it.q)}</div><div class="q err">${esc(it.sent).replace(/\{([A-D])\|(.+?)\}/g,"<b>$1</b><u>$2</u>")}</div>`;
  h+=`<div class="opts">${["A","B","C","D"].map(L=>{const m=it.sent.match(new RegExp("\\{"+L+"\\|(.+?)\\}"));return opt(L,L,esc(m?m[1]:""));}).join("")}</div>`+tip;
 }else if(it.t==="mcq"){
  h+=`<div class="q" style="white-space:pre-line">${ul(it.q)}</div>`;
  h+=`<div class="opts${opts.order.some(o=>String(o).length>34)?" long":""}">${opts.order.map((o,k)=>opt(o,"ABCD"[k],ul(o))).join("")}</div>`+tip;
 }else if(it.t==="txt"){
  h+=`<div class="q" style="white-space:pre-line">${esc(it.q)}</div>`;
  h+=`<input type="text" id="ti" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${it.pre?esc(it.pre)+" …  (viết cả câu)":"Gõ phần còn thiếu"}">`;
 }else if(it.t==="ord"){
  h+=`<div class="q">${esc(it.q)}</div><div class="slot" id="slot"></div><div class="tiles" id="tiles">${opts.order.map((w,k)=>`<button class="tile" data-k="${k}">${esc(w)}</button>`).join("")}</div><button class="link" onclick="ordReset()">Xếp lại</button>`;
 }
 return h;
}
let sel=null,ordSeq=[],curOpts=null;
function bindItem(it){
 sel=null;ordSeq=[];
 document.querySelectorAll(".opt").forEach(b=>b.onclick=()=>{if(b.disabled)return;document.querySelectorAll(".opt").forEach(x=>x.classList.remove("sel"));b.classList.add("sel");sel=b.dataset.v;});
 if(it.t==="ord"){document.querySelectorAll(".tile").forEach(b=>b.onclick=()=>tileClick(b));}
 const ti=$("#ti");if(ti){ti.oninput=()=>{sel=ti.value;};ti.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();const b=$("#chk");if(b)b.click();}};setTimeout(()=>{try{ti.focus()}catch(e){}},50);}
}
function tileClick(b){
 if(b.disabled)return;
 const k=+b.dataset.k;
 if(b.parentNode.id==="tiles"){ordSeq.push(k);$("#slot").appendChild(b);}else{ordSeq=ordSeq.filter(x=>x!==k);$("#tiles").appendChild(b);}
 sel=ordSeq.length?ordSeq.map(i=>curOpts.order[i]).join(" "):null;
}
function ordReset(){document.querySelectorAll("#slot .tile").forEach(b=>$("#tiles").appendChild(b));ordSeq=[];sel=null;}
function prepOpts(it){
 if(it.t==="mcq")return{order:it.noshuf?it.opts.slice():shuffle(it.opts)};
 if(it.t==="ord"){let o=shuffle(it.tiles);let g=0;while(it.ans.some(a=>norm(a)===norm(o.join(" ")))&&g++<10)o=shuffle(it.tiles);return{order:o};}
 return{};
}
function respOK(){if(sel==null||String(sel).trim()===""){alert("Em chọn hoặc viết đáp án trước nhé.");return false;}return true;}

/* ---- Luyện tập (vòng luyện tầng A), dùng cho Bước 2 (kiến thức) và Bước 3 (dạng đề) ---- */
let PR=null;
const NOREP_DRY="Mục này em đã làm hết câu mới hôm nay. Câu vừa sai sẽ quay lại sau ít nhất 1 ngày để em thử lại; câu tiếp chị chuyển sang mục khác.";
function startPrac(scope){pracScope=scope;sessionCount=0;force=null;nextPrac();}
function nextPrac(){
 if(SETST&&SETST.done>=SETST.n)return finishSet();
 const pk=SETST?{sk:SETST.sk,mode:"prac"}:pickSkill(pracScope);
 if(!pk&&NOREP.dry.length){const kp=pracScope==="kp";render(`<div class="onb done"><div class="emo">🌙</div><h1>${kp?"Hôm nay em đã làm hết câu mới của các mục cần luyện":"Hết câu mới cần luyện hôm nay"}</h1><p>Chị không cho làm lại câu em vừa làm: làm lại ngay thì em nhớ đáp án chứ không phải nhớ cách làm.</p><p class="mut">Mai em quay lại nhé: câu em làm sai sẽ quay lại để em thử lần nữa.${kp?" Bây giờ em sang luyện dạng đề.":""}</p><button class="pri big" onclick="${kp?"examMenu()":"home()"}">${kp?"Sang luyện dạng đề":"Về trang chính"}</button><button class="link" onclick="home()">Về trang chính</button></div>`);return;}
 if(!pk){render(`<div class="onb done"><div class="emo">${pracScope==="kp"?"🎉":"🌙"}</div><h1>${pracScope==="kp"?"Xong phần luyện kiến thức!":"Hết câu cần luyện hôm nay"}</h1><p class="mut">${pracScope==="kp"?"Em đã luyện hết các mục kiến thức cần luyện. Sang Bước 3: luyện theo dạng đề thi.":"Em quay lại vào ngày mai để ôn lại nhé."}</p><button class="pri big" onclick="${pracScope==="kp"?"startPrac('exam')":"home()"}">${pracScope==="kp"?"Sang Bước 3":"Về trang chính"}</button><button class="link" onclick="home()">Về trang chính</button></div>`);return;}
 const {sk,mode}=pk;lastSkill=sk;
 if(!SETST&&mode==="prac"&&lessonGate(sk))return;  // 10/12: thẻ bài học trước câu luyện đầu tiên của mục
 const it=pickItem(sk,SETST?"set":mode);
 if(!it){if(SETST){SETST.n=SETST.done;return SETST.done?finishSet():setDry(sk);}force=null;return home();}  // không còn câu chưa lặp (máy khác vừa làm): không ra câu cũ
 if(NOREP.note&&NOREP.note!==sk)toast(`Mục ${esc(SKILLS[NOREP.note].n)} em đã làm hết câu mới hôm nay. Chị chuyển sang mục khác.`,4000);
 NOREP.note=null;curOpts=prepOpts(it);
 PR={it,mode,tries:0,hints:0,done:false,resps:[]};
 cur={id:it.id,t0:now(),tabs:0};
 const m=mas(sk);const au=SKILLS[sk].kp&&kpStatus(sk)==="AU";
 render(`<div class="qtop"><button class="back" onclick="SETST=null;home()">Tạm nghỉ</button><div class="qtitle"><b>${SETST?esc(SKILLS[sk].n)+" · câu "+(SETST.done+1)+"/"+SETST.n:mode==="review"?"Ôn lại":pracScope==="kp"?"Bước 2 · Luyện kiến thức":"Bước 3 · Luyện dạng đề"}</b>${SETST?"":kpLine(sk)}</div><div id="dock" class="dock"></div></div>
 ${SETST?`<div class="bar"><i style="width:${Math.round(100*SETST.done/SETST.n)}%"></i></div>`:""}
 ${SETST&&SETST.done===0&&SETST.n<SET_N?`<div class="fb hint small">Dạng này còn ${SETST.n} câu mới nên bộ này có ${SETST.n} câu.</div>`:""}
 ${au?`<div class="fb hint small">Mục này em biết nhưng hay ẩu. Trước khi bấm Kiểm tra, em đọc lại câu và soát chính tả một lượt.</div>`:""}
 <div class="card" id="ic">${itemHTML(it,curOpts,false)}
 <div id="fb"></div>
 <div id="act"><button class="pri big" id="chk" onclick="pracCheck()">Kiểm tra</button>
 <div class="row"><button class="link small" onclick="dontUnderstand()">Em không hiểu</button><button class="link small" style="text-align:right" onclick="theory('${sk}')">Xem lý thuyết</button></div></div></div>
 <div class="qfoot"><span></span><span class="mut small">Hôm nay: ${sessionCount} câu</span></div>`);
 bindItem(it);dock();lockStart(it);
}
function focusNext(){setTimeout(()=>{const b=$("#nxt");if(b)try{b.focus({preventScroll:true});}catch(e){}},30);}
function lockItem(){document.querySelectorAll(".opt,.tile").forEach(b=>b.disabled=true);const ti=$("#ti");if(ti)ti.disabled=true;}
function markOpts(it,resp){document.querySelectorAll(".opt").forEach(b=>{if(b.dataset.v===it.ans)b.classList.add("right");else if(b.dataset.v===resp)b.classList.add("wrong");});}
/* T-027 (14/12): câu em đã gặp (mọi chế độ, trên máy này hoặc theo server) không tính vào chuỗi "đúng ngay 3 lần" để thạo.
   SEEN_SRV: id câu server đã có câu trả lời của em (anh_missions.seen_items), mission.js nạp. */
const SEEN_SRV=new Set();
function seenBefore(id){return(S.attempts||[]).some(a=>a.id===id)||SEEN_SRV.has(id);}
function record(ok1,sol,selfc){
 const it=PR.it,seen=seenBefore(it.id);PR.seen=seen;
 // bản 4: bỏ độ chắc %. Chỉ đo vội (adaptive.js rushMs); chuỗi đếm "chắc trên web" ở mission.js (kpNow), thạo theo server (kp_state)
 // w52 §2.2: câu tự gõ rác / quá ngắn (mission.js junkResp) cũng là vội: không đếm vào chuỗi
 const junk=typeof SYNC!=="undefined"&&SYNC.on&&typeof junkResp==="function"&&junkResp(it,PR.resps[0]);   // chỉ khi đăng nhập (bản không đăng nhập / golden giữ nguyên)
 const cf={rush:(PR.t1!=null&&PR.t1-cur.t0<rushMs(it))||junk};
 S.attempts.push(Object.assign({id:it.id,s:it.s,mode:PR.mode,scope:pracScope,ts:now(),first:ok1,correct:PR.finalOK,resp:PR.resps.join(" | "),cause:PR.cause||null,hints:PR.hints,sol,self:selfc||null,guess:false,ms:now()-cur.t0,t1:PR.t1!=null?PR.t1-cur.t0:null,rush:cf.rush,tabs:cur.tabs,where:S.where,sup:S.where==="lop"},seen?{sb:true}:{},junk?{junk:true}:{}));
 const m=mas(it.s);
 if(PR.mode==="review"){if(ok1){m.stage++;m.due=now()+(m.stage===2?5*DAY:0);}else{m.mastered=null;m.stage=0;m.streak=0;}}
 else{if(ok1){if(!seen)m.streak++;}else m.streak=0;}
 if(SETST&&it.s===SETST.sk){SETST.done++;if(ok1)SETST.first++;}
 const last2=S.attempts.filter(a=>a.s===it.s&&a.mode!=="diag").slice(-2);
 if(last2.length===2&&last2.every(a=>!a.first)){addFlag(it.s,it.id,"sai 2 câu liên tiếp");S.cool[it.s]=sessionCount+6;}
 sessionCount++;save();
 if(PR.newMas)giveStars(STAR_RULES.kpMastered,"Thạo mục "+SKILLS[it.s].n,"mas:"+it.s);
 if(PR.mode==="review"&&ok1)giveStars(STAR_RULES.review,"Ôn lại đúng hạn: "+SKILLS[it.s].n,"rev:"+it.s+":"+m.stage);
 dock();
}
function addFlag(s,id,reason){S.flags.push({s,id,reason,ts:now(),res:false});}
function pracCheck(){
 if(lockBlocks())return;
 if(!respOK())return;
 if(PR.t1==null)PR.t1=now();
 const it=PR.it;PR.resps.push(String(sel));
 const g=grade(it,sel);
 if(g.ok){
  PR.finalOK=true;lockItem();if(it.t==="mcq"||it.t==="err")markOpts(it,sel);
  const first=PR.tries===0;record(first,false,null);
  if(!first)force=it.s;
  $("#fb").innerHTML=`<div class="fb ok"><b>${first?"Đúng rồi!":"Đúng rồi, lần này em sửa được."}</b> ${esc(it.ex)}${PR.newMas?`<div style="margin-top:6px">⭐ Em đã <b>thạo ở nhà</b> mục này. Hai ngày nữa máy sẽ hỏi lại.</div>`:""}${!first?`<div class="small mut" style="margin-top:6px">${SETST||canPick(it.s,"prac")?"Câu tiếp theo cùng mục để em chốt lại cách làm.":NOREP_DRY}</div>`:""}</div>`;
  $("#act").innerHTML=`<button class="pri big" id="nxt" onclick="nextPrac()">Câu tiếp →</button>`;focusNext();
  return;
 }
 if(!PR.cause)PR.cause=g.cause||null;
 PR.tries++;
 if(PR.tries===1){
  PR.hints=1;
  if(it.t==="mcq"||it.t==="err"){document.querySelectorAll(".opt").forEach(b=>{if(b.dataset.v===sel){b.classList.add("wrong");b.disabled=true;}});}
  $("#fb").innerHTML=`<div class="fb hint"><b>Chưa đúng. Gợi ý:</b> ${esc(hintFor(it,sel))}<div class="small" style="margin-top:4px">Em làm lại một lần nữa nhé.</div></div>`;
  rushOnWrong();
  saveNote(it.s,{q:it.sent||it.q,resp:PR.resps[PR.resps.length-1],ans:answerText(it)},$("#fb"));
  if(it.t==="ord")ordReset();
  sel=(it.t==="txt"&&$("#ti"))?$("#ti").value:null;document.querySelectorAll(".opt").forEach(x=>x.classList.remove("sel"));
  return;
 }
 PR.finalOK=false;showSolution();
}
function dontUnderstand(){if(PR.done)return;
 // 10/12 (chị): chưa thử trả lời thì không hiện đáp án. Hiện gợi ý / bài học, tính như một lần sai, em phải thử trước.
 if(PR.tries===0){addFlag(PR.it.s,PR.it.id,"em bấm Em không hiểu");saveNote(PR.it.s,{q:PR.it.sent||PR.it.q,resp:"(em bấm Em không hiểu)",ans:answerText(PR.it)},$("#fb"));
  PR.tries=1;PR.hints=1;PR.asked=true;if(PR.t1==null)PR.t1=now();PR.t1=Math.max(PR.t1,cur.t0+rushMs(PR.it));save();
  const sk=PR.it.s,has=typeof LESSONS!=="undefined"&&LESSONS[sk];
  $("#fb").innerHTML=`<div class="fb hint"><b>Chị chưa cho xem đáp án ngay đâu.</b> Em đọc gợi ý rồi thử trả lời một lần. Sai thì chị mới hiện đáp án và giải thích.<div style="margin-top:6px">${esc(hintFor(PR.it,null))}</div>${has?`<button class="link small" style="margin-top:6px" onclick="theory('${sk}')">📘 Mở bài học của mục này</button>`:""}</div>`;
  return;}addFlag(PR.it.s,PR.it.id,"em bấm Em không hiểu");if(PR.tries===0)saveNote(PR.it.s,{q:PR.it.sent||PR.it.q,resp:"(em bấm Em không hiểu)",ans:answerText(PR.it)},$("#fb"));save();PR.finalOK=false;showSolution();}
function showSolution(){
 const it=PR.it;lockItem();if(it.t==="mcq"||it.t==="err")markOpts(it,sel);
 // 10/12 (chị): bỏ bước bắt em chọn "Em sai vì sao?" (câu nào sai cũng phải chọn, em hay chọn bừa). Lỗi lấy từ cách chấm
 // (đáp án sai hay gặp) và từ thời gian làm (vội); em chỉ bấm khi đọc lời giải rồi vẫn chưa hiểu.
 const why=PR.cause?`<div class="small" style="margin-top:6px">Lỗi em vừa mắc: <b>${esc(PR.cause)}</b></div>`:"";
 $("#fb").innerHTML=`<div class="fb bad"><b>Đáp án: ${ul(answerText(it))}</b><div style="margin-top:4px">${esc(it.ex)}</div>${why}</div>`;
 selfCode(null);
}
function selfCode(c){
 if(PR.done)return;PR.done=true;
 record(false,true,c);force=PR.it.s;
 const same=SETST||canPick(PR.it.s,"prac");
 $("#act").innerHTML=(same?`<div class="mut small">Câu tiếp theo cùng mục, em làm lại để chốt cách làm đúng.</div><button class="pri big" id="nxt" onclick="nextPrac()">Câu tiếp (cùng mục) →</button>`:`<div class="mut small">${NOREP_DRY}</div><button class="pri big" id="nxt" onclick="nextPrac()">Câu tiếp →</button>`)+
  `<button class="link small" id="notYet" style="margin-top:8px" onclick="stillConfused()">🤔 Em đọc lời giải rồi mà vẫn chưa hiểu</button>`;focusNext();
}
function stillConfused(){
 const it=PR.it,a=S.attempts[S.attempts.length-1];if(a&&a.id===it.id)a.self="K";
 addFlag(it.s,it.id,"đọc lời giải vẫn chưa hiểu");save();
 if(typeof emit==="function"&&typeof SYNC!=="undefined"&&SYNC.on)emit("still_confused",{item:it.id,kp:it.s});
 const has=typeof LESSONS!=="undefined"&&LESSONS[it.s];
 const b=document.getElementById("notYet");if(b)b.outerHTML=`<div class="small mut" style="margin-top:8px">Chị đã ghi lại câu này để giảng cho em.${has?` <button class="link small" onclick="theory('${it.s}')">📘 Mở bài học của mục này</button>`:""}</div>`;
}

/* ---- Kết quả luyện tập ---- */
function results(){
 const row=sk=>{const st=skillStats(sk),m=S.mastery[sk];return`<tr><td>${esc(SKILLS[sk].n)}</td><td>${st.n?`${st.c}/${st.n}`:"–"}</td><td>${m&&m.mastered?'<span class="chipS s-mas">Chắc trên web</span>':""}</td></tr>`;};
 render(`<h1>Kết quả luyện tập</h1>
 <div class="card"><b>Kiến thức</b><table><tr><th>Mục</th><th>Đúng ngay</th><th></th></tr>${activeKPs().map(row).join("")}</table></div>
 <div class="card"><b>Dạng đề</b><table><tr><th>Dạng</th><th>Đúng ngay</th><th></th></tr>${EXAM_SK.map(row).join("")}</table></div>
 <button class="link" onclick="home()">Về trang chính</button>`);
}

/* ---- Xuất dữ liệu ---- */
function exportData(){
 const data=JSON.stringify(Object.assign({},S,{exported:now()}));
 const done=()=>alert("Đã copy kết quả. Em mở Zalo, dán vào tin nhắn gửi chị nhé.");
 if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(data).then(done,()=>showCopy(data));}else showCopy(data);
}
function showCopy(data){
 render(`<h1>Gửi kết quả cho chị</h1><div class="card"><div class="mut">Bấm vào ô dưới, chọn tất cả, copy rồi dán vào Zalo.</div><textarea id="cp" readonly>${esc(data)}</textarea></div><button class="big" onclick="home()">Xong</button>`);
 const t=$("#cp");t.focus();t.select();
}

