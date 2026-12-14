-- M2 · đề thi thử có giờ (migration 187, M2_CONTRACT §3–5): bắt đầu (giờ server, gọi lại không đặt lại giờ),
-- sao 5/đề khi trả lời ≥ 80% và dùng ≥ 50% thời gian, tối đa 2 đề có sao/ngày (đếm cả sao chờ), sao chờ → rương cộng,
-- câu đề thi thử sai mở lại mục kiến thức, đọc anh_mocks, view trang chị.
begin;
select plan(24);

delete from star_ledger where student_code = 'A6-04' and kind <> 'class_start';
delete from events where student_code = 'A6-04';
delete from assignments where student_code = 'A6-04';

-- một đề "server đã bắt đầu" cách đây `ago` (ts = received_at như anh_mock_start ghi), n câu, em trả lời `answered` câu, rồi nộp
create function pg_temp.mk(mid text, ago interval, n int, answered int) returns void language plpgsql as $$
declare i int;
begin
  insert into events(student_code, cid, ts, received_at, kind, payload) values ('A6-04', mid, now() - ago, now() - ago, 'mock_start',
    jsonb_build_object('k', 'mock_start', 'by', 'server', 'mock_id', mid, 'minutes', 60,
      'items', (select jsonb_agg('MK-' || mid || '-' || g) from generate_series(1, n) g)));
  for i in 1..n loop
    insert into events(student_code, cid, ts, kind, payload) values ('A6-04', mid || ':' || i, now() - interval '1 minute', 'answer',
      jsonb_build_object('mode', 'mock', 'mock_id', mid, 'id', 'MK-' || mid || '-' || i, 'skill', 'VOC', 'item_t', 'mcq',
        'ok', i <= answered, 'first', i <= answered, 'blank', i > answered, 'seen_before', false));
  end loop;
  insert into events(student_code, cid, ts, kind, payload) values ('A6-04', 'ev:' || mid, now(), 'mock_submit',
    jsonb_build_object('mock_id', mid, 'n', n, 'answered', answered, 'score', 7.5));
end $$;
create function pg_temp.claim(mid text) returns jsonb language sql as $$
  select anh__claim('A6-04', 'mock', mid, 'ev:' || mid, 'student', now()) $$;
-- lỗi + hint của server khi xin sao
create function pg_temp.err(mid text) returns text language plpgsql as $$
declare m text; h text;
begin
  perform pg_temp.claim(mid); return 'ok';
exception when others then get stacked diagnostics m = message_text, h = pg_exception_hint; return m || ':' || coalesce(h, '');
end $$;

-- ===== bắt đầu đề (em đăng nhập) =====
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000604","role":"authenticated"}', true);
create temp table s1 as select anh_mock_start('', '{"mock_id":"mock:1765800000001","items":["VOC-1","VOC-2"],"sections":[{"key":"lexgr","ids":["VOC-1","VOC-2"]}],"minutes":5}') r;
select ok((select (r->>'ok')::boolean from s1), 'anh_mock_start trả ok');
select is((select (r->>'deadline')::timestamptz - (r->>'started_at')::timestamptz from s1), interval '60 minutes',
  'hạn nộp = giờ server lúc bắt đầu + số phút của exam_structure (không theo số phút web gửi)');
select is((anh_mock_start('', '{"mock_id":"mock:1765800000001","items":["X"]}')->>'started_at'), (select r->>'started_at' from s1),
  'gọi lại cùng mock_id: trả bản cũ, không đặt lại giờ');
select throws_ok($$select anh_mock_start('', '{"mock_id":"set:1","items":["A"]}')$$, 'P0001', 'bad_mock', 'mã đề sai dạng → bad_mock');
select throws_ok($$select anh_mock_start('', '{"mock_id":"mock:1765800000009","items":[]}')$$, 'P0001', 'bad_mock', 'đề không có câu → bad_mock');
reset role;
select is((select kind from events where student_code = 'A6-04' and cid = 'mock:1765800000001'), 'mock_start', 'server ghi event mock_start, cid = mock_id');
-- em tự gửi event mock_start (qua anh_log_events, ts theo máy em) không được coi là đề server bắt đầu
insert into events(student_code, cid, ts, kind, payload) values ('A6-04', 'mock:1765800000002', now() - interval '2 hours', 'mock_start', '{"items":["A"]}');
set local role authenticated;
select throws_ok($$select anh_mock_start('', '{"mock_id":"mock:1765800000002","items":["A"]}')$$, 'P0001', 'bad_mock', 'mock_start do máy em ghi → bad_mock');
reset role;

-- ===== điều kiện sao =====
select pg_temp.mk('mock:1765800000010', interval '40 minutes', 10, 7);
select is(pg_temp.err('mock:1765800000010'), 'no_evidence:few', 'trả lời 7/10 câu (< 80%) → no_evidence, hint few');
select pg_temp.mk('mock:1765800000011', interval '10 minutes', 10, 10);
select is(pg_temp.err('mock:1765800000011'), 'no_evidence:rush', 'nộp sau 10 phút (< 50% của 60 phút) → no_evidence, hint rush');
insert into events(student_code, cid, ts, received_at, kind, payload) values ('A6-04', 'mock:1765800000012', now() - interval '50 minutes',
  now() - interval '50 minutes', 'mock_start', '{"items":["A"],"minutes":60}');
