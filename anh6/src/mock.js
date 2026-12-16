/* ============ M2 · Đề thi thử có giờ (M2_CONTRACT §1, §3, §5; T027_v4_HAI_TRU §2, 14/12) ============
   - Ghép đề (§1) theo app_settings.exam_structure (anh_mocks.structure; chưa tải được thì MOCK_DEF = giả thuyết đề lgh):
     mỗi ô lấy câu em CHƯA TỪNG GẶP (S.attempts ∪ seen_items của anh_today), câu kho đề thi thử (MOCK_ITEMS, mock_pool.js) trước,
     rồi tới kho chung (ITEMS). Ô đọc hiểu: một đoạn có đủ câu chưa gặp (thiếu thì đoạn nhiều câu nhất, rồi đoạn thứ hai).
     Dạng hết câu → dạng khác cùng phần; phần vẫn thiếu thì đề ngắn lại, điểm phần giữ nguyên (mỗi câu = điểm phần / số câu của phần).
   - Làm (§3): anh_mock_start ghi giờ server; đếm ngược tới deadline của server; nhảy câu, đánh dấu câu; KHÔNG báo đúng sai,
     không gợi ý, không tra từ, không lý thuyết, không thẻ bài học. Bài làm giữ ở localStorage (anh6_mock); thoát ra đồng hồ vẫn chạy;
     mở lại sau deadline → tự nộp. Ghi ms từng câu (cộng dồn), từng phần, số lần rời tab khi đang ở màn làm bài.
   - Nộp: mỗi câu một event answer (mode 'mock'), rồi mock_submit (cid ev:<mock_id>), rồi xin sao 'mock'. Chấm bằng grade() của engine.
   - Sau nộp: điểm /10, từng phần, thời gian từng phần, lỗi ẩu (câu sai có mục đang chắc trên web), lỗi thời gian
     (bỏ trống, phần quá vội < 15 giây/câu, quá chậm > 2 lần thời gian chia đều), xem lại từng câu có đáp án + giải thích.
   - Trang chủ (§5): thẻ "📝 Đề thi thử", điểm dự đoán = trung bình 2 đề gần nhất, thẻ "Phần em mất nhiều điểm nhất" (thay "Để lên 9 điểm"). */
const MOCK_DEF={minutes:60,hypothesis:true,sections:[
 {key:"listen",name:"Nghe",pts:1.0,slots:[["LISTEN",4,"passage"]]},
 {key:"phon",name:"Ngữ âm",pts:1.0,slots:[["PRON",2],["STRESS",2]]},
 {key:"lexgr",name:"Từ vựng – Ngữ pháp",pts:2.5,slots:[["VOC",3],["G_COMP",2],["G_PS",1],["G_PC",1],["G_MOD|G_QTY",1],["G_PREP|G_THERE|G_WILL",1],["WF",1]]},
 {key:"comm",name:"Giao tiếp – Biển báo",pts:1.0,slots:[["COMM",2],["SIGN",2]]},
 {key:"read",name:"Đọc hiểu",pts:2.5,slots:[["R_CLOZE",5,"passage"],["R_COMP",5,"passage"]]},
 {key:"err",name:"Tìm lỗi",pts:0.5,slots:[["ERR",2]]},
 {key:"write",name:"Viết",pts:1.5,slots:[["W_RW",3],["W_CUE",2],["W_ORDER",1]]}]};
// câu kho cũng bỏ khỏi KP_EXTRA (kpmap.js nằm sau mock_pool.js; skPool vốn đã lọc theo ITEMS, đây là cho chắc và cho đúng hợp đồng)
if(typeof KP_EXTRA!=="undefined")Object.keys(KP_EXTRA).forEach(k=>{KP_EXTRA[k]=KP_EXTRA[k].filter(id=>!MOCK_POOL.has(id));});
const MK_PLAYS=2;   // 189: phần Nghe — mỗi bài nghe tối đa 2 lượt trong đề thi thử
const MKKEY="anh6_mock",MKSKEY="anh6_mocks",MK_FAST=15000;
const MKS={data:null,at:0,loading:null,code:null};   // anh_mocks (cache theo em)
let MK=null;                                          // đề đang làm

function mkStruct(){const d=MKS.data,s=d&&d.structure;return s&&Array.isArray(s.sections)&&s.sections.length?s:MOCK_DEF;}
function mkMinutes(){return+mkStruct().minutes||60;}
function mkDaily(){const d=MKS.data;return d&&d.daily!=null?+d.daily:2;}
function mkMinAns(){const d=MKS.data;return d&&d.min_answered!=null?+d.min_answered:.8;}
function mkMinTime(){const d=MKS.data;return d&&d.min_time!=null?+d.min_time:.5;}
function mkStars(){return v4R("mock")||+((MKS.data&&MKS.data.stars)||0);}
function mkStartedToday(){const t=vnDay();return((MKS.data&&MKS.data.mocks)||[]).filter(m=>m.day===t).length;}   // 190: tối đa mkDaily() đề/ngày, kể cả đề không có sao
function mkTodayCount(){const d=MKS.data;return d&&d.today_count!=null?+d.today_count:0;}
const mkF=x=>(Math.round((+x||0)*100)/100).toLocaleString("vi-VN",{maximumFractionDigits:2});
function mkDur(ms){ms=+ms||0;const s=Math.round(ms/1000);if(s<60)return s+" giây";const m=Math.floor(s/60);return m+" phút"+(s%60&&m<10?" "+(s%60)+" giây":"");}
function mkClock(ms){const s=Math.max(0,Math.ceil((+ms||0)/1000));return Math.floor(s/60)+":"+String(s%60).padStart(2,"0");}
function mkSecOf(sk){const s=mkStruct().sections.find(x=>(x.slots||[]).some(sl=>String(sl[0]).split("|").includes(sk)));return s?s.key:null;}

