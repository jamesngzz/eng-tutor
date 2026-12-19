/* ============ BÀI VỀ NHÀ BẮT BUỘC (w52, 18/12 · HUONG_DAN_TECH_w52.md §5, migration 193) ============
   Chỉ khi đăng nhập. Server tính tiến độ từ events (anh_hw_status); máy em chỉ cộng thêm câu vừa làm mà server chưa nhận
   (HW.local) để thanh tiến độ đi ngay. Thẻ "Bài về nhà bắt buộc" đứng đầu cột trái trang chủ (home2.js), không ẩn được.
   Nút "Làm" theo loại block:
     items  → đúng các mã trong ids (chưa tính, theo thứ tự)      kp   → câu chưa gặp của mục (kho mục + KP_EXTRA)
     dang   → câu chưa gặp của dạng (ITEMS: kho đề thi thử đã rút) mock → đề thi thử (mockIntro); kho đề còn < 35 câu chưa gặp
     mission→ nhiệm vụ hôm nay (misStart)                            và block có fallback → event hw_mock_fallback, làm fallback
     verify → kiểm tra không lý thuyết của mục (kcStart)
   Câu kp/dang không lấy mã thuộc block items của cùng bài (server gán mỗi câu cho một block, items trước).
   Luật vội (§5.3, giống server): câu tự gõ (txt/ord) dưới 4 giây, trắc nghiệm dưới 2 giây, hoặc câu txt gõ dưới 40% độ dài đáp án
   → không tính, câu quay lại cuối phần, nhắc "Em làm chậm lại / viết đủ câu nhé". Answer ghi mode "hw", hw_id, hw_block, rush. */
