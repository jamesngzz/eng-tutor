/* Kiểm tra sau buổi học: 10 câu mới/mục, >=9 đúng lần đầu. Kết quả riêng với solid của bản 4.
   Dùng answer mode web_check để trang chị đọc được; không gắn part/ngày nhiệm vụ, không xin sao.
   Retention dùng câu mới sau 3 và 7 ngày từ lần confirm đạt; trượt thì học lại và confirm vào ngày khác. */
const KC_N=10,KC_PASS=9;
function kcStore(){return S.knowledgeChecks||(S.knowledgeChecks={runs:[],live:null});}
function kcLast(kp){return kcStore().runs.filter(r=>r.kp===kp).slice(-1)[0]||null;}
function kcNext(kp){
 const r=kcLast(kp);
 if(!r||!r.pass)return{stage:"confirm",due:r?r.finished+DAY:0};
 if(r.stage==="retention7")return{stage:"done",due:0};
 return{stage:r.stage==="confirm"?"retention3":"retention7",
  due:r.stage==="confirm"?r.base+3*DAY:Math.max(r.base+7*DAY,r.finished+4*DAY),base:r.base};
}
function kcPool(kp){
 if(!KPS[kp])return[];
 return (KC_ITEMS[kp]||[]).concat(skPool(kp)).filter(i=>v4Typed(i,kp)&&!seenBefore(i.id)&&!v4Excl(i.id));
}
function kcTargets(){
 const d=misToday();if(!d)return[];
 const ks=d.kp_state||{};
 return[...new Set([].concat((d.assigned&&d.assigned.kps)||[],d.practice||[],(d.checks||[]).map(x=>x.kp),
  Object.keys(ks).filter(k=>ks[k].in_queue),kcStore().runs.map(r=>r.kp)))].filter(k=>KPS[k]);
}
function kcDate(t){return new Date(t).toLocaleDateString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"});}
function kcStage(s){return s==="confirm"?"Xác nhận kiến thức":s==="retention3"?"Nhớ lại sau 3 ngày":"Nhớ lại sau 7 ngày";}
function kcCard(){
 if(!mainDone()||!misToday())return"";
 const live=kcStore().live,ks=kcTargets();if(!live&&!ks.length)return"";
 return`<div class="card" id="knowledgeCheckCard"><div class="card-h">✅ Tự làm không lý thuyết</div>
 <p>Kiểm tra phần em đã học với chị: mỗi mục 10 câu mới, đúng ngay ít nhất 9 câu. Sau đó kiểm tra nhớ lại sau 3 và 7 ngày.</p>
 <button class="big" id="knowledgeCheckBtn" onclick="kcMenu()">${live?"Làm tiếp bài kiểm tra":"Chọn mục vừa học trên lớp"}</button></div>`;
}
function kcMenu(){
 const live=kcStore().live;if(live)return kcShow();
 const ks=kcTargets();
 render(`<div class="top"><h1>Tự làm không lý thuyết</h1></div><div class="card"><p>Chọn phần em đã học với chị. Không mở vở, lý thuyết, gợi ý hay từ điển. Mỗi câu chỉ nộp một lần; đáp án hiện sau khi nộp cả bài.</p>
 <b>Đạt từng mục: đúng ít nhất ${KC_PASS}/${KC_N} câu mới.</b><p>Đạt bài này là bước xác nhận ban đầu; bài kiểm tra sau 3 và 7 ngày sẽ cho biết em còn nhớ không.</p></div>
 ${ks.map(k=>{const nx=kcNext(k),last=kcLast(k),n=kcPool(k).length,wait=nx.due>now(),done=nx.stage==="done";
  return`<div class="card"><b>${esc(misKpName(k))}</b>${last?`<p>Lần gần nhất: ${last.right}/${KC_N} · ${last.pass?"Đạt":"Cần ôn lại"} · ${kcDate(last.finished)}</p>`:""}
  <p>${done?"Đã đạt cả hai lần kiểm tra nhớ lại.":wait?`${kcStage(nx.stage)}: từ ${kcDate(nx.due)}. ${last&&!last.pass?"Em ôn lại phần sai trước nhé.":""}`:
   n<KC_N?`Chưa đủ câu mới (${n}/${KC_N}). Chị cần bổ sung câu trước khi xác nhận.`:kcStage(nx.stage)}</p>
  ${!done&&!wait&&n>=KC_N?`<button class="pri big" data-kc="${k}" onclick="kcStart('${k}')">Làm ${KC_N} câu</button>`:""}</div>`;}).join("")||'<div class="card">Chưa tải được các mục cần kiểm tra. Em về trang chủ rồi thử lại nhé.</div>'}
 <button class="link" onclick="home()">Về trang chủ</button>`);
}
function kcStart(kp){
 if(kcStore().live)return kcShow();
 if(!kcTargets().includes(kp))return kcMenu();
 const nx=kcNext(kp),pool=kcPool(kp);
 if(nx.stage==="done"||nx.due>now()||pool.length<KC_N)return kcMenu();
 const own=pool.filter(i=>(KC_ITEMS[kp]||[]).some(x=>x.id===i.id));
 const id=uuid(),q=shuffle(own.length>=KC_N?own:pool).slice(0,KC_N).map(i=>i.id);
 kcStore().live={id,kp,stage:nx.stage,base:nx.base||null,started:now(),q,res:[]};
 emit("knowledge_check_start",{check_id:id,kp,stage:nx.stage,items:q,n:KC_N,pass_min:KC_PASS,theory_visible:false});
 save();kcShow();
}
function kcShow(){
 const r=kcStore().live;if(!r)return kcMenu();
 const it=v4Item(r.q[r.res.length],r.kp);
 if(!it)return render(`<div class="card">Chưa tải được câu hỏi của bài đang làm. Em tải lại trang để thử lại; kết quả đã nộp vẫn được lưu.</div><button onclick="home()">Về trang chủ</button>`);
 PR=null;SETST=null;MIS.live=null;curOpts=prepOpts(it);cur={id:it.id,t0:now(),tabs:0};
 render(`<div class="top"><b>${kcStage(r.stage)}</b><span>${r.res.length+1}/${KC_N}</span></div>
 <div class="card" id="knowledgeCheck">${itemHTML(it,curOpts,true)}<button class="pri big" id="chk" onclick="kcSubmit()">Nộp câu này</button></div>
 <p class="mut">Tự làm, không mở tài liệu. Đúng sai và đáp án hiện sau khi nộp đủ ${KC_N} câu.</p><button class="link" onclick="home()">Tạm dừng, làm tiếp sau</button>`);
 bindItem(it);
}
function kcSubmit(){
 const r=kcStore().live;if(!r||!document.getElementById("knowledgeCheck")||!respOK())return;
 const it=v4Item(r.q[r.res.length],r.kp),g=grade(it,sel),ok=!!g.ok,resp=String(sel),seen=seenBefore(it.id),t=now();
 const p=Object.assign(itemPayload(it),{mode:"web_check",kp:r.kp,check_id:r.id,check_stage:r.stage,item_t:it.t,
  theory_visible:false,source:"web",resps:[resp],out:ok?"R":"W",first:ok,correct:ok,hints:0,sol:false,unsure:false,
  seen_before:seen,active_ms:activeMs(),wall_ms:t-cur.t0,tabs:cur.tabs,where:S.where,cause:g.cause||null,typo:!!g.typo});
 const cid=emit("answer",p,"kc:"+r.id+":"+r.res.length);
 S.attempts.push({id:it.id,s:r.kp,mode:"web_check",scope:"knowledge_check",ts:t,first:ok,correct:ok,resp,hints:0,sol:false,ms:t-cur.t0,tabs:cur.tabs,check_id:r.id,sup:false,...(seen?{sb:true}:{})});
 r.res.push({id:it.id,ok,resp,seen,cid});
 save();if(r.res.length<KC_N)return kcShow();
 r.finished=t;r.right=r.res.filter(x=>x.ok).length;r.pass=r.right>=KC_PASS&&!r.res.some(x=>x.seen);r.base=r.base||t;
 emit("knowledge_check_finish",{check_id:r.id,kp:r.kp,stage:r.stage,n:r.res.length,right:r.right,pass_min:KC_PASS,pass:r.pass,
  base:r.base,theory_visible:false,answer_cids:r.res.map(x=>x.cid)});
 kcStore().runs.push(r);kcStore().live=null;save();kcResult(r);
}
function kcResult(r){
 const nx=kcNext(r.kp);
 render(`<div class="top"><h1>${esc(misKpName(r.kp))}</h1></div><div class="card" id="knowledgeCheckResult"><h2>${r.right}/${KC_N} · ${r.pass?"Đạt":"Cần ôn lại"}</h2>
 <p>${!r.pass?"Chị chưa xác nhận mục này. Em xem lại các câu sai, ôn cùng chị rồi kiểm tra bằng câu mới vào ngày khác.":
  nx.stage==="done"?"Em đã đạt cả lần xác nhận và hai lần kiểm tra nhớ lại.":`${r.stage==="confirm"?"Em đã đạt bước xác nhận kiến thức khi tự làm.":"Em đã đạt lần kiểm tra nhớ lại này."} Lần kiểm tra tiếp theo từ ${kcDate(nx.due)}.`}</p>
 ${r.res.map(x=>{const it=v4Item(x.id,r.kp);return`<div style="margin-top:16px">${x.ok?"✓":"✗"} ${it?ul(it.sent||it.q):esc(x.id)}<br>Em viết: <b>${esc(x.resp)}</b>${!x.ok&&it?`<br>Đáp án: <b>${esc(answerText(it))}</b><br>${esc(it.ex||"")}`:""}</div>`;}).join("")}</div>
 <button class="pri big" onclick="kcMenu()">Xem các mục cần kiểm tra</button><button class="link" onclick="home()">Về trang chủ</button>`);
}
