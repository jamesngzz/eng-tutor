/* ============ Nhập câu mới (M2 §6, migration 188) ============
   Trang chị: chọn file items_*.json (định dạng seed/items_w51.json) → xiCheckAll chuyển sang dạng web + kiểm bằng engine
   (grade) → anh_import_items(các dòng hợp lệ). Bản em: xiLoad() lúc mở web (sau đăng nhập, trước trang chủ) gọi anh_items,
   thêm câu vào ITEMS/BYID/PASSAGES/ITEM_KPS (+ KP_EXTRA cho câu đề có kps), bỏ qua mã đã có trong bản dựng và câu thuộc kho
   đề thi thử (MOCK_SRCS). Mất mạng / máy chủ chưa có hàm → dùng bản đã lưu trên máy (anh6_xitems), không có thì bỏ qua.
   Câu đã tắt mà máy còn lưu: chỉ vào BYID (để tra lịch sử bài làm), không vào ITEMS.
   Định dạng file (mỗi câu): id, skill, type (mcq|txt|ord|err), de, lua_chon, dap_an, giai_thich, nguon, unit, loai, doan_van;
   tuỳ chọn: kps, alternatives, tiles, sent, fix, pre, passage_id, sign, noshuf. Nhiều đáp án / lựa chọn cách nhau bằng " | ". */
