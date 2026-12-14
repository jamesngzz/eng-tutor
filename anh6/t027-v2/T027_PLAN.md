# T-027 · Vòng học lớp – web cho Anh 6: kế hoạch kỹ thuật cho Claude Code

**Bản 2** · 14/12/2026, 14:30 · Người đọc: Claude Code (làm), chị Nam (duyệt). Đổi gì so với bản 1: xem `CHANGES.md`.
Quyết định gốc: D-021 (dùng chung database), D-024 (web chỉ ra chỗ nghi, lớp xác nhận), D-025 (nhiệm vụ riêng và luật sao mới).
Nền: bản P0.5 đang chạy (T-024 đã xong) theo `anh6/PLAN.md`. Tài liệu này **chỉ thêm** vào bản đó.

**Hạn**
- **M1 · Thứ 4 16/12, 22:00:** nhiệm vụ riêng trên web + bảng kế hoạch + 140 câu mới + luật sao mới. Các em làm nhiệm vụ từ tối 16/12.
- **M2 · Thứ 7 19/12, 22:00:** bài giấy (nhập, chị xác nhận, ghi vào `events`), mức thạo, trang chị, xuất dữ liệu tuần cho Claude. Kịp nhập bài buổi 20/12.

---

## 0. Vì sao làm

Dữ liệu web 07–13/12 và bài giấy 13/12 cho thấy:
1. **Web báo "thạo" mà trên giấy sai.** Câu mới trên giấy, không có lý thuyết, mỗi em chỉ đúng 2–3 câu ở các mục web đã báo thạo.
2. **Hết câu mới.** Phần lớn mục được giao đã bị em làm hết câu tự gõ: A6-01 còn **0** câu mới ở cả 5 mục. Thạo giả đến từ làm lại câu đã gặp.
3. **Sao kéo em về câu dễ.** Em tự chọn bộ trắc nghiệm dễ rồi dừng ở trần sao.
4. **Chưa ghi được quyết định dạy.** Mình biết em làm gì, nhưng không ghi chị quyết định dạy lại gì, giao gì, và việc đó có hiệu quả không.

Vòng tuần cần chạy được:

```
T2–T6  em làm "nhiệm vụ hôm nay" trên web (mục chị giao, câu mới, tự gõ) + viết 3 câu ra giấy, chụp gửi Zalo
T6     chị bấm "Copy dữ liệu tuần cho Claude" → Claude đề xuất kế hoạch + soạn phiếu → file plan_*.json
T7     chị nhập file, duyệt kế hoạch (bấm Duyệt / Bỏ từng việc)
CN     buổi lớp → chị chụp bài → Claude đọc ảnh → file paper_*.json → chị nhập, xem các dòng được đánh dấu, bấm Xác nhận
       → câu giấy vào `events`, mức thạo cập nhật, sao giấy tự cộng → tuần sau
```

## 1. Có gì trong gói

| File | Là gì | Trạng thái |
| --- | --- | --- |
| `supabase/migrations/130_anh6_loop.sql` | Bảng, view, hàm, quyền, luật sao mới | **Đã chạy được** trên Postgres 16 với dữ liệu web thật (3.689 event) |
| `supabase/migrations/131_anh6_catalog_seed.sql` | 41 mục kiến thức (loại, phạm vi) + 31 mã lỗi | Đã chạy |
| `supabase/migrations/132_anh6_loop_v2.sql` | **Bản vá v2:** câu kiểm web vào mức thạo, sao mức 3, luật sao cắt mạnh. Chạy sau 130, 131 | Đã chạy, test xanh |
| `supabase/tests/000_stub_existing.sql` | Mô phỏng tối thiểu schema đang chạy, **chỉ để test cục bộ** | Không chạy trên project thật |
| `supabase/tests/130_anh6_loop_test.sql` | 8 nhóm test: nhập, xác nhận idempotent, mức thạo, sao, sửa sau xác nhận, quyền, bài viết ở nhà, câu kiểm web | **Xanh** |
| `run_local_test.sh` | Dựng lại từ đầu và chạy test | |
| `seed/paper_2026-12-13.json` | Buổi 13/12: 148 câu giấy của A6-01..03 | Lô nhập đầu tiên |
| `seed/plan_2026-w51.json` | Kế hoạch tuần 15–20/12: 20 việc dạy, 8 bài giao, 5 ghi chú | Lô nhập đầu tiên |
| `seed/items_w51.json` | **140 câu mới**, 10 câu × 14 mục, cùng định dạng `items.csv` | Thêm vào nội dung web |
| `seed/kps.json`, `seed/error_codes.json` | Nguồn của 131 | |
| `tools/build_seed.py`, `tools/items_w51.py`, `tools/paper_rows_raw.json` | Script sinh seed (để tham khảo, không deploy) | |

