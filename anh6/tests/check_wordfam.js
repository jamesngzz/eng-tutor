// Tự kiểm anh6/src/wordfam.js: node anh6/tests/check_wordfam.js
const fs=require("fs"),path=require("path");
const SRC=path.join(__dirname,"..","src");
const code=fs.readFileSync(path.join(SRC,"wordfam.js"),"utf8");
const ITEMS=[];const _c={};
function _id(s){_c[s]=(_c[s]||0)+1;return s+"-"+String(_c[s]).padStart(2,"0");}
function P(kp,q,ans,ex,pats){ITEMS.push({id:_id(kp),s:kp,t:"txt",q,ans,ex,pats:pats||[],kind:"kp"});}
const BYID={};const R=new Function("ITEMS","_id","P","BYID",code+";return {AFFIX,WFAM,WFX_CAUSES,WFX_KP};");
const {AFFIX,WFAM,WFX_CAUSES}=R(ITEMS,_id,P,BYID);
const errs=[];const E=m=>errs.push(m);

// từ → {fam, form}
const idx={};
function infl(w){const o=[w];
  if(/[^aeiou]y$/.test(w))o.push(w.slice(0,-1)+"ies");else if(/(s|x|sh|ch)$/.test(w))o.push(w+"es");else o.push(w+"s");
  return o;}
const POS=new Set(["n","v","adj","adv"]);
for(const [k,f] of Object.entries(WFAM)){
  if(k!==k.toLowerCase())E("khoá không viết thường: "+k);
  if(!f.forms.some(x=>x.w===k))E("họ "+k+": không có dạng gốc trùng khoá");
  for(const x of f.forms){
    if(!POS.has(x.pos))E(k+"/"+x.w+": pos sai "+x.pos);
    if(!x.vi)E(k+"/"+x.w+": thiếu nghĩa");
    if(x.w===k&&x.aff)E(k+": từ gốc có aff");
    if(x.w!==k&&!x.aff&&!x.irr)E(k+"/"+x.w+": thiếu aff (hoặc irr)");
    if(x.aff&&!AFFIX[x.aff])E(k+"/"+x.w+": aff không có trong AFFIX: "+x.aff);
    const ws=[x.w];if(f.alt&&f.alt[x.w])ws.push(f.alt[x.w]);
    for(const w of ws)for(const v of infl(w)){
      if(idx[v]&&idx[v].fam!==k&&v===w)E("từ "+w+" thuộc 2 họ: "+idx[v].fam+", "+k);
      if(!idx[v]||v===w)idx[v]={fam:k,form:x};
    }
  }
  if(f.alt)for(const a of Object.keys(f.alt))if(!f.forms.some(x=>x.w===a))E(k+": alt cho dạng không có: "+a);
}
const nf=Object.keys(WFAM).length;
if(nf<70||nf>90)E("số họ ngoài 70–90: "+nf);

const causes=new Set(WFX_CAUSES);
const seen=new Set();const byAff={},byFam={};
for(const k of Object.keys(AFFIX))if(!AFFIX[k].extra)byAff[k]=0;
for(const k of Object.keys(WFAM))byFam[k]=0;
for(const it of ITEMS){
  if(it.s!=="WFX")E(it.id+": kp khác WFX");
  const m=it.q.match(/____ \(([a-zA-Z]+)\)/);
  if(!m){E(it.id+": không có ____ (từ)");continue;}
  if((it.q.match(/____/g)||[]).length!==1)E(it.id+": nhiều chỗ trống");
  const nw=it.q.replace(/\([^)]*\)/,"").split(/\s+/).filter(Boolean).length;
  if(nw>15)E(it.id+": câu dài "+nw+" từ");
  const key=it.q.toLowerCase().replace(/\s+/g," ");
  if(seen.has(key))E(it.id+": câu trùng");seen.add(key);
  const cue=idx[m[1].toLowerCase()];
  if(!cue){E(it.id+": từ trong ngoặc không có trong WFAM: "+m[1]);continue;}
  let first=null;
  for(const a of it.ans){
    const h=idx[a.toLowerCase()];
    if(!h){E(it.id+": đáp án không có trong WFAM: "+a);continue;}
    if(h.fam!==cue.fam)E(it.id+": đáp án "+a+" khác họ với "+m[1]);
    if(!first)first=h;
  }
  if(first){byFam[first.fam]++;const af=first.form.aff;if(af&&byAff[af]!==undefined)byAff[af]++;}
  // nếu dạng có aff phụ thuộc (vd historic/historical) thì cộng cho các đáp án khác
  for(const a of it.ans.slice(1)){const h=idx[a.toLowerCase()];if(h&&h.form.aff&&first&&h.form.aff!==first.form.aff&&byAff[h.form.aff]!==undefined)byAff[h.form.aff]++;}
  for(const [w,c] of it.pats){
    if(!causes.has(c))E(it.id+": nhãn lỗi lạ: "+c);
    if(it.ans.some(a=>a.toLowerCase()===w.toLowerCase()))E(it.id+": đáp án sai trùng đáp án đúng: "+w);
  }
  if(!it.ex)E(it.id+": thiếu giải thích");
}
if(ITEMS.length<120||ITEMS.length>150)E("số câu ngoài 120–150: "+ITEMS.length);
for(const [a,n] of Object.entries(byAff))if(n<4)E("phụ tố "+a+" chỉ có "+n+" câu");
for(const [f,n] of Object.entries(byFam))if(n<1)E("họ "+f+" chưa có câu");

// trùng với câu hiện có trong content*.js
const norm=s=>s.toLowerCase().replace(/viết dạng đúng của từ trong ngoặc: /,"").replace(/\([^)]*\)/g,"").replace(/[^a-z_ ]/g,"").replace(/\s+/g," ").trim();
const old=new Set();
for(const f of ["content.js","content2.js"]){
  const t=fs.readFileSync(path.join(SRC,f),"utf8");
  for(const mm of t.matchAll(/[MTP]\("(?:WF|WF4|ADJ)","([^"]+)"/g))old.add(norm(mm[1]));
}
for(const it of ITEMS)if(old.has(norm(it.q)))E(it.id+": trùng câu cũ: "+it.q);

console.log("Họ:",nf,"| Câu:",ITEMS.length);
console.log("Theo phụ tố:",JSON.stringify(byAff));
const famLow=Object.entries(byFam).filter(([,n])=>n>=3).map(([f,n])=>f+":"+n);
console.log("Họ có ≥3 câu:",famLow.join(", "));
if(errs.length){console.log("LỖI ("+errs.length+"):\n"+errs.join("\n"));process.exit(1);}
console.log("SẠCH");