/* ---- ghép đề ---- */
function mkIdNum(id){const m=String(id).match(/(\d+)$/);return m?+m[1]:0;}
function mkCands(sks,used,seen){
 const ok=i=>sks.includes(i.s)&&!used.has(i.id)&&!seen(i.id)&&!(typeof HIDDEN_IDS!=="undefined"&&HIDDEN_IDS[i.id]);
 return{pool:MOCK_ITEMS.filter(ok),gen:ITEMS.filter(ok)};
}
function mkTake(sks,n,used,seen,r){
 if(n<=0||!sks.length)return[];
 const c=mkCands(sks,used,seen),out=shuffle(c.pool.filter(i=>!i.pas),r).concat(shuffle(c.gen.filter(i=>!i.pas),r)).slice(0,n);
 out.forEach(i=>used.add(i.id));return out;
}
// ô đọc hiểu: một đoạn đủ câu chưa gặp (kho đề thi thử trước); không có thì đoạn nhiều câu nhất, rồi đoạn tiếp theo
function mkPassage(sks,n,used,seen,r){
 if(n<=0||!sks.length)return[];
 const c=mkCands(sks,used,seen),g={};
 c.pool.concat(c.gen).filter(i=>i.pas).forEach(i=>{(g[i.pas]=g[i.pas]||[]).push(i);});
 const ps=shuffle(Object.keys(g),r).map(p=>({p,its:g[p].sort((a,b)=>mkIdNum(a.id)-mkIdNum(b.id)),pool:MOCK_PASSAGES.has(p)?1:0}));
 ps.sort((a,b)=>{const fa=a.its.length>=n,fb=b.its.length>=n;if(fa!==fb)return fb-fa;if(fa)return b.pool-a.pool;return(b.its.length-a.its.length)||(b.pool-a.pool);});
 const one=sks.includes("LISTEN");   // bài nghe: không bao giờ ghép hai bài (một file âm thanh, một lệnh)
 const out=[];for(const x of ps){if(out.length>=n||(one&&out.length))break;out.push(...x.its.slice(0,n-out.length));}
 out.forEach(i=>used.add(i.id));return out;
}
function mkCompose(struct,seen,r){
 struct=struct||mkStruct();seen=seen||(id=>seenBefore(id));r=r||Math.random;
 const used=new Set(),secs=[];
 (struct.sections||[]).forEach(sec=>{
  const slots=(sec.slots||[]).map(s=>({sks:String(s[0]).split("|").filter(k=>SKILLS[k]),n:+s[1]||0,pas:s[2]==="passage"}));
  const ids=[];
  slots.forEach((sl,k)=>{
   const pick=(x,sks,n)=>(x.pas?mkPassage:mkTake)(sks,n,used,seen,r);
   let got=pick(sl,sl.sks,sl.n);
   for(let j=0;got.length<sl.n&&j<slots.length;j++){if(j===k)continue;const o=slots[j];   // dạng hết câu → dạng khác cùng phần
    got=got.concat(pick(o,o.sks.filter(x=>!sl.sks.includes(x)),sl.n-got.length));}
   ids.push(...got.map(i=>i.id));
  });
  if(ids.length)secs.push({key:sec.key,name:sec.name,pts:+sec.pts||0,ids});
 });
 return{items:secs.flatMap(s=>s.ids),sections:secs,minutes:+struct.minutes||60};
}
/* ---- chấm (engine grade, không đổi) ---- */
function mkGrade(m,ans){
 const res={};
 m.items.forEach(id=>{const it=BYID[id],v=ans[id],blank=v==null||String(v).trim()==="";const g=blank||!it?{ok:false}:grade(it,String(v));
  res[id]={ok:!!g.ok,blank,resp:blank?"":String(v)};});
 return res;
}
// điểm phần giữ nguyên dù phần ngắn lại; phần không có câu nào (kho cạn) thì quy về thang 10 theo các phần còn lại
function mkScore(m,res,ms){
 ms=ms||{};
 const secs=m.sections.map(s=>{const n=s.ids.length,c=s.ids.filter(id=>res[id]&&res[id].ok).length,b=s.ids.filter(id=>!res[id]||res[id].blank).length;
  return{key:s.key,name:s.name,pts:+s.pts||0,got:n?Math.round(100*c*(+s.pts||0)/n)/100:0,n,correct:c,blank:b,ms:s.ids.reduce((a,id)=>a+Math.round(ms[id]||0),0)};});
 const tp=secs.filter(s=>s.n).reduce((a,s)=>a+s.pts,0)||10,raw=secs.reduce((a,s)=>a+s.got,0);
 return{sections:secs,score:Math.round(100*raw*10/tp)/100};
}

/* ---- dữ liệu anh_mocks ---- */
function mkCache(){
 if(!S||MKS.code===S.code)return;
 MKS.data=null;MKS.at=0;MKS.code=S.code;
 const c=lsGet(MKSKEY,null);if(c&&c.code===S.code)MKS.data=c.data||null;
}
function mkMerge(d){   // đề vừa nộp trên máy mà server chưa nhận mock_submit: giữ bản trên máy
 const loc=((MKS.data&&MKS.data.mocks)||[]).filter(m=>m.local);
 d=Object.assign({},d);d.mocks=(d.mocks||[]).slice();
 loc.forEach(l=>{const i=d.mocks.findIndex(m=>m.mock_id===l.mock_id);if(i<0)d.mocks.unshift(l);else if(!d.mocks[i].submitted_at)d.mocks[i]=Object.assign({},d.mocks[i],l);});
 d.mocks.sort((a,b)=>Date.parse(b.started_at||0)-Date.parse(a.started_at||0));
 return d;
}
async function mkLoad(){
 if(!SYNC.on||!S)return;
 if(MKS.loading)return MKS.loading;
 MKS.loading=(async()=>{
  try{const d=await rpc("anh_mocks",{p_token:SYNC.token});MKS.code=S.code;MKS.data=mkMerge(d);MKS.at=now();lsSet(MKSKEY,{code:S.code,data:MKS.data});
   if(document.getElementById("homeMain"))mkHome();}
  catch(e){MKS.at=now();}
  finally{MKS.loading=null;}
 })();
 return MKS.loading;
}
function mkDone(){return((MKS.data&&MKS.data.mocks)||[]).filter(m=>m.score!=null&&(m.submitted_at||m.local));}
// điểm dự đoán = trung bình 2 đề gần nhất (1 đề → đề đó; 0 đề → null), kèm điểm từng phần
function mkPred(){
 const L=mkDone().slice(0,2);if(!L.length)return null;
 const avg=a=>a.reduce((x,y)=>x+y,0)/a.length,secs={};
 L.forEach(m=>(m.sections||[]).forEach(s=>{(secs[s.key]=secs[s.key]||{key:s.key,name:s.name,pts:+s.pts||0,got:[]}).got.push(+s.got||0);}));
 return{score:Math.round(100*avg(L.map(m=>+m.score||0)))/100,n:L.length,last:L[0].day||vnDay(Date.parse(L[0].started_at)),mocks:L,
  sections:Object.values(secs).map(s=>({key:s.key,name:s.name,pts:s.pts,got:Math.round(100*avg(s.got))/100,lost:Math.round(100*(s.pts-avg(s.got)))/100}))};
}

