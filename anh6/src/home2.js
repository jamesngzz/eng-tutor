/* ============ TRANG CHỦ BẢN 2 (16/12, chị: "trang chủ rối, quá nhiều thẻ") ============
   Chỉ khi đăng nhập (SYNC.on). Bản không đồng bộ (mở file, golden) giữ trang chủ cũ của app.js.
   Một chỗ vẽ cả trang (h2Paint), ghép từ dữ liệu / hàm sẵn có; không đổi luật, sao, engine, nhiệm vụ, đề thi thử.
   - Cột trái (≈60%): "Việc tiếp theo" = MỘT thẻ, MỘT nút chính, theo thứ tự ưu tiên h2Pick():
       bài dò → (CLC) bộ nâng cao → đề thi thử đang làm dở (đồng hồ đang chạy) → ô tiếp theo của nhiệm vụ
       → đề thi thử (chưa đủ mkDaily() đề hôm nay) → bộ đề gợi ý chưa làm hôm nay → "Hôm nay em xong rồi".
     Dưới: "Làm thêm" (≤ 4 dòng, mỗi dòng một việc + sao), một dòng sao chờ khi cần, link "Luyện theo dạng đề".
     Thẻ kịch bản thử (testkit, chỉ A6-99) ở cuối cột trái.
   - Cột phải (≈40%): điểm dự đoán (+ "Phần em mất nhiều điểm nhất"), sao + Đổi quà (+ sao chờ), nhiệm vụ hôm nay
     (khi nó không phải việc chính), mục tiêu tuần, mục tiêu lớp, sổ, ở nhà / ở lớp, Lịch sử sao, Đăng xuất.
   - Điểm dự đoán: ≥ 1 đề thi thử → luật đề thi thử (mkPred). 0 đề → "Điểm tạm tính" = công thức cũ predict(S, {})
     (bài dò + tỉ lệ bộ đề). Chỉ là chữ trên trang chủ: predict(S) (sự kiện predict, plan9) giữ nguyên.
   Những hàm cũ tự chèn thẻ (misHomeCard, mkHome, v3HomeCards, v4HomeTidy, kbCard) được trỏ về h2Paint khi đăng nhập:
   dữ liệu tải xong (anh_today, anh_mocks, anh_goals) thì vẽ lại cả trang, các thẻ luôn đúng chỗ. */
