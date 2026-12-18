
/* ============ NHIỆM VỤ HÔM NAY · BẢN 4 (T027_v4_HAI_TRU §1, V4_CONTRACT.md; thay nhiệm vụ theo bài giao của bản 3) ============
   Mỗi ngày (cả T7, CN) server trả kế hoạch qua anh_today: checks / reviews / practice / weekend / kp_state / done / pending / week.
   Web không cần bài giao. Thanh 3 ô (T7, CN: ① và ③), mỗi ô xong là xin sao riêng:
   - ① Kiểm và ôn: ≤ 3 câu kiểm + ≤ 5 câu ôn (mục ôn trùng mục kiểm: một câu, có cờ review). Câu tự gõ chưa gặp của mục
     (mục ngữ âm: trắc nghiệm được); không gợi ý, không lý thuyết, không làm lại, đúng sai hiện ở cuối. Hết câu → mission_pool_empty.
   - ② Luyện chỗ hổng: ≤ 3 mục, xen kẽ, câu chưa gặp, câu khó trước; câu riêng của mục hết thì mượn câu tự gõ của dạng đề
     (KP_EXTRA, skPool). Mục hết câu → mission_pool_empty, bỏ mục; hết cả → ô ② xong. KHÔNG bao giờ mở thêm câu khi kho rỗng.
     Dừng ở 8 câu hoặc 7 phút làm thật. Mục có kp_state.lesson → thẻ bài học + 3 câu vừa sai trước khi luyện (lesson_view).
   - ③ Từ vựng: 5 câu (≤ 2 câu ôn từ đã lưu + 2 câu họ từ tự gõ + 1 câu từ mới trong bài đọc), dùng bộ sinh câu của vocab_daily.js.
   - ④ Bài viết: chỉ nhắc khi writing.due, không sao.
   Xong một ô: event mission_part {key:'pN:<ngày>', part, day} (cid ev:pN:<ngày>) rồi xin 'mis_pN'. Ô sáng theo `done` của server
   (lỗi 4): web xin rồi mà server từ chối thì ô không sáng.
   "Luyện thêm chỗ hổng": cùng thuật toán ô ②, không sao, không part. Luật đếm "hoài nghi" (thay độ chắc %) cũng ở file này. */
const MIS={data:null,at:0,loading:null,code:null,live:null,next:null,loc:[],err:null};
const MISKEY="anh6_today";
const MIS_CHK=3,MIS_REV=5,MIS_KPS=3;
const CIRC={1:"①",2:"②",3:"③",4:"④"};
const PART_NAME={1:"Kiểm và ôn",2:"Luyện chỗ hổng",3:"Từ vựng",4:"Bài viết"};
STATUS.VUNG.t="Làm tốt trên web, chị sẽ kiểm tra trên lớp";   // trang em: web chỉ "nghi thạo", lớp mới xác nhận (D-024)

function vnDay(t){return new Date((t==null?now():t)+7*3600000).toISOString().slice(0,10);}
function v4R(k){const r=SYNC.srv&&SYNC.srv.rules;return r&&typeof r[k]==="number"?r[k]:0;}
function v4Set(k,d){const s=SYNC.srv&&SYNC.srv.settings;return s&&s[k]!=null?s[k]:d;}
function misKpName(kp){const d=MIS.data;return KPS[kp]?KPS[kp].n:(d&&d.kp_info&&d.kp_info[kp]&&d.kp_info[kp].name)||(SKILLS[kp]&&SKILLS[kp].n)||kp;}
function misKind(kp){const d=MIS.data,k=d&&d.kp_info&&d.kp_info[kp];return k&&k.kind?k.kind:(KPS[kp]&&isBtnKP(kp)?"phon":null);}
/* câu tự gõ (luật đếm): txt / ord; mục ngữ âm (kind phon) được cả trắc nghiệm */
function v4Typed(it,kp){return!!it&&(it.t==="txt"||it.t==="ord"||(it.t==="mcq"&&misKind(kp)==="phon"));}
/* w52 §2.2 (chị duyệt): câu tự gõ mà em gõ rác / quá ngắn (vd "df" cho câu viết lại) → rush (không tính vào chuỗi, kể cả
   không làm đứt chuỗi), nhắc "Em viết đủ câu nhé", cờ RUSH cho chị. Ngắn = đáp án dài (≥ 20 chữ cái, tức câu viết / cụm dài)
   mà em gõ dưới 40% độ dài đáp án ngắn nhất (không tính khoảng trắng; phần cho sẵn pre không tính nếu em không gõ lại);
   rác = đáp án ≥ 6 chữ mà em gõ ≥ 2 chữ không có nguyên âm. Câu chấm đúng không bao giờ là rác.
   Ngưỡng 20: rà export 18/12, câu điền ngắn như "isn't" cho "doesn't usually go" là lỗi kiến thức thật, phải đứt chuỗi như cũ. */
const JUNK={ratio:0.4,minLen:20,vowelMin:6};
function junkResp(it,resp){
 if(!it||it.t!=="txt"||resp==null)return false;
 const s=String(resp);if(!s.trim())return false;
 try{if(grade(it,s).ok)return false;}catch(e){return false;}
 const len=x=>norm(x).replace(/\s+/g,"").length,pre=it.pre?norm(it.pre):"",rs=norm(s);
 const ans=(it.ans||[]).map(a=>{const x=norm(a);return pre&&rs.indexOf(pre)!==0&&x.indexOf(pre)===0?x.slice(pre.length):x;});
 const L=ans.map(len).filter(n=>n>0);if(!L.length)return false;
 const need=Math.min.apply(null,L),n=len(s);
 if(need>=JUNK.minLen&&n<JUNK.ratio*need)return true;
 return need>=JUNK.vowelMin&&n>=2&&!/[aeiouy]/.test(rs);
}
// M2: câu trong kho đề thi thử không bao giờ ra ở nhiệm vụ / luyện (M1 chưa có kho: MOCK_POOL không tồn tại thì không loại gì)
function v4Excl(id){return typeof MOCK_POOL!=="undefined"&&!!(MOCK_POOL&&(MOCK_POOL.has?MOCK_POOL.has(id):MOCK_POOL[id]));}
/* độ khó: 0 viết lại cả câu / xếp câu · 1 sửa lỗi · 2 điền · 3 trắc nghiệm */
function misTier(it){
 if(it.t==="mcq")return 3;if(it.t==="err")return 1;
 const q=String(it.q||"");
 if(it.t==="ord"||it.pre||(q.indexOf("____")<0&&String(it.ans[0]).trim().split(/\s+/).length>=4))return 0;
 if(/câu có (1|một) lỗi|sửa phần sai|sửa lỗi/i.test(q))return 1;
 return 2;
}
function misHardest(pool){const m=Math.min(...pool.map(misTier));return shuffle(pool.filter(i=>misTier(i)===m))[0];}
/* câu chưa gặp dùng được cho mục kp: câu riêng của mục trước; hết thì câu tự gõ của dạng đề gắn với mục (KP_EXTRA, lỗi 3) */
function v4Fresh(kp,used){
 if(!KPS[kp])return[];
 const pool=skPool(kp).filter(i=>v4Typed(i,kp)&&!(used&&used.has(i.id))&&!seenBefore(i.id)&&!v4Excl(i.id));
 const own=pool.filter(i=>!i.xs);return own.length?own:pool;
}
function v4Item(id,kp){return(kp&&KPS[kp]&&skPool(kp).find(i=>i.id===id))||BYID[id];}
/* mục chính + mọi mục gắn của một câu (câu đề: item_kps.js) */
function itemKps(it){
 if(!it)return[];const tag=(typeof ITEM_KPS!=="undefined"&&ITEM_KPS&&ITEM_KPS[it.id])||[];
 const main=KPS[it.s]?it.s:null;return[...new Set([main].concat(tag).filter(Boolean))];
}

