/* ============ NGHE (14/12): trình phát âm thanh cho câu dạng LISTEN ============
   Chị duyệt làm trình phát. File âm thanh: anh6/web/audio/<it.audio> (mono 48 kbps), Vercel phục vụ tĩnh cùng thư mục index.html.
   Câu LISTEN: như câu đề khác + `audio:"lgh01-1.mp3"`, tuỳ chọn `clip:[giâyĐầu, giâyCuối]` (chỉ phát đoạn đó của file).
   Đoạn văn (`pas`) của câu nghe là lệnh + bảng của đề, KHÔNG BAO GIỜ là lời bài nghe. Từ điển tắt trên câu nghe (dictionary.js).

   API dùng lại (đề thi thử gọi được, không phụ thuộc màn luyện):
     audioPlayer(el, item, {maxPlays, key, ctx}) → {stop(), plays(), audio, el}
       el       : phần tử chứa; nội dung bị thay bằng trình phát (nút ▶/⏸, thanh tiến độ, giờ, "Nghe lại").
       item     : câu có `audio` (+ `clip`). Nhiều câu cùng một bài nghe: gọi MỘT lần với câu đầu của bài.
       maxPlays : số lượt nghe (mỗi lượt = phát từ đầu đoạn: bấm ▶ lần đầu hoặc "Nghe lại"; tạm dừng rồi nghe tiếp không tính lượt).
                  Bỏ trống / 0 = không giới hạn (luyện tập, bộ đề). Hết lượt → nút mờ, dòng "Em đã nghe đủ N lần."
       key      : khoá đếm lượt, mặc định `audio#clip`. Đề thi thử nên truyền khoá riêng (ví dụ "mock:<mã đề>:<bài>")
                  để dựng lại màn vẫn giữ số lượt đã nghe (LP.plays sống tới khi tải lại trang).
       ctx      : ghi vào event (mặc định "prac"/"set" theo màn luyện; đề thi thử truyền "mock").
     audioStop(): dừng mọi trình phát. Tự gọi mỗi lần render() (rời câu = tắt tiếng).
   Event `audio_play` {item, audio, n (lượt thứ mấy theo key), replay, ctx, max}. Một lúc chỉ một âm thanh phát.
   iPhone Safari: chỉ phát sau cú chạm (play() gọi ngay trong onclick), preload="metadata".
   Không tải được (mất mạng, file:// thiếu file): hiện "Chưa tải được âm thanh. Em kiểm tra mạng rồi bấm lại." — bấm ▶ là tải lại. */