/* ---- đề đang làm (localStorage) ---- */
function mkSave(){if(MK)lsSet(MKKEY,MK);}
function mkLocal(){const m=lsGet(MKKEY,null);MK=m&&S&&m.code===S.code&&!m.done?m:null;return MK;}
function mkLeft(){return MK?MK.deadline-(now()+(+MK.off||0)):0;}
function mkHas(id){const v=MK&&MK.ans[id];return v!=null&&String(v).trim()!=="";}
function mkOnScreen(){return!!document.getElementById("mkQ");}

function mockIntro(){
 if(!SYNC.on||!S)return home();
 if(mkLocal())return mkShow();
 if(mkStartedToday()>=mkDaily())return home();
 mkStyle();
 const st=mkStruct(),n=st.sections.reduce((a,s)=>a+(s.slots||[]).reduce((b,x)=>b+(+x[1]||0),0),0),daily=mkDaily(),stars=mkStars();
 render(`<div class="top"><h1>📝 Đề thi thử</h1><button class="link" onclick="home()">Về trang chủ</button></div>
 <div class="card mk-intro" id="mkIntro">
 <p><b>${+st.minutes||60} phút · khoảng ${n} câu · ${st.sections.length} phần như đề thi học kỳ.</b> Câu nào cũng là câu em chưa làm bao giờ.</p>
 <ul>
 <li>Trong lúc làm, chị <b>không báo đúng sai</b>, không có gợi ý, không tra từ, không xem lý thuyết. Nộp bài xong em mới xem đáp án và giải thích.</li>
 <li>Em được nhảy qua lại giữa các câu và đánh dấu 🚩 câu muốn xem lại, như làm trên giấy.</li>
 <li>Đồng hồ chạy từ lúc em bấm Bắt đầu. Thoát ra thì bài vẫn được giữ trên máy này và đồng hồ vẫn chạy. Hết giờ, chị tự nộp bài.</li>
 ${stars?`<li>⭐ +${stars} sao mỗi đề nếu em trả lời từ ${Math.round(100*mkMinAns())}% số câu <b>và</b> làm từ ${Math.round(mkMinTime()*(+st.minutes||60))} phút trở lên. Mỗi ngày em làm tối đa ${daily} đề (hôm nay đã làm: ${mkStartedToday()}/${daily}). Sao không tính theo điểm.</li>`:""}
 ${stars&&typeof allDone==="function"&&!allDone()?`<li>Em chưa xong nhiệm vụ hôm nay: sao đề thi thử là <b>sao chờ</b>, xong nhiệm vụ trong hôm nay mới được cộng.</li>`:""}
 </ul>
 ${st.hypothesis?`<div class="mut small">Cấu trúc đề đang dựa theo đề thi các năm trước. Khi có cấu trúc chính thức, chị sẽ cập nhật.</div>`:""}
 <div id="mkErr"></div>
 <button class="pri big" id="mkStart" onclick="mockBegin()">Bắt đầu làm bài</button></div>`);
}
async function mockBegin(){
 const b=$("#mkStart"),say=m=>{const e=$("#mkErr");if(e)e.innerHTML=`<div class="fb hint">${esc(m)}</div>`;if(b)b.disabled=false;};
 if(b)b.disabled=true;
 try{if(!misToday()&&typeof misLoad==="function")await misLoad();}catch(e){}   // seen_items của server: không ra câu em đã gặp ở máy khác
 const m=mkCompose(mkStruct());
 if(m.items.length<5)return say("Em đã làm gần hết câu trong kho nên chị chưa ghép được đề mới. Chị sẽ thêm câu mới, em quay lại sau nhé.");
 const id="mock:"+now();
 try{
  const t0=now(),r=await rpc("anh_mock_start",{p_token:SYNC.token,p_mock:{mock_id:id,items:m.items,sections:m.sections,minutes:m.minutes}}),t1=now();
  const off=Date.parse(r.server_time)-Math.round((t0+t1)/2);
  MK={code:S.code,mock_id:id,items:m.items,sections:m.sections,minutes:+r.minutes||m.minutes,started:Date.parse(r.started_at),deadline:Date.parse(r.deadline),
   off:isFinite(off)?off:0,i:0,ans:{},seq:{},flag:{},ms:{},opts:{},plays:{},tab:0,t:now()};
  mkSave();MIS.live=null;MIS.next=null;SETST=null;
  mkShow();
 }catch(e){say(e&&/mock_limit/.test(String(e.message||e.code||""))?`Hôm nay em đã làm đủ ${mkDaily()} đề thi thử. Mai em làm tiếp nhé.`:e&&e.code==="offline"?"Cần có mạng để bắt đầu đề thi thử (chị ghi giờ bắt đầu trên máy chủ). Em kiểm tra mạng (wifi hoặc 4G) rồi bấm lại.":errVI(e));}
}

