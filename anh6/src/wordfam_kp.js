/* ============ Mục kiến thức mới "Họ từ" (10/12) ============
   Nạp ngay sau content2.js, trước wordfam.js (câu luyện P("WFX",…)) và trước engine.
   Chỉ thêm vào SKILLS (không vào KPS / KP_ORDER / KP_CLC): bài dò kiến thức và golden giữ nguyên.
   Mục được bật trong wordfam_ui.js (activeKPs; kpStatus lấy theo kết quả dò của WF4 và ADJ). */
SKILLS.WFX={n:"Họ từ: tiền tố, hậu tố",p:6,w:1,kp:true,
 hint:"Nhìn từ đứng trước và sau chỗ trống: trước danh từ → tính từ; sau a / the / my → danh từ; sau động từ thường → trạng từ (-ly). Câu có ý \"không\" → thêm un- / dis- / in- / im-."};
/* ============ Mục kiến thức ART "Mạo từ" (w52, 18/12, chị duyệt HUONG_DAN_TECH_w52 §1.1) ============
   Vào KPS (để nhiệm vụ / luyện / câu nhập "kiến thức" dùng được) và SKILLS, nhưng KHÔNG vào KP_ORDER / KP_CLC
   (đã tính xong ở content2.js): bài dò kiến thức, "xong bài dò" (mainDone) và điểm dự đoán của các em giữ nguyên.
   Câu luyện: ART-01 … 12 nhập qua "Nhập câu mới" (extra_items). Máy chủ tính chuỗi cho ART từ migration 192. */
KPS.ART={u:"U2·U4",n:"Mạo từ: a / an / the / không dùng",
 hint:"the + city / countryside / suburbs / city centre (luôn có the). the với thứ đã nhắc hoặc đã xác định (the new market, the students in my class). a / an khi nhắc lần đầu. Không dùng mạo từ khi nói chung chung (I like music)."};
SKILLS.ART={n:KPS.ART.n,p:6,w:1,hint:KPS.ART.hint,kp:true};