/* ---- dữ liệu (anh_today) ---- */
function misToday(){const d=MIS.data;return d&&S&&MIS.code===S.code&&d.day===vnDay()?d:null;}
function misApply(d,at){
 MIS.data=d;MIS.code=S?S.code:null;MIS.err=null;MIS.dataAt=at||now();
 // đếm tạm trên máy: chỉ giữ câu chưa gửi lên server (server chưa tính vào kp_state)
 const inQ=new Set((SYNC.q||[]).filter(x=>x.type==="ev").map(x=>x.e.cid));
 MIS.loc=(MIS.loc||[]).filter(e=>e.cid&&inQ.has(e.cid));
 SEEN_SRV.clear();((d&&d.seen_items)||[]).forEach(x=>{if(x)SEEN_SRV.add(x);});
 misSyncMastery();
 // ô đã xin sao mà server (tải sau lúc xin) vẫn chưa ghi, và hàng chờ không còn lời xin đó: xin bị từ chối / mất → cho xin lại
 const st=S&&S.v4&&d&&S.v4.day===d.day?S.v4:null;
 if(st&&at)Object.keys(st.sent||{}).forEach(k=>{const p=k.split(":")[0];
  if(!(d.done&&d.done[p])&&st.sent[k]<at&&!(SYNC.q||[]).some(x=>x.type==="claim"&&x.key===k))delete st.sent[k];});
}
// mục "chắc trên web" của server → S.mastery.mastered (sổ kiến thức, chọn mục, điểm dự đoán dùng đúng trạng thái server)
function misSyncMastery(){
 const d=MIS.data;if(!S||!d||!d.kp_state)return;
 Object.keys(d.kp_state).forEach(kp=>{if(!KPS[kp])return;const k=d.kp_state[kp],m=mas(kp);
  if(k&&k.solid){if(!m.mastered)m.mastered=Date.parse(k.solid_at)||now();}else m.mastered=null;});
}
async function misLoad(){
 if(!SYNC.on||!S)return;
 if(MIS.loading)return MIS.loading;
 MIS.loading=(async()=>{
  try{const t0=now(),d=await rpc("anh_today",{p_token:SYNC.token});MIS.at=now();misApply(d,t0);lsSet(MISKEY,{code:S.code,data:d,at:t0});
   if(document.getElementById("homeMain"))misHomeCard();}
  catch(e){MIS.at=now();MIS.err=(e&&e.code)||"offline";if(document.getElementById("homeMain"))misHomeCard();}
  finally{MIS.loading=null;}
 })();
 return MIS.loading;
}
function misCache(){
 if(!S||misToday())return;
 const c=lsGet(MISKEY,null);if(c&&c.code===S.code&&c.data&&c.data.day===vnDay())misApply(c.data,c.at||1);
}
/* trạng thái trong ngày trên máy (đồng bộ qua save_state) */
function v4St(){const d=vnDay();if(!S.v4||S.v4.day!==d)S.v4={day:d,sent:{},fail:{}};return S.v4;}
function misParts(){const d=misToday();return d&&Array.isArray(d.parts)&&d.parts.length?d.parts:(d&&d.weekend?[1,3]:[1,2,3]);}
function partKey(p,day){return"p"+p+":"+(day||vnDay());}
function partDoneSrv(p){const d=misToday();return!!(d&&d.done&&d.done["p"+p]);}
function v4Today(){return S&&S.v4&&S.v4.day===vnDay()?S.v4:null;}
function partState(p){
 if(partDoneSrv(p))return"done";
 const st=v4Today(),k=partKey(p);
 if(st&&st.sent[k]&&!st.fail[k])return"sent";
 const r=st&&st["p"+p];if(r&&r.step!=="done")return"doing";
 return"todo";
}
function allDone(){const d=misToday();if(!d)return false;if(d.done&&d.done.chest)return true;return misParts().every(partDoneSrv);}
function partFinishedLocal(p){const st=v4Today();return partDoneSrv(p)||!!(st&&(st.sent[partKey(p)]||(st["p"+p]&&st["p"+p].step==="done")));}
function partOpen(p){return p!==2||partFinishedLocal(1)||!misParts().includes(1);}

/* ---- luật đếm "hoài nghi" (V4_CONTRACT): chuỗi câu chưa gặp, đúng ngay, tự gõ, không vội; chắc khi đủ need câu rải ≥ 2 ngày.
   Gốc = kp_state của server; cộng thêm câu em vừa làm trên máy mà server chưa nhận (MIS.loc). ---- */
/* server trả days = số ngày khác nhau trong chuỗi (186: số, không phải danh sách). Để biết hôm nay đã nằm trong chuỗi chưa:
   tìm trong bài làm trên máy (đã gửi lên trước lần tải anh_today) một câu tính được hôm nay, sau lần sai gần nhất của mục */