const HW={data:null,at:0,loading:null,err:null,run:null,local:{},timer:null,shown:{}};
const HWKEY="anh6_hw",HW_MOCK_MIN=35,HW_TYPED_MS=4000,HW_MCQ_MS=2000,HW_MIN_LEN=.4,HW_REQ_MAX=3;
const HW_THU=["Chủ nhật","Thứ Hai","Thứ Ba","Thứ Tư","Thứ Năm","Thứ Sáu","Thứ Bảy"];
function hwList(){return((HW.data&&HW.data.homework)||[]).filter(h=>h&&h.blocks);}
function hwVN(ts){return new Date(new Date(ts).getTime()+7*3600e3);}   // giờ VN (đọc bằng getUTC*)
function hwDue(ts){const d=hwVN(ts);return`${String(d.getUTCHours()).padStart(2,"0")}:${String(d.getUTCMinutes()).padStart(2,"0")} ${HW_THU[d.getUTCDay()]} ${d.getUTCDate()}/${d.getUTCMonth()+1}`;}
function hwDayName(day){if(!day)return"Lúc nào cũng được";const d=new Date(day+"T00:00:00Z");return`${HW_THU[d.getUTCDay()]} ${d.getUTCDate()}/${d.getUTCMonth()+1}`;}
function hwLeft(h){
 const ms=new Date(h.due_at).getTime()-(now()+(HW.off||0));
 if(ms<=0)return null;
 const m=Math.floor(ms/60000),d=Math.floor(m/1440),hh=Math.floor(m%1440/60),mm=m%60;
 return(d?d+" ngày ":"")+(d||hh?hh+" giờ ":"")+mm+" phút";
}
async function hwLoad(force){
 if(!SYNC.on||!S)return;
 if(HW.loading)return HW.loading;
 if(!force&&HW.at&&now()-HW.at<30000)return;
 if(!HW.data){const c=lsGet(HWKEY,null);if(c&&c.code===S.code)HW.data=c.data;}
 HW.loading=(async()=>{
  try{const t0=now(),d=await rpc("anh_hw_status",{p_token:SYNC.token});HW.data=d;HW.at=now();HW.err=null;
   if(d&&d.server_time)HW.off=new Date(d.server_time).getTime()-Math.round((t0+now())/2);
   lsSet(HWKEY,{code:S.code,data:d,at:now()});hwAfter(d);}
  catch(e){HW.at=now();HW.err=(e&&e.code)||"offline";}
  finally{HW.loading=null;}
  if(document.getElementById("homeMain"))h2Paint();
 })();
 return HW.loading;
}
function hwAfter(d){
 try{const st=SYNC.srv&&SYNC.srv.stars;if(st)["balance","start","earned","held","spent","today_practice"].forEach(k=>{if(d&&d[k]!=null)st[k]=d[k];});}catch(e){}
 (d.homework||[]).forEach(h=>{
  // câu máy đã tính mà server đã nhận: bỏ khỏi HW.local
  (h.blocks||[]).forEach(b=>{const k=h.hw_id+":"+b.i,L=HW.local[k];if(L&&b.done_ids)b.done_ids.forEach(id=>L.delete(id));});
  if(h.just_done&&!HW.shown[h.hw_id]){HW.shown[h.hw_id]=1;hwCelebrate(h);}
 });
}
function hwCelebrate(h){
 const b=+h.bonus_new||0;
 sheet(`<div style="text-align:center"><div style="font-size:56px">🎉</div><h1>Em đã xong bài về nhà bắt buộc!</h1>
 <p>${b?`Xong trước hạn: <b>+${b} ⭐</b>.`:h.on_time===false?"Em xong sau hạn nên không có sao thưởng, nhưng chị ghi nhận em đã làm đủ.":""}</p>
 ${+h.held?`<p>Sao chờ của bộ đề tự chọn đã được cộng.</p>`:""}<p class="mut small">Chị đã thấy kết quả của em.</p></div>`);
}
/* tiến độ một block = server + câu máy vừa tính mà server chưa nhận */
function hwDone(h,b){
 const L=HW.local[h.hw_id+":"+b.i];let d=+b.done||0;
 if(L&&L.size&&(b.kind==="items"||b.kind==="kp"||b.kind==="dang")){const s=new Set(b.done_ids||[]);L.forEach(id=>{if(!s.has(id))d++;});}
 return Math.min(d,+b.total||0);
}
function hwPct(h){
 let t=0,d=0;(h.blocks||[]).forEach(b=>{const e=+b.est_min||0,tot=Math.max(1,+b.total||1);t+=e;d+=e*Math.min(1,hwDone(h,b)/tot);});
 return{pct:t?Math.round(100*d/t):0,t:Math.round(t),d:Math.round(d)};
}
/* nhiệm vụ của ngày khác hôm nay: chưa tới ngày thì chờ; ngày đã qua thì không làm bù được (chị nạp lại file bỏ block đó) */
function hwMisWait(b){
 if(b.kind!=="mission"||!b.day||b.day===vnDay())return"";
 const d=b.day.slice(8,10)+"/"+b.day.slice(5,7);
 return b.day>vnDay()?`<span class="mut small hw-wait">Làm ngày ${d}</span>`:`<span class="tred small hw-wait">Đã qua ngày</span>`;
}
function hwComplete(h){return(h.blocks||[]).every(b=>hwDone(h,b)>=(+b.total||0));}
function hwHasOpen(){return hwList().some(h=>!h.complete&&!h.released_at);}

