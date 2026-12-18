-- w52 · chấm lại bài làm cũ trên project thật (HUONG_DAN_TECH_w52 §2.1 và §3, chị duyệt 18/12).
-- Danh sách sinh bằng cách chạy engine MỚI và engine cũ (13bac90) trên mọi dòng của export 18/12
-- (2_BaiLam.csv 689 dòng + 1_DeThiThu.csv): chỉ những lượt engine mới chấm ĐÚNG mà engine cũ chấm SAI (lần gõ đầu).
-- Không có lượt nào đổi đúng → sai. Không đoán: mỗi dòng khớp theo mã em + mã câu + câu em gõ + giờ (±5 giây).
--
-- A. Câu "Câu có 1 lỗi" (engine.js ERR1) — 5 lượt luyện (nhiệm vụ ②), tất cả lần đầu W → nay đúng ngay (R):
--    A6-01  INT-29   15/12 16:28:00  "far more peaceful"   (đáp án far)
--    A6-04  INT-29   15/12 15:58:42  "far more peaceful"   (đáp án far)
--    A6-04  SUP-29   16/12 20:31:10  "cheapest"            (đáp án the cheapest)
--    A6-04  ADV-27   16/12 20:31:46  "usually crowded"     (đáp án is usually)
--    A6-04  ADV-30   16/12 20:33:42  "go"                  (đáp án doesn't usually go)
-- B. Bài xác nhận BE của A6-01 (17/12): KC-20261217-BE-04 "is" (đề cũ "Where ____ the school bus stop in the morning?")
--    → đúng; thêm một sự kiện knowledge_check_finish đã chấm lại (8/10 → 9/10, đạt), ts = bài cũ + 1 ms, cid w52:kcfix:<check_id>.
--    Trang chị chỉ hiện bản mới nhất của mỗi check_id. Web em tự chấm lại bản lưu trên máy (knowledge_check.js KC_W52).
-- C. Bài xác nhận CONJ của A6-03 (17/12): 4 câu nối câu em hiểu nhầm yêu cầu (gõ một từ) → KHÔNG tính:
--    KC-20261217-CONJ-05 (18:32:43), -10 (18:32:57), -06 (18:33:06), -09 (18:33:11), cả 4 đều gõ "Although"/"because"/"so".
--    Đổi kind 'answer' → 'answer_void' (payload.void = "w52"): mọi hàm đếm chuỗi / "đã gặp" (seen_items) / view chỉ đọc kind 'answer',
--    nên 4 lượt này không đếm, không làm đứt chuỗi, và 4 câu được ra lại. knowledge_check_finish 6/10 của bài đó → 'knowledge_check_finish_void'
--    (web em mở lại bài: giữ 6 câu đã đúng, làm 4 câu đề mới, nộp xong mới có kết quả mới cùng check_id). Hoàn tác: đổi kind ngược lại.
-- D. Câu gõ rác (§2.2): A6-01 RWC-22 18/12 20:25:04 gõ "df" (ô ① kiểm) → payload.rush = true (rush_why "short") + một cờ
--    flag {reason:"RUSH"} cho chị. Migration 192 bỏ qua câu rush khi đếm chuỗi, nên lượt này không còn làm đứt chuỗi / mất "chắc" RWC.
--    (Rà cả export bằng junkResp mới: chỉ có lượt này; 4 câu CONJ của A6-03 xử lý ở C.) CHẠY SAU migration 192.
--
-- Chuỗi "chắc" (anh__kp_state) tính lại từ events mỗi lần gọi, nên không cần bước tính lại riêng.
-- Bản lưu trên máy em (snapshots.state.attempts) KHÔNG sửa: chỉ dùng hiện lịch sử; chuỗi lấy từ server.
-- DRY RUN mặc định: file kết thúc bằng ROLLBACK. Xem các SELECT (mỗi dòng mục tiêu phải khớp đúng 1 sự kiện), đúng thì đổi thành COMMIT.
begin;

create temp table w52_fix(em text, item text, resp text, at_vn timestamp, grp text) on commit drop;
insert into w52_fix values
 ('A6-01', 'INT-29', 'far more peaceful', '2026-12-15 16:28:00', 'A'),
 ('A6-04', 'INT-29', 'far more peaceful', '2026-12-15 15:58:42', 'A'),
 ('A6-04', 'SUP-29', 'cheapest',          '2026-12-16 20:31:10', 'A'),
 ('A6-04', 'ADV-27', 'usually crowded',   '2026-12-16 20:31:46', 'A'),
 ('A6-04', 'ADV-30', 'go',                '2026-12-16 20:33:42', 'A'),
 ('A6-01', 'KC-20261217-BE-04',   'is',      '2026-12-17 17:16:36', 'B'),
 ('A6-03', 'KC-20261217-CONJ-05', 'Although','2026-12-17 18:32:43', 'C'),
 ('A6-03', 'KC-20261217-CONJ-10', 'Although','2026-12-17 18:32:57', 'C'),
 ('A6-03', 'KC-20261217-CONJ-06', 'because', '2026-12-17 18:33:06', 'C'),
 ('A6-03', 'KC-20261217-CONJ-09', 'so',      '2026-12-17 18:33:11', 'C'),
 ('A6-01', 'RWC-22',              'df',      '2026-12-18 20:25:04', 'D');

create temp table w52_hit on commit drop as
  select f.*, e.id as ev_id, e.cid, e.ts, e.payload->'resps'->>0 as resp_db,
         e.payload->>'first' as first_db, e.payload->>'check_id' as check_id
    from w52_fix f
    join events e on e.student_code = f.em and e.kind = 'answer' and e.payload->>'id' = f.item
                 and abs(extract(epoch from (e.ts - (f.at_vn at time zone 'Asia/Ho_Chi_Minh')))) <= 5
                 and lower(trim(coalesce(e.payload->'resps'->>0, ''))) = lower(f.resp)
                 and coalesce((e.payload->>'first')::boolean, false) = false;

-- KIỂM: 11 dòng, mỗi dòng n = 1 (n = 0: chưa thấy / đã chạy rồi; n > 1: trùng → dừng, không commit)
select f.grp, f.em, f.item, f.resp, f.at_vn, count(h.ev_id) as n, string_agg(h.cid, ' ') as cids
  from w52_fix f left join w52_hit h on h.em = f.em and h.item = f.item and h.at_vn = f.at_vn
 group by 1, 2, 3, 4, 5 order by 1, 2, 5;

-- chặn: dòng nào không khớp đúng 1 sự kiện → dừng cả file (không sửa gì)
do $$ begin
  if exists(select 1 from w52_fix f where (select count(*) from w52_hit h where h.em = f.em and h.item = f.item and h.at_vn = f.at_vn) <> 1) then
    raise exception 'w52 regrade: có dòng không khớp đúng 1 sự kiện (xem bảng KIỂM ở trên) — không sửa gì';
  end if;
end $$;

-- A + B: chấm lại thành đúng ngay
update events e set payload = e.payload
       || jsonb_build_object('first', true, 'correct', true, 'out', 'R', 'regraded', 'w52',
                             'regraded_from', jsonb_build_object('first', e.payload->'first', 'correct', e.payload->'correct', 'out', e.payload->'out'))
       || case when e.payload ? 'ok' then '{"ok": true}'::jsonb else '{}'::jsonb end
  from w52_hit h where h.ev_id = e.id and h.grp in ('A', 'B');

-- B: kết quả bài xác nhận BE của A6-01 chấm lại (đếm lại từ các câu trả lời của bài, sau khi sửa)
insert into events(student_code, cid, sid, ts, kind, payload)
select f.student_code, 'w52:kcfix:' || (f.payload->>'check_id'), null, f.ts + interval '1 millisecond', 'knowledge_check_finish',
       f.payload || jsonb_build_object('right', r.right_n, 'pass', r.right_n >= coalesce((f.payload->>'pass_min')::int, 9) and not r.any_seen,
                                       'regraded', 'w52',
                                       'regraded_from', jsonb_build_object('right', f.payload->'right', 'pass', f.payload->'pass'))
  from events f
  join (select distinct check_id from w52_hit where grp = 'B') b on b.check_id = f.payload->>'check_id'
  cross join lateral (select count(*) filter (where coalesce((a.payload->>'first')::boolean, false))::int as right_n,
                             bool_or(coalesce((a.payload->>'seen_before')::boolean, false)) as any_seen
                        from events a where a.student_code = f.student_code and a.kind = 'answer' and a.payload->>'check_id' = f.payload->>'check_id') r
 where f.student_code = 'A6-01' and f.kind = 'knowledge_check_finish'
on conflict (student_code, cid) do nothing;

-- C: bỏ 4 lượt CONJ của A6-03 và kết quả 6/10 của bài đó
update events e set kind = 'answer_void', payload = e.payload || '{"void": "w52"}'::jsonb
  from w52_hit h where h.ev_id = e.id and h.grp = 'C';
update events e set kind = 'knowledge_check_finish_void', payload = e.payload || '{"void": "w52"}'::jsonb
 where e.student_code = 'A6-03' and e.kind = 'knowledge_check_finish'
   and e.payload->>'check_id' in (select check_id from w52_hit where grp = 'C');

-- D: câu gõ rác → rush (không đếm chuỗi) + cờ RUSH cho chị
update events e set payload = e.payload || '{"rush": true, "rush_why": "short", "regraded": "w52"}'::jsonb
  from w52_hit h where h.ev_id = e.id and h.grp = 'D';
insert into events(student_code, cid, ts, kind, payload)
select h.em, 'w52:rush:' || h.cid, h.ts + interval '1 millisecond', 'flag',
       jsonb_build_object('k', 'flag', 'kp', e.payload->>'kp', 'id', h.item, 'reason', 'RUSH', 'why', 'short', 'resp', h.resp,
                          'answer_cid', h.cid, 'regraded', 'w52')
  from w52_hit h join events e on e.id = h.ev_id where h.grp = 'D'
on conflict (student_code, cid) do nothing;

-- SAU: các sự kiện đã đổi (mong đợi: 7 answer regraded (6 đúng + 1 rush), 1 knowledge_check_finish mới 9/10 pass, 1 flag RUSH,
--      4 answer_void, 1 knowledge_check_finish_void)
select student_code, kind, payload->>'id' as item, payload->>'first' as first, payload->>'rush' as rush, payload->>'regraded' as regraded, payload->>'void' as void,
       payload->>'right' as right_n, payload->>'pass' as pass, cid
  from events
 where (payload->>'regraded' = 'w52' or payload->>'void' = 'w52') and student_code in ('A6-01', 'A6-03', 'A6-04')
 order by student_code, ts;

rollback;   -- DRY RUN. Chạy thật: đổi thành  commit;
