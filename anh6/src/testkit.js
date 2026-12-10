
/* ============ KỊCH BẢN THỬ cho tài khoản test A6-99 (10/12) ============
   Chỉ với mã A6-99. Lần đầu đăng nhập sau bản này (hoặc mở ?kichban=1 để làm lại từ đầu): xoá bài làm của A6-99 trên máy
   (bản lưu server được ghi đè khi đồng bộ) và dựng sẵn trạng thái để thử các phần mới. Trang chủ của A6-99 có thẻ
   "Kịch bản thử" với nút vào thẳng từng phần. Không đụng em nào khác; sổ sao trên server không bị sửa.
   Không dựng sẵn "ôn nhớ lâu": server chỉ thưởng khi dòng "thạo" trong sổ sao đã đủ 2 ngày, dữ liệu dựng tay sẽ bị từ chối. */
const KICHBAN={v:1,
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
const KB_STEPS=[
 ["STR","Trọng âm: thẻ bài học hiện trước câu đầu. Chọn sai ngay khi nút vừa mở → cú gõ búa. Làm chậm, đúng → độ chắc tăng.","practiceSkill('STR')"],
 ["PRS","Đuôi -s/-es: thẻ bài học có mẹo “Thời phong kiến phương Tây”. Sai lần 1 → gợi ý theo quy tắc.","practiceSkill('PRS')"],
 ["BE","Be hay do: câu “____ you often tired…?” gõ Do → gợi ý “Câu này có động từ thường không?”. Thử “Em không hiểu” khi chưa trả lời.","practiceSkill('BE')"],
 ["LESS","less / the least (chưa dạy kỹ): đọc thẻ bài học, xem sau bao nhiêu câu thì thạo.","practiceSkill('LESS')"],
 ["G_COMP","Mất thạo: bộ “So sánh hơn”, cố tình sai các câu so sánh tính từ ngắn → máy báo mục quay lại phần luyện.","startSet('G_COMP')","COMP1"]
];
function kbCard(){
 if(!S||S.code!=="A6-99"||S.kichban!==KICHBAN.v)return;
 const host=document.getElementById("homeMain")||document.querySelector("#app .sky")||document.getElementById("app");if(!host||document.getElementById("kbCard"))return;
 const d=document.createElement("div");d.className="card";d.id="kbCard";d.style.border="2px dashed #8B7CF6";
 d.innerHTML=`<b>🧪 Kịch bản thử (chỉ tài khoản 99)</b><div class="mut small" style="margin:4px 0 8px">Bấm từng nút để vào thẳng phần cần thử.</div>`+
  KB_STEPS.map(([k,txt,go,ck])=>`<div style="margin:8px 0"><button class="big" style="width:100%;text-align:left" onclick="${go}">${esc(SKILLS[k]?SKILLS[k].n:k)}</button><div class="small mut" style="margin-top:4px">${esc(txt)} · độ chắc ${esc(SKILLS[ck||k].n)}: ${confPct(confGet(ck||k))}%${(ck&&mas(ck).mastered)?" (đang thạo)":""}</div></div>`).join("")+
  `<button class="link small" onclick="testScenario(true);home()">↺ Dựng lại kịch bản từ đầu</button>`;
 if(host.id==="homeMain")host.prepend(d);else host.insertAdjacentElement("afterend",d);
}
let KB_URL=/[?&]kichban=1/.test(location.search);
hook("home",function(o,a){
 if(S&&S.code==="A6-99"){if(testScenario(KB_URL)){KB_URL=false;try{history.replaceState(null,"",location.pathname);}catch(e){}}}
 const r=o.apply(this,a);try{kbCard();}catch(e){}return r;
});