**Bắt buộc trước khi chạy trên project thật:** đối chiếu với schema thật và ghi khác biệt vào `anh6/PLAN.md` › Ghi chú triển khai. Ba chỗ đã biết cần kiểm:
1. Tên helper kiểm tra token. Migration gọi `anh_student_by_token(p_token)`; thay bằng helper mà các hàm `anh_*` đang dùng.
2. Ràng buộc unique của `events`. Migration dùng `on conflict (student_code, cid)`; theo ràng buộc thật. `events.cid` và `sid` là **text** (có giá trị như `ev:diag`).
3. Cột của `star_ledger` và hàm `anh_claim_stars`: kind `mission` cần bằng chứng `mission_finish` có `payload.done = true` và đúng `assignment_id` đang active.

## 2. Database (đã viết, xem SQL)

**Bảng mới**

| Bảng | Một dòng là | Ai ghi |
| --- | --- | --- |
| `kps` | Một mục kiến thức: `kind` (rule / structure / reasoning / phon / vocab), `scope` (hk1 / hk1_plus / clc) | Seed |
| `error_codes` | Một mã lỗi, gắn nhóm A2 (K C A P B T) của `system-design.md` | Seed |
| `class_sessions` | Một buổi học | `anh_import_paper` |
| `paper_items` | Một câu in trên phiếu: `mode`, `theory_visible`, `kp`, đáp án. Mã câu in ở lề phiếu | `anh_import_paper` |
| `paper_staging` | Kết quả Claude đọc ảnh, chờ chị xác nhận: `verdict` R/P/W/B/X, `error_codes[]`, dấu chị chấm, `conf`, `mark_conflict` | `anh_import_paper`, chị sửa |
| `observations` | Một ghi chú của chị về em: thái độ, động lực, sở thích, chiến lược | Chị, Claude |
| `plan_items` | Một quyết định dạy cho một em × một mục: `reteach` / `web_practice` / `paper_write` / `maintain` / `attitude`, kèm lý do, bằng chứng, ngày kiểm lại, kết quả | Claude đề xuất, chị duyệt |
| `assignments` | Một bài giao: kênh `web` / `paper`, các mục, `spec`, từ ngày – đến ngày, trạng thái | Claude đề xuất, chị duyệt |

**Câu giấy nằm trong `events`.** `anh_confirm_paper` ghi mỗi câu thành `kind = 'answer'` với payload như câu web, thêm:
`source = 'paper'`, `mode` ∈ `paper_check` / `paper_practice` / `paper_exit` / `paper_free` / `paper_home`, `theory_visible`, `verdict`, `error_codes`, `teacher_mark`, `self_fix`, `conf`, `reviewed_by`. `cid` = md5 của (mã câu, mã em) nên xác nhận lại không trùng. Sửa sau khi xác nhận **không sửa event cũ**: ghi `answer_amend` trỏ về `cid` cũ.

**View**
- `v_anh_answers_all`: mọi câu web và giấy, đã áp bản sửa, có `seen_before`.
- `v_anh_kp_level`: mức 0–4 cho từng em × mục (luật ở mục 4).
- `v_anh_plan_board`: mỗi việc dạy kèm mức hiện tại và số câu đã làm từ ngày bắt đầu.
- `v_anh_mission_days`: mỗi em mỗi ngày đã xong nhiệm vụ web chưa, đã nộp bài viết chưa.