const H2={busy:0,viewed:{}};
function h2On(){return!!(SYNC.on&&S);}
function h2Pred(){
 const p=typeof mkPred==="function"?mkPred():null;
 if(p)return{kind:"mock",score:p.score,p};
 if(!mainDone())return null;
 const e=predict(S,{});return e==null?null:{kind:"est",score:e};
}
function h2RecLeft(){
 const r=V3.rec;if(!r||r.day!==vnDay())return null;
 const t=vnDay(),done=new Set((S.sets||[]).filter(x=>vnDay(x.ts)===t).map(x=>x.sk));
 return(r.skills||[]).filter(k=>SKILLS[k]&&!done.has(k)&&pickCount(k,"set")>=NOREP.setMin);
}
function h2MockOpen(){return mainDone()&&mkStartedToday()<mkDaily();}
/* việc chính */
function h2Pick(){
 if(!mainDone())return"diag";
 if(S.clc&&!clcDone())return"clc";
 if(mkLocal())return"mockdoing";
 const d=misToday();
 if(!d)return"misload";
 if(!allDone()&&misNext())return"mis";
 if(h2MockOpen())return"mock";
 const rl=h2RecLeft();
 if(rl&&rl.length)return"rec";
 if(!rl)return"free";   // chưa tải được gợi ý hôm nay: chưa nói "xong rồi"
 return"done";
}
const h2Btn=(id,go,txt)=>`<button class="pri big h2-go" id="${id}" onclick="${go}">${txt}</button>`;
function h2Cells(big){
 const parts=misParts(),chest=v4R("chest"),done=allDone();
 const cell=p=>{const s=partState(p),open=partOpen(p),pn=v4R("mis_p"+p);
  return`<button class="mis-cell ${s}" id="misCell${p}" ${open||s==="done"?"":"disabled"} onclick="misGo(${p})" aria-label="Ô ${p} ${PART_NAME[p]}"><span class="c">${s==="done"?"✓":CIRC[p]}</span><span class="nm">${PART_NAME[p]}</span>${big?`<span class="st">${s==="done"?"Xong":s==="sent"?"Đang ghi sao…":s==="doing"?"Đang làm":pn?"+"+pn+" ⭐":""}</span>`:""}</button>`;};
 return`<div class="mis-cells h2-cells" style="--n:${parts.length+1}">${parts.map(cell).join("")}<div class="h2-chest${done?" done":""}" id="misChest"><span class="c">🎁</span><span class="nm">${done?"Đã mở rương":"Rương"}</span>${big&&chest?`<span class="st">${done?"✓":"+"+chest+" ⭐"}</span>`:""}</div></div>`;
}
function h2MisWhy(){const n=misParts().length,p=v4R("mis_p1"),c=v4R("chest");return(p?`Mỗi ô +${p} ⭐`:"")+(c?`${p?", x":"X"}ong cả ${n} ô mở rương +${c} ⭐`:"");}
function h2MisExtra(){   // dòng phụ của thẻ nhiệm vụ: lỗi xin sao, bài viết giấy
 const d=misToday(),st=v4Today(),fail=st?Object.keys(st.fail||{}).map(k=>st.fail[k]).filter(Boolean)[0]:null;
 const wr=d&&d.writing&&d.writing.due?d.writing:null,wp=wr&&(wr.prompt||(d.assigned&&d.assigned.finish_prompt));
 return(fail&&!allDone()?`<div class="small mis-bad">${esc(fail)}</div>`:"")
  +(wr?`<div class="mis-write" id="misWrite"><b>✍️ Bài viết giấy:</b> ${wp?esc(wp)+" ":""}<b>Chụp gửi chị qua Zalo trước 21:00.</b></div>`:"");
}
function h2Next(k){
 const head=(id,emo,t)=>`<div class="card h2-next" id="${id}"><div class="h2-lbl">Việc tiếp theo</div><div class="h2-t">${emo} ${t}</div>`;
 if(k==="diag")return head("nextCard","🚀","Làm bài dò kiến thức")
  +`<div class="h2-why">${S.kd?`Em đã làm ${S.kd.pos} câu. `:""}Khoảng 20 phút, tự làm, không mở vở.${v4R("diag")?` Làm xong: +${v4R("diag")} ⭐`:""}</div>`
  +h2Btn("nextBtn","goDiag()",S.kd?"Làm tiếp":"Bắt đầu")+`</div>`;
 if(k==="clc")return head("nextCard","🚀","Bộ nâng cao (lớp CLC)")
  +`<div class="h2-why">Khoảng 5 phút.${v4R("clc")?` Làm xong: +${v4R("clc")} ⭐`:""}</div>`+h2Btn("nextBtn","clcStart()","Làm bộ nâng cao")+`</div>`;
 if(k==="mockdoing")return head("mockCard","📝","Đề thi thử đang làm dở")
  +`<div class="h2-why mk-doing">Em đang làm dở một đề · còn <b id="mkLeftHome">${mkClock(mkLeft())}</b></div>`+h2Btn("mockBtn","mkShow()","Làm tiếp đề thi thử")+`</div>`;
 if(k==="misload")return`<div class="card h2-next" id="misCard"><div class="h2-lbl">Việc tiếp theo</div><div class="h2-t">📌 Nhiệm vụ hôm nay</div>
  <div class="h2-why">${MIS.err?"Chưa tải được nhiệm vụ hôm nay. Em kiểm tra mạng (wifi hoặc 4G) rồi bấm Tải lại.":"Chị đang tải nhiệm vụ hôm nay…"}</div>
  ${MIS.err?`<button class="big h2-go" onclick="MIS.at=0;misLoad()">Tải lại</button>`:`<div class="h2-ph" aria-hidden="true"></div>`}</div>`;
 if(k==="mis"){const nx=misNext(),d=misToday();
  return head("misCard","📌","Nhiệm vụ hôm nay"+(d.weekend?" · cuối tuần nhẹ":""))+h2Cells(true)
   +`<div class="h2-why">${h2MisWhy()}</div>${h2MisExtra()}`
   +h2Btn("misGoBtn","misStart()",`${partState(nx)==="doing"?"Làm tiếp":"Làm"} ô ${CIRC[nx]} ${PART_NAME[nx]}`)+`</div>`;}
 if(k==="mock"){const s=mkStars();
  return head("mockCard","📝","Làm đề thi thử")
   +`<div class="h2-why">${mkMinutes()} phút, như đề thi học kỳ, toàn câu em chưa làm.${s?` +${s} ⭐ mỗi đề (làm từ ${Math.round(mkMinTime()*mkMinutes())} phút, trả lời từ ${Math.round(100*mkMinAns())}% số câu).`:""}</div>
   <div class="small" id="mockToday">Hôm nay: đã làm <b>${mkStartedToday()}/${mkDaily()}</b> đề · <b>${mkTodayCount()}</b> đề có sao</div>`
   +h2Btn("mockBtn","mockIntro()","Làm đề thi thử")+`</div>`;}
 if(k==="rec"){const sk=h2RecLeft()[0],n=v4R("exam_set_rec");
  return head("nextCard","💡",`Bộ đề gợi ý: ${esc(SKILLS[sk].n)}`)
   +`<div class="h2-why">${SET_N} câu em chưa làm, chị chọn cho em hôm nay.${n?` +${n} ⭐`:""}</div>`+h2Btn("nextBtn",`startSet('${sk}')`,"Làm bộ đề")+`</div>`;}
 if(k==="free"){const n=v4R("exam_set_free");
  return head("nextCard","📝","Luyện theo dạng đề")+`<div class="h2-why">Em chọn một dạng đề, mỗi bộ ${SET_N} câu.${n?` +${n} ⭐ mỗi bộ`:""}</div>`+h2Btn("nextBtn","examMenu()","Chọn dạng đề")+`</div>`;}
 return`<div class="card h2-next h2-done" id="nextCard"><div class="h2-lbl">Việc tiếp theo</div><div class="h2-t">Hôm nay em xong rồi 🎉</div>
 <div class="h2-why">Em đã làm đủ việc hôm nay. Nghỉ ngơi nhé, mai chị có nhiệm vụ mới.</div></div>`;
}
/* "Làm thêm": các việc còn lại, không trùng việc chính, tối đa 4 dòng */
function h2Row(id,emo,t,rw,go,dis){
 return dis?`<div class="h2-row off"${id?` id="${id}"`:""}><span class="e">${emo}</span><span class="t">${t}</span><span class="rw">${rw}</span></div>`
  :`<button class="h2-row"${id?` id="${id}"`:""} onclick="${go}"><span class="e">${emo}</span><span class="t">${t}</span><span class="rw">${rw}</span><span class="ar" aria-hidden="true">›</span></button>`;
}
function h2More(k){
 if(!mainDone())return"";
 const rows=[],d=misToday(),done=allDone(),rec=v4R("exam_set_rec");
 if(k==="clc"||k==="mockdoing"){if(d&&!done&&misNext())rows.push(h2Row("misMore","📌","Nhiệm vụ hôm nay",`ô ${CIRC[misNext()]}`,"misStart()"));}
 const rl=h2RecLeft()||[];
 rl.filter((sk,i)=>!(k==="rec"&&i===0)).forEach(sk=>rows.push(h2Row(null,"💡",`Bộ đề gợi ý: ${esc(SKILLS[sk].n)}`,rec?`+${rec} ⭐`:"",`startSet('${sk}')`)));
 if(k!=="mock"&&k!=="mockdoing"){const s=mkStars();
  rows.push(mkStartedToday()>=mkDaily()?h2Row("mockCard","📝",`Đề thi thử: hôm nay em đã làm đủ ${mkDaily()} đề thi thử. Mai em làm tiếp nhé.`,"",null,true)
   :`<div id="mockCard">${h2Row("mockBtn","📝",`Đề thi thử ${mkMinutes()} phút · hôm nay đã làm ${mkStartedToday()}/${mkDaily()} đề`,s?`+${s} ⭐`:"","mockIntro()")}</div>`);}
 if(done)rows.push(h2Row("misExtraBtn","🧩","Luyện thêm chỗ hổng","không có sao","misExtra()"));
 const p3=!d||partFinishedLocal(3)||!misParts().includes(3);
 rows.push(p3?h2Row("vocabMore","🔤","Luyện thêm từ vựng","không có sao","startVocab()"):h2Row("wordsMore","🔤",`Sổ từ mới (${S.words.length} từ)`,"","wordsPage()"));
 const pend=d&&!done&&(rl.length||k==="mock"||rows.some(r=>/mockBtn/.test(r)));
 return`<div class="card h2-more" id="moreCard"><div class="card-h">Làm thêm</div>${rows.slice(0,4).join("")}
 ${pend?`<div class="small h2-pend">Làm bộ đề, đề thi thử trước khi xong nhiệm vụ: sao là sao chờ.</div>`:""}
 <button class="link small" id="examLink" onclick="examMenu()">Luyện theo dạng đề ›</button></div>`;
}
/* cột phải */
function h2PredCard(){
 const p=h2Pred(),pos=p?Math.max(3,Math.min(100,p.score*10)):0;
 const bar=`<div class="h2-bar" aria-hidden="true">${p?`<i style="width:${pos}%"></i>`:""}<s style="left:90%"></s></div><div class="h2-scale"><span>0</span><span>Mục tiêu 9</span><span>10</span></div>`;
 let h=`<div class="card h2-pred" id="predCard"><div class="card-h">🎯 Điểm dự đoán</div>`;
 if(!p)h+=`<div class="h2-score"><b>?</b></div>${bar}<div class="mut small">${mainDone()?"Làm đề thi thử đầu tiên để biết điểm.":"Làm bài dò kiến thức để biết điểm dự đoán."}</div>`;
 else if(p.kind==="est")h+=`<div class="h2-score"><b>${fmt1(p.score)}</b><span class="tag">tạm tính</span></div>${bar}
  <div class="small" id="estPred">Điểm tạm tính ${fmt1(p.score)} (từ bài dò và bộ đề) · làm 1 đề thi thử để biết điểm sát hơn</div>`;
 else{const last=mkDone()[0];h+=`<div class="h2-score"><b>${mkF(p.score)}</b><span>/ 10</span></div>${bar}
  <div class="mut small" id="mkPred">Dựa trên ${p.p.n} đề thi thử gần nhất${last?` · đề gần nhất ${v3Date(last.day)}: ${mkF(last.score)} điểm · <button class="link small" onclick="mkResult('${esc(last.mock_id)}')">Xem lại</button>`:""}</div>`;}
 return h+`</div>`+(p&&p.kind==="mock"?mkWeakHTML():"");
}
function h2StarCard(){
 const t=stars(),gl=allGifts().filter(g=>g.stars!=null).sort((a,b)=>a.stars-b.stars),nx=gl.find(g=>g.stars>t),ok=gl.filter(g=>g.stars<=t).pop();
 const pend=misPending(),ptot=pend.today.reduce((a,x)=>a+(+x.requested||0),0),lost=pend.lost.reduce((a,x)=>a+(+x.requested||0),0);
 const L=(MKS.data&&MKS.data.mocks)||[],td=vnDay(),sd=m=>m.star_day||m.day,ms=mkStars();
 const pt=L.filter(m=>m.pending&&sd(m)===td),pl=L.filter(m=>m.pending&&sd(m)&&sd(m)<td&&sd(m)>=vnDay(now()-6*DAY)),sq=a=>a.reduce((x,m)=>x+(+m.requested||ms),0);
 return`<div class="card h2-stars" id="starCard"><div class="h2-st"><div><b>★ ${t}</b> <span>sao của em</span></div><button class="gold" onclick="giftsPage()">Đổi quà</button></div>
 ${nx?`<button class="link small" onclick="giftDetail('${nx.id}')">${esc(nx.name)} ★ ${nx.stars} · còn thiếu ${nx.stars-t} sao</button>`:ok?`<button class="link small" onclick="giftDetail('${ok.id}')">Em đủ sao đổi ${esc(ok.name)}</button>`:""}
 ${ptot?`<div class="mis-pend" id="misPend">Sao chờ hôm nay: <b>+${ptot} ⭐</b> từ ${pend.today.length} bộ đề. Xong nhiệm vụ hôm nay để nhận.</div>`:""}
 ${pt.length?`<div class="mis-pend" id="mockPend">Sao chờ hôm nay: <b>+${sq(pt)} ⭐</b> từ ${pt.length} đề thi thử. Xong nhiệm vụ hôm nay để nhận.</div>`:""}
 ${lost?`<div class="mis-pend" id="misLost">Sao chờ hôm trước đã mất: +${lost} ⭐ (hôm đó em chưa xong nhiệm vụ).</div>`:""}
 ${pl.length?`<div class="mis-pend" id="mockLost">Sao chờ đề thi thử hôm trước đã mất: +${sq(pl)} ⭐.</div>`:""}</div>`;
}
function h2MisSide(k){   // nhiệm vụ hôm nay ở cột phải khi nó không phải việc chính
 const d=misToday();if(!d||!mainDone()||k==="mis"||k==="misload")return"";
 const done=allDone(),c=v4R("chest");
 return`<div class="card h2-mis" id="misCard"><div class="card-h">📌 Nhiệm vụ hôm nay</div>${h2Cells(false)}
 ${done?`<div class="mis-done">✓ Xong nhiệm vụ hôm nay · 🎁 Đã mở rương hôm nay${c?` +${c} ⭐`:""}</div>`:misNext()?`<div class="small">${h2MisWhy()}</div>`:`<div class="mut small">Chị đang ghi sao các ô em đã xong.</div>`}
 ${h2MisExtra()}</div>`;
}
function h2WeekCard(){
 const g=V3.goals&&V3.goals.week,d=misToday(),wk=(d&&d.week)||{};
 if(!g&&!d)return"";
 const s3=v4R("streak3"),s5=v4R("streak5");
 return`<div class="card goal-card" id="weekCard"><div class="card-h">🗓 Mục tiêu tuần</div>
 ${g?`<div class="mut small">Tuần này còn ${g.days_left} ngày (đến Chủ nhật ${v3Date(g.end)}).</div>`:""}
 ${v3Bar("Tuần này: ngày có rương",wk.chest_days,5,"ngày")}
 ${s3||s5?`<div class="small">${s3?`đủ 3 ngày: ${wk.streak3?"✓ đã nhận":"+"+s3+" ⭐"}`:""}${s5?` · đủ 5 ngày: ${wk.streak5?"✓ đã nhận":"thêm +"+s5+" ⭐"}`:""}</div>`:""}
 ${g?v3Bar("Nộp bài viết giấy",g.home,g.home_target,"bài")+v3Bar("Mục tiến bộ trên giấy (lên mức 2)",g.kp_up,g.kp_up_target,"mục"):""}
 ${g&&g.done?`<div class="v3-badge">🏅 Huy hiệu tuần: em đạt cả 3 mục tiêu!</div>`:""}</div>`;
}
function h2Side(k){
 const nN=Object.keys(S.notes).length,wd=typeof wDueList==="function"?wDueList().length:0;
 return h2PredCard()+h2StarCard()+h2MisSide(k)+`<div id="v3Cards">${h2WeekCard()}${v3ClassCard()}</div>
 <div class="shelf"><button onclick="notesPage()"><b>📒 ${nN}</b>Kiến thức em hay sai</button><button onclick="wordsPage()"><b>🔤 ${S.words.length}</b>Sổ từ mới${wd?`<span class="wdue">${wd} từ cần ôn</span>`:""}</button></div>
 <div class="card h2-where"><div class="small"><b>📍 Em đang làm ở đâu?</b> Bài em làm tự lưu cho chị Trúc xem.</div>
 <div class="row small" style="margin-top:6px"><label><input type="radio" name="wh" value="nha" ${S.where==="nha"?"checked":""}> Em làm ở nhà</label><label><input type="radio" name="wh" value="lop" ${S.where==="lop"?"checked":""}> Đang ở lớp</label></div></div>
 <div class="links"><button class="link" onclick="starsHistory()">⭐ Lịch sử sao</button><button class="link" onclick="logout()">Đăng xuất</button></div>`;
}
function h2Paint(){
 if(!h2On()||!S.onboarded)return;const app=$("#app");if(!app)return;
 ensure();v3Style();misStyle();mkStyle();if(typeof dictStyle==="function")dictStyle();
 const k=h2Pick(),sy=window.scrollY;
 document.body.dataset.view="home";
 app.innerHTML=`<div class="home home2"><div id="homeMain">${typeof hwCard==="function"?hwCard():""}<div class="h2-hello">Chào ${esc(S.nick||("bạn số "+String(S.code).replace(/^A6-/,"")))} 👋</div>${kcCard()}${h2Next(k)}${h2More(k)}</div><div id="homeSide">${h2Side(k)}</div></div>`;
 document.querySelectorAll('input[name=wh]').forEach(r=>r.onchange=e=>{S.where=e.target.value;save();});
 try{H2_kb();const kb=document.getElementById("kbCard"),hm=document.getElementById("homeMain");if(kb&&hm)hm.appendChild(kb);}catch(e){}
 [["week","weekCard"],["class","classCard"]].forEach(([w,id])=>{if(document.getElementById(id)&&!V3.viewed[w]){V3.viewed[w]=1;emit("goal_view",{which:w});}});
 if(window.scrollY!==sy)window.scrollTo(0,sy);
}
/* các hàm cũ chèn thẻ → vẽ lại cả trang (chỉ khi đăng nhập và đang ở trang chủ) */
const H2_kb=kbCard;
["misHomeCard","mkHome","v3HomeCards","v4HomeTidy","kbCard"].forEach(n=>{const o=window[n];window[n]=function(){
 if(h2On()&&document.getElementById("homeMain")){if(!H2.busy)h2Paint();return;}return o.apply(this,arguments);};});
hook("home",function(o,a){
 if(!h2On())return o.apply(this,a);
 H2.busy++;let r;try{r=o.apply(this,a);}finally{H2.busy--;}
 try{if(document.getElementById("homeMain"))h2Paint();}catch(e){console.warn("home2",e);}
 return r;
});