select is(pg_temp.err('mock:1765800000012'), 'no_evidence:', 'chưa có event mock_submit → no_evidence');

-- đề 1 (9/10 câu, 40 phút), chưa có rương hôm nay → sao chờ
select pg_temp.mk('mock:1765800000020', interval '40 minutes', 10, 9);
create temp table c1 as select pg_temp.claim('mock:1765800000020') r;
select is((select (r->>'pending')::boolean from c1), true, 'đủ điều kiện, chưa có rương → sao chờ');
select is((select (delta, requested, pending, cap_day) from star_ledger where student_code = 'A6-04' and reason_key = 'mock:1765800000020'),
  row(0, 5, true, null::date), 'dòng chờ: delta 0, requested 5, không có cap_day (không tính vào trần bộ đề)');
select is((pg_temp.claim('mock:1765800000020')->>'duplicate')::boolean, true, 'xin lại cùng đề: không cộng thêm');
-- đề 2 → chờ; đề 3 cùng ngày → 0 sao (trần 2 đề tính cả sao chờ)
select pg_temp.mk('mock:1765800000021', interval '35 minutes', 10, 10);
select is((pg_temp.claim('mock:1765800000021')->>'pending')::boolean, true, 'đề thứ 2 trong ngày: sao chờ');
select pg_temp.mk('mock:1765800000022', interval '31 minutes', 10, 10);
create temp table c3 as select pg_temp.claim('mock:1765800000022') r;
select is((select (r->>'delta')::int from c3), 0, 'đề thứ 3 trong ngày → 0 sao');
select is((select r->>'why' from c3), 'cap', 'đề thứ 3: why = cap');
select is((select pending from star_ledger where student_code = 'A6-04' and reason_key = 'mock:1765800000022'), false, 'đề quá trần không phải sao chờ');

-- ===== rương mở → sao chờ đề thi thử được cộng =====
insert into events(student_code, cid, ts, kind, payload) values ('A6-04', 'plan:' || (now() at time zone 'Asia/Ho_Chi_Minh')::date, now(), 'mission_plan',
  '{"parts":[1]}');
insert into star_ledger(student_code, delta, requested, kind, reason, reason_key, created_by, created_at)
values ('A6-04', 1, 1, 'mis_p1', 'Nhiệm vụ ①', 'p1:' || (now() at time zone 'Asia/Ho_Chi_Minh')::date, 'student', now());
create temp table ch as select anh__chest('A6-04', (now() at time zone 'Asia/Ho_Chi_Minh')::date, now()) r;
select is((select (r->>'converted')::int from ch), 10, 'mở rương: cộng 2 đề × 5 sao chờ');
select is((select sum(delta)::int from star_ledger where student_code = 'A6-04' and kind = 'mock'), 10, 'sao đề thi thử đã vào số dư');

-- ===== câu đề thi thử sai mở lại mục kiến thức (anh__kp_state: mode mock = câu đề) =====
insert into events(student_code, cid, ts, kind, payload) values
  ('A6-04', 'mk-sup1', now() - interval '20 minutes', 'answer', '{"mode":"mock","mock_id":"mock:1765800000020","id":"G_COMP-95","skill":"G_COMP","kp":"SUP","kps":["SUP"],"item_t":"mcq","ok":false,"first":false,"blank":false}'),
  ('A6-04', 'mk-sup2', now() - interval '19 minutes', 'answer', '{"mode":"mock","mock_id":"mock:1765800000020","id":"G_COMP-119","skill":"G_COMP","kp":"SUP","kps":["SUP"],"item_t":"mcq","ok":false,"first":false,"blank":false}');
select ok(anh__queue('A6-04', (now() at time zone 'Asia/Ho_Chi_Minh')::date, anh__kp_state('A6-04', now())) @> '[{"kp":"SUP","reasons":["exam"]}]',
  'sai 2 câu đề thi thử chưa gặp gắn mục SUP → mục vào hàng luyện (lý do exam)');

-- ===== đọc (em) + trang chị =====
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000604","role":"authenticated"}', true);
create temp table mm as select anh_mocks('') r;
select is((select (r->>'today_count')::int from mm), 2, 'anh_mocks: hôm nay 2 đề có sao');
select is((select r->'mocks'->0->>'mock_id' from mm), 'mock:1765800000001', 'anh_mocks: đề mới nhất trước (không có đề em tự ghi)');
select is((select count(*)::int from v_anh_mocks_chi), 0, 'em không xem được view đề thi thử của lớp');
reset role;
select is((select (stars, pending) from v_anh_mocks_chi where student_code = 'A6-04' and mock_id = 'mock:1765800000020'), row(5, false),
  'view trang chị: sao + chờ của từng đề');

select * from finish();
rollback;
