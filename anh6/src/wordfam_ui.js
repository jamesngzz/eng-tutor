/* ============ HỌ TỪ: tra, lưu, ôn và luyện theo họ (10/12) ============
   Chị: "vẫn phải học những từ mới để biết một từ muốn thành tính từ thì thêm tiền tố / hậu tố nào và nghĩa là gì".
   Dữ liệu ở wordfam.js (WFAM: họ từ, AFFIX: phụ tố, câu luyện mục WFX). File này nạp sau dictionary.js.
   - Từ điển: từ thuộc một họ → popup hiện cả họ (dạng, loại từ, nghĩa, phụ tố). Không hiện họ nếu có dạng nào
     trong họ là đáp án/lựa chọn của câu đang làm (chống lộ đáp án).
   - Lưu: lưu theo họ (S.words[].fam); Sổ từ mới và Ôn từ hiện cả họ.
   - Sau câu từ loại (WF, WF4, ADJ, WFX): hiện họ từ của đáp án + nút lưu họ.
   - Mục luyện WFX: bật cho mọi em đã làm bài dò; mức xuất phát = mức thấp hơn của WF4 và ADJ (tối thiểu "Ẩu"
     để em nào cũng luyện), chạy bằng thuật toán độ chắc như các mục khác. */
const WF_POS={n:"danh từ",v:"động từ",adj:"tính từ",adv:"trạng từ"};
const WF_SK={WF:1,WF4:1,ADJ:1,WFX:1};
const WFI={};
(function(){
 if(typeof WFAM==="undefined")return;
 const put=(w,k)=>{w=String(w||"").toLowerCase().trim();if(w&&!WFI[w])WFI[w]=k;};
 Object.keys(WFAM).forEach(k=>{const f=WFAM[k];(f.forms||[]).forEach(x=>put(x.w,k));if(f.alt)Object.keys(f.alt).forEach(a=>put(f.alt[a],k));});
})();
function wfKey(w){
 w=dLow(w);if(!w)return null;if(WFI[w])return WFI[w];
 for(const f of dForms(w))if(WFI[f])return WFI[f];
 return null;
}
function wfForm(key,w){
 const f=WFAM[key];if(!f)return null;w=dLow(w);
 return f.forms.find(x=>dLow(x.w)===w||(f.alt&&dLow(f.alt[x.w]||"")===w))||f.forms.find(x=>dForms(w).includes(dLow(x.w)))||null;
}
function wfWords(key){const f=WFAM[key];if(!f)return[];const o=f.forms.map(x=>dLow(x.w));if(f.alt)Object.values(f.alt).forEach(a=>o.push(dLow(a)));return o;}
// chống lộ đáp án: họ có dạng nào là đáp án / lựa chọn của câu đang làm thì không hiện họ
function wfSafe(key){const b=DX&&DX.pol&&DX.pol.block;if(!b||!PR||PR.done)return true;return!wfWords(key).some(w=>b.has(w));}
function wfHTML(key,cur){
 const f=WFAM[key];if(!f)return"";
 const c=cur?wfForm(key,cur):null;
 const aff=c&&c.aff&&AFFIX[c.aff]?`<div class="wf-rule"><b>${esc(c.aff)}</b>: ${esc(AFFIX[c.aff].vi)}</div>`:"";
 return`<div class="wf"><div class="wf-h">Họ từ</div>${f.forms.map(x=>`<div class="wf-r${c===x?" on":""}"><b>${esc(x.w)}</b><i>${esc(WF_POS[x.pos]||x.pos)}</i>${x.aff?`<span class="wf-a">${esc(x.aff)}</span>`:""}<span class="wf-m">${esc(x.vi)}</span></div>`).join("")}${aff}</div>`;
}
function wfSaved(key){return(S.words||[]).some(x=>x.fam===key);}
function wfSaveFam(key,w,ex,src){
 ensure();if(wfSaved(key))return false;
 const x=wfForm(key,w)||WFAM[key].forms[0];
 S.words.push({w:x.w,m:x.vi,pas:null,ts:now(),item:PR&&PR.it?PR.it.id:null,src:src||"fam",pos:x.pos,ex:ex||"",fam:key,rv:{box:0,due:now(),n:0,ok:0}});
 save();if(typeof dock==="function")dock();
 emit("word_saved",{src:src||"fam",word:x.w,fam:key,pos:x.pos,item:PR&&PR.it?PR.it.id:null});
 return true;
}

