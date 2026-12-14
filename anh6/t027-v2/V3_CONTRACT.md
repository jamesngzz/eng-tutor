# Bản 3 · hợp đồng database ↔ web (14/12)

Spec gốc: `T027_v3_SAO_VA_MUC_TIEU.md` (cùng thư mục). Migration: `supabase/migrations/184_anh6_rules_v3.sql` (coordinator viết).
Mọi số đọc từ server; web không viết cứng số sao, trần, tỉ giá.

## Đổi ở anh_boot (thêm/đổi khoá)
- `rules`: `{kind: amount}` như cũ, có thêm `mission_week, exam_set_rec, exam_set_free, paper_home, paper_exit, paper_level2, paper_level3, paper_mock, review(1), kp_mastered(0), lapse(0), exam_set_bonus(0)`.
- `settings` thêm: `daily_cap` (9), `star_vnd` (2000), `rules_version` (3), `week_goals`, `class_goal`, `exam_weights`.
- `team`: **bỏ** (null). Mục tiêu mới lấy qua `anh_goals`.
- `rate_change`: `{from: <số dư trước>, to: <số dư sau>}` nếu em có dòng `rate:2026-12`, không thì null (màn 4.1 trang 3).
- `today_cap`: `{used, cap}`: sao luyện đề hôm nay (exam_set_rec + exam_set_free + review) / trần.

## RPC mới (em, `authenticated`; p_token bỏ qua như mọi hàm anh_*)
- `anh_recommend(p_token) → {day, skills:[sk1, sk2], mission_done:bool}`. Server tính và GHI một event `recommend_shown {skills, day}` (cid `rec:<day>`) lần đầu trong ngày; gọi lại trả đúng danh sách đã ghi. Web hiện thẻ "Gợi ý hôm nay" từ đây và gửi `set_start {recommended: sk in skills}` khi bắt đầu bộ.
- `anh_goals(p_token) → {week:{start, end, days_left, mission_days, mission_target, home, home_target, kp_up, kp_up_target, done}, klass:{deadline, days_left, my_l2, per_student_l2, class_l3, class_l3_target, students_ok, students_total}}`. Không trả số của bạn khác. Khi `week.done` lần đầu trong tuần, server ghi event `week_goal_done` (cid `wg:<thứ 2>`), web chỉ hiện huy hiệu.

## Xin sao (vẫn `anh_claim_stars(p_token, kind, key, evidence_cid)`)
- **Nhiệm vụ**: `kind 'mission'`, key `mission:<ngày VN>`, bằng chứng `mission_finish` (như bản 2: `payload.key`, `done`, `assignment_id`, `day`). Server kiểm điều kiện 2.2 (đủ câu kiểm, ≥ 8 câu luyện hoặc ≥ 8 phút active_ms, < 20% làm vội; pool rỗng → tối thiểu 3). Kết quả trả thêm `week_bonus: n` (0 hoặc 5) khi vừa đủ ngày thứ 4 trong tuần (server tự ghi `mission_week`, key `week:<thứ 2>`).
- **Bộ đề**: web vẫn xin `kind 'exam_set'`, key `set:<ts>`, bằng chứng `set_finish` như cũ. Server tự quyết `exam_set_rec` / `exam_set_free` / 0 và ghi `kind` thật vào lịch sử. Trả `{delta, reason, set_kind:'rec'|'free'|null, why:'no_mission'|'few_new'|'cap'|null}`.
  - chưa xong nhiệm vụ hôm nay (khi em có nhiệm vụ web hôm nay) → 0, why `no_mission`;
  - câu tính được (chưa từng gặp ở mọi chế độ, không vội) < 70% → 0, why `few_new`;
  - đủ trần → 0, why `cap`.
  - Bộ "Từ vựng mỗi ngày" (TUVUNG) đi cùng luật (thường là bộ tự chọn).
- **Ôn**: câu ôn nằm trong phần câu kiểm của nhiệm vụ: `answer` có `mode:'web_check'`, `review:true`, `kp`, `stage` (2 hoặc 3). Sau đó web xin `kind 'review'`, key `rev:<KP>:<stage>[:<vòng>]` như cũ, bằng chứng `review_done` với `payload.ok` đúng hay sai đều được (server không còn đòi `ok=true`). 1 sao, tính trần. Sai → không trừ sao (lapse = 0).
- `kp_mastered`: vẫn gửi như cũ (0 sao).

## Sự kiện web phải ghi (log_events như cũ)
`rules_ack {version}`, `set_start {skill, recommended}`, `star_toast {kind, delta, reason}`, `goal_view {which}`.

## Trang chị (RPC giáo viên)
- `anh_set_rule(p_kind text, p_amount int)`, `anh_set_setting(p_key text, p_value jsonb)` (chỉ các khoá `daily_cap, star_vnd, week_goals, class_goal, exam_weights`) → ghi bảng `rules_edits(at, by_email, what, from, to)`.
- `anh_grant_mock(p_code text, p_session text) → int` (sao `paper_mock`, key `mock:<buổi>`).
- View `v_anh_star_week(student_code, week_start, kind, n, stars)`; view `v_anh_goals_chi` (mỗi em: tiến độ tuần + số mục mức ≥ 2; cả lớp: số mục mức 3).
- `anh_grant_home` (đã có) trả 2 sao theo luật mới.
