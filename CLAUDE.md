# Luật làm việc trong repo này

Sản phẩm: web ôn thi HK1 Tiếng Anh 6 cho lớp chị Nam, bản P0.5 (trước thi). Bản này dùng chung database Supabase với web Toán 7.
Kế hoạch đầy đủ: `anh6/PLAN.md`. Đọc hết trước khi viết dòng code đầu tiên. Bản P1 sau thi theo `p1-technical-plan.md` (D-022), không làm ở đây.

## Không được phá
1. **Hành vi học giữ nguyên.** Engine chấm (`grade`, `norm`, `stripCtx`), luật dò (`classify`, `needSecond`), nội dung câu, luật sao, chữ trên giao diện. Golden test phải khớp 100%. Muốn đổi thì hỏi chị trước.
2. **`anh6/legacy/anh6-on-hk1.html` là bản gốc, không sửa.**
3. **Không tên thật** của học sinh trong code, seed, test, commit, log. Chỉ dùng mã (A6-01 … A6-04; A6-99 là em test).
4. **Không khoá service/secret** trong repo hay bundle.
5. **Bảng và hàm của web Toán (schema v2) không sửa, không xoá.** Chỉ thêm: bảng `star_ledger`, `gifts`, `redemptions` (có cột `app`, Toán dùng lại ở P1), `student_priors`, `reward_rules`, `app_settings`; hàm có tiền tố `anh_`. 3 hàm `log_events`, `save_state`, `load_state` phải có test hồi quy.
6. **Mọi bảng mới bật RLS.** `anon` chỉ được gọi các hàm học sinh trong PLAN mục 6.2 và 3 hàm của Toán.

## Giao diện và chữ
- Tiếng Việt, xưng "chị" với em ("Gửi kết quả cho chị", "Chị xem").
- Lời báo lỗi nói rõ chuyện gì xảy ra và em cần làm gì; không xin lỗi, không mơ hồ.

## Cách làm
- Làm theo mốc M1 → M4 (PLAN mục 11). Hết mỗi mốc: chạy toàn bộ test, commit, báo chị một đoạn ngắn bằng tiếng Việt: xong gì, chị cần làm gì.
- Tách nguồn theo kiểu cơ học trước, chạy `anh6/legacy/tests` và golden cho xanh, rồi mới thêm đồng bộ. Không "dọn code" trong lúc tách.
- Gặp chỗ PLAN không nói hoặc khác code/schema thật: chọn cách an toàn nhất cho dữ liệu, ghi vào `anh6/PLAN.md` mục "Ghi chú triển khai", làm tiếp. Chỉ dừng hỏi khi việc đó không đảo ngược được (ví dụ chạy SQL trên project thật).
- Lệnh: `python anh6/build.py`, `pytest anh6/tests`, `supabase start`, `supabase test db`.