**Hàm giáo viên:** `anh_import_paper`, `anh_review_paper`, `anh_confirm_paper`, `anh_amend_paper`, `anh_import_plan`, `anh_decide_plan`, `anh_decide_assignment`, `anh_close_plan`, `anh_add_observation`, `anh_grant_home`.
**Hàm học sinh:** `anh_missions(p_token)` trả nhiệm vụ đang active hôm nay và danh sách câu em đã gặp.

**Quyền:** Supabase mặc định cấp quyền cho `anon`/`authenticated` trên bảng và hàm mới, nên migration **thu hồi tường minh** rồi cấp lại đúng vai trò. Test đã mô phỏng mặc định này.

## 3. Web học sinh (M1)

1. **Thẻ "Nhiệm vụ hôm nay" trên đầu trang chủ** (từ `anh_missions`).
   - Ghi tên các mục bằng chữ em hiểu, số phút, đã xong hôm nay chưa.
   - Nút Bắt đầu. Xong rồi thì thẻ chuyển thành "Đã xong hôm nay".
2. **Màn làm nhiệm vụ: kiểm trước, luyện sau.** Thuật toán chọn câu thay cho cách cũ (em tự chọn bộ, máy ưu tiên câu em hay đúng):
   - **Bước A · Câu kiểm (`mode = 'web_check'`):** mỗi mục trong `assignment.kps` một câu, **trước khi luyện**.
     - Câu chưa gặp, tự gõ.
     - Không gợi ý, không nút lý thuyết, không cho làm lại, không hiện đúng/sai cho tới hết bước A.
     - Đây là phép đo sạch duy nhất trên web: em phải nhớ lại sau ít nhất 1 ngày, không có gì nhắc.
     - Câu kiểm sai thì mất mức thạo giấy trước đó (xem mục 4). Câu kiểm đúng không cộng sao.
   - **Bước B · Luyện:** chỉ các mục có câu kiểm sai, hoặc mức thạo < 2.
     - Câu chưa gặp; không bao giờ lặp một câu trong cùng nhiệm vụ.
     - Câu đã gặp chỉ được dùng lại sau ≥ 2 ngày, có `seen_before = true`, không tính thạo.
     - Chọn câu khó trước: câu viết lại, câu sửa lỗi, rồi mới tới câu điền. Trắc nghiệm chỉ dùng cho mục ngữ âm (`kind = 'phon'`).
     - Xen kẽ các mục, không làm hết mục này mới sang mục kia.
     - Vòng sửa lỗi giữ nguyên engine hiện tại (sai → "em xem lại" → làm lại).
   - **Dừng** khi đủ `spec.minutes` phút hoạt động hoặc `spec.max_items` câu.
   - **Hết câu chưa gặp ở một mục** thì chuyển sang mục khác; hết hẳn thì kết thúc sớm và log `mission_pool_empty`. Claude bổ sung câu mỗi tuần theo `item_pool` trong file xuất.
   - **Menu bộ dạng đề và luyện tự do** vẫn mở, nhưng chỉ sau khi xong nhiệm vụ trong ngày, và không cho sao.
3. **Màn kết thúc.** Số câu đúng ngay, và lời nhắc viết giấy lấy từ `spec.finish_prompt`, kèm "Chụp gửi chị qua Zalo trước 21:00".
4. **Sự kiện mới.**
   - Câu kiểm ghi là `answer` với `mode = 'web_check'`, `hints = 0`, `sol = false`.
   - `mission_start {assignment_id, kps}`.
   - `mission_finish {assignment_id, done: true, n, first, first_pct, active_ms}`.
   - `mission_pool_empty {assignment_id, kp}`.
   - Mỗi `answer` trong nhiệm vụ thêm `mission_id` và `seen_before`.
5. **Không tính thạo từ câu đã gặp.** Ở mọi chế độ, câu có `seen_before = true` không được cộng vào chuỗi "đúng ngay 3 lần" để ra `kp_mastered`.
6. **Đổi chữ "Vững".** Ở trang em: "Làm tốt trên web, chị sẽ kiểm tra trên lớp". Ở `chi.html`: "Nghi thạo (web)".
7. **Thêm 140 câu** từ `seed/items_w51.json` vào `content.js`.
   - Golden: thêm đầu vào cho câu mới (đáp án chuẩn được chấp nhận).
   - Câu cũ phải giữ kết quả y hệt.
   - Đây là thay đổi hành vi có chủ đích; ghi vào Ghi chú triển khai.
