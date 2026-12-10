
/* ============ TỪ ĐIỂN: tra từ trong câu + Sổ từ mới + Ôn từ (mới, 09/12) ============
   Chị dặn: "các em cần tra từ gì có trong câu chúng ta có sẵn và nghĩa phải sát, đồng thời lưu từ đó vào mục từ mới".
   - Nghĩa soạn sẵn theo ngữ cảnh trong dict.js (DICT), không gọi API ngoài.
   - Chỉ bật ở màn luyện tập / bộ đề (sau nextPrac). Không bao giờ bật trong bài dò (showKD), câu phát âm/trọng âm,
     từ loại, biển báo, câu hỏi nghĩa của câu; không cho tra từ là đáp án/lựa chọn của câu đang làm (xem dictPolicy).
   - Lưu vào S.words (giữ dạng cũ {w,m,pas,ts,item}, thêm src:"dict", pos, ex, rv). Không cộng/trừ sao.
   Không sửa code học: móc vào nextPrac, render, wordsPage, home bằng hook(). */
const DPOS={n:"danh từ",v:"động từ",adj:"tính từ",adv:"trạng từ",prep:"giới từ",conj:"liên từ",pron:"đại từ",det:"từ hạn định",
 mod:"động từ khuyết thiếu",num:"số từ",int:"thán từ",phr:"cụm từ",pv:"cụm động từ",name:"tên riêng"};
// từ chức năng: không gạch, không chạm được (nghĩa không giúp gì, hoặc chính là điểm ngữ pháp đang được hỏi)
const DSTOP=new Set(("a an the is are am be was were been isn't aren't wasn't weren't do does did don't doesn't didn't "+
 "to of in on at into i you he she it we they me him her us them my your his its our their it's i'm you're he's she's "+
 "we're they're there's that's this that these those there and or but so too very not no than as more most less least "+
 "some any much many how what where when why which who whose v-ing").split(" "));
const DOFF_SK={PRON:"phát âm",STRESS:"trọng âm",PRS:"phát âm",PODD:"phát âm",STR:"trọng âm",WF:"từ loại",WF4:"từ loại",ADJ:"từ loại",SIGN:"nghĩa biển báo"};
const DVI=/[À-ỹĐđ]/;
const DINT=[10*60*1000,1*DAY,3*DAY,7*DAY,14*DAY,30*DAY];  // ôn cách quãng: hộp 0 → 10 phút; nhớ rồi → 1, 3, 7, 14, 30 ngày
const DX={on:true,pol:null,toks:null,pop:null,ctx:null,rev:null};
DX.on=false;try{DX.on=localStorage.getItem("anh6_dict2")==="1";}catch(e){}  // 10/12: nút "Em gặp từ mới", mặc định tắt