function kpTodayInChain(kp){
 const t=vnDay(),at=S.attempts||[],upto=MIS.dataAt||0;
 for(let i=at.length-1;i>=0;i--){const a=at[i];if(a.ts>upto||a.mode==="diag"||a.sb)continue;
  const it=v4Item(a.id,KPS[a.s]?a.s:null),k=KPS[a.s]?a.s:itemKps(it)[0];if(k!==kp)continue;
  if(!a.first)return false;
  if(!a.rush&&v4Typed(it,kp)&&vnDay(a.ts)===t)return true;}
 return false;
}
function v4Days(x,kp){
 if(Array.isArray(x))return new Set(x.map(String));
 const n=+x||0,s=new Set();for(let i=0;i<n;i++)s.add("?"+i);
 if(n&&kp&&kpTodayInChain(kp)){s.delete("?0");s.add(vnDay());}
 return s;
}
function kpNow(kp){
 const b=(MIS.data&&MIS.data.kp_state&&MIS.data.kp_state[kp])||{};
 let chain=+b.chain||0,days=v4Days(b.days,kp),solid=!!b.solid,breaks=+b.breaks7||0,need=+b.need||(breaks>=2?4:3);
 (MIS.loc||[]).forEach(e=>{if(e.kp!==kp)return;
  if(e.ok){chain++;days.add(e.day);}
  else{if(e.brk&&(chain>=1||solid)){breaks++;if(breaks>=2)need=Math.max(need,4);}if(e.lose)solid=false;chain=0;days=new Set();}
  if(!solid&&chain>=need&&days.size>=2)solid=true;});
 return{chain,need,days,solid,breaks,lesson:!!b.lesson,flag:!!b.flag,in_queue:!!b.in_queue};
}
function kpLeft(kp){
 const k=kpNow(kp);if(k.solid)return{solid:true,n:0,other:false};
 const n=Math.max(1,k.need-k.chain),other=k.days.size===1&&k.days.has(vnDay());   // mọi câu trong chuỗi đều hôm nay → cần thêm ngày khác
 return{solid:false,n,other};
}
function kpLineText(kp){const l=kpLeft(kp);return l.solid?"Phần này em đã chắc trên web. Vài ngày sau chị hỏi lại trong ô ①":`Còn ${l.n} câu đúng nữa${l.other?" (ở ngày khác)":""} là chắc phần này`;}
function kpLine(sk){return KPS[sk]?`<div class="mut small confline">${esc(kpLineText(sk))}</div>`:"";}
/* ghi một câu vào chuỗi đếm trên máy. mode: 'check' (câu kiểm/ôn: đứt chuỗi có tính, sai là mất chắc), 'exam' (câu bộ đề), 'prac' */
function v4Count(it,o){
 const kp=o.kp||itemKps(it)[0];if(!kp||!KPS[kp]||o.seen||o.junk)return;   // w52: câu gõ rác / quá ngắn không tính
 if(o.ok1){if(v4Typed(it,kp)&&(o.mode==="check"||!o.rush))MIS.loc.push({kp,ok:true,day:vnDay(),cid:o.cid});return;}
 let lose=o.mode==="check";
 if(o.mode==="exam"){const t=now();lose=(S.attempts||[]).filter(a=>a.scope==="exam"&&!a.first&&!a.sb&&t-a.ts<7*DAY&&itemKps(BYID[a.id])[0]===kp).length>=2;}
 MIS.loc.push({kp,ok:false,brk:o.mode==="check"||o.mode==="exam",lose,day:vnDay(),cid:o.cid});
}

/* ---- payload câu trả lời: mọi câu có item_t, kp (mục chính), kps, seen_before; câu trong nhiệm vụ có part, day, mission_id.
   item_t = loại câu (txt/mcq/err/ord). Hợp đồng ghi `t`, nhưng `t` của event là thời điểm (anh__log lấy e->>'t' làm ts):
   ghi đè thì server từ chối cả lô (400). Server cần đọc payload->>'item_t' (xem PLAN, ghi chú bản 4 web). ---- */
function misCtx(){
 const st=v4Today();
 if(SETST&&SETST.sk==="TUVUNG")return SETST.v4part===3?{mode:"vocab",part:3,day:SETST.day,mission_id:"day:"+SETST.day}:{mode:"vocab"};
 if(SETST)return null;
 if(MIS.live==="p2"&&st&&st.p2)return{mode:"kp",part:2,day:st.p2.day,mission_id:"day:"+st.p2.day};
 if(MIS.live==="x")return{mode:"kp"};
 return null;
}
hook("emit",function(o,a){
 if(a[0]==="answer"&&a[1]){
  const p=Object.assign({},a[1]),it=BYID[p.id];
  if(p.item_t==null)p.item_t=it?it.t:null;
  const tag=(typeof ITEM_KPS!=="undefined"&&ITEM_KPS&&ITEM_KPS[p.id])||[];
  if(!p.kp&&tag.length)p.kp=tag[0];
  if(!Array.isArray(p.kps))p.kps=[...new Set([p.kp].concat(tag).filter(Boolean))];
  if(p.seen_before==null)p.seen_before=false;
  if(p.mode!=="diag"&&p.mode!=="web_check"&&p.mode!=="mock"){const c=misCtx();if(c)Object.assign(p,c);}   // M2: câu đề thi thử không thuộc nhiệm vụ
  // w52 §2.2: câu tự gõ rác / quá ngắn → rush (server 192 bỏ qua khi đếm chuỗi) + cờ RUSH cho chị. Không áp cho bài dò,
  // đề thi thử, từ vựng, bài xác nhận 10 câu (có check_id, luật riêng).
  const r0=(p.resps||[])[0];
  if(p.rush==null&&p.mode!=="diag"&&p.mode!=="mock"&&p.mode!=="vocab"&&!p.check_id&&junkResp(it,r0)){p.rush=true;p.rush_why="short";}
  const cid=o.apply(this,[a[0],p].concat([].slice.call(a,2)));
  if(p.rush_why==="short")o.apply(this,["flag",{kp:p.kp||null,id:p.id,reason:"RUSH",why:"short",resp:String(r0).slice(0,80),answer_cid:cid||null}]);
  return cid;
 }
 return o.apply(this,a);
});
// sau mỗi câu luyện / bộ đề: cập nhật chuỗi đếm trên máy (câu kiểm ghi riêng trong p1Submit) và đếm câu của ô ② / luyện thêm
hook("record",function(o,a){
 const it=PR&&PR.it,seen=it?seenBefore(it.id):true,set=!!SETST,tv=set&&SETST.sk==="TUVUNG";
 const r2=MIS.live&&!set?misRun():null,act=r2?activeMs():0;
 const res=o.apply(this,a);
 if(it&&!tv){
  const last=S.attempts[S.attempts.length-1],q=SYNC.q&&SYNC.q.length?SYNC.q[SYNC.q.length-1]:null;
  const cid=q&&q.type==="ev"&&q.e.k==="answer"?q.e.cid:null;
  v4Count(it,{ok1:!!a[0],seen,rush:!!(last&&last.rush),junk:!!(last&&last.junk),mode:set?"exam":"prac",cid,kp:KPS[it.s]?it.s:null});
 }
 if(r2&&it){r2.used.push(it.id);r2.n++;if(a[0])r2.first++;r2.active+=act;r2.lastWrong=a[0]?null:it.s;save();}
 if(it&&!set&&KPS[it.s])setTimeout(()=>misNote(it,!!a[0],seen),0);
 return res;
});
function misNote(it,ok1,seen){
 const fb=$("#fb");if(!fb||fb.querySelector(".confnote"))return;
 const last=S.attempts[S.attempts.length-1],rush=!!(last&&last.rush);
 const why=seen?"câu em đã gặp: không đếm":last&&last.junk?"câu viết chưa đủ: không đếm":!ok1?"chưa đúng ngay: đếm lại từ đầu":rush?"làm vội: không đếm":!v4Typed(it,it.s)?"câu trắc nghiệm: không đếm":"câu mới, đúng ngay: +1";
 fb.insertAdjacentHTML("beforeend",`<div class="confnote"><b>${esc(misKpName(it.s))}</b> (${why}). ${esc(kpLineText(it.s))}.</div>`);
}