8. **Sao: trả cho việc học đã xác nhận, không trả cho khối lượng.** Xong nhiệm vụ trong ngày thì gọi `anh_claim_stars('mission', 'mission:<ngày VN>', <cid mission_finish>)`. Luật mới (`reward_rules`, chị đổi số được, không cần sửa code):

| kind | Sao | Ghi chú |
| --- | --- | --- |
| `mission` | 1 | Một lần mỗi ngày, cần `mission_finish`. Chỉ để giữ thói quen |
| `paper_home` | 1 | Chị bấm "Đã nhận bài viết" |
| `paper_exit` | 2 | Đạt phiếu cuối buổi (≥ 2/3), tự cộng khi xác nhận |
| `paper_level2` | 2 | Lần đầu một mục đúng trên giấy không cần lý thuyết |
| `paper_level3` | 3 | Một mục vẫn đúng sau ≥ 7 ngày (mức 3) |
| `kp_mastered`, `exam_set`, `exam_set_bonus`, `review` (web) | **0** | Đây là nguồn lạm phát: 7 ngày qua chiếm 277/312 sao kiếm trên web |

   Ước tính một tuần học đều: tối đa 5 + 5 + 2 + khoảng 6 (3 mục lên mức 2) ≈ 18 sao, thường 8–12. Trước đây A6-01 kiếm khoảng 23 sao/ngày.

## 4. Mức thạo (D-024), đã viết trong `v_anh_kp_level`

"Không hỗ trợ" = câu giấy làm khi trang không có lý thuyết, **hoặc câu kiểm trên web** (`web_check`). **Lần thất bại không hỗ trợ gần nhất (sai, đúng một phần, bỏ trống) xoá mọi thành công trước nó.** Nhờ vậy web vẫn bắt được em quên, dù chỉ giấy mới cho lên mức 2.

| Mức | Điều kiện, tính từ sau lần thất bại không hỗ trợ gần nhất |
| --- | --- |
| 0 | Chưa có bằng chứng nào |
| 1 · Nghi thạo | Đúng ngay trên web ở câu chưa gặp, câu kiểm web đúng, hoặc đúng trên giấy khi có lý thuyết |
| 2 · Thạo lần đầu | ≥ 1 câu giấy không hỗ trợ đúng |
| 3 · Thạo | Đạt 2, và các câu đúng không hỗ trợ (giấy hoặc câu kiểm web) trải ≥ 7 ngày |
| 4 · Dùng được | Đạt mức 3 và có câu tự đặt không hỗ trợ đúng |

Kết quả với dữ liệu thật, đã có trong test: A6-01 PHV = 2 (sai đầu buổi, đúng phiếu cuối); A6-01 INT = 0; A6-01 RWC = 1; A6-03 CONJ = 0; A6-03 ADJ = 2.

## 5. Trang chị `chi.html` (M2; phần Kế hoạch và Nhận bài viết cần ở M1)

1. **"Nhập file từ Claude".** Chọn hoặc dán file JSON.
   - Có khoá `answers` thì gọi `anh_import_paper`; có khoá `plan_items` thì gọi `anh_import_plan`.
   - Hiện kết quả trả về: số câu, số dòng cần xem.
2. **Kế hoạch tuần.**
   - Bảng `v_anh_plan_board` theo từng em: mục, việc, chi tiết, lý do, mức hiện tại, số câu đã làm từ ngày bắt đầu.
   - Nút Duyệt / Bỏ (`anh_decide_plan`). Bài giao không gắn việc dạy thì có nút riêng (`anh_decide_assignment`).
   - Đến ngày kiểm lại: chọn Tiến / Giữ / Lùi kèm ghi chú (`anh_close_plan`).