/* ---- thẻ trang chủ ---- */
function hwStyle(){
 if(document.getElementById("hwStyle"))return;
 const s=document.createElement("style");s.id="hwStyle";
 s.textContent=`.hw-card{border:2px solid #5B6CFF;background:#F5F6FF}
.hw-card.late{border-color:#D64545;background:#FFF5F5}.hw-card.done{border-color:#2F9E6B;background:#F2FBF6}
.hw-h{font-weight:800;font-size:17px}.hw-cd{font-size:14px;margin:2px 0 8px}.hw-card.late .hw-cd{color:#C53030;font-weight:800}
.hw-day{font-weight:700;margin:12px 0 4px;font-size:14px;color:#4A5080}
.hw-row{display:flex;align-items:center;gap:8px;padding:7px 0;border-top:1px solid rgba(0,0,0,.06)}
.hw-row .t{flex:1;min-width:0}.hw-row .m{color:#777;font-size:13px;white-space:nowrap}.hw-row .p{font-weight:700;white-space:nowrap;min-width:46px;text-align:right}
.hw-row.ok .t{color:#2F7A55}.hw-row .ck{color:#2F9E6B;font-weight:800;min-width:52px;text-align:center}
.hw-go{padding:6px 14px;min-width:52px}.hw-note{font-size:13px;color:#555;margin-top:10px}
.hw-rush{background:#FFF4E5;border:1px solid #F6AD55;border-radius:10px;padding:8px 10px;margin-top:8px;font-weight:700}`;
 document.head.appendChild(s);
}
function hwCard(){
 if(!SYNC.on||!S)return"";
 const L=hwList();if(!L.length)return"";
 hwStyle();hwTick();
 return L.map(h=>{
  const done=hwComplete(h),left=hwLeft(h),late=!done&&!left,p=hwPct(h);
  const days=[];(h.blocks||[]).forEach(b=>{const k=b.day||"";let g=days.find(x=>x.k===k);if(!g)days.push(g={k,bs:[]});g.bs.push(b);});
  const row=b=>{const n=hwDone(h,b),tot=+b.total||0,ok=n>=tot;
   return`<div class="hw-row${ok?" ok":""}" id="hwRow${b.i}"><span class="t">${esc(b.label||b.kind)}${b.via==="fallback"?` <span class="mut small">(bài thay đề thi thử)</span>`:""}</span><span class="m">~${+b.est_min||0}'</span><span class="p">${n}/${tot}</span>${ok?`<span class="ck">✓</span>`:hwMisWait(b)||`<button class="pri hw-go" id="hwGo${b.i}" onclick="hwStart('${esc(h.hw_id)}',${b.i})">Làm</button>`}</div>`;};
  return`<div class="card hw-card${late?" late":done?" done":""}" id="hwCard" data-hw="${esc(h.hw_id)}">
  <div class="hw-h">📚 Bài về nhà bắt buộc · hạn ${hwDue(h.due_at)}</div>
  <div class="hw-cd" id="hwCountdown">${done?"✓ Em đã xong bài về nhà"+(h.bonus_given?" · đã nhận +"+h.bonus_stars+" ⭐":""):late?"Trễ hạn · em vẫn phải làm cho xong":"Còn "+left+(h.bonus_stars?` · xong trước hạn: +${h.bonus_stars} ⭐`:"")}</div>
  <div class="bar"><i style="width:${p.pct}%"></i></div><div class="small">Đã xong <b id="hwPct">${p.pct}%</b> (khoảng ${p.d}/${p.t} phút)</div>
  ${days.map(g=>`<div class="hw-day">${esc(hwDayName(g.k))}</div>${g.bs.map(row).join("")}`).join("")}
  ${+h.held?`<div class="mis-pend" id="hwHeld">Sao chờ bài về nhà: <b>+${+h.held} ⭐</b>. Xong bài về nhà để nhận.</div>`:""}
  ${done?"":`<div class="hw-note">Bộ đề tự chọn, đề thi thử thêm vẫn mở, nhưng sao của phần đó là sao chờ: xong bài về nhà mới nhận.</div>`}
  ${HW.err&&!HW.at?`<div class="small mis-bad">Chưa tải được tiến độ mới nhất. Em kiểm tra mạng nhé.</div>`:""}</div>`;
 }).join("");
}
function hwTick(){
 if(HW.timer)return;
 HW.timer=setInterval(()=>{const el=document.getElementById("hwCountdown"),c=document.getElementById("hwCard");if(!el||!c)return;
  const h=hwList().find(x=>x.hw_id===c.dataset.hw);if(!h||hwComplete(h))return;const left=hwLeft(h);
  if(!left){c.classList.add("late");el.textContent="Trễ hạn · em vẫn phải làm cho xong";}
  else el.textContent="Còn "+left+(h.bonus_stars?` · xong trước hạn: +${h.bonus_stars} ⭐`:"");},30000);
}