function dLow(s){return String(s||"").toLowerCase().replace(/[’]/g,"'").replace(/\s+/g," ").trim();}
function dWords(s){return(dLow(s).replace(/\[|\]/g,"").match(/[a-z]+(?:['-][a-z]+)*/g)||[]);}

/* ---- chính sách chống lộ đáp án cho một câu ---- */
function dictPolicy(it){
 if(!it)return{off:"Không có câu"};
 if(DOFF_SK[it.s])return{off:"Câu hỏi về "+DOFF_SK[it.s]+" nên không tra từ."};
 if(/câu có nghĩa/i.test(it.q||""))return{off:"Câu hỏi về nghĩa của câu nên không tra từ."};
 const block=new Set(),phr=[];
 const add=s=>{const w=dWords(s);if(!w.length||w.length>3)return;if(w.length===1)block.add(w[0]);else phr.push(w);};
 (it.opts||[]).forEach(add);
 (it.t==="txt"||it.t==="ord"?it.ans||[]:[]).forEach(add);
 if(it.t==="err")add(it.fix||"");
 // câu hỏi nghĩa của từ: "The word "X" is CLOSEST/OPPOSITE in meaning…" → chặn X (cả trong đoạn văn)
 if(/closest|opposite|meaning/i.test(it.q||""))(String(it.q).match(/["“]([^"”]+)["”]/g)||[]).forEach(x=>dWords(x).forEach(w=>block.add(w)));
 // cụm động từ: động từ đứng ngay trước chỗ trống chính là phần được hỏi (cut ____ ____ → cut down on)
 if(it.s==="PHV"){const m=String(it.q).match(/([A-Za-z]+)\s+____/);if(m)block.add(m[1].toLowerCase());}
 const own=(DICT.items[it.id]||{})._block||[];own.forEach(w=>{const x=dWords(w);if(x.length===1)block.add(x[0]);else if(x.length)phr.push(x);});
 return{off:null,block,phr};
}

/* ---- tra một từ / cụm theo ngữ cảnh ---- */
function dForms(w){
 const c=[];const p=(x)=>{if(x&&x.length>1&&x!==w&&!c.includes(x))c.push(x);};
 if(/'s$/.test(w))p(w.slice(0,-2));
 if(/ies$/.test(w))p(w.slice(0,-3)+"y");
 if(/ves$/.test(w)){p(w.slice(0,-3)+"f");p(w.slice(0,-3)+"fe");}
 if(/(s|x|z|ch|sh|o)es$/.test(w))p(w.slice(0,-2));
 if(/s$/.test(w)&&!/ss$/.test(w))p(w.slice(0,-1));
 if(/ied$/.test(w))p(w.slice(0,-3)+"y");
 if(/ed$/.test(w)){p(w.slice(0,-2));p(w.slice(0,-1));if(/(.)\1ed$/.test(w))p(w.slice(0,-3));}
 if(/ing$/.test(w)){p(w.slice(0,-3));p(w.slice(0,-3)+"e");if(/(.)\1ing$/.test(w))p(w.slice(0,-4));}
 return c;
}
// trả về {k (khoá khớp), m, p, ctx: true nếu là nghĩa riêng của câu/đoạn, lem (từ gốc nếu khác)} hoặc null
function dictFind(key,ctx){
 const it=ctx&&ctx.id&&DICT.items[ctx.id],pa=ctx&&ctx.pas&&DICT.passages[ctx.pas];
 const one=k=>{
  if(it&&it[k]&&k!=="_block")return{k,m:it[k][0],p:it[k][1],ctx:true};
  if(pa&&pa[k])return{k,m:pa[k][0],p:pa[k][1],ctx:true};
  if(DICT.common[k])return{k,m:DICT.common[k][0],p:DICT.common[k][1],ctx:false};
  if(DICT.names[k])return{k,m:DICT.names[k],p:"name",ctx:false};
  return null;
 };
 const r=one(key);if(r||/ /.test(key))return r;
 for(const f of dForms(key)){const x=one(f);if(x&&x.p!=="phr"&&x.p!=="pv"){x.lem=f;if(/'s$/.test(key)&&f===key.slice(0,-2)&&x.p==="n")x.m="(của) "+x.m;return x;}}
 return null;
}

/* ---- tách một đoạn chữ thành các từ, đánh dấu cụm, chặn ----
   Trả mảng {s,e,w (gốc),k (thường),cls:"w"|"stop"|"x"(chặn),hit,ph:{s,e,hit}} theo vị trí ký tự trong `text`. */
function dictScan(text,ctx,pol){
 const toks=[];let skip=0;
 const ci=text.indexOf(":");
 if(ci>0&&DVI.test(text.slice(0,ci)))skip=ci+1;           // "Điền must hoặc mustn't: …" → phần hướng dẫn không tra
 const re=/[A-Za-zÀ-ỹĐđ]+(?:['’-][A-Za-zÀ-ỹĐđ]+)*/g;let m;
 const vparen=[];text.replace(/\([^)]*\)/g,(x,i)=>{if(DVI.test(x))vparen.push([i,i+x.length]);return x;});
 while((m=re.exec(text))){
  const s=m.index,e=s+m[0].length,w=m[0];
  if(s<skip||DVI.test(w)||vparen.some(r=>s>=r[0]&&s<r[1]))continue;
  const k=dLow(w);
  // nhãn "A:", "B:", "a.", "(a–c)" không phải từ
  if(k.length===1&&k!=="a"&&k!=="i")continue;
  if(k.length===1&&/^[\s]*[.:–)-]/.test(text.slice(e,e+2))&&!/^\.\.\./.test(text.slice(e)))continue;
  if(k==="a"&&/[(–-]\s*$/.test(text.slice(Math.max(0,s-2),s)))continue;
  toks.push({s,e,w,k,cls:DSTOP.has(k)?"stop":"w"});
 }
 if(pol&&pol.block){
  toks.forEach(t=>{if(pol.block.has(t.k)||pol.block.has(t.k.replace(/'s$/,"")))t.cls="x";});
  pol.phr.forEach(ws=>{for(let i=0;i+ws.length<=toks.length;i++){if(ws.every((w,j)=>toks[i+j].k===w))for(let j=0;j<ws.length;j++)toks[i+j].cls="x";}});
 }
 // cụm từ: dài nhất trước, chỉ nối các từ cách nhau bằng dấu cách (không qua dấu câu), không chứa từ bị chặn
 for(let i=0;i<toks.length;i++){
  for(let n=Math.min(8,toks.length-i);n>=2;n--){
   const seg=toks.slice(i,i+n);
   if(seg.some(t=>t.cls==="x"||t.ph))continue;
   let ok=true;for(let j=1;j<n;j++){if(!/^(?:[ \u00a0]+|\s*–\s*)$/.test(text.slice(seg[j-1].e,seg[j].s))){ok=false;break;}}
   if(!ok)continue;
   const key=seg.map(t=>t.k).join(" ");const hit=dictFind(key,ctx);
   if(hit){const ph={s:seg[0].s,e:seg[n-1].e,text:text.slice(seg[0].s,seg[n-1].e),hit};seg.forEach(t=>t.ph=ph);i+=n-1;break;}
  }
 }
 toks.forEach(t=>{if(t.cls==="w")t.hit=dictFind(t.k,ctx);});
 return toks;
}

/* ---- giao diện: gắn vào câu đang luyện ---- */
function dictTargets(){
 const ic=document.getElementById("ic");if(!ic)return[];
 const out=[];
 ic.querySelectorAll(".passage").forEach(el=>out.push({el,pas:PR.it.pas||null}));
 ic.querySelectorAll(".q").forEach(el=>out.push({el,pas:null}));
 return out;
}
function dictWrap(el,ctx,pol){
 // gom các nút chữ (bỏ phần gạch chân A–D của câu tìm lỗi: đó là lựa chọn)
 const nodes=[];let text="";
 const walk=n=>{for(const c of [...n.childNodes]){if(c.nodeType===3){nodes.push({n:c,s:text.length});text+=c.nodeValue;}else if(c.nodeType===1&&!(el.classList.contains("err")&&/^(U|B)$/.test(c.tagName)))walk(c);else if(c.nodeType===1){text+="\u0000".repeat(c.textContent.length);}}};
 walk(el);
 const toks=dictScan(text,ctx,pol);if(!toks.length)return;
 for(let ni=nodes.length-1;ni>=0;ni--){
  const {n,s}=nodes[ni],e=s+n.nodeValue.length;
  const mine=toks.filter(t=>t.s>=s&&t.e<=e);if(!mine.length)continue;
  const frag=document.createDocumentFragment();let pos=s;const v=n.nodeValue;
  mine.forEach(t=>{
   if(t.s>pos)frag.appendChild(document.createTextNode(v.slice(pos-s,t.s-s)));
   const sp=document.createElement("span");sp.textContent=t.w;
   const live=t.ph||(t.cls==="w");
   sp.className=live?"dw":"dw-s";
   if(live){const i=DX.toks.push({t,ctx})-1;sp.dataset.dx=i;}
   frag.appendChild(sp);pos=t.e;
  });
  if(pos<e)frag.appendChild(document.createTextNode(v.slice(pos-s)));
  n.parentNode.replaceChild(frag,n);
 }
}
function dictDecorate(){
 dictClose();
 if(!PR||!PR.it||!S||document.getElementById("gs"))return;     // #gs chỉ có trong bài dò: không bao giờ tra trong bài dò
 const ic=document.getElementById("ic");if(!ic)return;
 dictStyle();
 const it=PR.it,pol=dictPolicy(it);DX.pol=pol;DX.toks=[];DX.ctx={id:it.id};
 const bar=document.createElement("div");bar.className="dictbar";
 if(pol.off){bar.innerHTML=`<span class="dict-off">🔍 ${esc(pol.off)}</span>`;}
 else{
  bar.innerHTML=dictBtnHTML();
  dictTargets().forEach(({el,pas})=>dictWrap(el,{id:it.id,pas},pol));
  // nút tra nghĩa cũ của bài đọc (GLOSS): ẩn từ trùng đáp án / từ đang được hỏi nghĩa
  ic.querySelectorAll("#gl .wchip").forEach(b=>{const w=dWords(b.textContent);if(w.some(x=>pol.block.has(x))||pol.phr.some(p=>p.join(" ")===w.join(" ")))b.remove();});
 }
 const chips=ic.querySelector(".chips");if(chips)chips.appendChild(bar);else ic.insertBefore(bar,ic.firstChild);
 const tg=document.getElementById("dictTg");if(tg)tg.onclick=()=>{DX.on=!DX.on;try{localStorage.setItem("anh6_dict2",DX.on?"1":"0");}catch(e){}emit("dict_toggle",{on:DX.on,item:it.id});dictClose();dictRefreshBar();};
 document.body.classList.toggle("dict-on",DX.on&&!pol.off);
}
function dictBtnHTML(){
 return DX.on?`<button type="button" class="dict-tg on" id="dictTg" aria-pressed="true" title="Tắt chế độ chọn từ"><span class="i">📖</span> Đang chọn từ mới · <b>Xong</b></button><span class="dict-tip">Chạm vào từ em chưa biết</span>`
  :`<button type="button" class="dict-tg" id="dictTg" aria-pressed="false" title="Chạm vào từ em chưa biết để xem nghĩa"><span class="i">📖</span> <b>Em gặp từ mới</b></button>`;
}
function dictRefreshBar(){
 document.body.classList.toggle("dict-on",DX.on);
 const tg=document.getElementById("dictTg");if(!tg)return;
 const bar=tg.parentNode;bar.innerHTML=dictBtnHTML();
 document.getElementById("dictTg").onclick=()=>{DX.on=!DX.on;try{localStorage.setItem("anh6_dict2",DX.on?"1":"0");}catch(e){}emit("dict_toggle",{on:DX.on,item:PR&&PR.it?PR.it.id:null});dictClose();dictRefreshBar();};
}
// khung từ mới: cột bên phải (máy tính) / tấm dưới đáy (điện thoại); ở yên khi em làm bài, đóng bằng ×
function dictPanelFoot(){
 const n=(S.words||[]).length,d=wDueList().length;
 return`<div class="dp-foot">Sổ từ mới: <b>${n}</b> từ${d?` · <b>${d}</b> từ đến lượt ôn`:""}</div>`;
}

/* ---- popup nghĩa ---- */
function dictSent(text,s,e){
 // câu chứa từ (để làm ví dụ trên thẻ ôn): cắt theo . ! ? và xuống dòng, tối đa ~140 ký tự
 let a=s,b=e;
 while(a>0&&!/[.!?\n•]/.test(text[a-1]))a--;
 while(b<text.length&&!/[.!?\n]/.test(text[b]))b++;
 if(b<text.length)b++;
 let x=text.slice(a,b).replace(/\u0000+/g,"…").replace(/\s+/g," ").trim();
 if(x.length>140){const i=x.toLowerCase().indexOf(text.slice(s,e).toLowerCase());x=(i>60?"… ":"")+x.slice(Math.max(0,i-60),i+80).trim()+(i+80<x.length?" …":"");}
 return x;
}
function dictSaved(w,m){const k=dLow(w);return(S.words||[]).some(x=>dLow(x.w)===k&&x.m===m);}
function dictEntryHTML(label,hit,which){
 if(!hit)return`<div class="dp-h"><b>${esc(label)}</b></div><div class="dp-miss">Chưa có nghĩa — em hỏi chị Trúc nhé.</div>`;
 const name=hit.p==="name";
 const head=hit.k!==dLow(label)&&!hit.lem?hit.k:label;
 return`<div class="dp-h"><b>${esc(head)}</b>${hit.lem?`<span class="dp-lem">từ gốc: ${esc(hit.lem)}</span>`:""}<span class="dp-pos">${esc(DPOS[hit.p]||"")}</span></div>
 <div class="dp-m">${esc(hit.m)}</div>${hit.ctx?`<div class="dp-note">Nghĩa trong câu này</div>`:""}
 ${name?`<div class="dp-note">Tên riêng, không cần lưu.</div>`:dictSaved(dictSaveW(label,hit),hit.m)?`<button type="button" class="dp-save done" disabled>✓ Đã lưu vào Sổ từ mới</button>`:`<button type="button" class="dp-save" data-which="${which}">＋ Lưu vào Sổ từ mới</button>`}`;
}
function dictSaveW(label,hit){return hit.lem?hit.lem:(hit.k||dLow(label));}
function dictOpen(span){
 const i=+span.dataset.dx,rec=DX.toks[i];if(!rec)return;
 const {t,ctx}=rec;dictClose();
 document.querySelectorAll(".dw.on").forEach(x=>x.classList.remove("on"));
 // tô cả cụm
 const group=t.ph?[...document.querySelectorAll(".dw")].filter(x=>{const r=DX.toks[+x.dataset.dx];return r&&r.t.ph===t.ph;}):[span];
 group.forEach(x=>x.classList.add("on"));
 const text=span.closest(".passage,.q");const full=text?text.textContent:"";
 const off=full.indexOf(t.ph?t.ph.text:t.w);
 const ex=off>=0?dictSent(full,off,off+(t.ph?t.ph.text:t.w).length):"";
 const wordHit=t.cls==="w"?t.hit:null;
 const entries=[];
 if(t.ph)entries.push({label:t.ph.text,hit:t.ph.hit});
 // trong cụm: chỉ hiện thêm nghĩa từ lẻ khi đó là từ nội dung (danh/động/tính/trạng từ) hoặc nghĩa riêng của câu; không hiện cho tên riêng
 const showWord=!t.ph?t.cls==="w":(wordHit&&t.ph.hit.p!=="name"&&wordHit.p!=="name"&&(wordHit.ctx||["n","v","adj","adv"].includes(wordHit.p)));
 if(showWord)entries.push({label:t.w,hit:wordHit});
 const p=document.createElement("div");p.id="dpop";p.setAttribute("role","dialog");p.setAttribute("aria-label","Nghĩa của từ");
 p.className="side";
 p.innerHTML=`<button type="button" class="dp-x" aria-label="Đóng">×</button><div class="dp-top">📖 Từ mới</div>${entries.map((e,j)=>`<div class="dp-e">${dictEntryHTML(e.label,e.hit,j)}</div>`).join("")}${ex?`<div class="dp-ex">“${wHi(ex,t.ph?t.ph.text:t.w)}”</div>`:""}${dictPanelFoot()}`;
 document.body.appendChild(p);document.body.classList.add("dp-open");
 DX.pop={p,entries,ctx,ex,span};
 p.querySelector(".dp-x").onclick=dictClose;
 p.querySelectorAll(".dp-save").forEach(b=>b.onclick=ev=>{ev.stopPropagation();dictSave(+b.dataset.which,b);});
 dictPlace(p,span);
 // ghi sự kiện tra từ (như tính năng cũ) — không cộng sao
 const main=entries[0];
 emit("word_lookup",{src:"dict",word:main.hit?dictSaveW(main.label,main.hit):dLow(main.label),gloss:main.hit?main.hit.m:null,pos:main.hit?main.hit.p:null,
  ctx:main.hit?main.hit.ctx:false,miss:!main.hit,item:ctx.id||null,passage:ctx.pas||null});
}
function dictPlace(p,span){
 if(p.classList.contains("side"))return;
 const r=span.getBoundingClientRect(),vw=document.documentElement.clientWidth,pw=Math.min(340,vw-24);
 p.style.width=pw+"px";
 let left=r.left+window.scrollX+r.width/2-pw/2;left=Math.max(12+window.scrollX,Math.min(left,window.scrollX+vw-pw-12));
 p.style.left=left+"px";
 const h=p.offsetHeight,below=window.innerHeight-r.bottom;
 const top=(below<h+16&&r.top>h+16)?r.top+window.scrollY-h-10:r.bottom+window.scrollY+10;
 p.style.top=top+"px";p.classList.toggle("up",top<r.top+window.scrollY);
}
function dictClose(){const p=document.getElementById("dpop");if(p)p.remove();DX.pop=null;document.body.classList.remove("dp-open");document.querySelectorAll(".dw.on").forEach(x=>x.classList.remove("on"));}
function dictSave(which,btn){
 const P=DX.pop;if(!P)return;const e=P.entries[which];if(!e||!e.hit||e.hit.p==="name")return;
 ensure();const w=dictSaveW(e.label,e.hit),m=e.hit.m;
 if(!dictSaved(w,m)){
  S.words.push({w,m,pas:P.ctx.pas||null,ts:now(),item:P.ctx.id||null,src:"dict",pos:e.hit.p,ex:P.ex||"",rv:{box:0,due:now(),n:0,ok:0}});
  save();dock();
  emit("word_saved",{src:"dict",word:w,gloss:m,pos:e.hit.p,item:P.ctx.id||null,passage:P.ctx.pas||null});
 }
 btn.outerHTML=`<button type="button" class="dp-save done" disabled>✓ Đã lưu vào Sổ từ mới</button>`;
 const f=P.p.querySelector(".dp-foot");if(f)f.outerHTML=dictPanelFoot();
}
document.addEventListener("click",e=>{
 const sp=e.target.closest&&e.target.closest(".dw");
 if(sp&&document.body.classList.contains("dict-on")&&sp.closest("#ic")){e.preventDefault();dictOpen(sp);return;}
 if(DX.pop&&!DX.pop.p.classList.contains("side")&&!(e.target.closest&&e.target.closest("#dpop")))dictClose();
});
document.addEventListener("keydown",e=>{
 if(e.key==="Escape"&&DX.pop){dictClose();return;}
 if(DX.rev&&document.getElementById("wrv")){
  if(e.key===" "||e.key==="Enter"){const f=document.getElementById("wrvFlip");if(f){e.preventDefault();f.click();}}
  else if(!DX.rev.flipped){}
  else if(e.key==="1"){const b=document.getElementById("wrvNo");if(b){e.preventDefault();b.click();}}
  else if(e.key==="2"){const b=document.getElementById("wrvYes");if(b){e.preventDefault();b.click();}}
 }
});
window.addEventListener("resize",()=>{if(DX.pop)dictPlace(DX.pop.p,DX.pop.span);});

/* ---- Sổ từ mới + Ôn từ (thẻ lật, ôn cách quãng đơn giản) ---- */
function wDue(w){return w.rv&&w.rv.due!=null?w.rv.due:(w.ts||0);}
function wDueList(){return(S&&S.words||[]).map((w,i)=>({w,i})).filter(x=>wDue(x.w)<=now()).sort((a,b)=>wDue(a.w)-wDue(b.w));}
function wExample(w){
 if(w.ex)return w.ex;
 if(w.pas&&PASSAGES[w.pas]){const t=PASSAGES[w.pas],i=t.toLowerCase().indexOf(dLow(w.w));if(i>=0)return dictSent(t,i,i+w.w.length);}
 return"";
}
function wHi(ex,w){
 const h=esc(ex),k=esc(w).replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
 return h.replace(new RegExp("\\b("+k+"[a-z']*)","i"),"<mark>$1</mark>");
}
function wNext(w){
 const d=wDue(w),t=now();
 if(d<=t)return"Đến lượt ôn";
 if(d-t<DAY&&new Date(d).getDate()===new Date(t).getDate())return"Ôn lại sau "+Math.max(1,Math.round((d-t)/60000))+" phút";
 return"Ôn lại: "+(typeof dayLabel==="function"?dayLabel(d):new Date(d).toLocaleDateString("vi-VN"));
}
function dictWordsExtra(){
 dictStyle();
 const app=document.getElementById("app");if(!app)return;
 const intro=app.querySelector(":scope > .mut");
 if(intro)intro.textContent="Những từ em đã tra khi làm bài. Nghĩa ghi theo đúng câu em gặp. Ôn mỗi ngày một chút để nhớ lâu.";
 const due=wDueList(),n=(S.words||[]).length;
 const card=document.createElement("div");card.className="card goal-card wrv-card";card.id="wrvCard";
 if(!n)card.innerHTML=`<div class="card-h">🃏 Ôn từ</div><div class="mut">Khi luyện tập, bấm <b>📖 Em gặp từ mới</b> rồi chạm vào từ em chưa biết, bấm <b>Lưu vào Sổ từ mới</b>. Từ đã lưu sẽ hiện ở đây để em ôn lại.</div>`;
 else if(due.length)card.innerHTML=`<div class="card-h">🃏 Ôn từ</div><div><b>${due.length} từ</b> đến lượt ôn. Em nhìn từ và câu ví dụ, tự nhớ nghĩa, rồi lật thẻ xem em nhớ đúng không.</div><button class="gold big" id="wrvGo" style="margin-top:10px">Ôn ${Math.min(due.length,15)} từ ngay</button>`;
 else{const nx=Math.min(...S.words.map(wDue));card.innerHTML=`<div class="card-h">🃏 Ôn từ</div><div class="mut">Em đã ôn hết các từ đến hạn. Lượt ôn tới: <b>${esc(wNext({rv:{due:nx}}).replace(/^Ôn lại: /,"").replace(/^Ôn lại sau /,"sau "))}</b>.</div>`;}
 const top=app.querySelector(".top");if(top&&intro)intro.after(card);else if(top)top.after(card);else app.prepend(card);
 const go=document.getElementById("wrvGo");if(go)go.onclick=()=>wordReview();
 const grid=app.querySelector(".wordgrid");
 if(grid){
  grid.innerHTML=S.words.map((w,i)=>({w,i})).reverse().map(({w})=>{const ex=wExample(w);const box=w.rv?w.rv.box:0;
   return`<div class="wcard"><b>${esc(w.w)}</b>${w.pos&&DPOS[w.pos]?`<i class="wpos">${esc(DPOS[w.pos])}</i>`:""}<span>${esc(w.m)}</span>${ex?`<div class="wex">${wHi(ex,w.w)}</div>`:""}<div class="wst ${wDue(w)<=now()?"due":""}">${box>=3?"⭐ ":""}${esc(wNext(w))}</div></div>`;}).join("");
 }else{
  const empty=[...app.querySelectorAll(".card .mut")].find(x=>/Chưa có từ nào/.test(x.textContent));
  if(empty)empty.textContent="Chưa có từ nào. Khi luyện tập, bấm 📖 Em gặp từ mới rồi chạm vào từ em chưa biết để xem nghĩa và lưu vào đây.";
 }
}
function wordReview(limit,ret){
 const due=wDueList().slice(0,limit||15);
 if(!due.length)return ret==="prac"?nextPrac():wordsPage();
 DX.rev={q:due.map(x=>x.i),seen:{},yes:0,no:0,done:0,flipped:false,total:due.length,ret:ret||null};
 emit("word_review_start",{n:due.length});
 wrvShow();
}
function wrvShow(){
 const R=DX.rev;if(!R)return;
 if(!R.q.length)return wrvEnd();
 const i=R.q[0],w=S.words[i];R.flipped=false;
 const ex=wExample(w);
 render(`<div class="top"><h1>🃏 Ôn từ</h1>${R.ret==="prac"?`<button class="link" onclick="DX.rev=null;nextPrac()">Làm tiếp bài luyện</button>`:`<button class="link" onclick="DX.rev=null;wordsPage()">Về Sổ từ mới</button>`}</div>
 <div class="bar wrv-bar"><i style="width:${Math.round(100*R.done/Math.max(1,R.done+R.q.length))}%"></i></div>
 <div class="mut small">Còn ${R.q.length} thẻ · đã nhớ ${R.yes}</div>
 <div class="card wrv" id="wrv">
  <div class="wrv-w">${esc(w.w)}</div>${w.pos&&DPOS[w.pos]?`<div class="wrv-pos">${esc(DPOS[w.pos])}</div>`:""}
  ${ex?`<div class="wrv-ex">${wHi(ex,w.w)}</div>`:""}
  <div id="wrvBack" class="wrv-back" hidden><div class="wrv-m">${esc(w.m)}</div><div class="mut small">Nghĩa trong câu em đã gặp</div></div>
  <div id="wrvAct"><div class="mut small" style="margin:12px 0 4px">Em tự nhớ nghĩa trong đầu, rồi lật thẻ.</div><button class="pri big" id="wrvFlip">Lật thẻ xem nghĩa</button></div>
 </div>`);
 document.getElementById("wrvFlip").onclick=wrvFlip;
}
function wrvFlip(){
 const R=DX.rev;if(!R||R.flipped)return;R.flipped=true;
 document.getElementById("wrvBack").hidden=false;
 document.getElementById("wrvAct").innerHTML=`<div class="mut small" style="margin:12px 0 4px">Em nhớ đúng nghĩa này không?</div><div class="wrv-btns"><button class="big wrv-no" id="wrvNo"><span class="k">1</span> Chưa nhớ</button><button class="big wrv-yes" id="wrvYes"><span class="k">2</span> Nhớ rồi</button></div>`;
 document.getElementById("wrvNo").onclick=()=>wrvAnswer(false);
 document.getElementById("wrvYes").onclick=()=>wrvAnswer(true);
}
function wrvAnswer(ok){
 const R=DX.rev;if(!R||!R.flipped)return;
 const i=R.q.shift(),w=S.words[i];const t=now();
 const rv=w.rv||(w.rv={box:0,due:t,n:0,ok:0});
 rv.n=(rv.n||0)+1;rv.last=t;
 if(ok){rv.ok=(rv.ok||0)+1;rv.box=Math.min(DINT.length-1,(rv.box||0)+1);rv.due=t+DINT[rv.box];R.yes++;R.done++;}
 else{
  rv.box=0;rv.due=t+DINT[0];R.no++;
  // "Chưa nhớ": quay lại sau 3 thẻ trong lượt này (tối đa 3 lần mỗi lượt), rồi 10 phút sau
  R.seen[i]=(R.seen[i]||0)+1;
  if(R.seen[i]<3)R.q.splice(Math.min(3,R.q.length),0,i);else R.done++;
 }
 save();
 emit("word_review",{word:w.w,ok,box:rv.box,item:w.item||null});
 wrvShow();
}
function wrvEnd(){
 const R=DX.rev;DX.rev=null;
 const left=(S.words||[]).filter(w=>wDue(w)>now());
 const nx=left.length?Math.min(...left.map(wDue)):null;
 emit("word_review_end",{n:R.total,yes:R.yes,no:R.no});
 render(`<div class="onb done"><div class="emo">🃏</div><h1>Xong lượt ôn từ!</h1><p>Em ôn <b>${R.total}</b> từ, bấm "Nhớ rồi" <b>${R.yes}</b> lần${R.no?`, "Chưa nhớ" ${R.no} lần`:""}.</p>
 <p class="mut">${nx?"Từ em nhớ sẽ quay lại sau 1, 3, 7… ngày; từ chưa nhớ quay lại sớm hơn. "+esc(wNext({rv:{due:nx}}))+".":"Từ em nhớ sẽ quay lại sau 1, 3, 7… ngày để em nhớ lâu."}</p>
 ${R.ret==="prac"?`<button class="pri big" onclick="nextPrac()">Làm tiếp bài luyện →</button>`:`<button class="pri big" onclick="wordsPage()">Về Sổ từ mới</button><button class="link" onclick="home()">Về trang chủ</button>`}</div>`);
}

/* ---- Ôn nhanh từ mới giữa giờ luyện (10/12, chị: "bao nhiêu từ mới hoặc cách bao nhiêu thời gian thì pop up luyện từ mới") ----
   Chỉ giữa hai câu luyện kiến thức / dạng đề lẻ (không chen vào giữa bộ đề). Mời ôn nhanh WQ.n từ khi:
   có ≥ WQ.due từ đến lượt ôn, hoặc có từ đến lượt và đã WQ.gap từ lần ôn nhanh trước (hoặc từ lúc mở web).
   "Để sau" hoãn WQ.snooze. Không cộng/trừ sao. */
const WQ={due:5,gap:20*60*1000,snooze:15*60*1000,n:5,t0:Date.now()};
function wqDue(){
 if(!S||SETST||DX.rev||!(S.words||[]).length)return 0;
 if(S.wqSnooze&&now()<S.wqSnooze)return 0;
 const d=wDueList().length;if(!d)return 0;
 return(d>=WQ.due||now()-Math.max(S.wqLast||0,WQ.t0)>=WQ.gap)?d:0;
}
hook("nextPrac",function(o,a){
 const d=wqDue();if(!d)return o.apply(this,a);
 const go=()=>o.apply(this,a),k=Math.min(d,WQ.n);
 emit("word_quiz_prompt",{due:d});
 render(`<div class="onb"><div class="emo">🃏</div><h1>Ôn nhanh ${k} từ mới</h1><p>Em có <b>${d}</b> từ trong Sổ từ mới đến lượt ôn. Ôn ngay khoảng một phút cho nhớ lâu, rồi làm tiếp bài.</p>
 <button class="pri big" id="wqGo">Ôn ngay</button><button class="link" id="wqLater">Để sau 15 phút</button></div>`);
 document.getElementById("wqGo").onclick=()=>{S.wqLast=now();save();wordReview(WQ.n,"prac");};
 document.getElementById("wqLater").onclick=()=>{S.wqSnooze=now()+WQ.snooze;save();emit("word_quiz_later",{due:d});go();};
});

/* ---- CSS (một lần) ---- */
function dictStyle(){
 if(document.getElementById("dictCss"))return;
 const s=document.createElement("style");s.id="dictCss";
 s.textContent=`.dictbar{display:flex;align-items:center;gap:8px;margin-left:auto;flex-wrap:wrap}
.chips .dictbar{margin-left:auto}
.dict-tg{padding:4px 12px;font-size:13px;border-radius:999px;border-width:1.5px;box-shadow:0 2px 0 var(--line);font-weight:600;color:var(--mut)}
.dict-tg[aria-pressed=true]{background:var(--acc-soft);border-color:#C9CCFF;color:var(--acc-d);box-shadow:0 2px 0 #C9CCFF}
.dict-tg .i{font-size:12px}
.dict-tip{font-size:12px;color:var(--mut)}
.dict-off{font-size:12px;color:var(--mut)}
body.dict-on #ic .dw{cursor:pointer;text-decoration:underline dotted #C3C9EA;text-decoration-thickness:1.5px;text-underline-offset:4px;border-radius:4px;transition:background .12s}
body.dict-on #ic .dw:hover{background:var(--acc-soft);text-decoration-color:var(--acc)}
body.dict-on #ic .dw.on{background:var(--star-soft);text-decoration-color:#E09B00;box-shadow:0 0 0 2px var(--star-soft)}
#dpop.side{position:fixed;right:16px;top:96px;width:320px;max-height:calc(100vh - 120px);overflow:auto;z-index:60}
@media (min-width:980px){body.dp-open #app{margin-right:352px!important;max-width:calc(100vw - 384px)!important}}
@media (max-width:979px){#dpop.side{left:8px;right:8px;top:auto;bottom:8px;width:auto;max-height:45vh}body.dp-open #app{padding-bottom:46vh}}
#dpop .dp-top{font-size:12px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:var(--mut);margin-bottom:6px}
#dpop .dp-ex{font-size:13px;color:var(--mut);margin-top:10px;font-style:italic}
#dpop .dp-foot{font-size:12px;color:var(--mut);margin-top:10px;border-top:1px dashed var(--line2);padding-top:8px}
.dict-tg.on{background:var(--acc-soft)}
#dpop{position:absolute;z-index:35;background:#fff;border:1.5px solid var(--line2);border-radius:16px;padding:12px 14px 12px;box-shadow:0 10px 30px #1B214733;font-size:15px;animation:fade .15s ease-out}
#dpop .dp-x{position:absolute;top:4px;right:6px;border:0;box-shadow:none;background:none;font-size:22px;line-height:1;padding:4px 8px;color:var(--mut)}
#dpop .dp-e+.dp-e{border-top:1px dashed var(--line2);margin-top:10px;padding-top:10px}
#dpop .dp-h{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 8px;padding-right:22px}
#dpop .dp-h b{font-size:19px;color:var(--acc-d)}
#dpop .dp-pos{font-size:12px;background:var(--mist);border:1px solid var(--line);border-radius:999px;padding:1px 8px;color:var(--mut)}
#dpop .dp-lem{font-size:12px;color:var(--mut)}
#dpop .dp-m{font-size:17px;font-weight:700;margin-top:4px;line-height:1.4}
#dpop .dp-note{font-size:12px;color:var(--mut);margin-top:2px}
#dpop .dp-miss{color:var(--mut);margin-top:6px}
#dpop .dp-save{display:block;width:100%;margin-top:10px;padding:8px 12px;font-size:14px;border-radius:12px;background:var(--leaf-soft);border-color:#9FDDC2;color:var(--leaf-d);box-shadow:0 2px 0 #9FDDC2}
#dpop .dp-save.done{background:#fff;color:var(--leaf-d);opacity:1;box-shadow:none;border-style:dashed}
.wcard .wpos{display:block;font-style:normal;font-size:12px;color:var(--mut);margin:-2px 0 2px}
.wcard span{display:block;color:var(--ink);font-weight:600}
.wcard .wex{font-size:13px;color:var(--mut);margin-top:6px;line-height:1.45}
.wcard .wex mark,.wrv-ex mark{background:var(--star-soft);color:inherit;border-radius:4px;padding:0 2px;font-weight:700}
.wcard .wst{font-size:12px;color:var(--mut);margin-top:6px}
.wcard .wst.due{color:var(--amber);font-weight:700}
.wrv{text-align:center;padding:26px 18px}
.wrv-w{font-size:34px;font-weight:800;color:var(--acc-d);letter-spacing:-.01em}
.wrv-pos{font-size:13px;color:var(--mut)}
.wrv-ex{font-size:17px;margin:14px auto 0;max-width:520px;line-height:1.55;background:#F8F9FF;border:1px solid var(--line);border-radius:14px;padding:12px 14px}
.wrv-back{margin-top:16px;animation:fade .2s ease-out}
.wrv-m{font-size:24px;font-weight:800;color:var(--leaf-d)}
.wrv-btns{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.wrv-btns .k{display:inline-block;font-size:12px;border:1.5px solid currentColor;border-radius:6px;padding:0 5px;margin-right:4px;opacity:.6}
.wrv-no{background:var(--coral-soft);border-color:#F5B5AC;color:var(--coral-d);box-shadow:0 3px 0 #F5B5AC}
.wrv-yes{background:var(--leaf-soft);border-color:#9FDDC2;color:var(--leaf-d);box-shadow:0 3px 0 #9FDDC2}
.wrv-bar{margin-top:6px}
.shelf .wdue{display:block;font-size:12px;color:var(--amber);font-weight:700}`;
 document.head.appendChild(s);
}

/* ---- móc vào luồng có sẵn ---- */
hook("nextPrac",function(o,a){const r=o.apply(this,a);try{dictDecorate();}catch(e){console.warn("dict",e);}return r;});
hook("render",function(o,a){dictClose();document.body.classList.remove("dict-on");return o.apply(this,a);});
hook("wordsPage",function(o,a){DX.rev=null;const r=o.apply(this,a);try{dictWordsExtra();}catch(e){console.warn("dict",e);}return r;});
hook("home",function(o,a){
 const r=o.apply(this,a);
 try{const b=document.querySelector('#app .shelf button[onclick="wordsPage()"]');const n=S?wDueList().length:0;if(b&&n){dictStyle();b.insertAdjacentHTML("beforeend",`<span class="wdue">${n} từ cần ôn</span>`);}}catch(e){}
 return r;
});
