-- 193 · bài về nhà bắt buộc: nạp (chị), tiến độ tính từ events (luật vội, câu chưa gặp, gán một câu cho một block),
-- mission/mock/verify, fallback đề thi thử, trễ hạn, thưởng một lần, sao tự chọn thành sao chờ tới khi xong. Quyền.
begin;
select plan(38);
-- 194 đặt ngưỡng chống vội = 0; test này vẫn kiểm cơ chế với ngưỡng cũ (trong giao dịch, rollback)
update app_settings set value = value || '{"typed_ms":4000,"mcq_ms":2000,"min_len":0.4}'::jsonb where key = 'hw_rules';

delete from homework_holds where student_code = 'A6-03';
delete from homework where student = 'A6-03';
delete from star_ledger where student_code = 'A6-03' and kind <> 'class_start';
delete from events where student_code = 'A6-03';

-- ===== quyền =====
set local role anon;
select throws_ok($$select anh_hw_status('x')$$, '42501', null, 'anon không gọi được anh_hw_status');
select throws_ok($$select anh_hw_set('{}')$$, '42501', null, 'anon không gọi được anh_hw_set');
select throws_ok($$select * from homework$$, '42501', null, 'anon không đọc được homework');
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000603","role":"authenticated"}', true);
select throws_ok($$select anh_hw_set('{"hw_id":"x"}')$$, 'P0001', 'not_teacher', 'em không nạp được bài');
select throws_ok($$select anh_hw_report()$$, 'P0001', 'not_teacher', 'em không xem được báo cáo lớp');

-- ===== chị nạp =====
select set_config('request.jwt.claims', '{"email":"chi@test.local","role":"authenticated"}', true);
select throws_ok($$select anh_hw_set('{"hw_id":"t-bad","open":"2026-12-18T21:00:00+07:00","due":"2026-12-17T12:00:00+07:00","students":{}}')$$,
  'P0001', 'bad_hw', 'hạn trước giờ mở → bad_hw');
select throws_ok($$select anh_hw_set('{"hw_id":"t-bad","open":"2026-12-18T21:00:00+07:00","due":"2026-12-20T15:00:00+07:00","students":{"A6-03":[{"kind":"xx"}]}}')$$,
  'P0001', 'bad_hw', 'kind lạ → bad_hw');