/* ---- popup từ điển: thêm họ từ ---- */
hook("dictEntryHTML",function(o,a){
 const [label,hit,which]=a;let h=o.apply(this,a);
 if(typeof WFAM==="undefined"||!hit||hit.p==="name")return h;
 const key=wfKey(hit.lem||hit.k||label)||wfKey(label);if(!key||!wfSafe(key))return h;
 h=h.replace(/(<div class="dp-m">[\s\S]*?<\/div>)/,`$1${wfHTML(key,label)}`);
 if(wfSaved(key))h=h.replace(/<button type="button" class="dp-save"[^>]*>[^<]*<\/button>/,`<button type="button" class="dp-save done" disabled>✓ Họ từ này đã có trong Sổ từ mới</button>`);
 else h=h.replace(/＋ Lưu vào Sổ từ mới/,"＋ Lưu cả họ từ vào Sổ từ mới");
 return h;
});
hook("dictSave",function(o,a){
 const P=DX.pop,e=P&&P.entries[a[0]];
 const key=e&&e.hit&&typeof WFAM!=="undefined"?(wfKey(e.hit.lem||e.hit.k||e.label)||wfKey(e.label)):null;
 const n=(S.words||[]).length;const r=o.apply(this,a);
 if(key&&wfSafe(key)&&S.words.length>n){S.words[S.words.length-1].fam=key;save();}
 return r;
});

/* ---- sau câu từ loại: hiện họ từ của đáp án ---- */
function wfAfter(){
 if(typeof WFAM==="undefined"||!PR||!PR.it||!WF_SK[PR.it.s])return;  // gọi sau record(): câu đã xong
 const fb=document.getElementById("fb");if(!fb||fb.querySelector(".wf-after"))return;
 const ans=answerText(PR.it).split(/\s*\/\s*/)[0];const key=wfKey(ans);if(!key)return;
 const ex=String(PR.it.q||"").replace(/\s*\([^)]*\)/,"").replace(/_{2,}/,ans);
 const d=document.createElement("div");d.className="wf-after";
 d.innerHTML=wfHTML(key,ans)+(wfSaved(key)?`<div class="mut small">✓ Họ từ này đã có trong Sổ từ mới</div>`:`<button type="button" class="dp-save" id="wfSaveBtn">＋ Lưu họ từ vào Sổ từ mới</button>`);
 fb.appendChild(d);
 const b=document.getElementById("wfSaveBtn");
 if(b)b.onclick=()=>{wfSaveFam(key,ans,ex,"fam");b.outerHTML=`<div class="mut small">✓ Đã lưu họ từ vào Sổ từ mới</div>`;};
}
// sau câu "Từ mới trong bài đọc": nút lưu từ vào Sổ từ mới (nghĩa theo đúng đoạn đọc)
function vrAfter(){
 if(!PR||!PR.it||PR.it.s!=="VOCR")return;
 const fb=document.getElementById("fb");if(!fb||fb.querySelector(".vr-after"))return;
 const it=PR.it,g=(DICT.passages[it.pas2]||{})[it.w]||DICT.common[it.w];if(!g)return;
 const saved=(S.words||[]).some(x=>dLow(x.w)===it.w);
 const d=document.createElement("div");d.className="vr-after wf";
 d.innerHTML=`<div class="wf-h">Từ mới</div><div class="wf-r on"><b>${esc(it.w)}</b><i>${esc(DPOS[g[1]]||"")}</i><span></span><span class="wf-m">${esc(g[0])}</span></div>`+
  (saved?`<div class="mut small">✓ Từ này đã có trong Sổ từ mới</div>`:`<button type="button" class="dp-save" id="vrSaveBtn">＋ Lưu vào Sổ từ mới</button>`);
 fb.appendChild(d);
 const b=document.getElementById("vrSaveBtn");
 if(b)b.onclick=()=>{ensure();S.words.push({w:it.w,m:g[0],pas:it.pas2,ts:now(),item:it.id,src:"vocr",pos:g[1],ex:"",rv:{box:0,due:now(),n:0,ok:0}});save();if(typeof dock==="function")dock();
  emit("word_saved",{src:"vocr",word:it.w,gloss:g[0],pos:g[1],item:it.id,passage:it.pas2});b.outerHTML=`<div class="mut small">✓ Đã lưu vào Sổ từ mới</div>`;};
}
hook("record",function(o,a){const r=o.apply(this,a);setTimeout(wfAfter,0);setTimeout(vrAfter,0);return r;});

/* ---- gợi ý theo họ từ khi em viết một dạng khác của cùng họ ---- */
hook("hintFor",function(o,a){
 const [it,resp]=a;
 if(typeof WFAM==="undefined"||!WF_SK[it.s]||resp==null)return o.apply(this,a);
 let c=null;try{if(it.t!=="mcq"&&it.t!=="err")c=grade(it,resp).cause;}catch(e){}
 if(c&&CAUSE_HINT[c])return CAUSE_HINT[c];
 const ans=answerText(it).split(/\s*\/\s*/)[0],key=wfKey(ans);
 const fa=key&&wfForm(key,ans),fr=key&&wfForm(key,resp);
 if(fa&&fr&&fa!==fr){
  if(fr.pos!==fa.pos)return`Em viết ${WF_POS[fr.pos]||fr.pos} (${String(resp).trim()}). Nhìn từ đứng trước và sau chỗ trống: chỗ này cần ${WF_POS[fa.pos]||fa.pos}.`;
  return"Đúng loại từ rồi. Em đọc lại nghĩa cả câu: có cần nghĩa trái lại (un- / dis- / in- / im-) hay một dạng khác cùng loại không?";
 }
 return o.apply(this,a);
});