/* ---- xin sao từng ô ---- */
function partDone(p,day){
 const st=v4St();day=day||st.day;const key=partKey(p,day),cid="ev:"+key;
 delete st.fail[key];
 if(partDoneSrv(p)){save();return false;}
 st.sent[key]=now();save();
 emit("mission_part",{key,part:p,day},cid);
 claimQ("mis_p"+p,key,cid,v4R("mis_p"+p),"Xong ô "+CIRC[p]+" "+PART_NAME[p]);
 return true;
}
function partClaim(p,day){const s=partState(p);return s!=="done"&&s!=="sent"?partDone(p,day):false;}
function misStarLine(p){
 const s=partState(p);
 if(s==="done")return`<span class="mut small">Ô ${CIRC[p]} hôm nay đã có sao rồi.</span>`;
 if(s!=="sent")return"";
 return navigator.onLine===false?`<span class="mut small">Sao ô ${CIRC[p]} sẽ được ghi khi máy có mạng.</span>`:`<span class="mut small">Chị đang ghi sao ô ${CIRC[p]}…</span>`;
}
function nextPartBtn(p){
 const nx=misParts().find(x=>x!==p&&!partFinishedLocal(x));
 return nx?`<button class="pri big" id="nxt" onclick="misGo(${nx})">Sang ô ${CIRC[nx]} ${PART_NAME[nx]} →</button><button class="link" onclick="home()">Về trang chủ</button>`
  :`<button class="pri big" id="nxt" onclick="home()">Về trang chủ</button>`;
}

/* ---- bắt đầu ---- */
function misNext(){return misParts().find(p=>{const s=partState(p);return s!=="done"&&s!=="sent";})||null;}
function misStart(){misCache();const p=misNext();if(!misToday()||!p)return home();return misGo(p);}
function misGo(p){
 misCache();if(!misToday()||!misParts().includes(p))return home();
 MIS.live=null;MIS.next=null;SETST=null;
 if(p===1)return p1Start();
 if(p===2){if(!partOpen(2)){toast("Em làm ô ① Kiểm và ôn trước nhé.",3000);return p1Start();}return p2Start();}
 if(p===3)return p3Start();
 return home();
}

/* ---- ô ①: câu kiểm + câu ôn ---- */
function p1Start(){
 const d=misToday();if(!d)return home();const st=v4St();
 if(!st.p1){
  const used=new Set(),q=[],empty=[],rv={};
  (d.reviews||[]).slice(0,MIS_REV).forEach(x=>{if(x&&x.kp&&!rv[x.kp])rv[x.kp]=+x.stage||1;});
  const kps=(d.checks||[]).slice(0,MIS_CHK).map(c=>c&&c.kp).filter(Boolean);
  Object.keys(rv).forEach(k=>{if(!kps.includes(k))kps.push(k);});   // câu ôn trùng mục câu kiểm: một câu (cờ review)
  kps.forEach(kp=>{const f=v4Fresh(kp,used);if(!f.length){empty.push(kp);return;}const it=shuffle(f)[0];used.add(it.id);q.push({id:it.id,kp,rv:rv[kp]||0});});
  st.p1={day:st.day,q,i:0,res:[],empty,step:q.length?"A":"done"};
  emit("mission_start",{part:1,day:st.day,kps,mission_id:"day:"+st.day});
  empty.forEach(kp=>emit("mission_pool_empty",{kp,day:st.day,part:1}));   // lỗi 1: báo server mục hết câu
  save();
 }
 const r=st.p1;
 if(r.step==="A"&&r.i<r.q.length)return p1Show();
 return p1Summary();
}
function p1Show(){
 const r=S.v4.p1,x=r.q[r.i],it=v4Item(x.id,x.kp);curOpts=prepOpts(it);cur={id:it.id,t0:now(),tabs:0};
 const tot=r.q.length;
 render(`<div class="top"><b>Nhiệm vụ hôm nay · Ô ① Kiểm và ôn</b><span class="mut">${r.i+1}/${tot}</span></div>
 <div class="bar"><i style="width:${Math.round(100*r.i/tot)}%"></i></div>
 <div class="card" id="misCheck">${itemHTML(it,curOpts,true)}
 <div id="act"><button class="pri big" id="chk" onclick="p1Submit()">Nộp</button></div></div>
 <div class="mut small">Câu kiểm em tự làm: không gợi ý, không làm lại. Làm hết ô ①, chị mới cho xem đúng sai.</div>
 <button class="link" onclick="home()">Tạm dừng, làm tiếp sau</button>`);
 bindItem(it);
}
function p1Submit(){
 if(!respOK())return;
 const r=S.v4.p1,x=r.q[r.i],it=v4Item(x.id,x.kp),g=grade(it,sel),ok=!!g.ok,resp=String(sel),act=activeMs(),seen=seenBefore(it.id),junk=junkResp(it,resp);
 const cid=emit("answer",Object.assign({mode:"web_check",set_cid:null},itemPayload(it),{kp:x.kp,resps:[resp],out:ok?"R":"W",first:ok,correct:ok,
   cause:g.cause||null,typo:!!g.typo,unsure:false,hints:0,sol:false,self:null,active_ms:act,wall_ms:now()-cur.t0,tabs:cur.tabs,where:S.where,
   seen_before:seen,part:1,day:r.day,mission_id:"day:"+r.day},x.rv?{review:true,stage:x.rv}:{}));
 S.attempts.push(Object.assign({id:it.id,s:x.kp,mode:"web_check",scope:"mission",ts:now(),first:ok,correct:ok,resp,cause:g.cause||null,typo:!!g.typo,hints:0,sol:false,self:null,guess:false,ms:now()-cur.t0,tabs:cur.tabs,where:S.where,sup:S.where==="lop"},seen?{sb:true}:{},x.rv?{review:true,stage:x.rv}:{},junk?{rush:true,junk:true}:{}));
 if(!ok&&!junk)mas(x.kp).streak=0;
 v4Count(it,{kp:x.kp,ok1:ok,seen,junk,mode:"check",cid});
 if(junk&&typeof toast==="function")toast("Em viết đủ câu nhé. Câu gõ quá ngắn không được đếm.",3000);
 r.res.push({id:it.id,kp:x.kp,ok,resp,rv:x.rv||0});r.i++;
 if(r.i>=r.q.length)r.step="done";
 save();
 if(r.step==="A")return p1Show();
 p1Summary();
}
function p1Summary(){
 const r=S.v4.p1;r.step="done";save();
 partClaim(1,r.day);
 const nOk=r.res.filter(c=>c.ok).length;
 render(`<div class="top"><h1>Xong ô ①: Kiểm và ôn</h1></div>
 <div class="card">${r.res.length?`<b>Em đúng ${nOk}/${r.res.length} câu.</b><table class="mis-tbl">${r.res.map(c=>{const it=v4Item(c.id,c.kp);return`<tr><td>${c.ok?'<span class="mis-ok">✓</span>':'<span class="mis-bad">✗</span>'}</td><td class="small"><b>${esc(misKpName(c.kp))}</b>${c.rv?` <span class="mut">(ôn lại)</span>`:""}<br>${ul(it.sent||it.q)}<br>Em viết: <b>${ul(c.resp)}</b>${c.ok?"":`<br>Đúng: <b>${ul(answerText(it))}</b> · ${esc(it.ex||"")}<br><b>Phần này mình luyện lại nhé.</b> Quên không bị trừ sao.`}<div class="mut">${esc(kpLineText(c.kp))}</div></td></tr>`;}).join("")}</table>`
  :`<b>Hôm nay ô ① không có câu nào.</b>`}
 ${(r.empty||[]).length?`<div class="mut small">Phần ${esc(r.empty.map(misKpName).join(", "))} em đã làm hết câu mới nên hôm nay không có câu kiểm. Chị sẽ thêm câu mới.</div>`:""}</div>
 <p id="misStar">${misStarLine(1)}</p>
 ${nextPartBtn(1)}`);
 misStyle();
 setTimeout(()=>{const b=$("#nxt");if(b)try{b.focus({preventScroll:true});}catch(e){}},30);
}