/* ---- màn làm bài: không báo đúng sai, không gợi ý, không tra từ ---- */
function mkShow(){
 if(!MK&&!mkLocal())return home();
 if(mkLeft()<=0)return mkSubmit(true);
 mkStyle();
 const id=MK.items[MK.i],it=BYID[id],N=MK.items.length,last=MK.i>=N-1;
 const si=Math.max(0,MK.sections.findIndex(s=>s.ids.includes(id))),sec=MK.sections[si]||{name:""};
 if(!MK.opts[id])MK.opts[id]=prepOpts(it);
 curOpts=MK.opts[id];cur=null;MK.t=now();mkSave();
 render(`<div class="qtop mk-top"><div class="qtitle"><b>📝 Đề thi thử · Câu ${MK.i+1}/${N}</b><div class="mut small">Phần ${si+1}: ${esc(sec.name)}</div></div><div class="mk-clock" id="mkClock">⏱ ${mkClock(mkLeft())}</div></div>
 <div class="card" id="mkQ">${itemHTML(it,curOpts,true)}
 <label class="small mk-flag"><input type="checkbox" id="mkFlag" ${MK.flag[id]?"checked":""} onchange="mkFlag(this.checked)"> 🚩 Đánh dấu câu này để xem lại</label>
 <div id="act"><div class="row"><button class="big" id="mkPrev" onclick="mkGo(-1)" ${MK.i?"":"disabled"}>← Câu trước</button><button class="pri big" id="chk" onclick="mkGo(1)">${last?"Xem lại và nộp bài":"Câu tiếp →"}</button></div></div></div>
 <div class="card mk-nav"><div class="mk-grid">${MK.sections.map((s,k)=>`<div class="mk-sec"><div class="mut small">${k+1}. ${esc(s.name)}</div>${s.ids.map(x=>{const j=MK.items.indexOf(x);
   return`<button class="mk-n${j===MK.i?" on":""}${mkHas(x)?" done":""}${MK.flag[x]?" fl":""}" data-j="${j}" onclick="mkJump(${j})">${j+1}</button>`;}).join("")}</div>`).join("")}</div>
 <div class="mut small" style="margin:8px 0">Ô xanh: đã trả lời · gạch vàng: đã đánh dấu.</div>
 <button class="big" id="mkSubmitBtn" onclick="mkAsk()">Nộp bài</button>
 <button class="link" onclick="mkPause()">Tạm thoát (đồng hồ vẫn chạy)</button></div>`);
 document.querySelectorAll("#mkQ .kbdtip").forEach(x=>x.remove());
 bindItem(it);
 const v=MK.ans[id];
 if(v!=null){
  if(it.t==="mcq"||it.t==="err"){document.querySelectorAll("#mkQ .opt").forEach(b=>{if(b.dataset.v===v)b.classList.add("sel");});sel=v;}
  else if(it.t==="txt"){const ti=$("#ti");if(ti){ti.value=v;sel=v;}}
  else if(it.t==="ord"){(MK.seq[id]||[]).forEach(k=>{const b=document.querySelector(`#tiles .tile[data-k="${k}"]`);if(b)tileClick(b);});}
 }
}
// ghi câu trả lời đang hiện + cộng thời gian của câu
function mkCapture(){
 if(!MK||!mkOnScreen())return;
 const id=MK.items[MK.i],it=BYID[id],t=now();
 if(sel!=null&&String(sel).trim()!==""){MK.ans[id]=String(sel);if(it&&it.t==="ord")MK.seq[id]=ordSeq.slice();}
 else{delete MK.ans[id];delete MK.seq[id];}
 MK.ms[id]=(MK.ms[id]||0)+Math.max(0,t-(MK.t||t));MK.t=t;
 if(it&&it.audio&&it.pas&&typeof LP!=="undefined"){const k=mkAudioKey(it);MK.plays=MK.plays||{};MK.plays[it.pas]=Math.max(MK.plays[it.pas]||0,LP.plays[k]||0);}
 mkSave();
}
function mkGo(d){
 if(!MK)return home();mkCapture();
 if(d>0&&MK.i>=MK.items.length-1)return mkAsk();
 MK.i=Math.max(0,Math.min(MK.items.length-1,MK.i+d));mkSave();mkShow();
}
function mkJump(j){if(!MK)return home();mkCapture();MK.i=Math.max(0,Math.min(MK.items.length-1,+j||0));mkSave();mkShow();}
function mkFlag(v){
 if(!MK)return;const id=MK.items[MK.i];if(v)MK.flag[id]=1;else delete MK.flag[id];mkSave();
 const b=document.querySelector(`.mk-n[data-j="${MK.i}"]`);if(b)b.classList.toggle("fl",!!v);
}
function mkPause(){mkCapture();home();}
function mkAsk(){
 if(!MK)return home();mkCapture();
 const N=MK.items.length,u=MK.items.filter(x=>!mkHas(x)).length,f=Object.keys(MK.flag).length;
 sheet(`<h1>Nộp bài?</h1><p>${u?`Em còn <b>${u} câu chưa trả lời</b>`:`Em đã trả lời đủ ${N} câu`}${f?`, ${f} câu đánh dấu 🚩`:""}. Còn ${mkClock(mkLeft())} phút.</p>
 <p class="mut small">Nộp rồi thì không sửa được nữa.</p><button class="pri big" id="mkConfirm" onclick="mkSubmit(false)">Nộp bài</button>`);
}

