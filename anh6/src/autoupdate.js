/* 19/12: tự cập nhật bản web. Các em hay để trang mở cả ngày nên vẫn chạy bản cũ sau khi deploy.
   build.py ghi web/version.json {b} = mã bản dựng (băm nội dung) và CONFIG.b. Cứ 3 phút và mỗi lần quay lại tab,
   web hỏi version.json; khác bản đang chạy thì tải lại ngay nếu em đang ở trang chủ, còn đang làm bài thì đợi lúc về trang chủ.
   Hàng chờ sự kiện và state đã lưu trong máy nên tải lại không mất gì. Mở bằng file:// thì bỏ qua. */
const AU={stale:false,busy:false};
function auReload(){try{if(typeof save==="function"&&S)save();}catch(e){}location.reload();}
function auOnHome(){return document.body&&document.body.dataset.view==="home";}
async function auCheck(){
 if(AU.busy||!CONFIG.b||location.protocol==="file:")return;AU.busy=true;
 try{const r=await fetch("version.json?t="+Date.now(),{cache:"no-store"});if(r.ok){const j=await r.json();if(j&&j.b&&j.b!==CONFIG.b){AU.stale=true;if(auOnHome())auReload();}}}catch(e){}
 AU.busy=false;
}
setInterval(auCheck,180000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)auCheck();});
hook("home",function(o,a){if(AU.stale)return auReload();return o.apply(this,a);});
