
/* ============ KỊCH BẢN THỬ cho tài khoản test A6-99 (10/12) ============
   Chỉ với mã A6-99. Lần đầu đăng nhập sau bản này (hoặc mở ?kichban=1 để làm lại từ đầu): xoá bài làm của A6-99 trên máy
   (bản lưu server được ghi đè khi đồng bộ) và dựng sẵn trạng thái để thử các phần mới. Trang chủ của A6-99 có thẻ
   "Kịch bản thử" với nút vào thẳng từng phần. Không đụng em nào khác; sổ sao trên server không bị sửa.
   Không dựng sẵn "ôn nhớ lâu": server chỉ thưởng khi dòng "thạo" trong sổ sao đã đủ 2 ngày, dữ liệu dựng tay sẽ bị từ chối. */
const KICHBAN={v:2,
 hong:["STR","PRS","BE","LESS","DBL"],   // hổng: có thẻ bài học, độ chắc 15%
 au:["INT","ADV","COMP1"],                // ẩu: độ chắc 50%
};
function testScenario(force){
 if(!S||S.code!=="A6-99")return false;
 if(!force&&S.kichban===KICHBAN.v)return false;
 const t=now(),keep={code:S.code,nick:S.nick,where:S.where,starLog:S.starLog||[]};
 S=Object.assign(fresh(keep.code),{nick:keep.nick,where:keep.where||"nha",onboarded:true,clc:true,kichban:KICHBAN.v});
 ensure();S.starLog=keep.starLog;   // giữ sổ sao trên máy để không xin lại sao đã có trên server
 const res={};
 KP_ORDER.concat(KP_CLC).forEach(k=>{res[k]={probes:[],status:"VUNG"};});
 KICHBAN.hong.forEach(k=>{res[k].status="HONG";});KICHBAN.au.forEach(k=>{res[k].status="AU";});
 S.kd={queue:[],pos:0,res,used:{},cur:null,done:true,started:t-DAY,ended:t-DAY,mainAt:t-DAY,clcAt:t-DAY,t10:true,t5:true};
 // So sánh hơn (tính từ ngắn) đã thạo nhưng độ chắc chỉ 68%: làm sai 2 câu so sánh tính từ ngắn trong bộ "So sánh hơn" là mất thạo
 S.mastery.COMP1={streak:3,mastered:t-DAY,stage:1,due:t+DAY,conf:.68};
 S.lessonSeen={};
 save();
 setTimeout(()=>toast("Đã dựng kịch bản thử cho A6-99. Xem thẻ “Kịch bản thử” ở trang chủ.",5000),300);
 return true;
}
/* v2 (10/12, chị: "test algorithm thì phải làm xuyên suốt một chủ đề nhiều câu"): mỗi kịch bản là một vai học sinh,
   làm liền nhiều câu trong một mục có kho lớn (So sánh hơn tính từ ngắn ~55 câu, Phát âm khác ~79 câu).
   Nút "Bắt đầu" đặt lại riêng mục đó về Hổng (độ chắc 15%, xoá bài làm cũ của mục, chưa đọc bài, chưa rối), rồi vào luyện. */