/* ---- nộp ---- */
function mkSubmit(auto,quiet){
 if(!MK)mkLocal();if(!MK||MK.done)return home();
 document.querySelectorAll(".sheet").forEach(x=>x.remove());
 mkCapture();
 const m=MK,t=now(),N=m.items.length;m.done=true;mkSave();
 const res=mkGrade(m,m.ans),sc=mkScore(m,res,m.ms),per=m.minutes*60000/Math.max(1,N);
 const careless=[],wrong=[],blanks=[];
 m.items.forEach(id=>{const r=res[id];if(r.blank){blanks.push(id);return;}if(r.ok)return;wrong.push(id);
  const kp=itemKps(BYID[id])[0];if(kp&&KPS[kp]&&kpNow(kp).solid)careless.push(id);});   // lỗi ẩu: tính trước khi câu này vào chuỗi đếm
 const fast=sc.sections.filter(s=>s.n&&s.n>s.blank&&s.ms/s.n<MK_FAST).map(s=>s.key);
 const slow=sc.sections.filter(s=>s.n&&s.ms>2*per*s.n).map(s=>s.key);
 const used=Math.max(0,Math.min(m.minutes*60000,t+(+m.off||0)-m.started)),answered=N-blanks.length;
 m.items.forEach(id=>{const it=BYID[id],r=res[id],ms=Math.round(m.ms[id]||0);if(!it)return;
  const cid=emit("answer",Object.assign({mode:"mock",set_cid:null},itemPayload(it),{mock_id:m.mock_id,s:it.s,item_t:it.t,ok:r.ok,first:r.ok,correct:r.ok,
    blank:r.blank,ms,wall_ms:ms,active_ms:ms,ans:r.resp,resps:r.blank?[]:[r.resp],seen_before:false,hints:0,sol:false,tabs:0,where:S.where},r.blank?{kp:null,kps:[]}:{}),m.mock_id+":"+id);  // bỏ trống = lỗi thời gian, không mở lại mục
  S.attempts.push({id,s:it.s,mode:"mock",scope:"exam",ts:t,first:r.ok,correct:r.ok,resp:r.resp,hints:0,sol:false,self:null,guess:false,ms,tabs:0,where:S.where,mock:m.mock_id,blank:r.blank});
  v4Count(it,{ok1:r.ok,seen:false,mode:"exam",cid,kp:itemKps(it)[0]||null});
 });
 const sum={mock_id:m.mock_id,n:N,answered,score:sc.score,sections:sc.sections,used_ms:used,tab_leaves:m.tab||0,careless,blanks,slow,fast,wrong,auto:!!auto,plays:mkPlays(m)};
 emit("mock_submit",sum,"ev:"+m.mock_id);
 const stars=mkStars();
 if(stars)claimQ("mock",m.mock_id,"ev:"+m.mock_id,stars,"Đề thi thử");
 // xem lại từng câu: lưu trong bài làm của em (đồng bộ qua save_state), giữ 5 đề gần nhất
 S.mockRes=S.mockRes||{};
 S.mockRes[m.mock_id]={at:t,sum,items:m.items.map(id=>({id,ok:res[id].ok,blank:res[id].blank,resp:res[id].resp,ms:Math.round(m.ms[id]||0)})),star:stars?"wait":null};
 Object.keys(S.mockRes).sort((a,b)=>S.mockRes[b].at-S.mockRes[a].at).slice(5).forEach(k=>delete S.mockRes[k]);
 save();
 // điểm dự đoán đổi ngay (server cập nhật ở lần tải anh_mocks sau)
 const d=MKS.data||(MKS.data={mocks:[]});d.mocks=(d.mocks||[]).filter(x=>x.mock_id!==m.mock_id);
 d.mocks.unshift(Object.assign({day:vnDay(),started_at:new Date(m.started).toISOString(),submitted_at:null,stars:null,pending:false,local:true},sum));
 MKS.code=S.code;lsSet(MKSKEY,{code:S.code,data:d});
 try{localStorage.removeItem(MKKEY);}catch(e){}
 MK=null;
 if(SYNC.on)schedule(300);
 if(quiet){if(document.getElementById("homeMain"))mkHome();return;}
 mkResult(m.mock_id,auto);
}
function mkTick(){
 if(!MK||MK.done)return;
 const left=mkLeft(),c=document.getElementById("mkClock");
 if(c){c.textContent="⏱ "+mkClock(left);c.classList.toggle("low",left<5*60000);}
 const h=document.getElementById("mkLeftHome");if(h)h.textContent=mkClock(left);
 if(left>0)return;
 const on=mkOnScreen();
 mkSubmit(true,!on);   // đang ở màn khác (nhiệm vụ, trang chủ…): nộp ngầm, không kéo em sang màn kết quả
 if(!on){toast("Hết giờ đề thi thử: chị đã tự nộp bài của em. Em xem kết quả ở thẻ Đề thi thử trên trang chủ.",5000);const t=[...document.querySelectorAll(".toast")].pop();if(t)t.classList.add("toast-wrap");}
}
setInterval(()=>{try{mkTick();}catch(e){}},1000);
document.addEventListener("visibilitychange",()=>{if(document.hidden&&MK&&!MK.done&&mkOnScreen()){MK.tab=(MK.tab||0)+1;mkCapture();}});
window.addEventListener("pagehide",()=>{try{mkCapture();}catch(e){}});

/* ---- phần Nghe (189): trình phát của listen.js, tối đa MK_PLAYS lượt mỗi bài, đếm theo khoá riêng của đề ----
   Một bài nghe (pas) = một file; mọi câu của bài dùng chung một khoá nên chuyển câu trong bài không được thêm lượt.
   render() nào cũng audioStop(): rời câu / rời phần là tắt tiếng. Đoạn văn của câu nghe là lệnh của đề, không có lời bài nghe. */
function mkAudioKey(it){return"mock:"+(MK?MK.mock_id:"")+":"+it.pas;}
function mkPlays(m){
 const out=Object.assign({},m.plays||{});
 if(typeof LP!=="undefined")m.items.forEach(id=>{const it=BYID[id];if(it&&it.audio&&it.pas){const k="mock:"+m.mock_id+":"+it.pas;out[it.pas]=Math.max(out[it.pas]||0,LP.plays[k]||0);}});
 return out;
}
function mkMountAudio(it){
 const slot=document.querySelector("#mkQ .lp-slot");if(!slot||!it||!it.audio||typeof audioPlayer!=="function")return null;
 const first=BYID[MK.items.find(x=>BYID[x]&&BYID[x].pas===it.pas)]||it,k=mkAudioKey(it);
 LP.plays[k]=Math.max(LP.plays[k]||0,(MK.plays||{})[it.pas]||0);   // tải lại trang vẫn giữ số lượt đã nghe
 return audioPlayer(slot,first,{maxPlays:MK_PLAYS,key:k,ctx:"mock"});
}
if(typeof lpMount==="function")hook("lpMount",function(o,a){if(MK&&!MK.done&&mkOnScreen())return mkMountAudio(a[0]);return o.apply(this,a);});