/* ---- chạy một block ---- */
function hwFind(id,i){const h=hwList().find(x=>x.hw_id===id);return h?{h,b:(h.blocks||[]).find(x=>x.i===i)}:{};}
function hwItemsIds(h){const s=new Set();(h.blocks||[]).forEach(b=>{if(b.kind==="items")(b.ids||(b.done_ids||[])).forEach(x=>s.add(x));});return s;}
function hwQueue(h,b){
 const L=HW.local[h.hw_id+":"+b.i]||new Set(),dn=new Set((b.done_ids||[]).concat([...L]));
 if(b.kind==="items")return(b.ids||[]).filter(id=>!dn.has(id)&&BYID[id]).map(id=>({id,kp:null}));
 const need=Math.max(0,(+b.total||0)-hwDone(h,b)),skip=hwItemsIds(h),sk=b.kind==="kp"?b.kp:b.dang;
 let pool=[];try{pool=skPool(sk);}catch(e){pool=ITEMS.filter(x=>x.s===sk);}
 return pool.filter(it=>!seenBefore(it.id)&&!v4Excl(it.id)&&!skip.has(it.id)&&!dn.has(it.id)).slice(0,need).map(it=>({id:it.id,kp:b.kind==="kp"?sk:null}));
}
function hwStart(id,i){
 const {h,b}=hwFind(id,i);if(!h||!b)return home();
 if(b.kind==="mission")return misStart();
 if(b.kind==="verify")return typeof kcStart==="function"?kcStart(b.kp):home();
 if(b.kind==="mock")return hwMock(h,b);
 return hwRunStart(h,b,null);
}
function hwMockUnseen(){return typeof MOCK_ITEMS!=="undefined"?MOCK_ITEMS.filter(it=>!seenBefore(it.id)).length:999;}
function hwMock(h,b){
 const fb=Array.isArray(b.fallback)&&b.fallback.length?b.fallback:null,un=hwMockUnseen();
 if(fb&&(b.fallback_on||un<HW_MOCK_MIN)){
  if(!b.fallback_on){emit("hw_mock_fallback",{hw_id:h.hw_id,block:b.i,unseen:un},"hwfb:"+h.hw_id+":"+b.i);b.fallback_on=true;}
  const fs=(b.fallback||[]).map((f,j)=>Object.assign({},f,{i:b.i,sub:j,kind:"dang",total:+f.total||+f.n||10,done:+f.done||0,done_ids:f.done_ids||[],label:"Thay đề thi thử: "+(SKILLS[f.dang]?SKILLS[f.dang].n:f.dang)}));
  const nx=fs.find(f=>hwDoneSub(h,f)<f.total);
  if(!nx)return hwFinish(h,b,"Em đã làm xong phần thay đề thi thử.");
  return hwRunStart(h,nx,b);
 }
 if(typeof mockIntro!=="function")return home();
 if(typeof mkLocal==="function"&&mkLocal())return mkShow();
 if(typeof mkStartedToday==="function"&&mkStartedToday()>=mkDaily())
  return render(`<div class="onb"><div class="emo">📝</div><h1>Hôm nay em đã làm đủ ${mkDaily()} đề thi thử</h1><p>Đề thi thử của bài về nhà em làm vào ngày mai nhé (trước hạn ${hwDue(h.due_at)}).</p><button class="pri big" onclick="home()">Về trang chủ</button></div>`);
 return render(`<div class="onb"><div class="emo">📝</div><h1>${esc(b.label||"Đề thi thử")}</h1>
 <p>Bài về nhà tính đề này khi em <b>làm ít nhất ${+b.min_minutes||30} phút</b> và <b>trả lời ít nhất ${Math.round(100*(+b.min_answered||.8))}% số câu</b>. Làm xong em dò lại phần Viết rồi mới nộp.</p>
 <p class="mut small">Đồng hồ do máy chủ tính từ lúc em bắt đầu đề tới lúc em nộp.</p>
 <button class="pri big" id="hwMockGo" onclick="mockIntro()">Vào đề thi thử</button><button class="link" onclick="home()">Về trang chủ</button></div>`);
}
function hwDoneSub(h,f){const L=HW.local[h.hw_id+":"+f.i+":"+f.sub];let d=+f.done||0;if(L){const s=new Set(f.done_ids||[]);L.forEach(id=>{if(!s.has(id))d++;});}return Math.min(d,f.total);}
function hwLocalKey(h,b){return h.hw_id+":"+b.i+(b.sub!=null?":"+b.sub:"");}
function hwRunStart(h,b,parent){
 let q;
 if(b.sub!=null){const L=HW.local[hwLocalKey(h,b)]||new Set(),dn=new Set((b.done_ids||[]).concat([...L])),need=Math.max(0,b.total-hwDoneSub(h,b)),skip=hwItemsIds(h);
  let pool=[];try{pool=skPool(b.dang);}catch(e){pool=ITEMS.filter(x=>x.s===b.dang);}
  q=pool.filter(it=>!seenBefore(it.id)&&!v4Excl(it.id)&&!skip.has(it.id)&&!dn.has(it.id)).slice(0,need).map(it=>({id:it.id,kp:null}));}
 else q=hwQueue(h,b);
 if(!q.length){
  const left=b.sub!=null?b.total-hwDoneSub(h,b):(+b.total||0)-hwDone(h,b);
  if(left>0){emit("hw_pool_empty",{hw_id:h.hw_id,block:b.i,sub:b.sub==null?null:b.sub,kind:b.kind,kp:b.kp||null,dang:b.dang||null,left},"hwempty:"+hwLocalKey(h,b)+":"+vnDay());
   return render(`<div class="onb"><div class="emo">🌱</div><h1>${esc(b.label||"")}</h1><p>Phần này em đã làm hết câu mới trên web (còn thiếu ${left} câu). Chị đã được báo để thêm câu. Em làm các phần khác trước nhé.</p><button class="pri big" onclick="home()">Về trang chủ</button></div>`);}
  return hwFinish(h,b,"Phần này em đã làm đủ rồi.");
 }
 PR=null;SETST=null;if(typeof MIS!=="undefined")MIS.live=null;
 HW.run={hw:h.hw_id,i:b.i,sub:b.sub==null?null:b.sub,key:hwLocalKey(h,b),label:b.label||"",kind:b.kind,kp:b.kp||null,dang:b.dang||null,q,pos:0,req:{},n:0,ok:0,parent:parent?parent.i:null};
 hwShow();
}
function hwRunTotals(){const r=HW.run,{h,b}=hwFind(r.hw,r.i);if(!h)return{n:0,t:0};
 if(r.sub!=null){const f=(b.fallback||[])[r.sub]||{};const ff={i:b.i,sub:r.sub,total:+f.total||+f.n||10,done:+f.done||0,done_ids:f.done_ids||[]};return{n:hwDoneSub(h,ff),t:ff.total};}
 return{n:hwDone(h,b),t:+b.total||0};}