/* ---- ô ② và "Luyện thêm chỗ hổng" (cùng thuật toán) ---- */
function p2Rules(){const m=v4Set("mission_v4",{})||{};return{items:+m.p2_items||8,ms:(+m.p2_minutes||7)*60000};}
function misRun(){
 const st=v4Today();if(!st)return null;
 if(MIS.live==="p2"&&st.p2&&st.p2.step==="B")return st.p2;
 if(MIS.live==="x"&&st.x)return st.x;
 return null;
}
function p2Start(){
 const d=misToday(),st=v4St();
 if(!st.p2){
  const kps=[...new Set((d.practice||[]).filter(k=>KPS[k]))].slice(0,MIS_KPS);
  st.p2={part:2,day:st.day,kps,empty:[],n:0,first:0,active:0,rr:0,lastWrong:null,used:[],lesson:{},step:"B",target:0};
  emit("mission_start",{part:2,day:st.day,kps,mission_id:"day:"+st.day});save();
 }
 if(st.p2.step==="done")return p2Done();
 MIS.live="p2";return nextPrac();
}
// dừng ở 8 câu hoặc 7 phút (cái nào tới trước). Server từ chối (ít câu / vội) mà còn câu chưa gặp: làm thêm tới r.target câu
function p2Stop(r){const m=p2Rules();return r.target?r.n>=r.target:(r.n>=m.items||r.active>=m.ms);}
function misExtraKps(only){
 if(only)return only.filter(k=>KPS[k]);
 const d=misToday(),ks=(d&&d.kp_state)||{},out=[];
 ((d&&d.practice)||[]).forEach(k=>out.push(k));
 Object.keys(ks).forEach(k=>{if(ks[k]&&ks[k].in_queue)out.push(k);});
 activeKPs().forEach(k=>{const st=kpStatus(k);if(st&&st!=="VUNG")out.push(k);});
 return[...new Set(out)].filter(k=>KPS[k]&&!kpNow(k).solid);
}
function misExtra(only){
 const st=v4St();
 st.x={part:"x",day:st.day,kps:misExtraKps(only),empty:[],n:0,first:0,active:0,rr:0,lastWrong:null,used:[],lesson:{}};
 emit("extra_start",{kps:st.x.kps,day:st.day});save();
 SETST=null;MIS.live="x";return nextPrac();
}
function misPick(r){
 const used=new Set(r.used),order=[];
 if(r.lastWrong&&r.kps.includes(r.lastWrong))order.push([r.lastWrong,false]);   // vừa sai: câu tiếp cùng mục (vòng sửa lỗi như cũ)
 for(let k=0;k<r.kps.length;k++)order.push([r.kps[(r.rr+k)%r.kps.length],true]);   // xen kẽ các mục
 for(const [kp,rr] of order){
  if(r.empty.includes(kp)||(r.part==="x"&&parked(kp)))continue;
  const f=v4Fresh(kp,used);
  if(!f.length){r.empty.push(kp);if(r.part===2)emit("mission_pool_empty",{kp,day:r.day,part:2});continue;}   // hết câu: bỏ mục, không mở thêm
  if(rr)r.rr=(r.kps.indexOf(kp)+1)%r.kps.length;
  return{kp,it:misHardest(f)};
 }
 return null;
}
hook("nextPrac",function(o,a){
 const r=misRun();
 if(!r||SETST)return o.apply(this,a);
 if(r.part===2&&p2Stop(r))return p2Finish(false);
 // luyện thêm: mục vừa bị tạm dừng ("chị Trúc sẽ giảng") → màn tạm dừng trước, rồi bỏ mục đó khỏi lượt
 if(r.part==="x"&&S.relearn&&typeof relearnGate==="function"){const pk0=r.kps.find(k=>S.relearn[k]&&S.relearn[k].park);if(pk0&&relearnGate(pk0))return;}
 const pk=misPick(r);r.lastWrong=null;save();
 if(!pk)return r.part===2?p2Finish(true):xFinish();
 if(r.part===2&&kpNow(pk.kp).lesson&&!r.lesson[pk.kp])return misLesson(r,pk.kp);   // A3 bậc 2: ôn lý thuyết bắt buộc
 MIS.next=pk;force=null;pracScope="kp";
 const res=o.apply(this,a);
 MIS.next=null;
 const tl=document.querySelector("#app .qtitle b");
 if(tl)tl.textContent=r.part===2?"Nhiệm vụ · ô ② Luyện chỗ hổng · câu "+(r.n+1)+"/"+(r.target||p2Rules().items):"Luyện thêm chỗ hổng · câu "+(r.n+1)+" (không có sao)";
 const ft=document.querySelector("#app .qfoot .mut");
 if(ft&&r.part===2){const left=Math.max(1,Math.ceil((p2Rules().ms-r.active)/60000));ft.textContent=r.target?`Ô ②: còn ${Math.max(1,r.target-r.n)} câu`:`Ô ②: còn tối đa ${Math.max(1,p2Rules().items-r.n)} câu · khoảng ${left} phút`;}
 const bk=document.querySelector("#app .qtop .back");if(bk)bk.onclick=()=>{MIS.live=null;home();};
 return res;
});
// thẻ bài học tự hiện (adaptive.js lessonGate) không chen vào ô ② / luyện thêm (ô ② có thẻ bài học bậc 2);
// màn "em đang rối" (đọc lại / tạm dừng mục) hiện ở luyện thêm, không chen vào ô ② (stuckCheck vẫn ghi cờ cho chị)
if(typeof lessonGate==="function")hook("lessonGate",function(o,a){if(MIS.next)return MIS.live==="x"&&typeof relearnGate==="function"?relearnGate(a[0]):false;return o.apply(this,a);});
if(typeof relearnGate==="function")hook("relearnGate",function(o,a){if(MIS.next&&MIS.live==="p2")return false;return o.apply(this,a);});
hook("pickSkill",function(o,a){if(MIS.next){NOREP.note=null;NOREP.dry=[];return{sk:MIS.next.it.s,mode:"prac"};}return o.apply(this,a);});
hook("pickItem",function(o,a){if(MIS.next&&a[0]===MIS.next.it.s)return MIS.next.it;return o.apply(this,a);});
/* A3 bậc 2: đứt chuỗi lần 2 trong 7 ngày → thẻ bài học + 3 câu vừa sai trước khi luyện mục */
function misLesson(r,kp){
 const wrong=(S.attempts||[]).filter(x=>x.s===kp&&!x.first&&x.mode!=="diag").slice(-3).reverse();
 const L=typeof LESSONS!=="undefined"&&LESSONS[kp]&&SKILLS[kp]?lessonHTML(kp):`<h1>📘 ${esc(misKpName(kp))}</h1><div class="card"><p>${esc((SKILLS[kp]&&SKILLS[kp].hint)||"")}</p></div>`;
 render(`<div class="qtop"><button class="back" onclick="MIS.live=null;home()">Về trang chủ</button><div class="qtitle"><b>Ôn lại lý thuyết trước khi luyện</b><div class="mut small">Phần này em đã sai lại 2 lần trong tuần. Em đọc kỹ thẻ này và các câu vừa sai, rồi mới luyện tiếp.</div></div></div>
 ${L}${wrong.length?`<div class="card" id="lsWrong"><b>Các câu em vừa sai</b><ul>${wrong.map(x=>{const it=v4Item(x.id,kp);return it?`<li><span class="small">${ul(it.sent||it.q)}</span><br>Em viết: <b>${esc(String(x.resp||"(trống)").split(" | ")[0])}</b> · Đúng: <b>${ul(answerText(it))}</b></li>`:"";}).join("")}</ul></div>`:""}
 <button class="pri big" id="lsgo" onclick="misLessonDone('${kp}')">Em đã đọc, luyện tiếp →</button>`);
 emit("lesson_view",{kp,tier:2,day:r.day,auto:true});
}
function misLessonDone(kp){const r=misRun();if(r){r.lesson[kp]=now();save();}nextPrac();}
function p2Finish(empty){
 const r=S.v4.p2;MIS.live=null;
 r.step="done";r.end=now();if(empty)r.emptyEnd=true;save();
 return p2Done();
}
function p2Done(){
 const r=S.v4.p2;
 partClaim(2,r.day);
 render(`<div class="onb done"><div class="emo">🎯</div><h1>Xong ô ②: Luyện chỗ hổng</h1>
 <p>Em làm <b>${r.n}</b> câu, đúng ngay <b>${r.first}</b> câu.</p>
 ${r.emptyEnd?`<p class="mut small">Các phần hôm nay em đã làm hết câu mới nên ô ② kết thúc sớm và vẫn được tính xong. Chị sẽ thêm câu mới.</p>`:""}
 ${r.kps.length?`<div class="card mis-paper">${r.kps.map(k=>`<div class="small"><b>${esc(misKpName(k))}</b>: ${esc(kpLineText(k))}</div>`).join("")}</div>`:""}
 <p id="misStar">${misStarLine(2)}</p>
 ${nextPartBtn(2)}</div>`);
 misStyle();
}
function xFinish(){
 const r=S.v4.x;MIS.live=null;
 render(`<div class="onb done"><div class="emo">🌙</div><h1>Hết câu mới để luyện thêm</h1>
 <p>Các phần em cần luyện đã hết câu mới${r&&r.n?` (em vừa làm ${r.n} câu)`:""}. Chị sẽ thêm câu mới.</p>
 <p class="mut small">Chị không cho làm lại câu em đã gặp: làm lại thì em nhớ đáp án chứ không phải nhớ cách làm.</p>
 <button class="pri big" onclick="examMenu()">Làm bộ đề theo dạng</button><button class="link" onclick="home()">Về trang chủ</button></div>`);
}