/* ---- kết quả + xem lại ---- */
function mkFind(mid){return((MKS.data&&MKS.data.mocks)||[]).find(m=>m.mock_id===mid)||null;}
function mkStarLine(mid){
 const R=S&&S.mockRes&&S.mockRes[mid],M=mkFind(mid);
 if(M&&M.stars!=null&&!M.local){
  if(M.pending)return(M.star_day||M.day)<vnDay()?`<span class="pend-star">Sao chờ đã mất: hôm đó em chưa xong nhiệm vụ.</span>`:`<span class="pend-star">+${M.requested||mkStars()} ⭐ (chờ: xong nhiệm vụ hôm nay để nhận)</span>`;
  return +M.stars>0?`<b>+${M.stars} ⭐ Đề thi thử</b>`:`<span class="mut">Đề này không có sao: hôm đó em đã có sao ${mkDaily()} đề thi thử.</span>`;
 }
 if(R&&R.fail)return`<span class="mis-bad">${esc(R.fail)}</span>`;
 if(R&&R.star==="wait")return navigator.onLine===false?`<span class="mut">Sao đề thi thử sẽ được ghi khi máy có mạng.</span>`:`<span class="mut">Chị đang ghi sao…</span>`;
 return"";
}
function mkResult(mid,auto){
 mkStyle();
 const R=S&&S.mockRes&&S.mockRes[mid],M=mkFind(mid),sm=(R&&R.sum)||M;
 if(!sm)return home();
 const secs=sm.sections||[],careless=sm.careless||[],blanks=sm.blanks||[],fast=sm.fast||[],slow=sm.slow||[];
 const kpn=k=>typeof misKpName==="function"?misKpName(k):(KPS[k]?KPS[k].n:k);
 const ck=[...new Set(careless.map(id=>itemKps(BYID[id])[0]).filter(Boolean))];
 const wk=[...new Set((sm.wrong||[]).map(id=>itemKps(BYID[id])[0]).filter(k=>k&&KPS[k]))];
 const tl=[];
 if(blanks.length)tl.push(`${blanks.length} câu bỏ trống.`);
 secs.filter(s=>fast.includes(s.key)).forEach(s=>tl.push(`Phần ${esc(s.name)}: làm quá vội (trung bình dưới ${MK_FAST/1000} giây một câu).`));
 secs.filter(s=>slow.includes(s.key)).forEach(s=>tl.push(`Phần ${esc(s.name)}: làm quá chậm (hơn 2 lần thời gian chia đều cho số câu).`));
 const rv=R?R.items:[],byId={};rv.forEach(x=>byId[x.id]=x);
 const secOf=id=>{const s=secs.find(x=>x.key===mkSecOf(BYID[id]&&BYID[id].s));return s?s.key:"";};
 const shown=new Set();
 const rev=x=>{const it=BYID[x.id];if(!it)return"";
  const pas=it.pas&&!shown.has(it.pas)?(shown.add(it.pas),`<details class="mk-pas"><summary>Đoạn văn</summary><div class="passage">${esc(PASSAGES[it.pas]||"")}</div></details>`):"";
  return`${pas}<div class="mk-rev" data-id="${esc(x.id)}"><span class="${x.ok?"mis-ok":"mis-bad"}">${x.ok?"✓":x.blank?"–":"✗"}</span> <span class="small">${it.sign?`<b>${esc(it.sign)}</b> · `:""}${ul(it.sent||it.q)}${it.t==="mcq"?`<br><span class="mut">${it.opts.map(o=>ul(o)).join(" · ")}</span>`:""}
   <br>Em ${it.t==="mcq"||it.t==="err"?"chọn":"viết"}: <b>${x.blank?"(bỏ trống)":ul(x.resp)}</b>${x.ok?"":`<br>Đáp án: <b>${ul(answerText(it))}</b>`}${it.ex?`<br><span class="mut">${esc(it.ex)}</span>`:""}</span></div>`;};
 render(`<div class="top"><h1>📝 Kết quả đề thi thử</h1><button class="link" onclick="home()">Về trang chủ</button></div>
 ${auto?`<div class="fb hint" id="mkAuto">Hết giờ: chị đã tự nộp bài của em.</div>`:""}
 <div class="card mk-score" id="mkScore"><div class="mk-big">${mkF(sm.score)}<small> / 10</small></div>
 <div class="mut small">Em trả lời ${sm.answered}/${sm.n} câu · làm trong ${mkDur(sm.used_ms)}${+sm.tab_leaves?` · rời trang ${+sm.tab_leaves} lần`:""}</div>
 <p id="mkStar">${mkStarLine(mid)}</p></div>
 <div class="card"><div class="card-h">Điểm từng phần</div><table class="mk-tbl" id="mkSecs"><tr><th>Phần</th><th>Điểm</th><th>Đúng</th><th>Thời gian</th></tr>
 ${secs.map(s=>`<tr data-sec="${esc(s.key)}"><td>${esc(s.name)}</td><td><b>${mkF(s.got)}</b> / ${mkF(s.pts)}</td><td>${s.correct}/${s.n}</td><td>${mkDur(s.ms)}${fast.includes(s.key)?' <span class="mk-warn">vội</span>':slow.includes(s.key)?' <span class="mk-warn">chậm</span>':""}</td></tr>`).join("")}</table></div>
 <div class="card" id="mkCareless"><div class="card-h">Lỗi ẩu</div>${careless.length?`<div><b>${careless.length} câu</b> sai ở phần em đã chắc trên web: ${esc(ck.map(kpn).join(", "))}. Em biết làm, nhưng đọc chưa kỹ. Lần sau em đọc kỹ đề và soát lại trước khi nộp.</div>`:`<div class="mut">Không có câu sai nào ở phần em đã chắc trên web.</div>`}</div>
 <div class="card" id="mkTime"><div class="card-h">Lỗi thời gian</div>${tl.length?tl.map(x=>`<div>${x}</div>`).join(""):`<div class="mut">Em không bỏ trống câu nào và chia thời gian ổn.</div>`}</div>
 ${wk.length?`<div class="card"><div class="mut small">Câu sai có gắn phần kiến thức (${esc(wk.map(kpn).join(", "))}) được tính vào hàng luyện: một phần sai từ 2 câu đề trong 7 ngày sẽ vào nhiệm vụ của em.</div></div>`:""}
 ${rv.length?`<div class="card" id="mkReview"><div class="card-h">Xem lại từng câu</div>${secs.map(s=>{const L=rv.filter(x=>secOf(x.id)===s.key);return L.length?`<h3 class="mk-h3">${esc(s.name)}</h3>${L.map(rev).join("")}`:"";}).join("")}
   ${(()=>{const L=rv.filter(x=>!secs.some(s=>s.key===secOf(x.id)));return L.length?L.map(rev).join(""):"";})()}</div>`:""}
 <button class="pri big" onclick="home()">Về trang chủ</button>`);
}

