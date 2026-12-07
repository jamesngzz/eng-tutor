/* ============ GAMIFICATION: sao, quà, điểm dự đoán, sổ kiến thức, sổ từ ============
   Chị chỉnh các con số ở đây. Sao tính lại từ lịch sử bài làm, nên đổi luật thì sao tự tính lại. */
const STAR_VND=4000;                       // 1 sao = 4.000đ
const STAR_RULES={diag:5,clc:5,kpMastered:2,examSet:2,examSetBonus:1,review:1,dailyCap:20};
const STARS_START={"A6-01":51,"A6-02":39,"A6-03":24,"A6-04":40}; // sao trên lớp tính đến 07/12 (chị cập nhật khi thay đổi)
const SET_N=10;                            // số câu mỗi bộ dạng đề
/* Quà: chị định giá bằng sao. link = Shopee (máy không đọc được giá vì Shopee chặn) */
const GIFTS=[
 {id:"sticker",name:"Sticker",stars:3,emoji:"✨"},
 {id:"truyen",name:"Truyện tranh",stars:5,emoji:"📖"},
 {id:"mk-nho",name:"Móc khoá nhỏ (dưới 20.000đ)",stars:5,emoji:"🔑"},
 {id:"so-be",name:"Sổ tay cute A5/B5 160 trang",note:"Sổ bé, giá 40.000–50.000đ",stars:10,emoji:"📒",link:"https://shopee.vn/product/286792753/29591451375"},
 {id:"so-to",name:"Sổ còng A5/B5 120 trang, thay giấy được",note:"Sổ to, giá 80.000–100.000đ",stars:20,emoji:"📔",link:"https://shopee.vn/product/1280376721/41363232456"},
 {id:"mk-lon",name:"Móc khoá lớn (80.000–100.000đ)",stars:20,emoji:"🗝️"},
 {id:"kuromi",name:"Gấu bông Kuromi 25cm",note:"Chị đang định giá",stars:null,emoji:"🧸",link:"https://shopee.vn/product/138765551/40622251609"}
];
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
 [["R_COMP","Đọc hiểu"],["R_CLOZE","Đọc điền từ"],["VOC","Từ vựng theo unit"],["COMM","Giao tiếp"],["W_CUE","Viết câu từ gợi ý"],["W_RW","Viết lại câu"],["SIGN","Biển báo"],["ERR","Tìm lỗi sai"]].forEach(([sk,n])=>{const o={};o[sk]=.9;const g=predict(S,o)-base;if(g>.05)acts.push({t:"Làm 1 bộ "+SET_N+" câu: "+n,sub:"Luyện dạng đề",gain:g,stars:STAR_RULES.examSet+"–"+(STAR_RULES.examSet+STAR_RULES.examSetBonus),go:`startSet('${sk}')`});});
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
function toast(html,ms){const t=document.createElement("div");t.className="toast";t.innerHTML=html;document.body.appendChild(t);if(!RM&&t.animate)t.animate([{opacity:0,transform:"translate(-50%,-12px)"},{opacity:1,transform:"translate(-50%,0)"}],{duration:220,easing:"ease-out"});setTimeout(()=>t.remove(),ms||2600);}
function starToast(n,why){toast(`<span class="s">★ +${n} sao</span> · ${esc(why)}`,3000);}
function flyNote(fromEl,name){
 const r=(fromEl&&fromEl.getBoundingClientRect)?fromEl.getBoundingClientRect():{left:innerWidth/2-90,top:innerHeight/2};
 const el=document.createElement("div");el.className="flynote";el.textContent="📒 Đã lưu vào Sổ kiến thức: "+name;
 el.style.left=Math.max(8,Math.min(r.left,innerWidth-260))+"px";el.style.top=r.top+"px";el.style.maxWidth="250px";document.body.appendChild(el);
 if(RM||!el.animate){setTimeout(()=>el.remove(),1800);return;}
 const dx=innerWidth-60-parseFloat(el.style.left),dy=10-r.top;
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
function render(h){$("#app").innerHTML=h;window.scrollTo(0,0);}

/* ============ Màn hình: hành trình ============ */
function mainDone(d){d=d||S;return!!(d&&d.kd&&KP_ORDER.every(k=>d.kd.res[k]));}
function clcDone(d){d=d||S;return!!(d&&d.kd&&KP_CLC.every(k=>d.kd.res[k]));}
function goDiag(){if(!S.kd)kdStart();if(S.kd.done&&S.clc&&!clcDone())return clcStart();showKD();}
function onboarding(step){
 const st=STARS_START[S.code]||0;
 const dots=`<div class="dots">${[0,1,2].map(i=>`<i class="${i===step?"on":""}"></i>`).join("")}</div>`;
 if(step===0)return render(`<div class="onb"><div class="emo">👋</div><h1>Chào em! Đây là góc tự ôn thi học kỳ I môn Tiếng Anh của lớp chị Nam.</h1><p class="mut">Ở đây em biết mình vững chỗ nào, hổng chỗ nào, luyện đúng chỗ đó, và kiếm sao để đổi quà.</p><label class="small" for="nk">Em muốn được gọi là gì?</label><input type="text" id="nk" placeholder="Ví dụ: Mèo" value="${esc(S.nick||"")}" maxlength="20">${dots}<button class="pri big" onclick="S.nick=($('#nk').value||'').trim();save();onboarding(1)">Tiếp</button></div>`);
 if(step===1)return render(`<div class="onb"><div class="emo">★</div><h1>Em đang có ${st} sao trên lớp. Ở đây kiếm thêm rất dễ.</h1><ol class="steps3"><li><b>Dò kiến thức</b><div class="mut small">Khoảng 20 phút. Làm xong: +${STAR_RULES.diag} sao, đúng hay sai cũng được.</div></li><li><b>Luyện chỗ hổng</b><div class="mut small">Mỗi mục em làm đúng 3 câu liên tiếp: +${STAR_RULES.kpMastered} sao.</div></li><li><b>Luyện dạng đề</b><div class="mut small">Mỗi bộ ${SET_N} câu: +${STAR_RULES.examSet} sao, đúng ngay từ 8 câu trở lên thêm +${STAR_RULES.examSetBonus}.</div></li><li><b>Đổi quà</b><div class="mut small">Sticker 3 sao, truyện tranh 5 sao, sổ tay 10–20 sao…</div></li></ol>${dots}<button class="pri big" onclick="onboarding(2)">Tiếp</button></div>`);
 return render(`<div class="onb"><div class="emo">✍️</div><h1>Một luật duy nhất: em tự làm.</h1><p>Không mở vở, không hỏi bạn, không tra mạng. Kết quả gửi về chị, và bố mẹ cũng xem.</p><p class="mut">Em làm thật thì máy mới biết đúng chỗ em cần luyện, và điểm dự đoán mới đúng. Sai không bị trừ sao.</p>${dots}<button class="gold big" onclick="S.onboarded=true;save();home()">Em hiểu rồi, bắt đầu</button></div>`);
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
 const due=[...activeKPs(),...EXAM_SK].filter(k=>{const m=S.mastery[k];return m&&m.mastered&&m.stage<3&&m.due<=now();}).length;
 const nNotes=Object.keys(S.notes).length;
 const gl=allGifts().sort((a,b)=>(a.stars??999)-(b.stars??999));
 const stop=(cls,i,title,rw,sub,btn)=>`<div class="stop ${cls}"><span class="dot">${cls==="done"?"✓":i}</span><b>${title}</b><div class="rw">${rw}</div><div class="mut small">${sub}</div>${btn||""}</div>`;
 render(`
 <div class="sky"><div class="hello">Chào ${esc(S.nick||("bạn số "+S.code.replace("A6-","")))}</div><h1>${pr==null?"Bắt đầu bằng bài dò kiến thức nhé.":pr>=9?"Em đang ở mức 9 điểm. Giữ vững nhé!":"Từ "+fmt1(pr)+" lên 9 điểm: chỉ cần vài việc dưới đây."}</h1>
  <div class="starbox"><div><div class="num">★ ${L.total}</div><div class="lbl">sao của em</div></div><button class="gold" onclick="giftsPage()">Đổi quà</button></div>
  ${rulerHTML(pr)}</div>
 <div class="card"><b>${pl.need?"Việc đầu tiên":"Để lên 9 điểm, em làm những việc này"}</b>
  ${pl.acts.length?pl.acts.map(a=>`<div class="todo"><div class="gain">${a.gain!=null?"+"+fmt1(Math.max(.1,a.gain))+"đ":"→"}<small>+${a.stars} ★</small></div><div class="txt"><b>${esc(a.t)}</b><div class="mut small">${esc(a.sub||"")}</div></div><button class="pri" onclick="${a.go}">Làm</button></div>`).join(""):`<div class="mut">Em đã vững các mục. Ôn lại đúng hạn để giữ điểm.</div>`}
  ${!pl.need&&pl.acts.length?`<div class="mut small" style="margin-top:6px">Làm xong các việc trên: điểm ước tính khoảng ${fmt1(pl.reach)}.</div>`:""}
 </div>
 <h2>Lộ trình của em</h2>
 <div class="card"><div class="path">
  ${stop(md?"done":"now",1,"Dò kiến thức ngữ pháp và ngữ âm",`+${STAR_RULES.diag} ★ khi làm xong`,md?"Đã xong.":(S.kd?`Em đã làm ${S.kd.pos} câu.`:"Khoảng 20 phút. Không tính điểm, chỉ để biết em cần luyện gì."),md?`<button class="link small" onclick="kdResult()">Xem bản đồ kiến thức</button>`:`<button class="pri big" onclick="goDiag()">${S.kd?"Làm tiếp":"Bắt đầu"}</button>`)}
  ${S.clc?stop(clcDone()?"done":md?"now":"",2,"Bộ nâng cao (lớp CLC)",`+${STAR_RULES.clc} ★ khi làm xong`,clcDone()?"Đã xong.":"So sánh bằng, so sánh kép, biến đổi câu, phrasal verbs, từ nối.",md&&!clcDone()?`<button class="pri big" onclick="clcStart()">Làm bộ nâng cao</button>`:""):""}
  ${stop(md&&!gaps.length?"done":md?"now":"",S.clc?3:2,"Luyện chỗ hổng kiến thức",`+${STAR_RULES.kpMastered} ★ mỗi mục thạo`,!md?"Mở sau bài dò.":gaps.length?`Còn ${gaps.length} mục cần luyện.${due?` ${due} mục đến hạn ôn lại.`:""}`:"Không còn mục nào cần luyện.",md&&(gaps.length||due)?`<button class="pri big" onclick="startPrac('kp')">Luyện kiến thức</button>`:"")}
  ${stop(md?"now":"",S.clc?4:3,"Luyện theo dạng đề thi",`+${STAR_RULES.examSet}–${STAR_RULES.examSet+STAR_RULES.examSetBonus} ★ mỗi bộ ${SET_N} câu`,md?"Em chọn dạng em thích làm trước.":"Mở sau bài dò.",md?`<button class="${gaps.length?"":"pri "}big" onclick="examMenu()">Chọn dạng đề</button>`:"")}
 </div></div>
 <div class="shelf">
  <button onclick="notesPage()"><b>📒 ${nNotes}</b>Kiến thức em hay sai</button>
  <button onclick="wordsPage()"><b>🔤 ${S.words.length}</b>Sổ từ mới</button>
 </div>
 <h2>Quà</h2>
 <div class="hscroll">${gl.map(giftCard).join("")}</div>
 <button class="link" onclick="giftsPage()">Xem tất cả quà</button>
 <div class="card"><b>Gửi kết quả cho chị</b><div class="mut">Bấm để copy, rồi dán vào Zalo gửi chị.</div><button class="big" onclick="exportData()">Gửi kết quả cho chị</button>
 <div class="row small" style="margin-top:6px"><label><input type="radio" name="wh" value="nha" ${S.where==="nha"?"checked":""}> Em làm ở nhà</label><label><input type="radio" name="wh" value="lop" ${S.where==="lop"?"checked":""}> Đang ở lớp</label></div></div>
 <div class="row small"><button class="link" onclick="starsHistory()">Lịch sử sao</button><button class="link" onclick="teacher()">Chị xem</button><button class="link" onclick="if(confirm('Đổi mã sẽ xoá dữ liệu trên máy này. Tiếp tục?')){localStorage.removeItem(KEY);S=null;home();}">Đổi mã em</button></div>`);
 document.querySelectorAll('input[name=wh]').forEach(r=>r.onchange=e=>{S.where=e.target.value;save();});
}
function giftCard(g){
 const t=stars(),ok=g.stars!=null&&t>=g.stars;
 return`<button class="gift ${ok?"ok":""}" onclick="giftDetail('${g.id}')"><div class="pic">${g.emoji||"🎁"}</div><div class="nm">${esc(g.name)}</div><div class="need">${g.stars==null?"Chị đang định giá":`★ ${g.stars}`}</div>${g.stars!=null?`<div class="bar"><i style="width:${Math.min(100,Math.round(100*t/g.stars))}%"></i></div><div class="pr">${ok?"Đủ sao rồi!":`Còn thiếu ${g.stars-t} sao`}</div>`:""}</button>`;
}
function earnWays(){
 const w=[];
 if(!mainDone())w.push({t:"Làm bài dò kiến thức",n:STAR_RULES.diag,go:"goDiag()",sub:"Khoảng 20 phút"});
 if(S.clc&&mainDone()&&!clcDone())w.push({t:"Làm bộ nâng cao CLC",n:STAR_RULES.clc,go:"clcStart()",sub:"Khoảng 5 phút"});
 const g=mainDone()?kpGaps():[];if(g.length)w.push({t:`Luyện cho thạo 1 mục kiến thức (còn ${g.length} mục)`,n:STAR_RULES.kpMastered,go:"startPrac('kp')",sub:"Đúng 3 câu liên tiếp là thạo"});
 if(mainDone())w.push({t:`Làm 1 bộ ${SET_N} câu dạng đề`,n:STAR_RULES.examSet+"–"+(STAR_RULES.examSet+STAR_RULES.examSetBonus),go:"examMenu()",sub:"Đúng ngay từ 8 câu được thêm sao"});
 return w;
}
function giftDetail(id){
 const g=allGifts().find(x=>x.id===id),t=stars();
 const short=g.stars!=null?g.stars-t:null;
 const ways=earnWays();
 const s=sheet(`<div class="gift" style="border:0;padding:0"><div class="pic" style="height:120px;font-size:64px">${g.emoji||"🎁"}</div></div>
 <h1>${esc(g.name)}</h1>${g.note?`<div class="mut">${esc(g.note)}</div>`:""}
 ${g.stars==null?`<p>Chị đang định giá món này. Em cứ kiếm sao trước nhé.</p>`:short<=0?`<p><b>Em đủ sao rồi!</b> Món này cần ★ ${g.stars}, em đang có ★ ${t}.</p><button class="gold big" onclick="redeem('${g.id}')">Xin đổi quà</button>`:
 `<p>Món này cần <b>★ ${g.stars}</b>. Em đang có ★ ${t}, <b>còn thiếu ${short} sao</b>.</p><b>Cách kiếm sao nhanh nhất</b>${ways.map(w=>`<div class="todo"><div class="gain">+${w.n} ★</div><div class="txt"><b>${esc(w.t)}</b><div class="mut small">${esc(w.sub)}</div></div><button class="pri" onclick="this.closest('.sheet').remove();${w.go}">Làm</button></div>`).join("")}<div class="mut small">Luyện tập được tối đa ${STAR_RULES.dailyCap} sao mỗi ngày.</div>`}
 ${g.link?`<p><a href="${esc(g.link)}" target="_blank" rel="noopener">Xem món này trên ${/tiktok/i.test(g.link)?"TikTok Shop":/shopee/i.test(g.link)?"Shopee":"trang bán"}</a></p>`:""}
 ${g.custom?`<p class="mut small">Quà em tự thêm: giá ${fmtVND(g.price)} → ★ ${g.stars} (1 sao = ${fmtVND(STAR_VND)}).</p><button class="link" onclick="delGift('${g.id}')">Xoá món này khỏi danh sách của em</button>`:""}`);
}
function redeem(id){
 const g=allGifts().find(x=>x.id===id);if(!g||g.stars==null||stars()<g.stars)return;
 if(!confirm(`Đổi ★ ${g.stars} lấy "${g.name}"? Chị sẽ trao quà trên lớp.`))return;
 ensure();S.redeem.push({gid:g.id,name:g.name,stars:g.stars,ts:now(),status:"cho"});save();
 document.querySelectorAll(".sheet").forEach(x=>x.remove());
 toast(`🎁 Đã gửi yêu cầu đổi "${esc(g.name)}". Nhớ bấm Gửi kết quả cho chị.`,3800);giftsPage();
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
 render(`<div class="top"><h1>Đổi quà</h1><button class="link" onclick="home()">Về trang chủ</button></div>
 <div class="card"><div class="starbox" style="background:var(--star-soft);border-color:#EBD38A;color:var(--ink)"><div><div class="num" style="color:#B07E00">★ ${t}</div><div class="lbl">sao của em</div></div></div>
 <div class="mut small" style="margin-top:6px">Sao trên lớp và sao kiếm trên web được cộng chung. Chạm vào một món để xem còn thiếu bao nhiêu.</div></div>
 ${req.length?`<div class="card"><b>Đang chờ chị trao</b>${req.map(x=>`<div class="todo"><div class="txt">${esc(x.r.name)} · ★ ${x.r.stars}</div><button onclick="cancelRedeem(${x.i})">Huỷ</button></div>`).join("")}</div>`:""}
 <button class="pri big" onclick="addGiftForm()">+ Thêm quà mới</button>
 <div class="gifts">${allGifts().sort((a,b)=>(a.stars??999)-(b.stars??999)).map(giftCard).join("")}</div>`);
}
function starsHistory(){
 const L=ledger(S);
 render(`<div class="top"><h1>Lịch sử sao</h1><button class="link" onclick="home()">Về trang chủ</button></div>
 <div class="card"><table><tr><td>Sao trên lớp (tính đến 07/12)</td><td><b>${L.start}</b></td></tr><tr><td>Kiếm được trên web</td><td><b>+${L.earned}</b></td></tr><tr><td>Đã xin đổi quà</td><td><b>−${L.spent}</b></td></tr><tr><td>Còn lại</td><td><b>★ ${L.total}</b></td></tr></table></div>
 <div class="card">${L.ev.length?`<table>${L.ev.map(e=>`<tr><td class="small">${new Date(e.t).toLocaleDateString("vi-VN")}</td><td class="small">${esc(e.why)}</td><td><b>+${e.n}</b></td></tr>`).join("")}</table>`:`<div class="mut">Chưa có sao nào trên web. Làm bài dò kiến thức để nhận ★ ${STAR_RULES.diag} đầu tiên.</div>`}</div>`);
}
function notesPage(){
 ensure();const ks=Object.keys(S.notes).sort((a,b)=>S.notes[b].count-S.notes[a].count);
 render(`<div class="top"><h1>Kiến thức em hay sai</h1><button class="link" onclick="home()">Về trang chủ</button></div>
 <div class="mut">Mỗi lần em sai, quy tắc được lưu vào đây. Đọc lại trước khi luyện, và trước hôm thi.</div>
 ${ks.length?ks.map(k=>{const n=S.notes[k],sk=SKILLS[k];if(!sk)return"";const m=S.mastery[k];return`<div class="note"><div class="top"><b>${esc(sk.n)}</b><span class="cnt">${m&&m.mastered?"Đã thạo ✓":"Sai "+n.count+" lần"}</span></div><div style="margin:6px 0">${esc(sk.hint)}</div>${n.ex?`<div class="small mut">Lần sai gần nhất: <i>${esc((n.ex.q||"").slice(0,90))}</i><br>Em viết: <b>${esc(n.ex.resp||"")}</b> · Đúng: <b>${esc(n.ex.ans||"")}</b></div>`:""}<button class="link small" onclick="practiceSkill('${k}')">Luyện mục này</button></div>`;}).join(""):`<div class="card"><div class="mut">Chưa có gì. Câu nào em sai khi luyện sẽ được lưu vào đây.</div></div>`}`);
}
function wordsPage(){
 ensure();
 render(`<div class="top"><h1>Sổ từ mới</h1><button class="link" onclick="home()">Về trang chủ</button></div>
 <div class="mut">Những từ em đã tra khi đọc bài. Nghĩa ghi theo đúng bài đọc.</div>
 <div class="card">${S.words.length?`<table>${S.words.slice().reverse().map(w=>`<tr><td><b>${esc(w.w)}</b></td><td>${esc(w.m)}</td></tr>`).join("")}</table>`:`<div class="mut">Chưa có từ nào. Khi làm bài đọc, bấm "Em không biết nghĩa 1 từ" để tra.</div>`}</div>`);
}
function practiceSkill(sk){if(SKILLS[sk]&&SKILLS[sk].kp){pracScope="kp";sessionCount=0;SETST=null;force=sk;nextPrac();}else startSet(sk);}
function theory(sk){const s=SKILLS[sk];sheet(`<h1>${esc(s.n)}</h1><p>${esc(s.hint)}</p>`);}

/* ---- Bước 3: menu dạng đề, mỗi bộ SET_N câu ---- */
let SETST=null;
function examMenu(){
 ensure();
 const tile=sk=>{const ss=S.sets.filter(x=>x.sk===sk);const best=ss.length?Math.max(...ss.map(x=>x.first)):null;const n=Math.min(SET_N,ITEMS.filter(i=>i.s===sk).length);return`<button class="sk" onclick="startSet('${sk}')"><b>${esc(SKILLS[sk].n)}</b><div class="meta">${ss.length?`Đã làm ${ss.length} bộ · tốt nhất ${best}/${n}`:`Bộ ${n} câu`}</div><div class="rw">+${STAR_RULES.examSet}–${STAR_RULES.examSet+STAR_RULES.examSetBonus} ★</div></button>`;};
 render(`<div class="top"><h1>Luyện theo dạng đề</h1><button class="link" onclick="home()">Về trang chủ</button></div>
 <div class="mut">Em thích dạng nào thì làm dạng đó trước. Xong mỗi bộ được +${STAR_RULES.examSet} sao, đúng ngay từ 80% số câu được thêm +${STAR_RULES.examSetBonus}.</div>
 <button class="pri big" style="margin-top:10px" onclick="SETST=null;startPrac('exam')">Để máy chọn dạng em cần nhất</button>
 ${PARTS.slice(0,6).map((p,i)=>`<h2>${esc(p)}</h2><div class="grid2">${EXAM_SK.filter(sk=>SKILLS[sk].p===i).map(tile).join("")}</div>`).join("")}`);
}
function startSet(sk){pracScope="exam";sessionCount=0;force=null;SETST={sk,n:Math.min(SET_N,ITEMS.filter(i=>i.s===sk).length),done:0,first:0,t0:now()};nextPrac();}
function finishSet(){
 const s=SETST;SETST=null;ensure();const ts=now();
 const bonus=s.first>=Math.ceil(.8*s.n)?STAR_RULES.examSetBonus:0;
 S.sets.push({sk:s.sk,n:s.n,first:s.first,ts});save();
 giveStars(STAR_RULES.examSet+bonus,"Xong bộ "+SKILLS[s.sk].n+(bonus?" (đúng ngay "+s.first+"/"+s.n+")":""),"set:"+ts);
 render(`<div class="onb" style="min-height:60vh"><div class="emo">${bonus?"🌟":"⭐"}</div><h1>Xong bộ ${esc(SKILLS[s.sk].n)}!</h1><p>Em đúng ngay <b>${s.first}/${s.n}</b> câu.${bonus?" Được thêm sao thưởng.":` Đúng ngay từ ${Math.ceil(.8*s.n)} câu là có thêm ${STAR_RULES.examSetBonus} sao.`}</p>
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
 let h=diag?"":(PARTS[SKILLS[it.s].p]!==SKILLS[it.s].n?`<span class="part">${PARTS[SKILLS[it.s].p]}</span>`:"")+`<span class="part">${esc(SKILLS[it.s].n)}</span>`;
 if(it.pas)h+=`<div class="passage">${esc(PASSAGES[it.pas])}</div>`+(diag?"":glossBox(it.pas));
 if(it.sign)h+=`<div><span class="sign">${esc(it.sign)}</span></div>`;
 if(it.t==="err"){
  h+=`<div class="q">${esc(it.q)}</div><div class="q err">${esc(it.sent).replace(/\{([A-D])\|(.+?)\}/g,"<b>$1</b><u>$2</u>")}</div>`;
  h+=["A","B","C","D"].map(L=>{const m=it.sent.match(new RegExp("\\{"+L+"\\|(.+?)\\}"));return`<button class="opt" data-v="${L}">${L}. ${esc(m?m[1]:"")}</button>`;}).join("");
 }else if(it.t==="mcq"){
  h+=`<div class="q" style="white-space:pre-line">${ul(it.q)}</div>`;
  h+=opts.order.map((o,k)=>`<button class="opt" data-v="${esc(o)}">${"ABCD"[k]}. ${ul(o)}</button>`).join("");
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
function startPrac(scope){pracScope=scope;sessionCount=0;force=null;nextPrac();}
function nextPrac(){
 if(SETST&&SETST.done>=SETST.n)return finishSet();
 const pk=SETST?{sk:SETST.sk,mode:"prac"}:pickSkill(pracScope);
 if(!pk){render(`<h1>${pracScope==="kp"?"Xong phần luyện kiến thức! 🎉":"Hết câu cần luyện hôm nay"}</h1><div class="card">${pracScope==="kp"?"Em đã luyện hết các mục kiến thức cần luyện. Sang Bước 3: luyện theo dạng đề thi.":"Em quay lại vào ngày mai để ôn lại nhé."}</div><button class="pri big" onclick="${pracScope==="kp"?"startPrac('exam')":"home()"}">${pracScope==="kp"?"Sang Bước 3":"Về trang chính"}</button><button class="link" onclick="home()">Về trang chính</button>`);return;}
 const {sk,mode}=pk;lastSkill=sk;
 const it=pickItem(sk);curOpts=prepOpts(it);
 PR={it,mode,tries:0,hints:0,done:false,resps:[]};
 cur={id:it.id,t0:now(),tabs:0};
 const m=mas(sk);const au=SKILLS[sk].kp&&kpStatus(sk)==="AU";
 render(`<div id="dock" class="dock"></div><div class="top" style="padding-right:96px"><b>${SETST?esc(SKILLS[sk].n)+" · câu "+(SETST.done+1)+"/"+SETST.n:mode==="review"?"Ôn lại":pracScope==="kp"?"Bước 2 · Luyện kiến thức":"Bước 3 · Luyện dạng đề"}</b></div>
 ${SETST?`<div class="bar"><i style="width:${Math.round(100*SETST.done/SETST.n)}%"></i></div>`:`<div class="mut small">Chuỗi đúng: <span class="streak">${m.streak}</span>/3${SKILLS[sk].kp?" · thạo được +"+STAR_RULES.kpMastered+" ★":""}</div>`}
 ${au?`<div class="fb hint small">Mục này em biết nhưng hay ẩu. Trước khi bấm Kiểm tra, em đọc lại câu và soát chính tả một lượt.</div>`:""}
 <div class="card" id="ic">${itemHTML(it,curOpts,false)}
 <div id="fb"></div>
 <div id="act"><button class="pri big" id="chk" onclick="pracCheck()">Kiểm tra</button>
 <div class="row"><button class="link small" onclick="dontUnderstand()">Em không hiểu</button><button class="link small" style="text-align:right" onclick="theory('${sk}')">Xem lý thuyết</button></div></div></div>
 <div class="row"><button class="link" onclick="SETST=null;home()">Tạm nghỉ</button><span class="mut small" style="text-align:right">Hôm nay: ${sessionCount} câu</span></div>`);
 bindItem(it);dock();
}
function lockItem(){document.querySelectorAll(".opt,.tile").forEach(b=>b.disabled=true);const ti=$("#ti");if(ti)ti.disabled=true;}
function markOpts(it,resp){document.querySelectorAll(".opt").forEach(b=>{if(b.dataset.v===it.ans)b.classList.add("right");else if(b.dataset.v===resp)b.classList.add("wrong");});}
function record(ok1,sol,selfc){
 const it=PR.it;
 S.attempts.push({id:it.id,s:it.s,mode:PR.mode,scope:pracScope,ts:now(),first:ok1,correct:PR.finalOK,resp:PR.resps.join(" | "),cause:PR.cause||null,hints:PR.hints,sol,self:selfc||null,guess:false,ms:now()-cur.t0,tabs:cur.tabs,where:S.where,sup:S.where==="lop"});
 const m=mas(it.s);
 if(PR.mode==="review"){if(ok1){m.stage++;m.due=now()+(m.stage===2?5*DAY:0);}else{m.mastered=null;m.stage=0;m.streak=0;}}
 else{if(ok1){m.streak++;if(m.streak>=3&&!m.mastered){m.mastered=now();m.stage=1;m.due=now()+2*DAY;PR.newMas=true;}}else m.streak=0;}
 if(SETST&&it.s===SETST.sk){SETST.done++;if(ok1)SETST.first++;}
 const last2=S.attempts.filter(a=>a.s===it.s&&a.mode!=="diag").slice(-2);
 if(last2.length===2&&last2.every(a=>!a.first)){addFlag(it.s,it.id,"sai 2 câu liên tiếp");S.cool[it.s]=sessionCount+6;}
 sessionCount++;save();
 if(PR.newMas&&SKILLS[it.s].kp)giveStars(STAR_RULES.kpMastered,"Thạo mục "+SKILLS[it.s].n,"mas:"+it.s);
 if(PR.mode==="review"&&ok1)giveStars(STAR_RULES.review,"Ôn lại đúng hạn: "+SKILLS[it.s].n,"rev:"+it.s+":"+m.stage);
 dock();
}
function addFlag(s,id,reason){S.flags.push({s,id,reason,ts:now(),res:false});}
function pracCheck(){
 if(!respOK())return;
 const it=PR.it;PR.resps.push(String(sel));
 const g=grade(it,sel);
 if(g.ok){
  PR.finalOK=true;lockItem();if(it.t==="mcq"||it.t==="err")markOpts(it,sel);
  const first=PR.tries===0;record(first,false,null);
  if(!first)force=it.s;
  $("#fb").innerHTML=`<div class="fb ok"><b>${first?"Đúng rồi!":"Đúng rồi, lần này em sửa được."}</b> ${esc(it.ex)}${PR.newMas?`<div style="margin-top:6px">⭐ Em đã <b>thạo ở nhà</b> mục này. Hai ngày nữa máy sẽ hỏi lại.</div>`:""}${!first?'<div class="small mut" style="margin-top:6px">Câu tiếp theo cùng mục để em chốt lại cách làm.</div>':""}</div>`;
  $("#act").innerHTML=`<button class="pri big" onclick="nextPrac()">Câu tiếp</button>`;
  return;
 }
 if(!PR.cause)PR.cause=g.cause||null;
 PR.tries++;
 if(PR.tries===1){
  PR.hints=1;
  if(it.t==="mcq"||it.t==="err"){document.querySelectorAll(".opt").forEach(b=>{if(b.dataset.v===sel){b.classList.add("wrong");b.disabled=true;}});}
  $("#fb").innerHTML=`<div class="fb hint"><b>Chưa đúng. Gợi ý:</b> ${esc(SKILLS[it.s].hint)}<div class="small" style="margin-top:4px">Em làm lại một lần nữa nhé.</div></div>`;
  saveNote(it.s,{q:it.sent||it.q,resp:PR.resps[PR.resps.length-1],ans:answerText(it)},$("#fb"));
  if(it.t==="ord")ordReset();
  sel=(it.t==="txt"&&$("#ti"))?$("#ti").value:null;document.querySelectorAll(".opt").forEach(x=>x.classList.remove("sel"));
  return;
 }
 PR.finalOK=false;showSolution();
}
function dontUnderstand(){if(PR.done)return;addFlag(PR.it.s,PR.it.id,"em bấm Em không hiểu");if(PR.tries===0)saveNote(PR.it.s,{q:PR.it.sent||PR.it.q,resp:"(em bấm Em không hiểu)",ans:answerText(PR.it)},$("#fb"));save();PR.finalOK=false;showSolution();}
function showSolution(){
 const it=PR.it;lockItem();if(it.t==="mcq"||it.t==="err")markOpts(it,sel);
 $("#fb").innerHTML=`<div class="fb bad"><b>Đáp án: ${ul(answerText(it))}</b><div style="margin-top:4px">${esc(it.ex)}</div></div>
 <div style="margin-top:8px"><b>Em sai vì sao?</b> (chọn một)</div>
 <div class="row codes" style="margin-top:6px">
 <button onclick="selfCode('K')">Chưa biết quy tắc / từ này</button>
 <button onclick="selfCode('B')">Bị bẫy, đọc sót dấu hiệu</button>
 <button onclick="selfCode('A')">Ẩu, sai chính tả</button>
 <button onclick="selfCode('D')">Em đoán</button></div>`;
 $("#act").innerHTML="";
}
function selfCode(c){
 if(PR.done)return;PR.done=true;
 record(false,true,c);force=PR.it.s;
 $("#act").innerHTML=`<div class="mut small">Câu tiếp theo cùng mục, em làm lại để chốt cách làm đúng.</div><button class="pri big" onclick="nextPrac()">Câu tiếp (cùng mục)</button>`;
 document.querySelectorAll(".codes button").forEach(b=>b.disabled=true);
}

/* ---- Kết quả luyện tập ---- */
function results(){
 const row=sk=>{const st=skillStats(sk),m=S.mastery[sk];return`<tr><td>${esc(SKILLS[sk].n)}</td><td>${st.n?`${st.c}/${st.n}`:"–"}</td><td>${m&&m.mastered?'<span class="chipS s-mas">Đã thạo</span>':""}</td></tr>`;};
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

/* ---- Chị xem ---- */
const TKEY="anh6hk1_teacher_v2";
function tLoad(){try{return JSON.parse(localStorage.getItem(TKEY))||{}}catch(e){return{}}}
function teacher(){
 const db=tLoad();const codes=Object.keys(db).sort();
 let h=`<h1>Chị xem</h1>
 <div class="card"><b>Mở dữ liệu</b><div class="mut small">Dán đoạn kết quả em gửi qua Zalo (mỗi lần một em). Dữ liệu chỉ lưu trên máy này.</div>
 <textarea id="imp" placeholder='{"app":"anh6-hk1",...}'></textarea><button class="pri big" onclick="tImport()">Thêm dữ liệu</button></div>`;
 if(codes.length){
  const st=(d,kp)=>d.kd&&d.kd.res&&d.kd.res[kp]?(d.kd.res[kp].status||classify(d.kd.res[kp].probes,kp)):null;
  h+=`<div class="card"><b>Bước 1 · Bản đồ kiến thức</b><div class="mut small">Vững (đúng ngay) · Biết nhưng ẩu (sai rồi tự sửa được hoặc gõ nhầm, câu kiểm tra lại đúng) · Cần chị/AI đọc (lỗi lạ không khớp nguyên nhân nào, hoặc câu bấm nút 1 đúng 1 sai) · Hổng (sai, được bảo xem lại vẫn không sửa, lỗi khớp nguyên nhân kiến thức). ● = bài giấy 07/12 từng sai mục này</div><div style="overflow-x:auto"><table><tr><th>Mục kiến thức</th>${codes.map(c=>`<th>${esc(c)}</th>`).join("")}</tr>`;
  const tRows=KP_ORDER.concat(KP_CLC.filter(kp=>codes.some(c=>db[c].kd&&db[c].kd.res&&db[c].kd.res[kp])));
  for(const kp of tRows){h+=`<tr><td>${esc(KPS[kp].n)}${KPS[kp].clc?" <span class=\"part\">CLC</span>":""}</td>${codes.map(c=>`<td>${chip(st(db[c],kp)).replace("Chưa có dữ liệu","–")}${(STUDENTS[c]||[]).includes(kp)?" ●":""}</td>`).join("")}</tr>`;}
  h+=`</table></div></div>`;
  for(const c of codes){
   const d=db[c];
   const kdRows=KP_ORDER.concat(KP_CLC).filter(kp=>{const s=st(d,kp);return s&&s!=="VUNG";});
   h+=`<div class="card"><b>${esc(c)}</b> <span class="mut small">· Bước 1 ${d.kd&&d.kd.done?"xong":"chưa xong"}</span>
   ${kdRows.length?`<table>${kdRows.map(kp=>{const r=d.kd.res[kp];return`<tr><td class="small"><b>${esc(KPS[kp].n)}</b> ${chip(st(d,kp))}<br><span class="mut">${esc(whyText(r.probes))}</span>${r.probes.map(p=>{const it=BYID[p.id];return p.out==="R"?"":`<div style="margin-top:4px">${esc(it?it.q:p.id)}<br>Em: <b>${esc(p.resp)}</b>${p.resp2?` → <b>${esc(p.resp2)}</b>`:""} · Đúng: ${it?esc(answerText(it)):""}${p.cause?` · <i>${esc(p.cause)}</i>`:""} · ${Math.round(p.ms/1000)}s${p.tabs?` · rời tab ${p.tabs}`:""}</div>`;}).join("")}</td></tr>`}).join("")}</table>`:(d.kd&&d.kd.done?`<div class="small">Vững tất cả các mục.</div>`:"")}
   ${d.flags.filter(f=>!f.res).length?`<div class="small" style="color:var(--bad);margin-top:4px">⚑ Cờ khi luyện: ${d.flags.filter(f=>!f.res).map(f=>esc(SKILLS[f.s]?SKILLS[f.s].n:f.s)+" ("+esc(f.reason)+")").join("; ")}</div>`:""}
   ${tPracSummary(d)}
   ${tGameSummary(d)}
   <button class="link small" onclick="tDel('${esc(c)}')">Xoá dữ liệu em này</button></div>`;
  }
  h+=`<div class="card"><b>Dữ liệu gộp cho Claude đọc</b><div class="mut small">Copy rồi dán vào chat của project.</div><button class="big" onclick="tCopyAll()">Copy dữ liệu gộp</button></div>`;
 }
 h+=`<div class="card"><b>Bài kiểm tra giấy 07/12</b><div class="mut small">Phiếu ôn ngữ pháp nâng cao. [HK1] = trùng phạm vi học kỳ I. Đã gộp vào "Copy dữ liệu gộp".</div>${Object.keys(PAPER).map(c=>`<details style="margin-top:6px"><summary class="small"><b>${esc(c)}</b> · ${PAPER[c].wrong.length} chỗ sai · ${PAPER[c].wrong.filter(w=>w.indexOf("[HK1")===0).length} chỗ thuộc HK1</summary><div class="small mut" style="margin:4px 0">${esc(PAPER[c].note)}</div><ul class="small">${PAPER[c].wrong.map(w=>`<li>${esc(w)}</li>`).join("")}</ul></details>`).join("")}</div>`;
 h+=`<div class="card"><b>Xoá dữ liệu thử</b><div class="mut small">Xoá toàn bộ dữ liệu web Anh 6 trên trình duyệt này: bài làm thử, dữ liệu chị đã dán, chế độ CLC.</div><button class="big" onclick="if(confirm('Xoá toàn bộ dữ liệu trên máy này?')){wipeAll();}">Xoá toàn bộ dữ liệu trên máy này</button></div>`;
 h+=`<button class="link" onclick="home()">← Về</button>`;
 render(h);
}
function tGameSummary(d){
 ensure(d);const L=ledger(d),pr=predict(d);
 const req=d.redeem.filter(r=>r.status==="cho");
 const nt=Object.keys(d.notes).sort((a,b)=>d.notes[b].count-d.notes[a].count).slice(0,6);
 return`<div class="small" style="margin-top:6px">★ Sao: trên lớp ${L.start} + web ${L.earned} − xin đổi ${L.spent} = <b>${L.total}</b>${pr!=null?` · Điểm dự đoán ${fmt1(pr)}`:""}${d.nick?` · Tên gọi: ${esc(d.nick)}`:""}</div>
 ${req.length?`<div class="small" style="color:var(--amber);font-weight:700">🎁 Xin đổi: ${req.map(r=>esc(r.name)+" (★"+r.stars+", "+new Date(r.ts).toLocaleDateString("vi-VN")+")").join("; ")}</div>`:""}
 ${(d.myGifts||[]).length?`<div class="small">🎁 Quà em tự thêm: ${d.myGifts.map(g=>esc(g.name)+" ("+fmtVND(g.price)+" → ★"+g.stars+")").join("; ")}</div>`:""}
 ${d.words.length?`<div class="small">🔤 Từ đã tra (${d.words.length}): ${d.words.map(w=>esc(w.w)).join(", ")}</div>`:""}
 ${nt.length?`<div class="small">📒 Hay sai: ${nt.map(k=>esc(SKILLS[k]?SKILLS[k].n:k)+" ×"+d.notes[k].count).join("; ")}</div>`:""}`;
}
function tPracSummary(d){
 const pr=d.attempts.filter(a=>a.mode!=="diag");if(!pr.length)return"";
 const by={};pr.forEach(a=>{(by[a.s]=by[a.s]||{n:0,c:0}).n++;if(a.first)by[a.s].c++;});
 const codesCnt={K:0,B:0,A:0,D:0};pr.forEach(a=>{if(a.self)codesCnt[a.self]++;});
 return`<details style="margin-top:6px"><summary class="small">Luyện tập: ${pr.length} câu · tự gắn lỗi K ${codesCnt.K} / B ${codesCnt.B} / A ${codesCnt.A} / đoán ${codesCnt.D}</summary><table>${Object.keys(by).map(s=>`<tr><td class="small">${esc(SKILLS[s]?SKILLS[s].n:s)}</td><td class="small">${by[s].c}/${by[s].n}${d.mastery[s]&&d.mastery[s].mastered?" ★":""}</td></tr>`).join("")}</table></details>`;
}
function wipeAll(){try{["anh6hk1_v1","anh6hk1_v2","anh6hk1_teacher","anh6hk1_teacher_v2","anh6_clc"].forEach(k=>localStorage.removeItem(k));}catch(e){}S=null;location.href=location.pathname;}
function tImport(){
 const raw=$("#imp").value.trim();if(!raw)return;
 let d;try{d=JSON.parse(raw);}catch(e){return alert("Dữ liệu không đúng định dạng. Cần copy đầy đủ đoạn bắt đầu bằng { và kết thúc bằng }.");}
 if(d.app!=="anh6-hk1")return alert("Đây không phải dữ liệu của trang ôn Tiếng Anh 6.");
 const db=tLoad();db[d.code]=d;localStorage.setItem(TKEY,JSON.stringify(db));teacher();
}
function tDel(c){const db=tLoad();delete db[c];localStorage.setItem(TKEY,JSON.stringify(db));teacher();}
function tCopyAll(){
 const db=tLoad();
 const out={app:"anh6-hk1-class",exported:new Date().toISOString(),paper_07_12:PAPER,kps:Object.fromEntries(Object.keys(KPS).map(k=>[k,(KPS[k].clc?"[CLC] ":"")+KPS[k].n])),students:Object.values(db).map(d=>({code:d.code,kd_done:!!(d.kd&&d.kd.done),kd:d.kd?Object.fromEntries(Object.entries(d.kd.res).map(([kp,r])=>[kp,{status:r.status||classify(r.probes,kp),probes:r.probes.map(p=>Object.assign({},p,{q:BYID[p.id]?BYID[p.id].q:"",key:BYID[p.id]?answerText(BYID[p.id]):""}))}])):null,flags:d.flags,mastery:d.mastery,nick:d.nick||null,stars:ledger(d),predict:predict(d),words:d.words||[],notes:d.notes||{},sets:d.sets||[],redeem:d.redeem||[],practice:d.attempts.filter(a=>a.mode!=="diag").map(a=>{const it=BYID[a.id];return Object.assign({},a,{q:it?(it.sent||it.q):"",key:it?answerText(it):""});})}))};
 const s=JSON.stringify(out);
 if(navigator.clipboard&&window.isSecureContext)navigator.clipboard.writeText(s).then(()=>alert("Đã copy."),()=>showCopy(s));else showCopy(s);
}

home();
