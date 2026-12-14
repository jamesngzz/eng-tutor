# Bản 4 · hợp đồng database ↔ web (14/12, M1)

Spec: `T027_v4_HAI_TRU.md` (cùng thư mục). Migration: `supabase/migrations/186_anh6_v4.sql` (coordinator viết).
Quyết định của chị (14/12) đã chốt, ghi đè spec khi khác:
- **A2:** hàng luyện rỗng → lấy mục "chắc trên web" mà mức giấy < 2; vẫn rỗng → mục trọng số cao nhất.
- **A3 (ba bậc):** "đứt chuỗi có tính" = câu SAI ở câu kiểm / câu ôn / câu đề (bộ đề, đề thi thử) / câu giấy không lý thuyết, khi mục đang có chuỗi ≥ 1 hoặc đang "chắc". Sai lúc luyện (phần ②, luyện thêm) chỉ đưa chuỗi về 0, KHÔNG tính là đứt chuỗi.
  Đứt lần 2 trong 7 ngày → cần 4 câu + **bắt buộc ôn lý thuyết** (thẻ bài học + 3 câu vừa sai) trước khi luyện mục đó. Đứt lần 3 sau khi đã ôn lý thuyết → cờ **"cần chị giảng"**.
- **A4 (chống quá tải):** phần ① tối đa 3 câu kiểm + 5 câu ôn; phần ② tối đa 3 mục, dừng ở 8 câu hoặc 7 phút (cái nào tới trước); phần ③ 5 câu. Bài giao của chị chỉ dùng để chọn mục (ưu tiên cao nhất), không kéo dài nhiệm vụ. Bài giao nhiều mục → xoay vòng 3 mục/ngày.
- **Bài viết không có sao** (paper_home = 0). Phần ④ chỉ nhắc (T4, T6), không sao.
- Màn luật mới: thay nội dung màn bản 3 bằng luật bản 4 (`rules_version` = 4). Các em chưa ai xem bản 3.
- Ngày = ngày giờ VN; không xử lý đặc biệt quanh nửa đêm.
- Đề thi thử: M2 (không làm ở M1).

## Sao bản 4 (reward_rules)
| kind | sao | key | ghi chú |
|---|---|---|---|
| mis_p1 / mis_p2 / mis_p3 | 1 / 1 / 1 | `p1:<ngày>` … | em xin, bằng chứng event `mission_part` |
| chest | 2 | `chest:<ngày>` | server tự ghi khi xong mọi phần của ngày (T7/CN: ① và ③) |
| streak3 / streak5 | 5 / 5 | `wk3:<thứ 2>` / `wk5:<thứ 2>` | server tự ghi: 3 / 5 ngày có rương trong tuần T2–CN |
| exam_set (em xin) → exam_set_rec / exam_set_free | 2 / 1 | `set:<ts>` | trần **6**/ngày (`daily_cap` = 6); ≥ 70% câu chưa từng gặp, không vội; **sao chờ** nếu chưa có rương hôm nay |
| review, mission, mission_week, kp_mastered, lapse, paper_home | 0 | | giữ cho dữ liệu cũ |
| diag, clc, paper_exit, paper_level2/3, paper_mock | 5, 5, 4, 3/5, 5 | | như cũ; mức 2/3 còn được cộng mỗi lần em mở web (anh_boot) |

**Sao chờ:** cột mới `star_ledger.pending boolean`. Bộ đề làm khi chưa có rương hôm nay → dòng `delta = 0, requested = n, pending = true`, lý do "… (chờ: xong nhiệm vụ hôm nay để nhận)". Khi rương hôm nay được ghi → mọi dòng chờ của hôm nay thành `delta = requested, pending = false`. Qua ngày thì dòng chờ giữ `pending = true, delta = 0` (web hiện "đã mất"). Trần 6 tính trên cả sao đã nhận lẫn sao chờ của ngày.

## RPC em
### `anh_today(p_token)` → nhiệm vụ hôm nay (thay `anh_missions` cho web; `anh_missions` vẫn còn)
```
{ day, weekend: bool, parts: [1,2,3] | [1,3],
  checks:   [{kp, reason}],            // ≤ 3, câu kiểm phần ①
  reviews:  [{kp, stage}],             // ≤ 5, đến hạn theo giờ server; trùng mục câu kiểm thì câu kiểm = câu ôn (web không hỏi 2 câu)
  practice: [kp…],                     // ≤ 3, phần ②
  kp_state: {KP: {chain, need, days, solid, solid_at, breaks7, lesson, flag, in_queue, reasons:[…]}},   // mọi mục có dữ liệu
  writing:  {due: bool, prompt},       // phần ④ (T4, T6): nhắc, không sao
  assigned: {id, kps, finish_prompt} | null,
  done:     {p1, p2, p3, chest},       // theo sổ sao (server là nguồn đúng)
  pending:  [{reason_key, requested, kind, day}],   // sao chờ hôm nay (+ của ngày trước: đã mất)
  week:     {chest_days, streak3, streak5},
  seen_items: [id…], levels: {kp: level}, kp_info: {kp: {name, kind, scope}} }
```
Kế hoạch trong ngày (checks/reviews/practice/weekend) được chốt ở lần gọi đầu và lưu thành event `mission_plan` (cid `plan:<ngày>`); gọi lại trả đúng kế hoạch đó, chỉ `kp_state`, `done`, `pending`, `week` là tính lại.
`reasons`: `assigned`, `exam` (mở lại do sai ≥ 2 câu đề chưa gặp trong 7 ngày), `diag` (HONG/CHUA/AU), `break` (đứt chuỗi ở câu kiểm/ôn/giấy), `fallback`.