/* ---- sao: thông báo theo kết quả server (sync.js flush → claimResult / claimFail) ---- */
function mkClaimResult(r,c){
 const mid=c.key,R=S&&S.mockRes&&S.mockRes[mid],d=+r.delta||0,req=+r.requested||0,pend=r.pending===true;
 if(R){R.star=pend?"pending":d>0?"ok":r.why==="cap"?"cap":"none";delete R.fail;save();}
 const M=mkFind(mid);if(M){M.star_day=vnDay();M.stars=pend?0:d;M.requested=req;M.pending=pend;M.local=M.local&&!M.submitted_at;}
 if(!r.duplicate){
  if(pend)v4Toast("mock",0,r.reason,`<span class="pend-star">+${req} ⭐ (chờ: xong nhiệm vụ hôm nay để nhận)</span>`);
  else if(d>0)v4Toast("mock",d,r.reason,`+${d} ⭐ Đề thi thử`);
  else if(r.why==="cap")v4Toast("mock",0,r.reason,`Hôm nay em đã có sao ${mkDaily()} đề thi thử. Đề này không có sao, mai lại có nhé.`);
 }
 const el=document.getElementById("mkStar");
 if(el)el.innerHTML=pend?`<span class="pend-star">+${req} ⭐ (chờ: xong nhiệm vụ hôm nay để nhận)</span>`:d>0?`<b>+${d} ⭐ Đề thi thử</b>`:r.why==="cap"?`<span class="mut">Đề này không có sao: hôm nay em đã có sao ${mkDaily()} đề thi thử.</span>`:"";
 MKS.at=0;mkLoad();
}
function mkClaimFail(c,e){
 const h=e&&e.hint,msg=h==="few"?`Đề này chưa có sao: em trả lời chưa đủ ${Math.round(100*mkMinAns())}% số câu.`
  :h==="rush"?`Đề này chưa có sao: em nộp bài sớm quá (chưa làm đủ ${Math.round(mkMinTime()*mkMinutes())} phút).`
  :"Chị chưa nhận đủ bài làm của đề này nên chưa ghi sao. Em chụp màn hình gửi chị nhé.";
 const R=S&&S.mockRes&&S.mockRes[c.key];if(R){R.star="fail";R.fail=msg;save();}
 emit("star_toast",{kind:"mock",delta:0,reason:msg});
 const el=document.getElementById("mkStar");if(el)el.innerHTML=`<span class="mis-bad">${esc(msg)}</span>`;
 else{toast(esc(msg),6000);const t=[...document.querySelectorAll(".toast")].pop();if(t)t.classList.add("toast-wrap");}
 MKS.at=0;mkLoad();
}
hook("claimResult",function(o,a){const r=o.apply(this,a);try{if(a[1]&&a[1].kind==="mock"&&a[0])mkClaimResult(a[0],a[1]);}catch(e){console.warn("mock",e);}return r;});
hook("claimFail",function(o,a){const r=o.apply(this,a);try{if(a[0]&&a[0].kind==="mock")mkClaimFail(a[0],a[1]);}catch(e){console.warn("mock",e);}return r;});

