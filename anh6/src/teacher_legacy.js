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