### Xin sao từng phần: `anh_claim_stars(p_token, 'mis_p1'|'mis_p2'|'mis_p3', 'pN:<ngày>', 'ev:pN:<ngày>')`
Bằng chứng: event `mission_part {key:'pN:<ngày>', part:N, day}` (cid `ev:pN:<ngày>`). Server kiểm, theo kế hoạch đã lưu của ngày đó:
- **①:** mỗi mục trong `checks` có ≥ 1 answer `mode:'web_check'` hôm đó (kp), mỗi mục trong `reviews` có ≥ 1 answer `web_check` + `review:true` (kp) — trừ mục web đã báo `mission_pool_empty {kp}` hôm đó. Câu kiểm KHÔNG tính vội.
- **②:** answers hôm đó có `part:2`: ≥ 8 câu, hoặc tổng `active_ms` ≥ 7 phút, hoặc mọi mục `practice` đã báo `mission_pool_empty` (khi đó số câu đã làm bao nhiêu cũng được). Vội < 20% số câu phần ②.
- **③:** answers hôm đó có `part:3` ≥ 5, hoặc event `mission_pool_empty {kp:'VOCAB'}` hôm đó.
- Trả thêm `{chest: n, streak: n, converted: n}` khi vừa mở rương / đủ chuỗi / cộng sao chờ. Lỗi: `no_evidence` + hint `check` | `few` | `rush` | `not_planned` (phần không có trong kế hoạch ngày đó, ví dụ ② ngày CN).

### Payload `answer` (mới)
- mọi câu trong nhiệm vụ: `day`, `part` (1/2/3), `mission_id: 'day:<ngày>'`; câu kiểm `mode:'web_check'` (+ `review:true, stage` nếu là câu ôn); phần ② `mode:'kp'`; phần ③ `mode:'vocab'`.
- mọi câu: `item_t` (loại câu: txt/mcq/err/ord; KHÔNG dùng `t` — `t` là mốc thời gian của event), `kp` = mục chính, `kps` = mọi mục gắn (câu đề có gắn mục, file `item_kps.js`), `seen_before`.
- "Luyện thêm chỗ hổng" sau nhiệm vụ: `mode:'kp'`, không có `part`.

## Luật đếm "hoài nghi" (server tính trong `anh__kp_state`, web làm theo cùng luật để hiện số ngay)
- Câu **tính được**: chưa từng gặp (lần đầu em trả lời câu đó), đúng ngay, không vội, câu tự gõ (`t` txt/ord; mục phát âm kind `phon`: được cả trắc nghiệm). Câu đề có gắn mục: tính cho mục chính.
- `chain` +1 với mỗi câu tính được; **sai bất kỳ câu nào của mục** (trừ câu đã gặp) → `chain = 0`.
- `need` = 3, hoặc 4 nếu `breaks7 ≥ 2`. **Chắc** khi `chain ≥ need` và các câu trong chuỗi rải ≥ 2 ngày khác nhau.
- `breaks7` = số lần đứt chuỗi có tính (A3) trong 7 ngày. `lesson` = true khi breaks7 ≥ 2 và chưa có event `lesson_view {kp}` sau lần đứt thứ 2. `flag` = true khi có lần đứt sau khi đã xem bài học đó.
- Mục đang **chắc** mất chắc khi: sai câu kiểm / câu ôn / câu giấy không lý thuyết (1 câu), hoặc sai ≥ 2 câu đề chưa gặp gắn mục đó trong 7 ngày.
- Mục "thạo" cũ (event `kp_mastered` trước bản 4) được coi là chắc từ lúc đó.
- Ôn: chắc lúc T → ôn lần 1 đến hạn T + 2 ngày (−6 giờ); làm câu ôn lần 1 lúc T1 (đúng) → lần 2 đến hạn T1 + 5 ngày; xong lần 2 thì hết lịch. Ôn sai → mất chắc.

## Trang chị
- `anh_decide_redemption(p_id, 'given'|'cancelled', p_note)` (đã có) · `anh_adjust_stars(p_code, p_delta, p_reason)` (đã có).
- View `v_anh_kp_state_chi(student_code, kp, chain, need, solid, breaks7, lesson, flag, in_queue, reasons)`: cờ "cần chị giảng", hàng luyện từng em.