const XI={ids:new Set(),n:0,err:null,cached:false},XI_KEY="anh6_xitems",XI_TYPES=["mcq","txt","ord","err"];
function xiList(v){
 if(v==null)return[];
 if(Array.isArray(v))return v.map(x=>String(x==null?"":x).trim()).filter(Boolean);
 return String(v).split(/\s*\|\s*|\s*\n\s*/).map(x=>x.trim()).filter(Boolean);
}
function xiHash(s){let h=5381;s=String(s);for(let i=0;i<s.length;i++)h=((h*33)^s.charCodeAt(i))>>>0;return h.toString(36);}
const xiNq=s=>norm(String(s).replace(/\[|\]/g,""));
/* một câu nguồn → {it (dạng web), pasText, kps, errs} (chưa kiểm bằng engine) */
function xiConvert(r){
 const errs=[];
 if(!r||typeof r!=="object"||Array.isArray(r))return{it:null,errs:["dòng không phải một câu (cần {…})"]};
 const id=String(r.id==null?"":r.id).trim(),s=String(r.skill||r.s||"").trim(),t=String(r.type||r.t||"").trim();
 const kp=!!(typeof KPS!=="undefined"&&KPS[s]);
 let q=String(r.de==null?"":r.de).replace(/\s+\/\s+→\s*/g,"\n→ ").trim();
 const it={id,s,t};
 if(t==="mcq"){
  const opts=xiList(r.lua_chon!=null?r.lua_chon:r.opts);let ans=String(r.dap_an==null?"":r.dap_an).trim();
  if(opts.indexOf(ans)<0&&/^[A-D]$/i.test(ans)&&opts.length>"ABCD".indexOf(ans.toUpperCase()))ans=opts["ABCD".indexOf(ans.toUpperCase())];
  Object.assign(it,{q,opts,ans});
 }else if(t==="txt"){
  const ans=[...new Set(xiList(r.dap_an).concat(xiList(r.alternatives)))];
  Object.assign(it,{q,ans});
  let pre=r.pre!=null?String(r.pre).trim():"";
  if(!pre&&q.indexOf("____")<0){const m=q.match(/\n→\s*(.+?)\s*(…|\.\.\.)\s*$/);
   if(m&&ans.length&&ans.every(a=>norm(a).indexOf(norm(m[1]))===0))pre=m[1];}
  if(pre)it.pre=pre;
 }else if(t==="ord"){
  let tiles=r.tiles;if(!Array.isArray(tiles))tiles=String(tiles==null?"":tiles).split(/\s+[|\/]\s+/);
  tiles=tiles.map(x=>String(x).trim()).filter(Boolean);
  Object.assign(it,{q:q||"Sắp xếp thành câu đúng.",tiles,ans:[...new Set(xiList(r.dap_an).concat(xiList(r.alternatives)))]});
 }else if(t==="err"){
  const sent=String(r.sent!=null?r.sent:(/\{A\|/.test(q)?q:"")).trim();
  let ans=String(r.dap_an==null?"":r.dap_an).trim().toUpperCase();const m=ans.match(/^([A-D])\b/);if(m)ans=m[1];
  Object.assign(it,{q:r.sent!=null&&q?q:"Chọn phần gạch chân cần sửa.",sent,ans,fix:String(r.fix==null?"":r.fix).trim()});
 }
 it.ex=String(r.giai_thich!=null?r.giai_thich:(r.ex||"")).trim();
 if(kp){if(t==="txt")it.pats=[];it.kind="kp";if(t==="mcq")it.noshuf=true;}
 else if(t==="mcq"&&r.noshuf)it.noshuf=true;
 const src=String(r.nguon||r.src||"").trim();if(src)it.src=src;
 if(typeof r.unit==="number"&&r.unit>0)it.u=r.unit;else if(typeof r.u==="number"&&r.u>0)it.u=r.u;
 if(r.sign)it.sign=String(r.sign);
 let pasText=null;
 if(r.doan_van!=null&&String(r.doan_van).trim()){pasText=String(r.doan_van).trim();it.pas=String(r.passage_id||"").trim()||("x-"+(src||"nn")+"-"+xiHash(pasText));}
 else if(r.passage_id){it.pas=String(r.passage_id).trim();}
 const kps=r.kps==null?null:xiList(r.kps);
 if(r.loai==="kien_thuc"&&!kp)errs.push(`câu "kiến thức" nhưng ${s||"(trống)"} không phải mã mục kiến thức`);
 return{it,pasText,kps:kps&&kps.length?kps:null,errs};
}
/* kiểm một câu đã chuyển bằng engine. ctx: {seen:Set mã trong file, pas:{mã đoạn: nội dung trong file}, allowBuilt} */
function xiValidate(c,ctx){
 const it=c.it,errs=c.errs.slice();ctx=ctx||{};
 if(!it)return errs;
 const bad=m=>errs.push(m);
 if(!/^[A-Za-z0-9_.:-]{1,64}$/.test(it.id))bad("mã câu (id) trống hoặc có ký tự lạ (chỉ chữ, số, - _ . :)");
 else{
  if(!ctx.allowBuilt&&typeof BYID!=="undefined"&&BYID[it.id])bad("mã "+it.id+" đã có trong bản dựng");
  if(ctx.seen){if(ctx.seen.has(it.id))bad("mã "+it.id+" lặp trong file");ctx.seen.add(it.id);}
 }
 if(!SKILLS[it.s])bad("skill "+(it.s||"(trống)")+" không có trong danh sách dạng/mục");
 if(XI_TYPES.indexOf(it.t)<0)return errs.concat(["type phải là mcq, txt, ord hoặc err (đang là "+(it.t||"trống")+")"]);
 if(!it.src)bad("thiếu nguon");
 if(!it.ex||it.ex.length<3)bad("thiếu giai_thich");
 if(!it.q)bad("thiếu đề (de)");
 if((it.s==="R_CLOZE"||it.s==="R_COMP")&&!it.pas)bad("câu đọc cần doan_van");
 if(it.pas){
  const have=typeof PASSAGES!=="undefined"?PASSAGES[it.pas]:undefined;
  if(!c.pasText&&have==null)bad("không có đoạn văn "+it.pas+" (thiếu doan_van)");
  if(c.pasText&&have!=null&&have!==c.pasText)bad("mã đoạn văn "+it.pas+" đã có, nội dung khác");
  if(c.pasText&&ctx.pas){if(ctx.pas[it.pas]!=null&&ctx.pas[it.pas]!==c.pasText)bad("hai câu cùng mã đoạn văn "+it.pas+" nhưng nội dung khác");ctx.pas[it.pas]=c.pasText;}
 }
 if(c.kps)c.kps.forEach(k=>{if(!KPS[k])bad("kps: "+k+" không phải mã mục kiến thức");});
 const ok=a=>{try{return !!grade(it,a).ok;}catch(e){return false;}};
 if(it.t==="mcq"){
  if(it.opts.length<2||it.opts.length>4)bad("trắc nghiệm cần 2–4 lựa chọn (đang có "+it.opts.length+")");
  if(new Set(it.opts.map(xiNq)).size!==it.opts.length)bad("lựa chọn trùng nhau");
  if(it.opts.indexOf(it.ans)<0)bad("đáp án \""+it.ans+"\" không nằm trong lựa chọn");
  else if(!ok(it.ans))bad("đáp án chính bị chấm sai");
  it.opts.filter(o=>o!==it.ans).forEach(o=>{if(ok(o))bad("lựa chọn sai được chấm đúng: "+o);});
 }else if(it.t==="txt"){
  if(!it.ans.length)bad("thiếu đáp án (dap_an)");
  it.ans.forEach(a=>{if(!ok(a))bad("đáp án không được chấm đúng: "+a);});
  if(it.pre)it.ans.forEach(a=>{if(norm(a).indexOf(norm(it.pre))!==0)bad("đáp án không bắt đầu bằng phần cho sẵn \""+it.pre+"\": "+a);});
  if(it.ans.length&&ok(""))bad("bỏ trống vẫn được chấm đúng");
 }else if(it.t==="ord"){
  if(!it.tiles.length)bad("thiếu thẻ (tiles)");
  if(!it.ans.length)bad("thiếu đáp án (dap_an)");
  const tw=norm(it.tiles.join(" ")).split(" ").sort().join(" ");
  it.ans.forEach(a=>{if(!ok(a))bad("đáp án sắp xếp không được chấm đúng: "+a);
   if(norm(a).split(" ").sort().join(" ")!==tw)bad("đáp án không ghép được từ các thẻ: "+a);});
 }else if(it.t==="err"){
  const L=(it.sent.match(/\{([A-D])\|/g)||[]).map(x=>x[1]).join("");
  if(L!=="ABCD")bad("câu tìm lỗi cần đủ 4 phần {A|…} {B|…} {C|…} {D|…} trong sent (đang có: "+(L||"không có")+")");
  if(!/^[A-D]$/.test(it.ans))bad("đáp án tìm lỗi phải là A, B, C hoặc D");
  else if(!ok(it.ans))bad("đáp án chính bị chấm sai");
  if(!it.fix)bad("thiếu cách sửa (fix)");
 }
 return errs;
}
/* cả file → [{it, rec (gửi lên anh_import_items), errs}] */
function xiCheckAll(data,opt){
 const list=Array.isArray(data)?data:(data&&Array.isArray(data.items)?data.items:null);
 if(!list)throw{local:"File phải là một mảng câu [ … ] (hoặc {\"items\": [ … ]})."};
 const ctx={seen:new Set(),pas:{},allowBuilt:!!(opt&&opt.allowBuilt)};
 return list.map(r=>{const c=xiConvert(r),errs=xiValidate(c,ctx);
  const rec=c.it?Object.assign({},c.it,c.kps?{kps:c.kps}:{},c.pasText?{pas_text:c.pasText}:{}):null;
  return{it:c.it,rec,errs};});
}

/* ---- bản em ---- */
function xiApply(list,retired){
 const M=typeof MOCK_SRCS!=="undefined"&&MOCK_SRCS?MOCK_SRCS:null;   // hằng của phần đề thi thử (Set, mảng hoặc object)
 const mock=!M?new Set():M instanceof Set?M:new Set(Array.isArray(M)?M:Object.keys(M));
 let n=0;
 const add=(x,live)=>{
  if(!x||typeof x!=="object"||!x.id||XI_TYPES.indexOf(x.t)<0||!SKILLS[x.s])return;
  if(BYID[x.id]&&!XI.ids.has(x.id))return;           // mã đã có trong bản dựng: bản dựng thắng
  if(XI.ids.has(x.id))return;                          // đã nạp
  if(x.src&&mock.has(x.src))return;                    // câu kho đề thi thử: chỉ dùng trong đề thi thử
  const it=Object.assign({},x),kps=Array.isArray(it.kps)?it.kps.filter(k=>KPS[k]):null,txt=it.pas_text;
  delete it.kps;delete it.pas_text;
  if(it.pas&&txt&&PASSAGES[it.pas]==null)PASSAGES[it.pas]=txt;
  if(it.pas&&PASSAGES[it.pas]==null)return;
  XI.ids.add(it.id);BYID[it.id]=it;
  if(!live)return;
  ITEMS.push(it);n++;
  if(kps&&kps.length){
   if(typeof ITEM_KPS!=="undefined"&&ITEM_KPS)ITEM_KPS[it.id]=kps;
   if(!KPS[it.s]&&typeof KP_EXTRA!=="undefined"){const k=kps[0];(KP_EXTRA[k]=KP_EXTRA[k]||[]).push(it.id);}
  }
 };
 (list||[]).forEach(x=>add(x,true));(retired||[]).forEach(x=>add(x,false));
 if(typeof POOLS!=="undefined")Object.keys(POOLS).forEach(k=>delete POOLS[k]);
 XI.n+=n;return n;
}
async function xiLoad(){
 const cached=lsGet(XI_KEY,null);
 let list=null;
 try{list=await rpc("anh_items",{p_token:SYNC.token});if(!Array.isArray(list))list=null;}
 catch(e){XI.err=(e&&e.code)||"error";}
 try{
  if(list){const ids=new Set(list.map(x=>x&&x.id));lsSet(XI_KEY,list);xiApply(list,(cached||[]).filter(x=>x&&!ids.has(x.id)));}
  else if(Array.isArray(cached)){XI.cached=true;xiApply(cached,[]);}
 }catch(e){XI.err="apply";}
 return XI.n;
}