function hwShow(){
 const r=HW.run;if(!r)return home();
 if(r.pos>=r.q.length)return hwRunEnd();
 const x=r.q[r.pos],it=x.kp?v4Item(x.id,x.kp):BYID[x.id];
 if(!it){r.pos++;return hwShow();}
 curOpts=prepOpts(it);cur={id:it.id,t0:now(),tabs:0};
 const tt=hwRunTotals();
 render(`<div class="qtop"><button class="back" onclick="hwPause()">Tạm nghỉ</button><div class="qtitle"><b>Bài về nhà · ${esc(r.label)}</b><span class="small">Đã tính ${tt.n}/${tt.t}</span></div></div>
 <div class="bar"><i style="width:${tt.t?Math.round(100*tt.n/tt.t):0}%"></i></div>
 <div class="card" id="hwQ">${itemHTML(it,curOpts,false)}<div id="fb"></div>
 <div id="act"><button class="pri big" id="chk" onclick="hwCheck()">Kiểm tra</button></div></div>
 `);
 bindItem(it);
}
function hwIsRush(it,resp,act){
 return false;   // 19/12 (chị): bỏ luật chống làm vội của bài về nhà — active_ms không đếm lúc em đọc đoạn văn nên câu đọc điền từ bị tính vội oan
 const typed=it.t==="txt"||it.t==="ord";
 if(act<(typed?HW_TYPED_MS:HW_MCQ_MS))return true;
 if(it.t==="txt"){const key=String(answerText(it)||"").trim();if(String(resp||"").trim().length<HW_MIN_LEN*key.length)return true;}
 return false;
}
function hwCheck(){
 const r=HW.run;if(!r||!document.getElementById("hwQ")||!respOK())return;
 const x=r.q[r.pos],it=x.kp?v4Item(x.id,x.kp):BYID[x.id];if(!it)return;
 const resp=String(sel),g=grade(it,sel),ok=!!g.ok,act=activeMs(),seen=seenBefore(it.id),t=now(),rush=hwIsRush(it,resp,act);
 const base=itemPayload(it);
 const p=Object.assign({mode:"hw",set_cid:null},base,{kp:x.kp||base.kp,item_t:it.t,dang:r.dang||(r.kind==="dang"?it.s:null),xs:it.xs||null,
  hw_id:r.hw,hw_block:r.i,hw_sub:r.sub,resps:[resp],out:ok?"R":"W",first:ok,correct:ok,hints:0,sol:false,unsure:false,self:null,
  cause:g.cause||null,typo:!!g.typo,active_ms:act,wall_ms:t-cur.t0,tabs:cur.tabs,where:S.where,seen_before:seen,rush});
 emit("answer",p);
 S.attempts.push(Object.assign({id:it.id,s:it.s,mode:"hw",scope:"hw",ts:t,first:ok,correct:ok,resp,cause:g.cause||null,hints:0,sol:!ok,self:null,guess:false,ms:t-cur.t0,rush,tabs:cur.tabs,where:S.where,sup:S.where==="lop"},seen?{sb:true}:{}));
 r.n++;if(ok)r.ok++;
 if(!rush){(HW.local[r.key]=HW.local[r.key]||new Set()).add(it.id);}
 else{r.req[it.id]=(r.req[it.id]||0)+1;if(r.req[it.id]<=HW_REQ_MAX)r.q.push(x);}
 save();
 lockItem();if(it.t==="mcq"||it.t==="err")markOpts(it,sel);
 $("#fb").innerHTML=(ok?`<div class="fb ok"><b>Đúng rồi!</b> ${esc(it.ex||"")}</div>`:`<div class="fb bad"><b>Chưa đúng.</b> Đáp án: <b>${ul(answerText(it))}</b>${hwDiffWords(it,resp)}<div style="margin-top:4px">${esc(it.ex||"")}</div></div>`)
  +(rush?`<div class="hw-rush" id="hwRush">Em làm chậm lại / viết đủ câu nhé. Câu này chưa được tính, sẽ quay lại cuối phần.</div>`:"");
 r.pos++;
 $("#act").innerHTML=`<button class="pri big" id="nxt" onclick="hwShow()">${r.pos<r.q.length?"Câu tiếp →":"Xong phần này"}</button>`;focusNext();
}
/* 19/12: câu tự gõ sai → chỉ rõ chữ em viết khác đáp án (ví dụ sai chính tả "dificult" → "difficult"), để em không tưởng mình đúng */
function hwDiffWords(it,resp){
 if(it.t!=="txt")return"";
 const tok=x=>String(x||"").toLowerCase().replace(/[^a-z0-9' ]+/g," ").split(/\s+/).filter(Boolean);
 const ans=(Array.isArray(it.ans)?it.ans:[it.ans]).map(tok),rw=tok(resp);if(!rw.length)return"";
 const bag=a=>a.reduce((m,w)=>(m[w]=(m[w]||0)+1,m),{});
 const pick=ans.map(a=>{const b=bag(a),r=bag(rw),miss=[],extra=[];
   for(const w in b){for(let i=(r[w]||0);i<b[w];i++)miss.push(w);} for(const w in r){for(let i=(b[w]||0);i<r[w];i++)extra.push(w);}
   return{miss,extra,cost:miss.length+extra.length};}).sort((x,y)=>x.cost-y.cost)[0];
 if(!pick||!pick.cost||pick.cost>6)return"";
 const ed=(a,b)=>{const d=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){let p=d[0];d[0]=i;for(let j=1;j<=b.length;j++){const t=d[j];d[j]=Math.min(d[j]+1,d[j-1]+1,p+(a[i-1]===b[j-1]?0:1));p=t;}}return d[b.length];};
 const parts=[],miss=pick.miss.slice();
 pick.extra.forEach(w=>{const k=miss.findIndex(m=>ed(w,m)<=2);if(k>=0){parts.push(`<s>${esc(w)}</s> → <b>${esc(miss[k])}</b> (sai chính tả)`);miss.splice(k,1);}else parts.push(`thừa <s>${esc(w)}</s>`);});
 miss.forEach(m=>parts.push(`thiếu <b>${esc(m)}</b>`));
 return parts.length?`<div style="margin-top:6px" id="hwDiff">Chỗ em viết khác đáp án: ${parts.join(" · ")}</div>`:"";
}
function hwPause(){HW.run=null;home();}
function hwRunEnd(){
 const r=HW.run;HW.run=null;const {h,b}=hwFind(r.hw,r.i);
 if(!h)return home();
 if(r.parent!=null)return hwMock(h,b);   // phần thay đề thi thử: sang phần tiếp
 const tt={n:hwDone(h,b),t:+b.total||0};
 hwFinish(h,b,tt.n>=tt.t?"Em đã làm đủ phần này.":`Đã tính ${tt.n}/${tt.t} câu. Còn câu chưa tính (làm vội): em bấm Làm để làm tiếp.`);
}
function hwFinish(h,b,msg){
 try{schedule(10);}catch(e){}
 setTimeout(()=>hwLoad(true),3500);
 const rest=(h.blocks||[]).filter(x=>hwDone(h,x)<(+x.total||0)).length;
 render(`<div class="onb done" id="hwDoneScr"><div class="emo">${rest?"✅":"🎉"}</div><h1>${esc(b.label||"")}</h1><p>${esc(msg)}</p>
 <p class="mut">${rest?`Bài về nhà còn ${rest} phần.`:"Em đã làm đủ mọi phần. Chị đang ghi nhận…"}</p>
 <button class="pri big" onclick="home()">Về trang chủ</button></div>`);
}

/* sao chờ vì bài về nhà không phải "sao chờ nhiệm vụ": bỏ khỏi dòng sao chờ của nhiệm vụ */
hook("misPending",function(o,a){const r=o.apply(this,a),f=x=>!/bài về nhà/.test(String(x&&x.reason||""));return{today:(r.today||[]).filter(f),lost:(r.lost||[]).filter(f)};});
/* mở trang chủ: tải tiến độ (≤ 1 lần / 30 giây) */
hook("home",function(o,a){const r=o.apply(this,a);try{if(SYNC.on&&S)hwLoad();}catch(e){}return r;});
/* sao bộ đề / đề thi thử bị giữ vì bài về nhà (anh_claim_stars trả hw_hold): báo đúng lý do, không thêm vào "sao chờ nhiệm vụ" */
const HW_HOLD_TXT=n=>`<span class="pend-star">+${n} ⭐ (chờ: xong bài về nhà bắt buộc để nhận)</span>`;
hook("claimResult",function(o,a){
 const r=a[0],c=a[1];
 if(!r||!r.hw_hold||r.duplicate)return o.apply(this,a);
 const res=o.apply(this,[Object.assign({},r,{duplicate:true}),c].concat([].slice.call(a,2)));
 try{v4Toast(r.kind||c.kind,0,r.reason,HW_HOLD_TXT(+r.requested||0));
  const el=document.getElementById(c.kind==="mock"?"mkStar":"pendStar");if(el)el.innerHTML=HW_HOLD_TXT(+r.requested||0);}catch(e){}
 HW.at=0;
 return res;
});
