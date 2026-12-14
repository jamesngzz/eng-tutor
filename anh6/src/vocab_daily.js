/* ============ TỪ VỰNG MỖI NGÀY (10/12 tối) ============
   Chị: ôn từ mới là một LOẠI BÀI TẬP riêng, đứng song song với bài dò, luyện kiến thức, luyện dạng đề — không phải bài học;
   ôn bằng câu trắc nghiệm có đúng sai (không phải thẻ lật tự chấm "Nhớ rồi"), có sao; không chen vào giữa bài ngữ pháp.
   Bản 4 (14/12): bộ sinh câu ở đây dùng cho ô ③ Từ vựng của nhiệm vụ (mission.js p3Build: 5 câu) và nút "Luyện thêm từ vựng"
   (bộ VD.n câu, không có sao). Một bộ xếp theo nhóm: 1) từ đã lưu đến lượt ôn (1, 3, 7, 14, 30 ngày; sai thì mai hỏi lại);
   2) họ từ (WFX, tự gõ), ưu tiên họ của từ em đã lưu / gặp trong bài đọc; 3) từ mới trong bài đọc (VOCR). Câu khó tối đa 1 câu mỗi nhóm.
   Chạy như một bộ (SETST, sk TUVUNG); câu gửi lên mode 'vocab'. Không phải mục kiến thức: không tính vào luật đếm. */
SKILLS.TUVUNG={n:"Từ vựng",p:6,w:1,hint:"Ôn từ em đã lưu, họ từ và từ mới trong bài đọc."};
SKILLS.WQ={n:"Ôn từ đã lưu",p:6,w:1,hint:"Nhớ lại nghĩa của từ em đã lưu trong Sổ từ mới."};
DOFF_SK.WQ="nghĩa của từ";
["WQ","WFX","VOCR","TUVUNG"].forEach(k=>{if(SKILLS[k])SKILLS[k].p=1;});   // nhãn phần: "Từ vựng – Ngữ pháp" (không phải "Kiến thức ngữ pháp")
const VD={n:10,saved:4,fam:3,read:3};

function vdRand(s){let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);
 return()=>{h=Math.imul(h^(h>>>15),2246822507);h=Math.imul(h^(h>>>13),3266489909);return((h^=h>>>16)>>>0)/4294967296;};}
