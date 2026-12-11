/* ============ KIỂM TRA BÀI CŨ (11/12, chị: "để các topic đó open, kiểm tra bài cũ, queue hết ở homepage, các em làm dần") ============
   Vấn đề: mục đã thạo bị bỏ qua khi chọn mục luyện (pickSkill: if(m.mastered)continue), nên câu mới thêm vào kho
   (10/12: 409 câu, 32 mục) không bao giờ đến được em đã thạo mục đó.
   Cách làm:
   - Hàng chờ = mọi mục kiến thức em ĐÃ THẠO, bài dò từng chấm là chưa vững (HONG/CHUA/AU, tức em từng hổng mục đó),
     và kho còn ít nhất CHK.n câu em chưa làm bao giờ. Không giới hạn số mục mỗi ngày: hiện hết ở trang chủ, em làm dần.
   - Mỗi lượt kiểm tra một mục = CHK.n câu chưa làm. Đúng ngay (không vội) từ CHK.pass câu trở lên: giữ thạo.
     Dưới CHK.pass: mục quay lại phần luyện (độ chắc hạ xuống mức CONF.unmaster), KHÔNG trừ sao.
   - Kiểm tra xong (đạt hay không) thì ghi số câu trong kho lúc đó (S.chk[mục].pool): mục chỉ vào hàng chờ lại khi kho lớn hơn.
   - Kiểm tra không cho sao (luyện lại tới thạo cũng không cho thêm sao thạo: server coi là trùng). Câu kiểm tra vẫn ghi vào
     lịch sử như câu luyện (mode "chk", sự kiện server là "kp"), nên không lặp câu và độ chắc vẫn cập nhật. */
const CHK={n:3,pass:2};
let CHKST=null;
function chkFresh(sk){try{return pickTiers(sk,"set")[0];}catch(e){return[];}}
function chkQueue(){
 if(!S||typeof mainDone!=="function"||!mainDone())return[];
 S.chk=S.chk||{};
 return activeKPs().filter(kp=>{
  const m=S.mastery[kp],st=kpStatus(kp);
  if(!m||!m.mastered||!st||st==="VUNG"||parked(kp))return false;
  const r=S.chk[kp],len=skPool(kp).length;
  if(r&&r.pool>=len)return false;
  return chkFresh(kp).length>=CHK.n;
 });
}
function startChk(sk){
 const q=chkQueue();sk=sk&&q.includes(sk)?sk:q[0];
 if(!sk)return home();
 pracScope="kp";sessionCount=0;force=null;SETST=null;
 CHKST={sk,n:CHK.n,done:0,first:0,t0:now()};
 nextPrac();
}
function finishChk(){
 const c=CHKST;CHKST=null;force=null;
 const sk=c.sk,ok=c.first>=CHK.pass,nm=esc(SKILLS[sk].n);
 S.chk=S.chk||{};S.chk[sk]={pool:skPool(sk).length,ts:now(),first:c.first,n:c.done,ok};
 if(!ok){const m=mas(sk);m.mastered=null;m.stage=0;m.streak=0;m.conf=Math.min(confGet(sk),CONF.unmaster);}
 save();
 if(typeof emit==="function"&&typeof SYNC!=="undefined"&&SYNC.on)emit("recheck",{kp:sk,kp_name:SKILLS[sk].n,first:c.first,n:c.done,ok});
 const left=chkQueue();
 render(`<div class="onb done"><div class="emo">${ok?"✅":"🔁"}</div>
 <h1>${ok?`Em vẫn nhớ mục ${nm}`:`Mục ${nm} cần luyện lại`}</h1>
 <p>Đúng ngay <b>${c.first}/${c.done}</b> câu mới.</p>
 <p class="mut">${ok?"Mục này vẫn là đã thạo.":"Mục này quay lại phần luyện kiến thức. Em không bị trừ sao: luyện tới khi chắc lại là được."}</p>
 ${!ok?`<button class="pri big" onclick="pracScope='kp';sessionCount=0;force='${sk}';nextPrac()">Luyện lại mục này ngay</button>`:""}
 ${left.length?`<button class="${ok?"pri ":""}big" onclick="startChk()">Kiểm tra mục tiếp (còn ${left.length} mục)</button>`:""}
 <button class="${ok&&!left.length?"pri big":"link"}" onclick="home()">Về trang chủ</button></div>`);
}
hook("nextPrac",function(o,a){
 if(CHKST&&CHKST.done>=CHKST.n)return finishChk();
 if(CHKST&&!chkFresh(CHKST.sk).length){CHKST.n=CHKST.done;return CHKST.done?finishChk():(CHKST=null,home());}
 const r=o.apply(this,a);
 if(CHKST&&PR&&PR.mode==="chk"){
  const t=document.querySelector("#app .qtitle");
  if(t)t.innerHTML=`<b>Kiểm tra bài cũ · ${esc(SKILLS[CHKST.sk].n)} · câu ${CHKST.done+1}/${CHKST.n}</b><div class="mut small">Câu mới em chưa làm. Không tính sao, làm kỹ nhé.</div>`;
  const b=document.querySelector("#app .qtop .back");if(b)b.onclick=()=>{CHKST=null;SETST=null;home();};
 }
 return r;
});
hook("pickSkill",function(o,a){if(CHKST)return{sk:CHKST.sk,mode:"chk"};return o.apply(this,a);});
hook("pickItem",function(o,a){
 if(CHKST&&a[1]==="chk"){const f=chkFresh(a[0]);if(!f.length)return null;const h=f.filter(i=>!i.hard);return(h.length?h:f)[0];}
 return o.apply(this,a);
});
hook("record",function(o,a){
 const c=CHKST&&PR&&PR.mode==="chk",ok1=!!a[0];
 const r=o.apply(this,a);
 if(c){const last=S.attempts[S.attempts.length-1];CHKST.done++;if(ok1&&!(last&&last.rush))CHKST.first++;}
 return r;
});
// home(): đang dở lượt kiểm tra mà em về trang chủ thì bỏ lượt (chưa ghi kết quả, mục vẫn trong hàng chờ)
function chkCard(){
 if(!S||document.getElementById("chkCard"))return;
 const q=chkQueue();if(!q.length)return;
 const path=document.querySelector("#homeMain .path");const anchor=path&&path.closest(".card");if(!anchor)return;
 const d=document.createElement("div");d.className="card chk-card";d.id="chkCard";
 const names=q.slice(0,4).map(k=>`<b>${esc(SKILLS[k].n)}</b> (${chkFresh(k).length} câu mới)`).join(", ")+(q.length>4?` và ${q.length-4} mục nữa`:"");
 d.innerHTML=`<div class="card-h">🔁 Kiểm tra bài cũ · ${q.length} mục</div>
 <div class="mut small" style="margin-bottom:10px">Chị vừa thêm câu mới vào các mục em đã thạo: ${names}. Mỗi mục làm ${CHK.n} câu mới: đúng ngay ${CHK.pass}/${CHK.n} là vẫn thạo, chưa được thì mục đó quay lại phần luyện (không trừ sao). Em làm dần, mỗi lần vài mục.</div>
 <button class="pri big" onclick="startChk()">Kiểm tra mục đầu tiên</button>`;
 anchor.parentNode.insertBefore(d,anchor);
}
hook("home",function(o,a){CHKST=null;const r=o.apply(this,a);try{chkCard();}catch(e){console.warn("chk",e);}return r;});