const LP={all:[],plays:{},log:[],dir:"audio/",msgErr:"Chưa tải được âm thanh. Em kiểm tra mạng rồi bấm lại."};
function lpFmt(s){s=Math.max(0,Math.floor(+s||0));return Math.floor(s/60)+":"+String(s%60).padStart(2,"0");}
function audioStop(){LP.all.slice().forEach(p=>{try{p.stop();}catch(e){}});LP.all=[];}
function audioPlayer(el,it,opt){
 opt=opt||{};lpStyle();
 const clip=Array.isArray(it.clip)&&it.clip.length===2?[+it.clip[0],+it.clip[1]]:null,c0=clip?clip[0]:0,c1=clip?clip[1]:null;
 const key=opt.key||(it.audio+(clip?"#"+clip.join("-"):"")),max=opt.maxPlays>0?Math.floor(opt.maxPlays):0;
 el.innerHTML=`<div class="lp" role="group" aria-label="Bài nghe"><audio preload="metadata" src="${esc(LP.dir+it.audio)}"></audio>
 <button type="button" class="lp-play" aria-label="Nghe"><span class="lp-i">▶</span></button>
 <div class="lp-mid"><div class="lp-bar"><i></i></div><div class="lp-t"><span class="lp-cur">0:00</span> / <span class="lp-dur">${c1!=null?lpFmt(c1-c0):"–:–"}</span>${max?` · <span class="lp-left"></span>`:""}</div></div>
 <button type="button" class="lp-re">↺ Nghe lại</button></div><div class="lp-msg" aria-live="polite"></div>`;
 const a=el.querySelector("audio"),bPlay=el.querySelector(".lp-play"),bRe=el.querySelector(".lp-re"),msg=el.querySelector(".lp-msg");
 const st={started:false,ended:false,err:false,busy:0,stopped:false,seekTo:null};
 const used=()=>LP.plays[key]||0,left=()=>max?Math.max(0,max-used()):Infinity;
 const total=()=>c1!=null?c1-c0:(isFinite(a.duration)&&a.duration>0?a.duration-c0:0);
 const say=t=>{msg.textContent=t||"";msg.className="lp-msg"+(t?" on":"");};
 function ui(){
  const d=total(),t=Math.min(d||0,Math.max(0,(a.currentTime||0)-c0)),playing=!a.paused&&!a.ended;
  el.querySelector(".lp-bar>i").style.width=(d?Math.round(100*t/d):0)+"%";
  el.querySelector(".lp-cur").textContent=lpFmt(st.ended&&d?d:t);
  el.querySelector(".lp-dur").textContent=d?lpFmt(d):"–:–";
  el.querySelector(".lp-i").textContent=playing?"⏸":"▶";bPlay.setAttribute("aria-label",playing?"Tạm dừng":"Nghe");
  const out=!left();
  bPlay.disabled=!playing&&out&&(!st.started||st.ended);bRe.disabled=out;
  const l=el.querySelector(".lp-left");if(l)l.textContent=out?`Em đã nghe đủ ${max} lần.`:`còn ${left()} lượt nghe`;
 }
 function fail(){st.err=true;st.busy=0;say(LP.msgErr);ui();}
 function start(replay){
  if(!left()){say(`Em đã nghe đủ ${max} lần.`);ui();return;}
  LP.all.forEach(p=>{if(p.audio!==a)try{p.audio.pause();}catch(e){}});
  if(st.err){st.err=false;say("");try{a.load();}catch(e){}}
  st.busy=Date.now();st.ended=false;
  try{a.currentTime=c0;}catch(e){st.seekTo=c0;}
  if(a.readyState<1)st.seekTo=c0;
  let pr;try{pr=a.play();}catch(e){return fail();}
  const ok=()=>{if(st.stopped){try{a.pause();}catch(e){}return;}
   st.busy=0;st.started=true;LP.plays[key]=used()+1;say("");
   const ev={item:it.id,audio:it.audio,n:LP.plays[key],replay:!!replay,ctx:opt.ctx||"prac",max:max||null};
   LP.log.push(ev);if(LP.log.length>200)LP.log.shift();
   try{if(typeof emit==="function")emit("audio_play",ev);}catch(e){}
   ui();};
  if(pr&&pr.then)pr.then(ok,e=>{st.busy=0;if(e&&e.name==="NotAllowedError"){say("Em bấm ▶ lần nữa để nghe nhé.");ui();}else fail();});else ok();
 }
 const busy=()=>st.busy&&Date.now()-st.busy<8000;   // play() treo (mạng chậm) quá 8 giây thì cho bấm lại
 bPlay.onclick=()=>{
  if(busy())return;
  if(!a.paused&&!a.ended){a.pause();return;}
  if(st.started&&!st.ended&&!st.err){LP.all.forEach(p=>{if(p.audio!==a)try{p.audio.pause();}catch(e){}});const pr=a.play();if(pr&&pr.catch)pr.catch(()=>fail());return;}
  start(st.started);
 };
 bRe.onclick=()=>{if(!busy())start(true);};
 a.addEventListener("loadedmetadata",()=>{if(st.seekTo!=null){try{a.currentTime=st.seekTo;}catch(e){}st.seekTo=null;}ui();});
 a.addEventListener("timeupdate",()=>{if(c1!=null&&a.currentTime>=c1){a.pause();st.ended=true;}ui();});
 a.addEventListener("ended",()=>{st.ended=true;ui();});
 ["play","pause","durationchange"].forEach(k=>a.addEventListener(k,ui));
 a.addEventListener("error",fail);
 const ctl={el,audio:a,key,plays:used,stop(){st.stopped=true;try{a.pause();}catch(e){}LP.all=LP.all.filter(p=>p!==ctl);}};
 LP.all.push(ctl);ui();
 return ctl;
}
function lpStyle(){
 if(document.getElementById("lpcss"))return;
 const s=document.createElement("style");s.id="lpcss";
 s.textContent=`.lp-slot{margin:10px 0 12px}
.lp{display:flex;align-items:center;gap:10px;background:var(--acc-soft);border:1.5px solid #C9CCFA;border-radius:16px;padding:10px 12px}
.lp audio{display:none}
.lp-play{flex:0 0 auto;width:52px;height:52px;border-radius:50%;padding:0;background:var(--acc);border-color:var(--acc);color:#fff;font-size:22px;box-shadow:0 4px 0 var(--acc-d)}
.lp-play:disabled,.lp-re:disabled{opacity:.45;cursor:default}
.lp-mid{flex:1 1 auto;min-width:0}
.lp-bar{height:8px;border-radius:6px;background:#fff;overflow:hidden}
.lp-bar>i{display:block;height:100%;width:0;background:var(--acc);transition:width .25s linear}
.lp-t{font-size:13px;color:var(--mut);margin-top:4px;font-variant-numeric:tabular-nums}
.lp-re{flex:0 0 auto;padding:8px 10px;font-size:14px}
.lp-msg{display:none;font-size:14px;margin-top:6px;color:var(--coral-d)}
.lp-msg.on{display:block}`;
 document.head.appendChild(s);
}
/* màn luyện / bộ đề: chỗ đặt trình phát nằm sau lệnh của đề (đoạn văn), trước câu hỏi */
function lpMount(it){
 if(!it||!it.audio)return null;
 const slot=document.querySelector("#ic .lp-slot")||document.querySelector(".lp-slot");if(!slot)return null;
 return audioPlayer(slot,it,{ctx:typeof SETST!=="undefined"&&SETST?"set":(typeof PR!=="undefined"&&PR&&PR.mode)||"prac"});
}
hook("itemHTML",function(o,a){
 const h=o.apply(this,a),it=a[0];if(!it||!it.audio)return h;
 const m=/<div class="q[" ]/.exec(h),i=m?m.index:-1,slot='<div class="lp-slot"></div>';   // sau lệnh của đề (.qpas), trước câu hỏi (.q)
 return i<0?h+slot:h.slice(0,i)+slot+h.slice(i);
});
hook("bindItem",function(o,a){const r=o.apply(this,a);try{lpMount(a[0]);}catch(e){console.warn("listen",e);}return r;});
hook("render",function(o,a){audioStop();return o.apply(this,a);});
/* Bộ đề Nghe: các câu của cùng một bài nghe ra liền nhau, theo thứ tự câu của đề (như làm đề thật).
   Tầng câu (chưa làm / làm lâu rồi) vẫn theo pickTiers (luật không lặp giữ nguyên); chỉ đổi thứ tự trong tầng:
   còn câu của bài nghe em làm gần nhất → câu tiếp theo của bài đó; không thì một bài ngẫu nhiên, từ câu đầu. */
function lpOrder(list){return list.slice().sort((x,y)=>ITEMS.indexOf(x)-ITEMS.indexOf(y));}
hook("pickItem",function(o,a){
 const sk=a[0],mode=a[1]||"prac";
 if(sk!=="LISTEN"||mode==="review")return o.apply(this,a);
 const at=(S&&S.attempts)||[];let last=null;
 for(let k=at.length-1;k>=0;k--)if(at[k].s==="LISTEN"){last=BYID[at[k].id];break;}
 for(const tier of pickTiers(sk,mode))if(tier.length){
  const same=last&&last.pas?tier.filter(i=>i.pas===last.pas):[];
  if(same.length)return lpOrder(same)[0];
  const p=tier[0].pas;return lpOrder(p?tier.filter(i=>i.pas===p):tier)[0];
 }
 return null;
});