/* ---- mục luyện WFX (Họ từ) và VOCR (Từ mới trong bài đọc) ---- */
const XKP=["WFX","VOCR"].filter(k=>SKILLS[k]&&ITEMS.some(i=>i.s===k));
if(XKP.length){
 DOFF_SK.WFX="từ loại";DOFF_SK.VOCR="nghĩa của từ";
 hook("activeKPs",function(o,a){const r=o.apply(this,a);return r.concat(XKP.filter(k=>!r.includes(k)));});
 hook("kpStatus",function(o,a){
  if(!XKP.includes(a[0]))return o.apply(this,a);
  const own=S&&S.kd&&S.kd.res&&S.kd.res[a[0]];if(own&&own.status)return own.status;  // đặt tay (test, tài khoản thử)
  if(!mainDone())return null;
  if(a[0]==="VOCR")return"CHUA";                  // từ mới: em nào cũng cần học, xuất phát "Chưa chắc"
  const rk={HONG:0,CHUA:1,AU:2,VUNG:3};
  const st=["WF4","ADJ"].map(k=>o.call(this,k)).filter(Boolean).sort((x,y)=>rk[x]-rk[y])[0]||"CHUA";
  return st==="VUNG"?"AU":st;
 });
 Object.assign(CAUSE_HINT,{
  "Dùng danh từ thay cho tính từ":"Chỗ trống đứng trước danh từ, hoặc sau be / look / feel / smell? Chỗ đó cần tính từ (peaceful, famous…).",
  "Dùng tính từ thay cho danh từ":"Sau a / the / my / his… (hoặc làm chủ ngữ) cần danh từ (the pollution, happiness…).",
  "Dùng tính từ thay cho trạng từ":"Chỗ trống nói về cách làm của một động từ thường (drive, speak, work…)? Cần trạng từ: tính từ + -ly.",
  "Dùng trạng từ thay cho tính từ":"Sau be / look / smell / taste, hoặc đứng trước danh từ, thì dùng tính từ, không dùng -ly.",
  "Dùng động từ thay cho danh từ":"Sau the / a / my… cần danh từ. Động từ thành danh từ bằng -tion, -ment, -er…",
  "Dùng danh từ thay cho động từ":"Sau chủ ngữ, hoặc sau will / can / must / should, cần động từ.",
  "Không nhận ra ý trái nghĩa (cần tiền tố phủ định)":"Đọc nghĩa cả câu: có ý \"không\" (không thuận tiện, không thân thiện…)? Thêm un- / dis- / in- / im-.",
  "Sai tiền tố phủ định":"Mỗi từ đi với một tiền tố riêng: unfriendly, dislike, inconvenient, impossible. Em xem lại họ từ.",
  "Sai chính tả khi thêm hậu tố":"Kiểm tra chính tả: y → i (happy → happiness, easy → easily), bỏ e (create → creative), careful → carefully (giữ cả hai chữ l).",
  "Nhầm -ed và -ing":"-ing: cái gây ra cảm giác (a boring film). -ed: người cảm thấy (I am bored).",
  "Thiếu -s số nhiều":"Danh từ đếm được số nhiều cần -s: many tourists, some facilities."
 });
 LESSONS.WFX={rule:[
  "<b>Chỗ trống cần loại từ gì?</b> Trước danh từ → tính từ (a <b>peaceful</b> village). Sau a / the / my / his → danh từ (the <b>pollution</b>). Sau động từ thường → trạng từ (drive <b>carefully</b>). Sau be, look, feel, smell, taste → tính từ (It looks <b>beautiful</b>).",
  "<b>Hậu tố làm ra tính từ:</b> -ful (có nhiều: peaceful), -less (không có: careless), -ous (famous), -al (natural), -able (comfortable), -ive (creative), -y (noisy), -ed / -ing (bored / boring).",
  "<b>Hậu tố làm ra danh từ:</b> -tion / -sion (pollution), -ment (entertainment), -ness (happiness), -er / -or (người làm: visitor). <b>Trạng từ:</b> tính từ + -ly (happily). <b>Động từ:</b> -en (widen).",
  "<b>Tiền tố phủ định</b> (nghĩa trái lại): un- (unfriendly), dis- (dislike), in- (inconvenient), im- (impossible)."],
  steps:["Nhìn từ đứng ngay trước và sau chỗ trống: cần danh, động, tính hay trạng từ?","Đọc nghĩa cả câu: có ý \"không\" thì thêm tiền tố phủ định.","Viết dạng đúng, kiểm tra chính tả khi thêm hậu tố (happy → happiness, easy → easily)."],
  pairs:[["a peaceful village","a peace village","trước danh từ cần tính từ"],["She sings beautifully.","She sings beautiful.","sau động từ thường cần trạng từ"],["The film is boring.","The film is bored.","-ing: cái gây ra cảm giác"],["It is inconvenient.","It is unconvenient.","convenient đi với in-"]],
  trap:"Bẫy: điền đúng loại từ nhưng quên ý phủ định của câu. Luôn đọc nghĩa cả câu trước."};
 LESSONS.VOCR={rule:[
  "Gặp từ mới, <b>đừng đoán bừa</b>: đọc cả câu, và câu trước, câu sau.",
  "Hỏi: câu nói về chủ đề gì? Từ này là người, vật, hành động hay tính chất? Nghĩa tốt hay xấu?",
  "Từ nào em đã tra và lưu trong Sổ từ mới, nhớ ôn ở mục <b>Ôn từ</b>."],
  steps:["Đọc câu, gạch dưới từ cần đoán.","Xem từ đứng trước và sau để biết loại từ.","Loại các nghĩa không hợp chủ đề, rồi mới chọn."],
  pairs:[["The lake is calm. → calm: yên ả","calm: ồn ào","câu tả cảnh yên bình, nên không thể là ồn ào"]],
  trap:"Bẫy: chọn nghĩa của một từ trông giống. Luôn đặt nghĩa em chọn vào câu đọc lại xem có hợp không."};
}
// chip "Câu khó" (câu có it.hard): chị xem được khi thử, em biết câu này khó hơn bình thường
hook("nextPrac",function(o,a){const r=o.apply(this,a);try{if(PR&&PR.it&&PR.it.hard){const c=document.querySelector("#ic .chips");if(c&&!c.querySelector(".hardchip"))c.insertAdjacentHTML("beforeend",`<span class="chip hardchip" title="Từ khó, ít gặp">⭐ Câu khó</span>`);}}catch(e){}return r;});

