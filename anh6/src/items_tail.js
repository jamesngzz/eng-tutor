/* Câu thêm sau content2.js (họ từ, từ mới trong bài đọc) nằm sau dòng dựng BYID của content2.js: thêm vào BYID.
   Đánh dấu câu khó của mục Họ từ (chị duyệt danh sách ở tài liệu "Duyệt họ từ…"): engine cho ra ít hơn (HARDQ). */
const WFX_HARD=new Set(["facilities","facility","significantly","significance","significant","congestion","congested","relaxation","inconvenience","imperfect","dishonest","decorative","sharpener","travellers","traveller","homeless","nervous","incredible","incredibly"]);
ITEMS.forEach(i=>{if(i.s==="WFX"&&i.ans&&i.ans.some(a=>WFX_HARD.has(String(a).toLowerCase())))i.hard=true;});
// Từ mới trong bài đọc: chỉnh nhãn khó do agent gắn theo tần suất (từ quen với lớp 6 bỏ nhãn; vài từ lạ thêm nhãn)
const VOCR_EASY=new Set(["bookstore","canteen","postcard","go jogging"]),VOCR_HARD=new Set(["lush","pastry","remote","assist","province","resident","dairy products","reflect"]);
ITEMS.forEach(i=>{if(i.s!=="VOCR")return;if(VOCR_EASY.has(i.w))i.hard=false;if(VOCR_HARD.has(i.w))i.hard=true;});
ITEMS.forEach(i=>{if(!BYID[i.id])BYID[i.id]=i;});
