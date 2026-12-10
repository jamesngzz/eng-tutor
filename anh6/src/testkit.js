
/* ============ KỊCH BẢN THỬ cho tài khoản test A6-99 (10/12) ============
   Chỉ với mã A6-99. Lần đầu đăng nhập sau bản này (hoặc mở ?kichban=1 để làm lại từ đầu): xoá bài làm của A6-99 trên máy
   (bản lưu server được ghi đè khi đồng bộ) và dựng sẵn trạng thái để thử các phần mới. Trang chủ của A6-99 có thẻ
   "Kịch bản thử" với nút vào thẳng từng phần. Không đụng em nào khác; sổ sao trên server không bị sửa.
   Không dựng sẵn "ôn nhớ lâu": server chỉ thưởng khi dòng "thạo" trong sổ sao đã đủ 2 ngày, dữ liệu dựng tay sẽ bị từ chối. */
const KICHBAN={v:3,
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
 ["saivisao","BE","Sai lần 2 (thử bỏ \"vì sao sai\")","Cố tình sai 2 lần một câu để xem màn lời giải mới."],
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
/* v3 (10/12 tối): kịch bản thử các phần mới (từ mới, ôn nhanh, bỏ "Em sai vì sao", họ từ, câu khó) + các vai thuật toán. */
const KB_NEW=[
 ["doc","📖 Em gặp từ mới khi đọc","kbRead()",[
  "Bấm nút để mở một bộ Đọc hiểu.",
  "Bấm \"📖 Em gặp từ mới\" (phía trên câu hỏi): các từ được gạch chân.",
  "Chạm một từ, ví dụ friend, peaceful, colourful: khung bên phải (điện thoại: dưới đáy) hiện nghĩa theo câu, họ từ, câu ví dụ.",
  "Bấm Lưu. Dòng cuối khung đổi thành \"Sổ từ mới: 1 từ\".",
  "Chọn một đáp án: khung vẫn mở. Đóng bằng ×, hoặc bấm \"Xong\" để tắt chọn từ."]],
 ["onnhanh","🃏 Ôn nhanh từ mới giữa giờ","kbQuick()",[
  "Bấm nút: máy cho sẵn 6 từ thật trong Sổ từ mới, đến lượt ôn, rồi vào luyện.",
  "Thấy màn \"Ôn nhanh 5 từ mới\". Thử \"Để sau 15 phút\": vào câu luyện bình thường.",
  "Bấm lại nút này rồi chọn \"Ôn ngay\": lật 5 thẻ (Nhớ rồi / Chưa nhớ).",
  "Xong lượt: bấm \"Làm tiếp bài luyện\" để quay lại đúng chỗ.",
  "Bình thường máy mời khi có ≥ 5 từ đến lượt, hoặc có từ đến lượt và đã 20 phút từ lần ôn nhanh trước."]],
 ["sai","❌ Sai lần 2: không phải chọn \"vì sao sai\"","kbGo('saivisao')",[
  "Bấm nút: vào mục \"Dùng be hay do\".",
  "Cố tình sai 2 lần một câu: hiện đáp án, giải thích, và nếu đáp án sai của em là lỗi hay gặp thì có dòng \"Lỗi em vừa mắc\".",
  "Bấm \"Câu tiếp\" được ngay, không phải chọn gì.",
  "Thử nút \"🤔 Em đọc lời giải rồi mà vẫn chưa hiểu\": hiện \"Chị đã ghi lại…\" và nút mở bài học; máy gắn cờ cho chị."]],
 ["hotu","🔤 Họ từ","kbGo('hotu')",[
  "Đọc thẻ bài học về loại từ và phụ tố.",
  "Viết một dạng khác cùng họ (ví dụ tính từ thay cho trạng từ): gợi ý \"Em viết tính từ… chỗ này cần trạng từ\".",
  "Sau mỗi câu: bảng họ từ của đáp án và nút \"Lưu họ từ\".",
  "Câu có chip \"⭐ Câu khó\" (homeless, congestion…): trong 5 câu liền, nhiều nhất 1 câu khó."]],
 ["tumoi","📚 Từ mới trong bài đọc","kbGo('tumoi')",[
  "Làm một bộ Đọc hiểu trước (nút đầu tiên): máy ưu tiên từ của đoạn em đã đọc.",
  "Hai dạng: chọn nghĩa của từ trong câu trích từ bài, và chọn từ để điền vào câu mới.",
  "Không tra từ được trong câu này (sẽ lộ nghĩa). Sau mỗi câu có nút lưu từ vào Sổ từ mới."]]
];
function kbRead(){S.kbNow="doc";save();try{localStorage.removeItem("anh6_dict2");DX.on=false;}catch(e){}startSet("R_COMP");}
function kbQuick(){
 ensure();S.kbNow="onnhanh";
 const its=ITEMS.filter(i=>i.s==="VOCR"&&!i.hard).slice(0,6);
 its.forEach(it=>{const g=(DICT.passages[it.pas2]||{})[it.w]||DICT.common[it.w];if(!g||(S.words||[]).some(x=>x.w===it.w))return;
  S.words.push({w:it.w,m:g[0],pas:it.pas2,ts:now(),item:it.id,src:"kichban",pos:g[1],ex:"",rv:{box:0,due:now()-1,n:0,ok:0}});});
 S.words.forEach(w=>{if(w.rv)w.rv.due=Math.min(w.rv.due,now()-1);});
 S.wqLast=now();S.wqSnooze=0;save();
 SETST=null;practiceSkill("COMP1");
}
function kbTick(id){S.kbDone=S.kbDone||{};S.kbDone[id]=!S.kbDone[id];save();const c=document.getElementById("kbCard");if(c)c.remove();kbCard();}
function kbCard(){
 if(!S||S.code!=="A6-99"||S.kichban!==KICHBAN.v)return;
 const host=document.getElementById("homeMain")||document.querySelector("#app .sky")||document.getElementById("app");if(!host||document.getElementById("kbCard"))return;
 const d=document.createElement("div");d.className="card";d.id="kbCard";d.style.border="2px dashed #8B7CF6";
 const stat=sk=>{const m=mas(sk),n=S.attempts.filter(a=>a.s===sk&&a.mode!=="diag").length,st=S.stuck&&S.stuck[sk];
  return`${esc(SKILLS[sk].n)}: ${n} câu · độ chắc ${confPct(confGet(sk))}%${m.mastered?" · đã thạo":""}${st&&st.lv?` · rối lần ${st.lv}`:""}${parked(sk)?" · đang tạm dừng":""}`;};
 const done=S.kbDone||{};
 const nw=KB_NEW.map(([id,title,go,steps])=>`<div style="margin:12px 0;padding:10px 12px;border-radius:12px;background:rgba(139,124,246,.06)">
  <div style="display:flex;gap:8px;align-items:center"><button class="big" style="flex:1;text-align:left" onclick="${go}">${S.kbNow===id?"▶ ":""}${title}</button>
  <label class="small" style="white-space:nowrap"><input type="checkbox" ${done[id]?"checked":""} onchange="kbTick('${id}')"> Đã thử</label></div>
  <ol class="small" style="margin:8px 0 0 18px;padding:0">${steps.map(x=>`<li style="margin:3px 0">${esc(x)}</li>`).join("")}</ol></div>`).join("");
 const algo=KB_PERSONA.filter(p=>!["hotu","tumoi","saivisao"].includes(p[0]));
 d.innerHTML=`<b>🧪 Kịch bản thử (chỉ tài khoản 99)</b><div class="mut small" style="margin:4px 0 4px">Làm lần lượt từ trên xuống. Thử xong mục nào thì đánh dấu "Đã thử".</div>
  <div style="font-weight:700;margin-top:10px">Phần mới (10/12)</div>${nw}
  <details style="margin-top:10px"><summary style="font-weight:700;cursor:pointer">Thử thuật toán độ chắc theo vai học sinh</summary>
  <div class="mut small" style="margin:6px 0">Mỗi nút: đóng vai một kiểu học sinh, làm liền 10–20 câu trong một mục. Bấm lại nút là mục đó làm lại từ đầu.</div>`+
  algo.map(([id,sk,name,txt])=>`<div style="margin:10px 0"><button class="big" style="width:100%;text-align:left" onclick="kbGo('${id}')">${S.kbNow===id?"▶ ":""}${esc(name)} · ${esc(SKILLS[sk].n)}</button><div class="small mut" style="margin-top:4px">${esc(txt)}</div></div>`).join("")+
  `<div class="small" style="margin:8px 0">${["COMP1","PODD"].map(stat).join("<br>")}</div></details>`+
  `<button class="link small" style="margin-top:8px" onclick="testScenario(true);home()">↺ Dựng lại cả tài khoản</button>`;
 if(host.id==="homeMain")host.prepend(d);else host.insertAdjacentElement("afterend",d);
}
let KB_URL=/[?&]kichban=1/.test(location.search);
hook("home",function(o,a){
 if(S&&S.code==="A6-99"){if(testScenario(KB_URL)){KB_URL=false;try{history.replaceState(null,"",location.pathname);}catch(e){}}}
 const r=o.apply(this,a);try{kbCard();}catch(e){}return r;
});