function vdShuffle(arr,seed){const r=vdRand(seed),a=arr.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
let VD_GLOSS=null;
function vdGloss(){
 if(VD_GLOSS)return VD_GLOSS;const m=new Map();
 const add=(k,g)=>{if(g&&g[0]&&g[1]!=="name"&&!m.has(g[0]))m.set(g[0],{w:k,m:g[0],p:g[1]});};
 Object.entries(DICT.common).forEach(([k,g])=>add(k,g));Object.values(DICT.passages).forEach(P=>Object.entries(P).forEach(([k,g])=>add(k,g)));
 return VD_GLOSS=[...m.values()];
}
// câu ôn cho một từ đã lưu: lần chẵn hỏi nghĩa; từ lưu theo họ, lần lẻ hỏi một dạng khác trong họ
function wqItem(w,i){
 const n=(w.rv&&w.rv.n)||0,id="WQ-"+dLow(w.w).replace(/[^a-z0-9]+/g,"_")+"-"+n;
 const f=w.fam&&typeof WFAM!=="undefined"&&WFAM[w.fam];let it=null;
 if(f&&f.forms.length>=2&&n%2===1){
  const cur=wfForm(w.fam,w.w)||f.forms[0],others=f.forms.filter(x=>x!==cur&&x.pos!==cur.pos),tgt=others.length?others[n%others.length]:f.forms.find(x=>x!==cur);
  const opts=new Set(vdShuffle(f.forms.filter(x=>x!==tgt).map(x=>x.w),id).slice(0,3));
  const pad=vdShuffle(Object.values(WFAM).flatMap(g=>g.forms).filter(x=>x.pos===tgt.pos&&x.w!==tgt.w),id+"p");
  while(opts.size<3&&pad.length)opts.add(pad.shift().w);
  it={q:`Họ từ của "${cur.w}" (${WF_POS[cur.pos]}): ${WF_POS[tgt.pos]} là từ nào?`,ans:tgt.w,opts:vdShuffle([...opts,tgt.w],id+"o"),ex:`${tgt.w} (${WF_POS[tgt.pos]}) = ${tgt.vi}.`};
 }else{
  const ex=wExample(w),pool=vdGloss().filter(g=>(!w.pos||g.p===w.pos)&&g.m!==w.m&&dLow(g.w)!==dLow(w.w));
  const ds=vdShuffle(pool,id).slice(0,3).map(g=>g.m);
  it={q:ex?`Trong câu "${ex}", từ "${w.w}" nghĩa là gì?`:`"${w.w}" nghĩa là gì?`,ans:w.m,opts:vdShuffle(ds.concat([w.m]),id+"o"),ex:`${w.w} = ${w.m}.`};
 }
 return Object.assign(it,{id,s:"WQ",t:"mcq",wq:i,fam:w.fam||null,noshuf:true});
}
function vdReadFams(){
 const rp=readPas(),k=new Set();
 rp.forEach(p=>{if(PASSAGES[p])dWords(PASSAGES[p]).forEach(w=>{const f=wfKey(w);if(f)k.add(f);});});
 (S.words||[]).forEach(w=>{if(w.fam)k.add(w.fam);});
 return k;
}
function vdTake(list,n,pref){
 const out=[];let hard=0;
 const sorted=list.slice().sort((a,b)=>(pref(b)-pref(a))||((a.hard?1:0)-(b.hard?1:0)));
 for(const it of sorted){if(out.length>=n)break;if(it.hard){if(hard>=1)continue;hard++;}out.push(it);}
 return out;
}
function vdBuild(){
 ensure();
 const saved=wDueList().slice(0,VD.saved).map(x=>wqItem(x.w,x.i));
 const flat=sk=>{const t=pickTiers(sk,"set");return[].concat(...t);};
 const fams=vdReadFams(),rp=readPas();
 const wfx=flat("WFX"),vocr=flat("VOCR");
 let fam=vdTake(wfx,VD.fam,it=>fams.has(wfKey(String(it.ans[0])))?1:0);
 let rd=vdTake(vocr,VD.read,it=>rp.has(it.pas2)?1:0);
 // chưa đủ câu: thêm từ các nhóm còn lại
 let need=VD.n-saved.length-fam.length-rd.length;
 if(need>0){const more=vdTake(wfx.filter(i=>!fam.includes(i)),Math.ceil(need/2),it=>fams.has(wfKey(String(it.ans[0])))?1:0);fam=fam.concat(more);need-=more.length;}
 if(need>0)rd=rd.concat(vdTake(vocr.filter(i=>!rd.includes(i)),need,it=>rp.has(it.pas2)?1:0));
 const q=saved.concat(fam,rd).slice(0,VD.n);
 q.forEach(it=>{if(!BYID[it.id])BYID[it.id]=it;});
 return q;
}
function vdToday(){const d=new Date().toDateString();return(S&&S.sets||[]).filter(x=>x.sk==="TUVUNG"&&new Date(x.ts).toDateString()===d).length;}
function startVocab(){
 if(!S)return;
 const q=vdBuild();
 if(q.length<5){render(`<div class="onb done"><div class="emo">📚</div><h1>Chưa đủ câu từ vựng mới</h1><p class="mut">Em đã làm hết câu từ vựng mới trong mấy ngày qua. Em làm thêm bài đọc hiểu và lưu từ mới, mai quay lại nhé.</p><button class="pri big" onclick="home()">Về trang chủ</button></div>`);return;}
 pracScope="exam";sessionCount=0;force=null;
 SETST={sk:"TUVUNG",n:q.length,done:0,first:0,t0:now(),queue:q};
 if(typeof emit==="function"&&typeof SYNC!=="undefined"&&SYNC.on)emit("set_start",{set_cid:String(SETST.t0),skill:"TUVUNG",n:SETST.n,recommended:typeof v3IsRec==="function"&&v3IsRec("TUVUNG")});
 nextPrac();
}
hook("startSet",function(o,a){if(a[0]==="TUVUNG")return startVocab();return o.apply(this,a);});
hook("pickItem",function(o,a){if(a[0]==="TUVUNG"&&SETST&&SETST.sk==="TUVUNG")return SETST.queue[SETST.done]||null;return o.apply(this,a);});
hook("record",function(o,a){
 const tv=SETST&&SETST.sk==="TUVUNG",it=PR&&PR.it,ok1=!!a[0];
 const r=o.apply(this,a);
 if(tv&&it){
  SETST.done++;if(ok1)SETST.first++;
  if(it.wq!=null){const w=S.words[it.wq];if(w){const t=now(),rv=w.rv||(w.rv={box:0,due:t,n:0,ok:0});
   rv.n=(rv.n||0)+1;rv.last=t;
   if(ok1&&!S.attempts[S.attempts.length-1].rush){rv.ok=(rv.ok||0)+1;rv.box=Math.min(DINT.length-1,(rv.box||0)+1);rv.due=t+Math.max(DAY,DINT[rv.box]);}
   else{rv.box=0;rv.due=t+DAY;}   // sai hoặc vội: mai hỏi lại
   save();if(typeof emit==="function"&&typeof SYNC!=="undefined"&&SYNC.on)emit("word_review",{word:w.w,ok:ok1,box:rv.box,item:it.id,quiz:true});}}
  if(it.s==="WQ"&&it.fam)setTimeout(()=>{const fb=document.getElementById("fb");if(fb&&!fb.querySelector(".wf"))fb.insertAdjacentHTML("beforeend",wfHTML(it.fam,it.ans));},0);
 }
 return r;
});

/* bản 4 §5: thẻ "Từ vựng mỗi ngày" đứng riêng ở trang chủ đã bỏ (thành ô ③ của nhiệm vụ). Còn nút "Luyện thêm từ vựng"
   (v4.js, không có sao); bộ luyện thêm không xin sao bộ đề (mission.js hook finishSet). */
// Sổ từ mới: nút ôn → bộ "Luyện thêm từ vựng" (không có sao; không còn thẻ lật tự chấm)
hook("dictWordsExtra",function(o,a){
 const r=o.apply(this,a);const go=document.getElementById("wrvGo");
 if(go){go.textContent="Luyện thêm từ vựng (không có sao)";go.onclick=()=>startVocab();
  const t=go.parentNode.querySelector("div:not(.card-h)");if(t)t.innerHTML=`<b>${wDueList().length} từ</b> đến lượt ôn. Mỗi ngày ô ③ Từ vựng của nhiệm vụ hỏi lại vài từ; muốn ôn thêm thì bấm nút dưới.`;}
 return r;
});
