/* ============ Mục kiến thức mới "Từ mới trong bài đọc" (VOCR, 10/12) ============
   Chị: ngoài họ từ, các em còn cần học từ mới trong bài đọc hiểu (không thuộc họ từ nào).
   Nạp sau wordfam.js, trước vocab_pas_a.js / vocab_pas_b.js (câu luyện) và trước engine.
   Chỉ thêm vào SKILLS (không vào KPS/KP_ORDER): bài dò kiến thức và golden giữ nguyên. Bật trong wordfam_ui.js.
   Hai dạng câu (đều trắc nghiệm 4 lựa chọn):
   - VRM: nghĩa của từ trong câu của đoạn đọc (lựa chọn tiếng Việt);
   - VRU: dùng từ trong một câu mới (lựa chọn tiếng Anh, cùng chủ đề).
   hard=true: từ khó / ít gặp → máy cho ra ít hơn (engine.js HARDQ). */
SKILLS.VOCR={n:"Từ mới trong bài đọc",p:6,w:1,kp:true,
 hint:"Đọc cả câu, đoán nghĩa từ những từ xung quanh (chủ đề gì, từ đó tốt hay xấu, là người, vật hay hành động?) rồi mới chọn."};
function VRM(pas,w,q,opts,ans,ex,hard){ITEMS.push({id:_id("VOCR"),s:"VOCR",t:"mcq",q,opts,ans,ex,kind:"kp",w,pas2:pas,hard:!!hard,vf:"m"});}
function VRU(pas,w,q,opts,ans,ex,hard){ITEMS.push({id:_id("VOCR"),s:"VOCR",t:"mcq",q,opts,ans,ex,kind:"kp",w,pas2:pas,hard:!!hard,vf:"u"});}