3. **Bài giấy.**
   - Chọn buổi. Mặc định chỉ hiện các dòng `conf <> 'H'` hoặc `mark_conflict`, có nút "Xem tất cả".
   - Mỗi dòng: câu, đáp án, em viết, dấu chị chấm, kết quả, mã lỗi. Sửa bằng `anh_review_paper`.
   - Nút "Xác nhận cả buổi" (`anh_confirm_paper`), báo số câu đã ghi và số sao đã cộng.
   - Sau xác nhận vẫn sửa được (`anh_amend_paper`).
4. **Hằng ngày.**
   - Lưới em × ngày từ `v_anh_mission_days`: đã xong nhiệm vụ web chưa, đã nộp bài viết chưa.
   - Nút "Đã nhận bài viết" (`anh_grant_home`).
5. **Mức thạo.** Ma trận em × mục dùng `v_anh_kp_level`, thay cho kết luận "Vững" của web. Tô màu theo mức 0–4; mục CLC có nhãn riêng.
6. **Ghi chú.** Mỗi em một ô nhập nhanh (`anh_add_observation`).
7. **"Copy dữ liệu tuần cho Claude".** Một JSON `app: "anh6-loop-export", v: 1` gồm:
   - `kp_level` (toàn bộ);
   - `answers` từ ngày chọn (mặc định 7 ngày, cả web lẫn giấy, mỗi câu: em, ngày, source, mode, id, kp, kết quả, đáp án em viết, mã lỗi, `seen_before`);
   - `plan_board`;
   - `mission_days`;
   - `observations`;
   - `item_pool`: mỗi em × mục còn bao nhiêu câu tự gõ chưa gặp.

   Nút cũ "Copy dữ liệu gộp cho Claude" giữ nguyên.

## 6. Kiểm thử (điều kiện xong)

1. `run_local_test.sh` xanh trên máy local, rồi chuyển các test sang pgTAP trong CI, chạy trên schema thật thay vì stub.
2. Golden cũ giữ nguyên; golden mới cho 140 câu.
3. **e2e (A6-99):**
   - chị nhập `plan_2026-w51.json` (sửa mã em sang A6-99 trong fixture);
   - duyệt;
   - em mở link thấy nhiệm vụ;
   - làm đủ 10 phút chỉ gặp câu chưa gặp, toàn câu tự gõ;
   - xong thì +1 sao, làm lại cùng ngày không cộng nữa; bộ dạng đề làm thêm không cộng sao;
   - chị bấm "Đã nhận bài viết" thì +1 một lần.
4. **e2e bài giấy:** nhập `paper_2026-12-13.json` → 12 dòng cần xem → sửa một dòng → xác nhận → `v_anh_answers_all` có 148 câu giấy → xác nhận lần hai không đổi gì.
5. `kp_mastered` không phát ra khi chuỗi đúng có câu `seen_before`.
6. **Câu kiểm:** không có gợi ý, nút lý thuyết, nút làm lại; câu kiểm sai làm `v_anh_kp_level` tụt về 0 hoặc 1 (đã có test SQL số 8); một nhiệm vụ không có câu nào lặp.
7. Không lỗi console; thử trên Android thật.

## 7. Triển khai

1. Chạy 130 → 131 → 132 trên project thật (cách đã dùng ở T-024). Đã chạy 130, 131 của bản 1 thì chỉ chạy thêm 132.
2. Deploy web.
3. Chị đăng nhập `chi.html` → Nhập file `paper_2026-12-13.json` → xem 12 dòng → Xác nhận.
4. Nhập `plan_2026-w51.json` → Duyệt.
5. Báo các em: từ tối 16/12 mở web là có nhiệm vụ.

## 8. Ngoài phạm vi
- Claude đọc ảnh tự động trong app: chị gửi ảnh vào chat, Claude trả file JSON. P1 mới đưa vào Edge Function.
- Báo cáo phụ huynh, điểm thi thật (`exam_results`): sau thi.
- Áp dụng cho Toán: bảng đã có cột `app`; nối Toán sau khi Anh chạy ổn 1 tuần.

## Ghi chú triển khai
(Claude Code ghi thêm vào đây.)