select is((anh_hw_set(jsonb_build_object('hw_id', 't-main', 'title', 'Bài thử', 'open', now() - interval '1 day', 'due', now() + interval '1 day',
  'bonus_stars', 7, 'students', jsonb_build_object('A6-03', jsonb_build_array(
    jsonb_build_object('day', to_char(now() at time zone 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD'), 'kind', 'mission', 'label', 'Nhiệm vụ', 'est_min', 10),
    jsonb_build_object('day', '2026-12-19', 'kind', 'kp', 'label', 'Do / does', 'est_min', 5, 'kp', 'DO', 'n', 2),
    jsonb_build_object('day', '2026-12-19', 'kind', 'items', 'label', 'Câu riêng', 'est_min', 5, 'ids', '["HX-1","HX-2"]'::jsonb),
    jsonb_build_object('day', '2026-12-19', 'kind', 'dang', 'label', 'Viết câu', 'est_min', 10, 'dang', 'W_CUE', 'n', 2),
    jsonb_build_object('day', '2026-12-19', 'kind', 'mock', 'label', 'Đề thi thử', 'est_min', 30, 'n', 1, 'min_minutes', 30, 'min_answered', 0.8),
    jsonb_build_object('day', '2026-12-19', 'kind', 'verify', 'label', 'Xác nhận LESS', 'est_min', 5, 'kp', 'LESS')))))->>'students')::int,
  1, 'chị nạp bài cho 1 em');
select is((select count(*)::int from homework where student = 'A6-03'), 1, 'chị đọc được bảng homework');
reset role;

-- ===== bài làm =====
-- câu D2 đã gặp trước giờ mở bài
insert into events(student_code, cid, ts, kind, payload) values
  ('A6-03', 't16-old', now() - interval '3 days', 'answer', '{"id":"D2","kp":"DO","skill":"DO","item_t":"txt","active_ms":9000,"key":"does","resps":["does"]}');
insert into events(student_code, cid, ts, kind, payload) values
  -- HX-1: lần 1 vội (trắc nghiệm 1 giây), lần 2 kỹ → tính; skill W_CUE nhưng đã thuộc block items nên không tính cho dạng
  ('A6-03', 't16-1', now() - interval '60 min', 'answer', '{"id":"HX-1","skill":"W_CUE","item_t":"mcq","active_ms":1000,"first":false,"seen_before":false}'),
  ('A6-03', 't16-2', now() - interval '59 min', 'answer', '{"id":"HX-1","skill":"W_CUE","item_t":"mcq","active_ms":3000,"first":true,"seen_before":true}'),
  -- HX-2: gõ quá ngắn (< 40% đáp án) → vội
  ('A6-03', 't16-3', now() - interval '58 min', 'answer', '{"id":"HX-2","skill":"W_RW","item_t":"txt","active_ms":9000,"key":"I am a good student","resps":["I"]}'),
  -- DO: D1 mới, kỹ → tính; D2 đã gặp trước → không; D3 máy báo seen_before → không
  ('A6-03', 't16-4', now() - interval '57 min', 'answer', '{"id":"D1","kp":"DO","skill":"DO","item_t":"txt","active_ms":5000,"key":"does","resps":["does"],"first":true,"seen_before":false}'),
  ('A6-03', 't16-5', now() - interval '56 min', 'answer', '{"id":"D2","kp":"DO","skill":"DO","item_t":"txt","active_ms":5000,"key":"does","resps":["does"],"seen_before":true}'),
  ('A6-03', 't16-6', now() - interval '55 min', 'answer', '{"id":"D3","kp":"DO","skill":"DO","item_t":"txt","active_ms":5000,"key":"does","resps":["does"],"seen_before":true}'),
  -- câu tự gõ 3 giây → vội (ngưỡng 4 giây)
  ('A6-03', 't16-7', now() - interval '54 min', 'answer', '{"id":"W1","skill":"W_CUE","item_t":"txt","active_ms":3000,"key":"She goes to school","resps":["She goes to school"],"seen_before":false}'),
  ('A6-03', 't16-8', now() - interval '53 min', 'answer', '{"id":"W2","skill":"W_CUE","item_t":"txt","active_ms":8000,"key":"She goes to school","resps":["She goes to school."],"seen_before":false}'),
  -- câu đề thi thử không tính cho dạng
  ('A6-03', 't16-9', now() - interval '52 min', 'answer', '{"id":"W3","skill":"W_CUE","item_t":"txt","active_ms":8000,"mode":"mock","mock_id":"mock:1765000000001","key":"x","resps":["x"]}');
-- đề thi thử: bắt đầu (server) 40 phút trước, 5 câu, trả lời 4, nộp
insert into events(student_code, cid, ts, received_at, kind, payload) values
  ('A6-03', 'mock:1765000000001', now() - interval '40 min', now() - interval '40 min', 'mock_start',
   '{"by":"server","mock_id":"mock:1765000000001","minutes":60,"items":["M1","M2","M3","M4","M5"]}');
insert into events(student_code, cid, ts, kind, payload)
select 'A6-03', 't16-m' || x, now() - interval '20 min', 'answer',
       jsonb_build_object('mode', 'mock', 'mock_id', 'mock:1765000000001', 'id', 'M' || x, 'blank', false, 'active_ms', 5000)
  from generate_series(1, 4) x;
insert into events(student_code, cid, ts, kind, payload) values
  ('A6-03', 'ev:mock:1765000000001', now(), 'mock_submit', '{"mock_id":"mock:1765000000001","n":5,"answered":4}'),
  ('A6-03', 't16-kc', now() - interval '10 min', 'knowledge_check_finish', '{"kp":"LESS","n":10,"right":9}');
insert into star_ledger(student_code, delta, requested, kind, reason, reason_key, created_by) values
  ('A6-03', 1, 1, 'mis_p1', 'ô 1', 'p1:' || (now() at time zone 'Asia/Ho_Chi_Minh')::date, 'student'),
  ('A6-03', 1, 1, 'mis_p2', 'ô 2', 'p2:' || (now() at time zone 'Asia/Ho_Chi_Minh')::date, 'student');

create temp table pr on commit drop as select anh__hw_progress('A6-03', 't-main') j;
create function pg_temp.blk(k text) returns jsonb language sql as $$ select x from pr, jsonb_array_elements(j->'blocks') x where x->>'kind' = k $$;
select is((select (pg_temp.blk('items')->>'done') || '/' || (pg_temp.blk('items')->>'total')), '1/2', 'items: HX-1 tính (lần kỹ), HX-2 gõ ngắn không tính');
select is((pg_temp.blk('items')->'done_ids'), '["HX-1"]'::jsonb, 'items: done_ids');
select is((pg_temp.blk('kp')->>'done') || '/' || (pg_temp.blk('kp')->>'total'), '1/2', 'kp: chỉ câu chưa gặp (D2 đã gặp trước giờ mở, D3 seen_before)');
select is((pg_temp.blk('dang')->>'done') || '/' || (pg_temp.blk('dang')->>'total'), '1/2', 'dang: W1 vội, W2 tính, HX-1 thuộc items, W3 đề thi thử');
select is((pg_temp.blk('mission')->>'done') || '/' || (pg_temp.blk('mission')->>'total'), '2/3', 'mission: 2/3 ô');
select is((pg_temp.blk('mock')->>'done')::int, 1, 'mock: đề 40 phút, 4/5 câu → tính');
select is((pg_temp.blk('verify')->>'done')::int, 1, 'verify: có knowledge_check_finish');
select is((select (j->>'rush')::int from pr), 3, 'RUSH = 3 (HX-1 lần 1, HX-2, W1)');
select is((select (j->>'complete')::boolean from pr), false, 'chưa xong');
select is((select j->>'pct' from pr), '79', 'tiến độ theo phút ước tính: (10·2/3 + 5/2 + 5/2 + 10/2 + 30 + 5) / 65');

-- ===== sao tự chọn khi chưa xong: thành sao chờ, mở rương không cộng =====
insert into star_ledger(student_code, delta, requested, kind, reason, reason_key, cap_day, created_by)
values ('A6-03', 2, 2, 'exam_set_free', 'Xong bộ thử', 'set:1765000000999', (now() at time zone 'Asia/Ho_Chi_Minh')::date, 'student');
select is((select (pending, delta, requested)::text from star_ledger where student_code = 'A6-03' and reason_key = 'set:1765000000999'),
  '(t,0,2)', 'bộ đề tự chọn khi bài về nhà chưa xong → sao chờ');
select ok(exists(select 1 from homework_holds where student_code = 'A6-03' and reason_key = 'set:1765000000999' and not also_chest), 'ghi homework_holds');
update star_ledger set delta = requested, pending = false where student_code = 'A6-03' and reason_key = 'set:1765000000999';
select is((select (pending, delta)::text from star_ledger where student_code = 'A6-03' and reason_key = 'set:1765000000999'),
  '(t,0)', 'mở rương (update pending=false) không cộng sao đang bị giữ');
insert into star_ledger(student_code, delta, requested, kind, reason, reason_key, created_by)
values ('A6-03', 5, 5, 'mock', 'Đề thi thử', 'mock:1765000000001', 'student');
select is((select pending from star_ledger where student_code = 'A6-03' and reason_key = 'mock:1765000000001'), false,
  'đề thi thử không bị giữ khi bài về nhà có block đề thi thử');

-- ===== em xem: chưa xong → không thưởng =====
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000603","role":"authenticated"}', true);
select is((select jsonb_array_length(anh_hw_status('')->'homework')), 1, 'em thấy 1 bài');
select is((select count(*)::int from homework), 0, 'em không đọc thẳng bảng homework');
reset role;
select is((select released_at from homework where id = 't-main' and student = 'A6-03'), null, 'chưa xong → chưa ghi nhận');

-- ===== làm nốt =====
insert into events(student_code, cid, ts, kind, payload) values
  ('A6-03', 't16-10', now() - interval '5 min', 'answer', '{"id":"HX-2","skill":"W_RW","item_t":"txt","active_ms":9000,"key":"I am a good student","resps":["I am a good student"],"seen_before":true}'),
  ('A6-03', 't16-11', now() - interval '4 min', 'answer', '{"id":"D4","kps":["DO"],"skill":"W_CUE","item_t":"txt","active_ms":6000,"key":"does","resps":["does"],"seen_before":false}'),
  ('A6-03', 't16-12', now() - interval '3 min', 'answer', '{"id":"W4","skill":"W_CUE","item_t":"txt","active_ms":6000,"key":"abc","resps":["abc"],"seen_before":false}');
insert into star_ledger(student_code, delta, requested, kind, reason, reason_key, created_by) values
  ('A6-03', 1, 1, 'mis_p3', 'ô 3', 'p3:' || (now() at time zone 'Asia/Ho_Chi_Minh')::date, 'student');
select is((select (blk2->>'done') from (select x blk2 from jsonb_array_elements(anh__hw_progress('A6-03', 't-main')->'blocks') x where x->>'kind' = 'kp') q), '2',
  'kp: câu dạng đề gắn mục (kps) cũng tính cho mục; được gán cho kp trước dang');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000603","role":"authenticated"}', true);
create temp table st on commit drop as select anh_hw_status('') j;
select is((select (j->'homework'->0->>'complete')::boolean from st), true, 'xong hết');
select is((select (j->'homework'->0->>'bonus_new')::int from st), 7, 'xong trước hạn → +7 sao');
select is((select (anh_hw_status('')->'homework'->0->>'bonus_new')) is null, true, 'gọi lại không thưởng nữa');
reset role;
select is((select count(*)::int from star_ledger where student_code = 'A6-03' and reason_key = 'hw:t-main' and kind = 'hw_bonus' and delta = 7), 1, 'một dòng hw_bonus');
select is((select (pending, delta)::text from star_ledger where student_code = 'A6-03' and reason_key = 'set:1765000000999'), '(f,2)', 'xong bài → cộng sao chờ bài về nhà');
insert into star_ledger(student_code, delta, requested, kind, reason, reason_key, cap_day, created_by)
values ('A6-03', 2, 2, 'exam_set_free', 'Xong bộ thử 2', 'set:1765000000998', (now() at time zone 'Asia/Ho_Chi_Minh')::date, 'student');
select is((select pending from star_ledger where student_code = 'A6-03' and reason_key = 'set:1765000000998'), false, 'sau khi xong: sao bộ đề không bị giữ');

-- ===== trễ hạn: không thưởng; fallback đề thi thử =====
insert into homework(id, student, title, open_at, due_at, blocks, bonus_stars) values
  ('t-late', 'A6-03', 'Trễ', now() - interval '3 days', now() - interval '1 hour', '[{"kind":"items","ids":["HX-9"],"est_min":2,"label":"x"}]', 5),
  ('t-fb', 'A6-03', 'Fallback', now() - interval '10 min', now() + interval '1 day',
   '[{"kind":"mock","n":1,"min_minutes":30,"min_answered":0.8,"est_min":30,"label":"đề","fallback":[{"kind":"dang","dang":"R_CLOZE","n":1}]}]', 0);
select is((anh__hw_progress('A6-03', 't-late')->>'late')::boolean, true, 'quá hạn chưa xong → late');
insert into events(student_code, cid, ts, kind, payload) values
  ('A6-03', 't16-13', now() - interval '2 min', 'answer', '{"id":"HX-9","item_t":"mcq","active_ms":3000}'),
  ('A6-03', 't16-14', now() - interval '1 min', 'answer', '{"id":"R1","skill":"R_CLOZE","item_t":"mcq","active_ms":3000,"seen_before":false}');
select is((anh__hw_progress('A6-03', 't-late')->>'on_time')::boolean, false, 'làm sau hạn: xong nhưng không đúng hạn');
select is((anh__hw_release('A6-03', 't-late', anh__hw_progress('A6-03', 't-late'))), 0, 'xong sau hạn → không thưởng');
select is((anh__hw_progress('A6-03', 't-fb')->>'complete')::boolean, false, 'fallback chưa bật → cần đề thi thử');
insert into events(student_code, cid, ts, kind, payload) values ('A6-03', 't16-fb', now(), 'hw_mock_fallback', '{"hw_id":"t-fb","block":0,"unseen":12}');
select is((anh__hw_progress('A6-03', 't-fb')->>'complete')::boolean, true, 'web báo kho đề còn < 35 câu → làm fallback là xong');

select * from finish();
rollback;