/* ---- ô ③: Từ vựng (5 câu) ---- */
function p3Build(n){
 ensure();
 const saved=wDueList().slice(0,Math.min(2,n)).map(x=>wqItem(x.w,x.i));
 const flat=sk=>[].concat(...pickTiers(sk,"set"));
 const fams=vdReadFams(),rp=readPas(),wfx=flat("WFX"),vocr=flat("VOCR");
 const pf=it=>fams.has(wfKey(String(it.ans[0])))?1:0,pr=it=>rp.has(it.pas2)?1:0;
 let fam=vdTake(wfx,2,pf),rd=vdTake(vocr,1,pr);
 let need=n-saved.length-fam.length-rd.length;
 if(need>0){const more=vdTake(wfx.filter(i=>!fam.includes(i)),need,pf);fam=fam.concat(more);need-=more.length;}
 if(need>0)rd=rd.concat(vdTake(vocr.filter(i=>!rd.includes(i)),need,pr));
 const q=saved.concat(fam,rd).slice(0,n);
 q.forEach(it=>{if(!BYID[it.id])BYID[it.id]=it;});
 return q;
}
function p3Start(){
 const st=v4St();st.p3=st.p3||{day:st.day,n:0,first:0,step:"B"};
 const r=st.p3,N=+((v4Set("mission_v4",{})||{}).p3_items)||5,left=Math.max(0,N-r.n);
 if(r.step==="done"||!left){r.step="done";save();return p3Done();}
 const q=p3Build(left);
 if(q.length<left&&!r.empty){r.empty=true;emit("mission_pool_empty",{kp:"VOCAB",day:r.day,part:3});}
 if(!q.length){r.step="done";save();return p3Done();}
 save();
 emit("mission_start",{part:3,day:r.day,n:q.length,mission_id:"day:"+r.day});
 pracScope="exam";sessionCount=0;force=null;MIS.live=null;
 SETST={sk:"TUVUNG",n:q.length,done:0,first:0,t0:now(),queue:q,v4part:3,day:r.day};
 nextPrac();
}
hook("nextPrac",function(o,a){
 const res=o.apply(this,a);
 if(SETST&&SETST.v4part===3&&SETST.done<SETST.n){const tl=document.querySelector("#app .qtitle b");if(tl)tl.textContent="Nhiệm vụ · ô ③ Từ vựng · câu "+(SETST.done+1)+"/"+SETST.n;}
 return res;
});
hook("record",function(o,a){
 const p3=SETST&&SETST.v4part===3;const res=o.apply(this,a);
 if(p3&&S.v4&&S.v4.p3){S.v4.p3.n++;if(a[0])S.v4.p3.first++;save();}
 return res;
});
// xong bộ Từ vựng (ô ③ hoặc "Luyện thêm từ vựng"): không xin sao bộ đề. Lỗi 6: chữ đúng theo từng trường hợp
hook("finishSet",function(o,a){
 if(!(SETST&&SETST.sk==="TUVUNG"))return o.apply(this,a);
 const s=SETST;SETST=null;ensure();S.sets.push({sk:"TUVUNG",n:s.n,first:s.first,ts:now(),part:s.v4part||null});save();
 if(s.v4part===3){const r=v4St().p3,N=+((v4Set("mission_v4",{})||{}).p3_items)||5;if(r&&(r.n>=N||r.empty))r.step="done";save();if(r&&r.step!=="done")return p3Start();return p3Done();}
 render(`<div class="onb done"><div class="emo">📚</div><h1>Xong bộ luyện thêm từ vựng</h1>
 <p>Em đúng ngay <b>${s.first}/${s.n}</b> câu.</p><p class="mut small">Phần luyện thêm không có sao. Từ em ôn đúng sẽ được hỏi lại sau vài ngày.</p>
 <button class="pri big" onclick="startVocab()">Làm thêm một bộ</button><button class="link" onclick="home()">Về trang chủ</button></div>`);
});
function p3Done(){
 const r=v4St().p3||{n:0,first:0,day:vnDay()};
 partClaim(3,r.day);
 render(`<div class="onb done"><div class="emo">📚</div><h1>Xong ô ③: Từ vựng</h1>
 ${r.n?`<p>Em đúng ngay <b>${r.first}/${r.n}</b> câu.</p>`:""}
 ${r.empty?`<p class="mut small">Hôm nay chưa đủ câu từ vựng mới cho em nên ô ③ ngắn hơn và vẫn được tính xong. Em đọc thêm bài đọc hiểu và lưu từ mới nhé.</p>`:""}
 <p id="misStar">${misStarLine(3)}</p>
 ${nextPartBtn(3)}</div>`);
 misStyle();
}

