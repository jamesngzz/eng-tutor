# T-027 · Bản 2 so với bản 1 (14/12, 14:30)

**Thư mục này thay hẳn thư mục bản 1.** Đặt vào `anh6/t027-v2/`. Thư mục bản 1 (`anh6/t027/`) giữ nguyên để đối chiếu, không dùng tiếp.

Lý do đổi: founder đọc bản 1 thấy sao vẫn nhiều, và gốc vấn đề là lặp câu cộng thuật toán kéo về câu dễ, nên web không xác nhận được em đã học thật.

## Database

| File | Bản 1 | Bản 2 |
| --- | --- | --- |
| `130_anh6_loop.sql` | | **Giữ nguyên y hệt bản 1** (không phải chạy lại) |
| `131_anh6_catalog_seed.sql` | | Giữ nguyên |
| `132_anh6_loop_v2.sql` | — | **Mới.** Chạy sau 130, 131. Chạy lại được |

132 làm 3 việc:
1. `v_anh_kp_level`: câu kiểm web (`mode = 'web_check'`) là bằng chứng không hỗ trợ. Sai thì xoá mức thạo trước đó; đúng chỉ được mức 1, hoặc giữ mức 3 nếu cách lần đúng trên giấy ≥ 7 ngày.
2. `anh_confirm_paper`: thêm sao mức 3 (`paper_level3`, khoá `lvl3:<mục>`).
3. `reward_rules`:

| kind | Bản 1 | Bản 2 |
| --- | --- | --- |
| `mission` | 3 | **1** |
| `paper_home` | 2 | **1** |
| `paper_exit` | 3 | **2** |
| `paper_level2` | 2 | 2 |
| `paper_level3` | — | **3** |
| `kp_mastered` | 1 | **0** |
| `exam_set` | 1 | **0** |
| `exam_set_bonus` | 0 | 0 |
| `review` | 1 (cũ) | **0** |

## Web học sinh (`T027_PLAN.md` mục 3)
- **Mới: câu kiểm đầu nhiệm vụ.** Mỗi mục được giao 1 câu chưa gặp, tự gõ, không gợi ý, không lý thuyết, không làm lại, chưa hiện đúng/sai tới hết phần kiểm. Ghi `answer` với `mode = 'web_check'`.
- **Mới: thuật toán chọn câu.**
  - Chỉ luyện mục kiểm sai hoặc chưa đạt mức 2.
  - Không lặp câu trong một nhiệm vụ. Câu đã gặp chỉ dùng lại sau ≥ 2 ngày và không tính thạo.
  - Câu khó trước: viết lại, sửa lỗi, rồi điền. Trắc nghiệm chỉ cho ngữ âm.
- **Mới:** menu bộ dạng đề chỉ mở sau khi xong nhiệm vụ trong ngày, và không cho sao.
- Giữ nguyên từ bản 1: thẻ "Nhiệm vụ hôm nay", 140 câu mới, màn kết thúc nhắc viết giấy, câu đã gặp không tính thạo, đổi chữ "Vững".

## Test
- `130_anh6_loop_test.sql` thêm nhóm 8 (câu kiểm web), sửa số sao bài viết thành 1.
- `run_local_test.sh` chạy 130 → 131 → 132. Đã xanh trên Postgres 16 với dữ liệu web thật.

## Nếu đội đã làm theo bản 1
- **Đã chạy 130, 131 trên local hoặc thật:** chạy thêm 132, không cần làm lại gì.
- **Đã nhập và xác nhận bài 13/12:** không sao. Gọi lại `anh_confirm_paper('anh6-2026-12-13')` sau khi chạy 132; hàm không ghi trùng, chỉ cộng sao còn thiếu.
- **Đã làm phần web theo bản 1:** giữ, thêm câu kiểm và thuật toán chọn câu ở trên; đổi giá trị sao không cần sửa code.
- **Hạn giữ nguyên:** M1 Thứ 4 16/12, 22:00; M2 Thứ 7 19/12, 22:00.