/* ---- Sổ từ mới / Ôn từ: hiện cả họ ---- */
hook("dictWordsExtra",function(o,a){
 const r=o.apply(this,a);
 if(typeof WFAM==="undefined")return r;
 const grid=document.querySelector("#app .wordgrid");if(!grid)return r;
 const ws=S.words.slice().reverse();
 grid.querySelectorAll(".wcard").forEach((c,i)=>{const w=ws[i];if(w&&w.fam&&WFAM[w.fam]){const f=WFAM[w.fam];
  c.insertAdjacentHTML("beforeend",`<div class="wf-mini">Họ từ: ${f.forms.map(x=>`<b>${esc(x.w)}</b> <i>(${esc(x.pos)})</i>`).join(" · ")}</div>`);}});
 return r;
});
hook("wrvShow",function(o,a){
 const r=o.apply(this,a);
 const R=DX.rev;if(!R||!R.q.length||typeof WFAM==="undefined")return r;
 const w=S.words[R.q[0]];if(!w||!w.fam||!WFAM[w.fam])return r;
 const n=WFAM[w.fam].forms.length-1;
 const act=document.getElementById("wrvAct"),back=document.getElementById("wrvBack");
 if(act){const m=act.querySelector(".mut");if(m)m.textContent=`Em tự nhớ nghĩa, và ${n} dạng khác trong họ từ này (loại từ, phụ tố), rồi lật thẻ.`;}
 if(back)back.insertAdjacentHTML("beforeend",wfHTML(w.fam,w.w));
 return r;
});

/* ---- CSS ---- */
(function(){
 const s=document.createElement("style");
 s.textContent=`.wf{margin:10px 0 4px;border-top:1px dashed var(--line,#ddd);padding-top:8px;text-align:left}
.wf-h{font-size:12px;font-weight:700;color:var(--mut,#777);text-transform:uppercase;letter-spacing:.04em;margin-bottom:4px}
.wf-r{display:grid;grid-template-columns:auto auto auto 1fr;gap:6px;align-items:baseline;padding:3px 6px;border-radius:8px;font-size:14px}
.wf-r.on{background:rgba(139,124,246,.14)}
.wf-r i{font-size:12px;color:var(--mut,#777)}
.wf-a{font-size:12px;font-weight:700;color:#6d5ce8;background:rgba(139,124,246,.12);border-radius:6px;padding:0 5px}
.wf-m{font-size:13px}
.wf-rule{font-size:13px;margin-top:6px}
.wf-after{margin-top:12px}
.wf-mini{font-size:12px;margin-top:6px;color:var(--mut,#666)}`;
 document.head.appendChild(s);
})();