/* ---- kết quả xin sao ô (v4.js claimResult / claimFail gọi) ---- */
function misClaimResult(r,c){
 const p=+String(c.kind).slice(-1),d=MIS.data,day=String(c.key).split(":")[1];
 if(d&&d.day===day&&(r.duplicate||+r.delta>0)){d.done=d.done||{};d.done["p"+p]=true;if(+r.chest>0)d.done.chest=true;if(S)lsSet(MISKEY,{code:S.code,data:d,at:MIS.dataAt});}
 const el=document.getElementById("misStar");
 if(el&&!r.duplicate&&+r.delta>0)el.innerHTML=`<span class="s">+${+r.delta} ⭐</span> Xong ô ${CIRC[p]} ${PART_NAME[p]}.`;
 else if(el&&r.duplicate)el.innerHTML=`<span class="mut small">Ô ${CIRC[p]} hôm nay đã có sao rồi.</span>`;
 if(document.getElementById("misCard"))misHomeCard();
 MIS.at=0;misLoad();
}
function misClaimFail(c,e){
 const p=+String(c.kind).slice(-1),h=e&&e.hint,st=S&&S.v4,key=c.key;
 const msg=h==="few"?`Ô ${CIRC[p]} chưa có sao: chị chưa nhận đủ câu. Em làm tiếp vài câu nhé.`
  :h==="rush"?`Ô ${CIRC[p]} chưa có sao: nhiều câu em làm vội quá. Em làm tiếp vài câu, đọc kỹ từng câu nhé.`
  :h==="check"?`Ô ${CIRC[p]} chưa có sao: chị chưa nhận đủ câu kiểm hôm nay. Em nhắn chị nhé.`
  :h==="not_planned"?`Hôm nay không có ô ${CIRC[p]}.`
  :`Ô ${CIRC[p]} chưa có sao: máy chủ chưa nhận phần làm của em. Em nhắn chị nhé.`;
 let reopen=false;
 if(st&&st.day===String(key).split(":")[1]){
  st.fail[key]=msg;delete st.sent[key];
  // ô ②: còn câu chưa gặp thì cho làm tiếp 4 câu (không bao giờ mở thêm khi kho đã rỗng — lỗi 2)
  if(p===2&&st.p2&&(h==="few"||h==="rush")&&st.p2.kps.some(k=>!st.p2.empty.includes(k)&&v4Fresh(k,new Set(st.p2.used)).length)){
   reopen=true;st.p2.step="B";st.p2.target=st.p2.n+4;}
  if(p===3&&st.p3&&(h==="few"||h==="rush")&&!st.p3.empty){reopen=true;st.p3.step="B";st.p3.n=Math.max(0,st.p3.n-2);}
  save();
 }
 emit("star_toast",{kind:c.kind,delta:0,reason:msg});
 const el=document.getElementById("misStar");
 if(el)el.innerHTML=`<span class="mis-bad">${esc(msg)}</span>${reopen?`<br><button class="pri big" style="margin-top:8px" onclick="misGo(${p})">Làm tiếp ô ${CIRC[p]}</button>`:""}`;
 else{toast(esc(msg),6000);const t=[...document.querySelectorAll(".toast")].pop();if(t)t.classList.add("toast-wrap");}
 if(document.getElementById("misCard"))misHomeCard();
}
/* rương: hiệu ứng mở */
function chestFx(n){
 const old=document.getElementById("chestFx");if(old)old.remove();
 const d=document.createElement("div");d.id="chestFx";d.className="chest-fx";d.setAttribute("role","status");
 d.innerHTML=`<div class="in"><div class="box">🎁</div><div class="t">Mở rương hôm nay!</div><div class="s">+${n} ⭐</div><button class="gold big" onclick="this.closest('.chest-fx').remove()">Tuyệt!</button></div>`;
 document.body.appendChild(d);misStyle();
 setTimeout(()=>{const x=document.getElementById("chestFx");if(x)x.classList.add("open");},RM?0:350);
 setTimeout(()=>{const x=document.getElementById("chestFx");if(x)x.remove();},6000);
}

