/* Câu thêm sau content2.js (họ từ, từ mới trong bài đọc) nằm sau dòng dựng BYID của content2.js: thêm vào BYID.
   Đánh dấu câu khó của mục Họ từ (chị duyệt danh sách ở tài liệu "Duyệt họ từ…"): engine cho ra ít hơn (HARDQ). */
const WFX_HARD=new Set(["facilities","facility","significantly","significance","significant","congestion","congested","relaxation","inconvenience","imperfect","dishonest","decorative","sharpener","travellers","traveller","homeless","nervous","incredible","incredibly"]);
ITEMS.forEach(i=>{if(i.s==="WFX"&&i.ans&&i.ans.some(a=>WFX_HARD.has(String(a).toLowerCase())))i.hard=true;});
// Từ mới trong bài đọc: chỉnh nhãn khó do agent gắn theo tần suất (từ quen với lớp 6 bỏ nhãn; vài từ lạ thêm nhãn)
const VOCR_EASY=new Set(["bookstore","canteen","postcard","go jogging"]),VOCR_HARD=new Set(["lush","pastry","remote","assist","province","resident","dairy products","reflect"]);
ITEMS.forEach(i=>{if(i.s!=="VOCR")return;if(VOCR_EASY.has(i.w))i.hard=false;if(VOCR_HARD.has(i.w))i.hard=true;});
// chị gạch 10/12 (từ quá dễ, không cần luyện): bỏ khỏi mục Từ mới
const VOCR_DROP=new Set(["de-lgh02-p1|gym","de-lgh02-p2|bedroom","de-lgh03-p2|lesson","de-lgh07-p1|dictionary","de-lgh07-p1|newspaper","de-lgh09-p1|fan","de-tvhl02-p3|shopping mall","de-tvhl04-p1|welcome","de-tvhl04-p2|no one","de-vj-dg25-p1|picnic","de-vj-gq24-p1|trash","de-vj-gq24-p2|intelligent","de-vj-hm25-p3|next to","de-vj-hm25-p3|present","de-vj-ngt24-p8|smile","de-vj-ngt24-p9|resort","de-vj-nl25-p2|seafood","de-vj-tt25-p2|meat","de-vj-tt25-p3|miss","ho-tx2-p2|lesson","ho-u2-p2|improve"]);
for(let k=ITEMS.length-1;k>=0;k--){const i=ITEMS[k];if(i.s==="VOCR"&&VOCR_DROP.has(i.pas2+"|"+i.w))ITEMS.splice(k,1);}
ITEMS.forEach(i=>{if(!BYID[i.id])BYID[i.id]=i;});