/* ---- trang chủ ---- */
function mkStyle(){
 if(document.getElementById("mkCss"))return;
 const s=document.createElement("style");s.id="mkCss";
 s.textContent=`.mk-top{display:flex;justify-content:space-between;align-items:center;gap:10px}
.mk-clock{font-weight:900;font-size:20px;font-variant-numeric:tabular-nums;padding:6px 12px;border-radius:12px;background:#EEF2FF;white-space:nowrap}
.mk-clock.low{background:#FDE8E8;color:#c0392b}.mk-flag{display:block;margin-top:14px}
.mk-grid{display:grid;gap:10px}.mk-sec{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.mk-sec>.mut{flex:0 0 100%}
.mk-n{min-width:40px;height:40px;border-radius:10px;border:2px solid var(--line,#e5e0d8);background:#fff;font-weight:700;cursor:pointer;padding:0 6px}
.mk-n.done{background:var(--leaf-soft,#E2F8EE);border-color:var(--leaf,#13A06A)}.mk-n.fl{box-shadow:inset 0 -5px 0 #F0B429}.mk-n.on{outline:3px solid #8B7CF6;outline-offset:1px}
.mk-big{font-size:48px;font-weight:900;line-height:1.1}.mk-big small{font-size:20px;color:var(--mut,#777);font-weight:700}
.mk-tbl{width:100%;border-collapse:collapse}.mk-tbl td,.mk-tbl th{padding:6px 4px;text-align:left;vertical-align:top;border-bottom:1px solid var(--line,#eee)}
.mk-warn{color:#c0392b;font-weight:700}.mk-rev{border-top:1px solid var(--line,#eee);padding:8px 0}.mk-h3{margin:14px 0 4px;font-size:16px}
.mk-pas{margin:8px 0}.mk-pas summary{cursor:pointer;font-weight:700}.mk-doing{margin:8px 0;font-weight:700}.mk-predline{margin-top:6px}.sky .mk-predline{color:inherit;opacity:.9}
.mk-intro ul{padding-left:20px}.mk-intro li{margin:6px 0}.mk-last{margin-top:8px}`;
 document.head.appendChild(s);
}
function mkCardHTML(){
 const stars=mkStars(),daily=mkDaily(),cnt=mkTodayCount(),act=mkLocal(),t=vnDay();
 const L=(MKS.data&&MKS.data.mocks)||[],sd=m=>m.star_day||m.day,pt=L.filter(m=>m.pending&&sd(m)===t),pl=L.filter(m=>m.pending&&sd(m)&&sd(m)<t&&sd(m)>=vnDay(now()-6*DAY));
 const sumq=a=>a.reduce((x,m)=>x+(+m.requested||stars),0),last=mkDone()[0];
 return`<div class="card goal-card" id="mockCard"><div class="card-h">📝 Đề thi thử</div>
 <div class="mut small">${mkMinutes()} phút, như đề thi học kỳ, toàn câu em chưa làm.${stars?` +${stars} ⭐ mỗi đề (trả lời từ ${Math.round(100*mkMinAns())}% số câu, làm từ ${Math.round(mkMinTime()*mkMinutes())} phút), mỗi ngày tối đa ${daily} đề.`:""}</div>
 ${stars?`<div class="small" style="margin-top:6px" id="mockToday">Hôm nay: đã làm <b>${mkStartedToday()}/${daily}</b> đề · <b>${cnt}</b> đề có sao</div>`:""}
 ${act?`<div class="mk-doing">Em đang làm dở một đề · còn <b id="mkLeftHome">${mkClock(mkLeft())}</b></div><button class="pri big" id="mockBtn" onclick="mkShow()">Làm tiếp đề thi thử</button>`
  :mkStartedToday()>=daily?`<div class="small mut" style="margin-top:8px" id="mockLimit">Hôm nay em đã làm đủ ${daily} đề thi thử. Mai em làm tiếp nhé.</div>`
  :`<button class="pri big" style="margin-top:8px" id="mockBtn" onclick="mockIntro()">Làm đề thi thử</button>`}
 ${pt.length?`<div class="mis-pend" id="mockPend">Sao chờ hôm nay: <b>+${sumq(pt)} ⭐</b> từ ${pt.length} đề thi thử. Xong nhiệm vụ hôm nay để nhận.</div>`:""}
 ${pl.length?`<div class="mis-pend" id="mockLost">Sao chờ đề thi thử hôm trước đã mất: +${sumq(pl)} ⭐ (hôm đó em chưa xong nhiệm vụ).</div>`:""}
 ${last?`<div class="small mk-last">Đề gần nhất (${v3Date(last.day)}): <b>${mkF(last.score)}</b> điểm · <button class="link small" onclick="mkResult('${esc(last.mock_id)}')">Xem lại</button></div>`:""}</div>`;
}
function mkRulerHTML(p){
 const lbl=p?`Điểm dự đoán: trung bình ${p.n>1?"2 đề thi thử gần nhất":"đề thi thử gần nhất"}`:"Điểm dự đoán: làm đề thi thử đầu tiên để biết điểm";
 return rulerHTML(p?p.score:null).replace(/<div class="lbl">[\s\S]*?<\/div>/,`<div class="lbl">${lbl}</div>`)
  +(p?`<div class="mut small mk-predline" id="mkPred">Dựa trên ${p.n} đề, đề gần nhất ngày ${v3Date(p.last)}. ${p.sections.map(s=>`${esc(s.name)} ${mkF(s.got)}/${mkF(s.pts)}`).join(" · ")}</div>`:"");
}
function mkPracKps(s){const k=String(s||"").split(",").filter(x=>KPS[x]);if(k.length)return misExtra(k);return home();}
function mkWeakHTML(){
 const p=mkPred(),head=`<div class="card" id="weakCard"><div class="card-h">🎯 Phần em mất nhiều điểm nhất</div>`;
 if(!p)return head+`<div class="mut">Làm đề thi thử đầu tiên để biết điểm và phần em mất nhiều điểm nhất.</div>
  <button class="pri big" style="margin-top:8px" onclick="mockIntro()">Làm đề thi thử</button></div>`;
 const w=p.sections.slice().sort((a,b)=>b.lost-a.lost)[0];
 if(!w||w.lost<=0)return head+`<div>Em không mất điểm phần nào ở ${p.n>1?"2 đề gần nhất":"đề gần nhất"}. Giữ vững nhé!</div></div>`;
 const ids=p.mocks.flatMap(m=>m.wrong||[]).filter(id=>BYID[id]&&mkSecOf(BYID[id].s)===w.key);
 const kps=[...new Set(ids.map(id=>itemKps(BYID[id])[0]).filter(k=>k&&KPS[k]))];
 let btn;
 if(kps.length)btn=`<div class="small" style="margin-top:6px">Phần kiến thức em sai: ${esc(kps.map(k=>typeof misKpName==="function"?misKpName(k):KPS[k].n).join(", "))}.</div>
  <button class="pri big" style="margin-top:8px" id="weakBtn" onclick="mkPracKps('${kps.join(",")}')">Luyện thêm chỗ hổng</button>`;
 else{
  const cnt={};p.mocks.flatMap(m=>(m.wrong||[]).concat(m.blanks||[])).forEach(id=>{const it=BYID[id];if(it&&mkSecOf(it.s)===w.key&&SKILLS[it.s])cnt[it.s]=(cnt[it.s]||0)+1;});
  const sl=(mkStruct().sections.find(s=>s.key===w.key)||{slots:[]}).slots.map(x=>String(x[0]).split("|")[0]).filter(k=>SKILLS[k]);
  const sk=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a])[0]||sl[0];
  btn=sk?`<button class="pri big" style="margin-top:8px" id="weakBtn" onclick="startSet('${sk}')">Làm bộ đề: ${esc(SKILLS[sk].n)}</button>`:"";
 }
 return head+`<div>Phần <b>${esc(w.name)}</b>: em mất trung bình <b>${mkF(w.lost)}</b> / ${mkF(w.pts)} điểm${p.n>1?" (2 đề gần nhất)":" (đề gần nhất)"}.</div>${btn}</div>`;
}
function mkHome(){
 const host=document.getElementById("homeMain");if(!host||!S||!SYNC.on)return;
 mkStyle();
 if(mainDone()){
  const p=mkPred(),sky=host.querySelector(".sky");
  if(sky){const h=sky.querySelector("h1");if(h)h.textContent=!p?"Làm đề thi thử đầu tiên để biết điểm.":p.score>=9?"Em đang ở mức 9 điểm. Giữ vững nhé!":`Điểm dự đoán ${mkF(p.score)}. Cùng lên 9 điểm nhé!`;
   const ru=sky.querySelector(".ruler"),old=sky.querySelector("#mkPred");if(old)old.remove();
   if(ru){const box=document.createElement("div");box.innerHTML=mkRulerHTML(p);ru.replaceWith(...box.childNodes);}}
  const wc=document.getElementById("weakCard")||[...host.querySelectorAll(".card")].find(c=>{const x=c.querySelector(".card-h");return x&&/Để lên 9 điểm/.test(x.textContent);});
  const wh=mkWeakHTML();if(wc)wc.outerHTML=wh;
 }
 const old=document.getElementById("mockCard"),html=mainDone()?mkCardHTML():"";
 if(!html){if(old)old.remove();return;}
 if(old)old.outerHTML=html;
 else{const a=document.getElementById("v3Cards")||document.getElementById("misCard");if(a)a.insertAdjacentHTML("afterend",html);else host.insertAdjacentHTML("afterbegin",html);}
}
// điểm dự đoán cũ (bài dò + tỉ lệ bộ đề) bỏ khi đăng nhập: predict(S) = điểm đề thi thử (null khi chưa có đề). predict(S, ov) của plan9 giữ nguyên.
hook("predict",function(o,a){if(SYNC.on&&S&&a.length<2&&(a[0]==null||a[0]===S)){const p=mkPred();return p?Math.round(p.score*10)/10:null;}return o.apply(this,a);});
hook("home",function(o,a){
 if(S&&MKS.code&&MKS.code!==S.code){MKS.data=null;MKS.at=0;MKS.code=null;}
 if(SYNC.on&&S){mkCache();mkLocal();if(MK&&mkLeft()<=0)return mkSubmit(true);}
 const r=o.apply(this,a);
 try{if(SYNC.on&&S&&document.getElementById("homeMain")){mkHome();if(SYNC.ready&&now()-MKS.at>60000)mkLoad();}}catch(e){console.warn("mock",e);}
 return r;
});
// thẻ nhiệm vụ / mục tiêu vẽ lại sau khi tải: giữ thẻ đề thi thử đúng chỗ
hook("misHomeCard",function(o,a){const r=o.apply(this,a);try{if(document.getElementById("homeMain")&&!document.getElementById("mockCard"))mkHome();}catch(e){}return r;});