const KB_PERSONA=[
 ["mumo","COMP1","Em mù mờ, đoán bừa",
  "Chọn bừa, không nghĩ. Sau 3 câu liền chưa đúng → màn “Mục này em đang rối”: hiện 3 câu em vừa làm + bài học, nút làm tiếp khoá 10 giây. Đoán bừa tiếp 3 câu → “Chị Trúc sẽ giảng cho em”, mục tạm dừng 1 ngày. Trang chị: mục “Em đang rối” có 2 dòng (vàng rồi đỏ)."],
 ["voi","PODD","Em biết, nhưng làm vội",
  "Bấm Kiểm tra ngay khi nút vừa mở, kể cả khi đúng. Mỗi câu vội: cú gõ búa, độ chắc không lên. Sau 5 câu mà 4 câu vội → màn “Em đang làm vội đấy!”. Không bị tạm dừng; lần 2 gắn cờ “cần chị nhắc”."],
 ["hocdan","COMP1","Em học dần",
  "3–4 câu đầu làm sai thật (chọn đáp án em nghĩ là đúng), đọc lời giải; bị bắt đọc lại thì đọc kỹ; sau đó làm chậm và đúng. Xem độ chắc tụt rồi lên lại, khoảng 10–12 câu thì thạo."],
 ["au","PODD","Em biết bài nhưng ẩu",
  "Làm chậm, đúng; thỉnh thoảng (1 trong 3 câu) bấm vội và chọn bừa. Mỗi lần ẩu độ chắc tụt mạnh, thạo cần 13–15 câu thay vì 7–9."],
 ["hotu","WFX","Họ từ (mới)",
  "Đọc thẻ bài học. Thử viết một dạng khác cùng họ (ví dụ tính từ thay cho trạng từ) để xem gợi ý \"Em viết tính từ…\". Sau mỗi câu xem bảng họ từ, bấm Lưu; rồi vào Sổ từ mới → Ôn từ để ôn cả họ. Ở bài đọc hiểu, bấm \"📖 Em gặp từ mới\" rồi chạm vào từ như friend, colourful: khung bên phải hiện nghĩa và họ từ."],
 ["tumoi","VOCR","Từ mới trong bài đọc (mới)",
  "Làm vài bộ Đọc hiểu trước: máy ưu tiên từ của những đoạn em đã đọc. Câu có chip \"⭐ Câu khó\" là từ khó: trong 5 câu liền, máy cho ra nhiều nhất 1 câu khó."],
 ["vung","COMP1","Em vững, cẩn thận",
  "Đọc kỹ, làm đúng hết. Thạo sau khoảng 5–7 câu, không bị gõ búa, không có màn “rối”."]
];
function kbReset(sk){
 S.attempts=S.attempts.filter(a=>a.s!==sk);
 S.mastery[sk]={streak:0,mastered:null,stage:0,due:0,conf:CONF.seed.HONG};
 if(S.kd&&S.kd.res&&S.kd.res[sk])S.kd.res[sk].status="HONG";
 [S.stuck,S.park,S.relearn,S.lessonSeen,S.cool].forEach(o=>{if(o)delete o[sk];});
 S.flags=(S.flags||[]).filter(f=>f.sk!==sk&&f.s!==sk);
 save();
}
function kbGo(id){const p=KB_PERSONA.find(x=>x[0]===id);if(!p)return;kbReset(p[1]);S.kbNow=id;save();practiceSkill(p[1]);}
function kbCard(){
 if(!S||S.code!=="A6-99"||S.kichban!==KICHBAN.v)return;
 const host=document.getElementById("homeMain")||document.querySelector("#app .sky")||document.getElementById("app");if(!host||document.getElementById("kbCard"))return;
 const d=document.createElement("div");d.className="card";d.id="kbCard";d.style.border="2px dashed #8B7CF6";
 const stat=sk=>{const m=mas(sk),n=S.attempts.filter(a=>a.s===sk&&a.mode!=="diag").length,st=S.stuck&&S.stuck[sk];
  return`${esc(SKILLS[sk].n)}: ${n} câu · độ chắc ${confPct(confGet(sk))}%${m.mastered?" · đã thạo":""}${st&&st.lv?` · rối lần ${st.lv}`:""}${parked(sk)?" · đang tạm dừng":""}`;};
 d.innerHTML=`<b>🧪 Thử thuật toán (chỉ tài khoản 99)</b><div class="mut small" style="margin:4px 0 8px">Mỗi nút: đóng vai một kiểu học sinh, làm liền 10–20 câu trong một mục. Bấm lại nút là mục đó làm lại từ đầu.</div>`+
  KB_PERSONA.map(([id,sk,name,txt])=>`<div style="margin:10px 0"><button class="big" style="width:100%;text-align:left" onclick="kbGo('${id}')">${S.kbNow===id?"▶ ":""}${esc(name)} · ${esc(SKILLS[sk].n)}</button><div class="small mut" style="margin-top:4px">${esc(txt)}</div></div>`).join("")+
  `<div class="small" style="margin:8px 0">${["COMP1","PODD"].map(stat).join("<br>")}</div>`+
  `<button class="link small" onclick="testScenario(true);home()">↺ Dựng lại cả tài khoản</button>`;
 if(host.id==="homeMain")host.prepend(d);else host.insertAdjacentElement("afterend",d);
}
let KB_URL=/[?&]kichban=1/.test(location.search);
hook("home",function(o,a){
 if(S&&S.code==="A6-99"){if(testScenario(KB_URL)){KB_URL=false;try{history.replaceState(null,"",location.pathname);}catch(e){}}}
 const r=o.apply(this,a);try{kbCard();}catch(e){}return r;
});