/* ---- thẻ trang chủ ---- */
function misStyle(){
 if(document.getElementById("misCss"))return;
 const s=document.createElement("style");s.id="misCss";
 s.textContent=`.mis-cells{display:grid;grid-template-columns:repeat(var(--n,3),1fr);gap:8px;margin:10px 0 6px}
.mis-cell{border:2px solid var(--line,#e5e0d8);border-radius:14px;padding:10px 6px;text-align:center;background:#fff;box-shadow:0 3px 0 var(--line,#e5e0d8);font-weight:700;line-height:1.25}
.mis-cell .c{display:block;font-size:24px}.mis-cell .nm{display:block;font-size:13px}.mis-cell .st{display:block;font-size:12px;font-weight:600;color:var(--mut,#777);margin-top:2px}
.mis-cell.done{background:var(--leaf-soft,#E2F8EE);border-color:var(--leaf,#13A06A);color:var(--leaf-d,#0C7A50);box-shadow:0 3px 0 var(--leaf,#13A06A)}
.mis-cell.sent{background:#FFF8E1;border-color:#F0B429}.mis-cell.doing{border-color:#8B7CF6}.mis-cell:disabled{opacity:.5}
.mis-chest{font-weight:800;color:#B7791F;margin:4px 0}.mis-chest.on{color:var(--leaf-d,#0C7A50)}
.mis-pend{margin-top:8px;color:#8a8f9c;font-size:14px}.mis-pend b{color:#8a8f9c}
.mis-week{margin-top:6px;font-size:14px}.mis-write{margin-top:10px;padding:10px 12px;border-radius:12px;background:#FFF6E0}
.mis-done{color:var(--leaf,#1f9d63);font-weight:700;margin-top:6px}.mis-tbl td{vertical-align:top;padding:6px 4px}.mis-ok{color:var(--leaf,#1f9d63);font-weight:700}.mis-bad{color:#c0392b;font-weight:700}
.mis-paper{text-align:left;max-width:520px;margin:12px auto}
.chest-fx{position:fixed;inset:0;z-index:50;background:rgba(27,33,71,.45);display:flex;align-items:center;justify-content:center}
.chest-fx .in{background:#fff;border-radius:22px;padding:26px 30px;text-align:center;min-width:240px}
.chest-fx .box{font-size:72px;transition:transform .5s}.chest-fx.open .box{transform:scale(1.25) rotate(-8deg)}
.chest-fx .t{font-size:20px;font-weight:800;margin-top:6px}.chest-fx .s{font-size:30px;font-weight:900;color:#B7791F;margin:6px 0 12px;opacity:0;transition:opacity .4s .3s}
.chest-fx.open .s{opacity:1}`;
 document.head.appendChild(s);
}
function misPending(){
 const d=misToday();if(!d)return{today:[],lost:[]};const t=vnDay(),p=d.pending||[];
 return{today:p.filter(x=>(x.day||t)===t),lost:p.filter(x=>x.day&&x.day<t)};
}
function misCardHTML(){
 if(!S)return"";
 const d=misToday();
 if(!d){
  if(!SYNC.on)return"";
  return`<div class="card goal-card" id="misCard"><div class="card-h">📌 Nhiệm vụ hôm nay</div>
  <div class="mut small">${MIS.err?"Chưa tải được nhiệm vụ hôm nay. Em kiểm tra mạng (wifi hoặc 4G) rồi bấm Tải lại.":"Chị đang tải nhiệm vụ hôm nay…"}</div>
  ${MIS.err?`<button class="big" style="margin-top:8px" onclick="MIS.at=0;misLoad()">Tải lại</button>`:""}</div>`;
 }
 const parts=misParts(),n=parts.length,chest=v4R("chest"),done=allDone();
 const cell=p=>{const s=partState(p),open=partOpen(p),pn=v4R("mis_p"+p);
  return`<button class="mis-cell ${s}" id="misCell${p}" ${open||s==="done"?"":"disabled"} onclick="misGo(${p})"><span class="c">${s==="done"?"✓":CIRC[p]}</span><span class="nm">${PART_NAME[p]}</span><span class="st">${s==="done"?"Xong":s==="sent"?"Đang ghi sao…":s==="doing"?"Đang làm":pn?"+"+pn+" ⭐":""}</span></button>`;};
 const nx=misNext(),wk=d.week||{},pend=misPending(),ptot=pend.today.reduce((a,x)=>a+(+x.requested||0),0),lost=pend.lost.reduce((a,x)=>a+(+x.requested||0),0);
 const s3=v4R("streak3"),s5=v4R("streak5"),st=v4Today();
 const fail=st?Object.keys(st.fail||{}).map(k=>st.fail[k]).filter(Boolean)[0]:null;
 const wr=d.writing&&d.writing.due?d.writing:null,wp=wr&&(wr.prompt||(d.assigned&&d.assigned.finish_prompt));
 return`<div class="card goal-card" id="misCard"><div class="card-h">📌 Nhiệm vụ hôm nay${d.weekend?" · cuối tuần nhẹ":""}</div>
 <div class="mis-cells" style="--n:${n}">${parts.map(cell).join("")}</div>
 <div class="mis-chest${done?" on":""}" id="misChest">${done?`🎁 Đã mở rương hôm nay${chest?` +${chest} ⭐`:""}`:`Xong cả ${n} ô: mở rương${chest?` +${chest} ⭐`:""}`}</div>
 ${fail&&!done?`<div class="small mis-bad">${esc(fail)}</div>`:""}
 ${done?`<div class="mis-done">✓ Xong nhiệm vụ hôm nay</div><button class="big" id="misExtraBtn" style="margin-top:8px" onclick="misExtra()">Luyện thêm chỗ hổng (không có sao)</button>`
  :nx?`<button class="pri big" style="margin-top:8px" id="misGoBtn" onclick="misStart()">${partState(nx)==="doing"?"Làm tiếp":"Làm"} ô ${CIRC[nx]} ${PART_NAME[nx]}</button>`:`<div class="mut small">Chị đang ghi sao các ô em đã xong.</div>`}
 <div class="mis-week" id="misWeek">Tuần này: <b>${+wk.chest_days||0}</b> ngày có rương${s3?` · đủ 3 ngày: ${wk.streak3?"✓ đã nhận":"+"+s3+" ⭐"}`:""}${s5?` · đủ 5 ngày: ${wk.streak5?"✓ đã nhận":"thêm +"+s5+" ⭐"}`:""}</div>
 ${ptot?`<div class="mis-pend" id="misPend">Sao chờ hôm nay: <b>+${ptot} ⭐</b> từ ${pend.today.length} bộ đề. Xong nhiệm vụ hôm nay để nhận.</div>`:""}
 ${lost?`<div class="mis-pend" id="misLost">Sao chờ hôm trước đã mất: +${lost} ⭐ (hôm đó em chưa xong nhiệm vụ).</div>`:""}
 ${wr?`<div class="mis-write" id="misWrite"><b>✍️ ${CIRC[4]} Bài viết giấy</b>${wp?`<p style="white-space:pre-line;margin:6px 0">${esc(wp)}</p>`:""}<div><b>Chụp gửi chị qua Zalo trước 21:00.</b></div></div>`:""}
 </div>`;
}
function misHomeCard(){
 if(!S)return;const host=document.getElementById("homeMain");if(!host)return;
 misStyle();const old=document.getElementById("misCard");const h=misCardHTML();
 if(!h){if(old)old.remove();return;}
 const box=document.createElement("div");box.innerHTML=h;const el=box.firstElementChild;
 if(old)old.replaceWith(el);else{const dg=document.getElementById("v4Start");if(dg)dg.after(el);else host.prepend(el);}
}

/* ---- trang chủ, kết quả dò ---- */
hook("home",function(o,a){
 MIS.live=null;MIS.next=null;
 if(S&&MIS.code&&MIS.code!==S.code){MIS.data=null;MIS.at=0;MIS.loc=[];}
 if(S&&S.mis)delete S.mis;   // nhiệm vụ bản 3 (theo bài giao) không còn
 misCache();
 const r=o.apply(this,a);
 try{misHomeCard();if(SYNC.on&&SYNC.ready&&(now()-MIS.at>60000||(MIS.data&&MIS.data.day!==vnDay())))misLoad();}catch(e){console.warn("mis",e);}
 return r;
});
hook("kdResult",function(o,a){
 const r=o.apply(this,a);
 const c=document.querySelector("#app .card");
 if(c)c.innerHTML=c.innerHTML.replace(/Em <b>vững (\d+\/\d+)<\/b> mục kiến thức\./,"Em <b>làm tốt trên web $1</b> mục kiến thức (chị sẽ kiểm tra trên lớp).");
 return r;
});
// rời ô ② / luyện thêm sang chỗ khác: không còn ở chế độ nhiệm vụ
["startSet","startPrac","startVocab","examMenu"].filter(n=>typeof window[n]==="function").forEach(n=>hook(n,function(o,a){MIS.live=null;MIS.next=null;return o.apply(this,a);}));
// "Luyện kiến thức" tự do không còn đứng riêng (§5): luyện một mục → nhiệm vụ hôm nay (chưa xong) hoặc "Luyện thêm" mục đó
function v4GoKp(kp){
 misCache();
 if(misToday()&&!allDone()&&misNext())return misStart();
 return misExtra(kp&&KPS[kp]?[kp]:null);
}
// (chỉ khi đăng nhập; bản không đồng bộ giữ luyện tự do cũ để chạy được không cần server)
hook("practiceSkill",function(o,a){if(SYNC.on&&KPS[a[0]])return v4GoKp(a[0]);return o.apply(this,a);});
hook("startPrac",function(o,a){if(SYNC.on&&a[0]==="kp")return v4GoKp(null);return o.apply(this,a);});
