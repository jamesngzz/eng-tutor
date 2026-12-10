
/* ============ KỊCH BẢN THỬ cho tài khoản test A6-99 (10/12) ============
   Chỉ chạy khi đăng nhập mã 99 VÀ địa chỉ có ?kichban=1. Xoá bài làm của A6-99 trên máy (và bản lưu server khi đồng bộ),
   dựng sẵn trạng thái để chị thử nhanh các phần mới: thẻ bài học, độ chắc, khoá nút + cú, "Em không hiểu",
   mất thạo qua bộ đề, ôn nhớ lâu. Không đụng em nào khác; sao trong sổ server không đổi. */
const HOUR_MS=3600000;
const KICHBAN={
 hong:["STR","PRS","BE","LESS","DBL"],   // hổng: có thẻ bài học, độ chắc 15%
 au:["INT","ADV","COMP1","SVA"],           // ẩu: độ chắc 50% (COMP1, SVA: để mất thạo / ôn lại hiện ra)
};
function testScenario(){
 if(!S||S.code!=="A6-99"||!/[?&]kichban=1/.test(location.search))return false;
 try{history.replaceState(null,"",location.pathname);}catch(e){}
 const t=now(),keep={code:S.code,nick:S.nick,where:S.where};
 S=Object.assign(fresh(keep.code),{nick:keep.nick,where:keep.where||"nha",onboarded:true,clc:true});
 ensure();
 const res={};
 KP_ORDER.concat(KP_CLC).forEach(k=>{res[k]={probes:[],status:"VUNG"};});
 KICHBAN.hong.forEach(k=>{res[k].status="HONG";});KICHBAN.au.forEach(k=>{res[k].status="AU";});
 S.kd={queue:[],pos:0,res,used:{},cur:null,done:true,started:t-DAY,ended:t-DAY,mainAt:t-DAY,clcAt:t-DAY,t10:true,t5:true};
 // So sánh hơn (tính từ ngắn) đã thạo nhưng chưa chắc lắm: làm sai 2 câu so sánh trong bộ đề "So sánh hơn" là mất thạo
 S.mastery.COMP1={streak:3,mastered:t-DAY,stage:1,due:t+DAY,conf:.68};
 // Chia động từ theo chủ ngữ: thạo từ 3 ngày trước, đã đến hạn ôn nhớ lâu
 S.mastery.SVA={streak:3,mastered:t-3*DAY,stage:1,due:t-HOUR_MS,conf:.92};
 S.lessonSeen={};
 save();
 setTimeout(()=>toast("Đã dựng kịch bản thử cho A6-99. Xem hướng dẫn chị gửi để thử từng phần.",5000),300);
 return true;
}
let KB_DONE=false;
hook("home",function(o,a){if(!KB_DONE&&testScenario())KB_DONE=true;return o.apply(this,a);});
