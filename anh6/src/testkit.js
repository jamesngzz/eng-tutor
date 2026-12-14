
/* ============ KỊCH BẢN THỬ cho tài khoản test A6-99 (10/12) ============
   Chỉ với mã A6-99. Lần đầu đăng nhập sau bản này (hoặc mở ?kichban=1 để làm lại từ đầu): xoá bài làm của A6-99 trên máy
   (bản lưu server được ghi đè khi đồng bộ) và dựng sẵn trạng thái để thử các phần mới. Trang chủ của A6-99 có thẻ
   "Kịch bản thử" với nút vào thẳng từng phần. Không đụng em nào khác; sổ sao trên server không bị sửa.
   Không dựng sẵn "ôn nhớ lâu": server chỉ thưởng khi dòng "thạo" trong sổ sao đã đủ 2 ngày, dữ liệu dựng tay sẽ bị từ chối. */
const KICHBAN={v:4,
 hong:["STR","PRS","BE","LESS","DBL"],   // hổng: có thẻ bài học
 au:["INT","ADV","COMP1"],                // ẩu
};
function testScenario(force){
 if(!S||S.code!=="A6-99")return false;
 if(!force&&S.kichban===KICHBAN.v)return false;
 const t=now(),keep={code:S.code,nick:S.nick,where:S.where,starLog:S.starLog||[],online_since:S.online_since,rulesAck:S.rulesAck};
 // 14/12: giữ online_since (không thì lần mở sau sync.js tưởng là bài bản cũ trên máy và "chuyển lên" thành event legacy) và rulesAck
 S=Object.assign(fresh(keep.code),{nick:keep.nick,where:keep.where||"nha",onboarded:true,clc:true,kichban:KICHBAN.v},
  keep.online_since?{online_since:keep.online_since}:{},keep.rulesAck!=null?{rulesAck:keep.rulesAck}:{});
 ensure();S.starLog=keep.starLog;   // giữ sổ sao trên máy để không xin lại sao đã có trên server
 const res={};
 KP_ORDER.concat(KP_CLC).forEach(k=>{res[k]={probes:[],status:"VUNG"};});
 KICHBAN.hong.forEach(k=>{res[k].status="HONG";});KICHBAN.au.forEach(k=>{res[k].status="AU";});
 S.kd={queue:[],pos:0,res,used:{},cur:null,done:true,started:t-DAY,ended:t-DAY,mainAt:t-DAY,clcAt:t-DAY,t10:true,t5:true};
 S.lessonSeen={};
 save();
 setTimeout(()=>toast("Đã dựng kịch bản thử cho A6-99. Xem thẻ “Kịch bản thử” ở trang chủ.",5000),300);
 return true;
}
/* Vai học sinh dùng cho nút thử (bản 4: các vai thử "độ chắc %" đã bỏ cùng độ chắc). Nút đặt lại riêng mục đó về Hổng rồi luyện thêm mục đó. */
const KB_PERSONA=[
 ["saivisao","BE","Sai lần 2 (thử bỏ \"vì sao sai\")","Cố tình sai 2 lần một câu để xem màn lời giải mới."]
];
function kbReset(sk){
 S.attempts=S.attempts.filter(a=>a.s!==sk);
 S.mastery[sk]={streak:0,mastered:null,stage:0,due:0};
 if(S.kd&&S.kd.res&&S.kd.res[sk])S.kd.res[sk].status="HONG";
 [S.stuck,S.park,S.relearn,S.lessonSeen,S.cool].forEach(o=>{if(o)delete o[sk];});
 S.flags=(S.flags||[]).filter(f=>f.sk!==sk&&f.s!==sk);
 save();
}
function kbGo(id){const p=KB_PERSONA.find(x=>x[0]===id);if(!p)return;kbReset(p[1]);S.kbNow=id;save();misExtra([p[1]]);}   // bản 4: luyện thêm đúng mục đó (không sao)
/* v3 (10/12 tối): kịch bản thử các phần mới (từ mới, ôn nhanh, bỏ "Em sai vì sao", họ từ, câu khó) + các vai thuật toán. */
const KB_NEW=[
 ["doc","📖 Em gặp từ mới khi đọc (từ điển + họ từ)","kbRead()",[
  "Bấm nút để mở một bộ Đọc hiểu.",
  "Bấm nút vàng \"📖 Em gặp từ mới\" phía trên câu hỏi (bật thì nút xanh, các từ được gạch chân).",
  "Chạm một từ thuộc họ từ, ví dụ friend, peaceful, beautiful: khung bên phải (điện thoại: dưới đáy) hiện nghĩa theo câu, CẢ HỌ TỪ (tô đúng từ em gặp) và mục \"Vì sao có các từ này\" (từ gốc + phụ tố → từ mới).",
  "Bấm \"Lưu cả họ từ\". Dòng cuối khung: \"Sổ từ mới: 1 từ\".",
  "Chọn một đáp án: khung vẫn mở. Đóng bằng ×, hoặc bấm \"Xong\"."]],
 ["vd","📚 Luyện thêm từ vựng (không có sao)","kbVocab()",[
  "Bấm nút: máy cho sẵn 4 từ thật trong Sổ từ mới, đến lượt ôn, rồi mở bộ Luyện thêm từ vựng.",
  "10 câu có đúng sai, theo nhóm: 4 câu ôn từ đã lưu → 3 câu họ từ (tự gõ) → 3 câu từ mới trong bài đọc.",
  "Câu họ từ: làm xong thấy cả họ từ và \"Vì sao có các từ này\".",
  "Xong bộ: không có sao (sao từ vựng nằm ở ô ③ của nhiệm vụ hôm nay).",
  "Từ ôn đúng: hẹn lại sau 1, 3, 7… ngày; sai hoặc làm vội: mai hỏi lại."]],
 ["sai","❌ Sai lần 2: không phải chọn \"vì sao sai\"","kbGo('saivisao')",[
  "Bấm nút: vào mục \"Dùng be hay do\".",
  "Cố tình sai 2 lần một câu: hiện đáp án, giải thích, và nếu đáp án sai của em là lỗi hay gặp thì có dòng \"Lỗi em vừa mắc\".",
  "Bấm \"Câu tiếp\" được ngay, không phải chọn gì.",
  "Thử nút \"🤔 Em đọc lời giải rồi mà vẫn chưa hiểu\": hiện \"Chị đã ghi lại…\" và nút mở bài học; máy gắn cờ cho chị."]]
];
function kbRead(){S.kbNow="doc";save();try{localStorage.removeItem("anh6_dict2");DX.on=false;}catch(e){}startSet("R_COMP");}
function kbVocab(){
 ensure();S.kbNow="vd";
 const its=ITEMS.filter(i=>i.s==="VOCR"&&!i.hard).slice(0,6);
 its.slice(0,4).forEach(it=>{const g=(DICT.passages[it.pas2]||{})[it.w]||DICT.common[it.w];if(!g||(S.words||[]).some(x=>x.w===it.w))return;
  S.words.push({w:it.w,m:g[0],pas:it.pas2,ts:now(),item:it.id,src:"kichban",pos:g[1],ex:"",rv:{box:0,due:now()-1,n:0,ok:0}});});
 S.words.forEach(w=>{if(w.rv)w.rv.due=Math.min(w.rv.due,now()-1);});
 save();SETST=null;startVocab();
}
function kbTick(id){S.kbDone=S.kbDone||{};S.kbDone[id]=!S.kbDone[id];save();const c=document.getElementById("kbCard");if(c)c.remove();kbCard();}
function kbCard(){
 if(!S||S.code!=="A6-99"||S.kichban!==KICHBAN.v)return;
 const host=document.getElementById("homeMain")||document.querySelector("#app .sky")||document.getElementById("app");if(!host||document.getElementById("kbCard"))return;
 const d=document.createElement("div");d.className="card";d.id="kbCard";d.style.border="2px dashed #8B7CF6";
 const stat=sk=>{const m=mas(sk),n=S.attempts.filter(a=>a.s===sk&&a.mode!=="diag").length,st=S.stuck&&S.stuck[sk];
  return`${esc(SKILLS[sk].n)}: ${n} câu · ${esc(kpLineText(sk))}${m.mastered?" · chắc trên web":""}${st&&st.lv?` · rối lần ${st.lv}`:""}${parked(sk)?" · đang tạm dừng":""}`;};
 const done=S.kbDone||{};
 const nw=KB_NEW.map(([id,title,go,steps])=>`<div style="margin:12px 0;padding:10px 12px;border-radius:12px;background:rgba(139,124,246,.06)">
  <div style="display:flex;gap:8px;align-items:center"><button class="big" style="flex:1;text-align:left" onclick="${go}">${S.kbNow===id?"▶ ":""}${title}</button>
  <label class="small" style="white-space:nowrap"><input type="checkbox" ${done[id]?"checked":""} onchange="kbTick('${id}')"> Đã thử</label></div>
  <ol class="small" style="margin:8px 0 0 18px;padding:0">${steps.map(x=>`<li style="margin:3px 0">${esc(x)}</li>`).join("")}</ol></div>`).join("");
 d.innerHTML=`<b>🧪 Kịch bản thử (chỉ tài khoản 99)</b><div class="mut small" style="margin:4px 0 4px">Làm lần lượt từ trên xuống. Thử xong mục nào thì đánh dấu "Đã thử".</div>
  <div style="font-weight:700;margin-top:10px">Phần mới (10/12)</div>${nw}
  <div class="small" style="margin:8px 0">${["COMP1","PODD"].map(stat).join("<br>")}</div>`+
  `<button class="link small" style="margin-top:8px" onclick="testScenario(true);home()">↺ Dựng lại cả tài khoản</button>`;
 if(host.id==="homeMain")host.prepend(d);else host.insertAdjacentElement("afterend",d);
}
let KB_URL=/[?&]kichban=1/.test(location.search);
hook("home",function(o,a){
 if(S&&S.code==="A6-99"){if(testScenario(KB_URL)){KB_URL=false;try{history.replaceState(null,"",location.pathname);}catch(e){}}}
 const r=o.apply(this,a);try{kbCard();}catch(e){}return r;
});
