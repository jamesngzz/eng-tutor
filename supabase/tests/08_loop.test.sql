-- T-027 vòng học lớp – web (migration 180–182) trên schema thật, dữ liệu tự dựng (không cần file xuất).
-- Kiểm với dữ liệu web thật: anh6/t027-v2/run_local_test.sh.
begin;
select plan(51);
-- số sao giấy của bản 2 (file này kiểm cơ chế); số bản 3 kiểm ở 09
update reward_rules set amount = 2 where app = 'anh6-hk1' and kind in ('paper_exit', 'paper_level2');
update reward_rules set amount = 3 where app = 'anh6-hk1' and kind = 'paper_level3';
update reward_rules set amount = 1 where app = 'anh6-hk1' and kind in ('paper_home', 'mission');
update app_settings set value = '{"min_items":3,"min_minutes":8,"max_rush":0.2,"min_pool":3,"week_days":4}' where app = 'anh6-hk1' and key = 'mission_rules';

-- dọn dữ liệu của 2 em dùng trong test (rollback ở cuối)
delete from star_ledger where student_code in ('A6-03','A6-04') and kind <> 'class_start';
delete from events where student_code in ('A6-03','A6-04');

create temp table j(k text primary key, v jsonb);
grant all on j to authenticated, anon;
create temp table r(k text primary key, v text);
grant all on r to authenticated, anon;

-- ===== quyền: anon không đọc bảng, không chạy hàm; người lạ không phải chị =====
set local role anon;
select throws_ok($$select 1 from plan_items$$, '42501', null, 'anon không đọc plan_items');
select throws_ok($$select anh_import_plan('{}')$$, '42501', null, 'anon không gọi hàm của chị');
select throws_ok($$select anh_missions('x')$$, '42501', null, 'anon không gọi anh_missions');
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"email":"la@nguoi.khac","role":"authenticated"}', true);
select throws_ok($$select anh_import_plan('{}')$$, 'P0001', 'not_teacher', 'người lạ: not_teacher');
select is((select count(*)::int from plan_items), 0, 'người lạ không thấy dòng nào (RLS)');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000603","role":"authenticated"}', true);
select throws_ok($$select anh_grant_home('A6-03', current_date)$$, 'P0001', 'not_teacher', 'em không tự cộng sao bài viết');
select throws_ok($$select anh_claim_stars('', 'paper_exit', 'paper:x', null)$$, 'P0001', 'bad_kind', 'em không xin được sao giấy');
reset role;

-- ===== 183: nhập kế hoạch TRƯỚC bài giấy: ghi chú trỏ buổi chưa có → vẫn nhập, gắn buổi khi nhập lại =====
set local role authenticated;
select set_config('request.jwt.claims', '{"email":"chi@test.local","role":"authenticated"}', true);
select is(anh_import_plan('{"observations":[{"id":"cccccccc-0000-4000-8000-0000000000aa","app":"anh6-hk1","student_code":"A6-03","session_id":"t-sess-1","kind":"other","text":"t"}]}')->>'observations',
  '1', 'ghi chú trỏ buổi chưa nhập: vẫn nhập được');
select is((select session_id from observations where id = 'cccccccc-0000-4000-8000-0000000000aa'), null, 'session_id để trống');
reset role;

-- ===== chị nhập buổi giấy =====
set local role authenticated;
select set_config('request.jwt.claims', '{"email":"chi@test.local","role":"authenticated"}', true);
insert into j values ('paper', $J${
 "session":{"id":"t-sess-1","app":"anh6-hk1","held_on":"2026-12-01","starts_at":"2026-12-01T08:00:00+07:00","title":"test"},
 "items":[
  {"id":"t1-03-a","session_id":"t-sess-1","student_code":"A6-03","sheet":"P1","no":"1","minute_offset":0, "mode":"paper_check","theory_visible":false,"kp":"ADJ","type":"fill","answer_key":"x"},
  {"id":"t1-03-b","session_id":"t-sess-1","student_code":"A6-03","sheet":"P3","no":"1","minute_offset":30,"mode":"paper_practice","theory_visible":true,"kp":"ADJ","type":"fill","answer_key":"x"},
  {"id":"t1-03-c","session_id":"t-sess-1","student_code":"A6-03","sheet":"P5","no":"1","minute_offset":60,"mode":"paper_exit","theory_visible":false,"kp":"ADJ","type":"fill","answer_key":"x"},
  {"id":"t1-03-d","session_id":"t-sess-1","student_code":"A6-03","sheet":"P5","no":"2","minute_offset":61,"mode":"paper_exit","theory_visible":false,"kp":"CONJ","type":"fill","answer_key":"x"},
  {"id":"t1-03-e","session_id":"t-sess-1","student_code":"A6-03","sheet":"P5","no":"3","minute_offset":62,"mode":"paper_exit","theory_visible":false,"kp":"SUP","type":"fill","answer_key":"x"},
  {"id":"t1-04-a","session_id":"t-sess-1","student_code":"A6-04","sheet":"P1","no":"1","minute_offset":0, "mode":"paper_check","theory_visible":false,"kp":"ADJ","type":"fill","answer_key":"x"},
  {"id":"t1-04-b","session_id":"t-sess-1","student_code":"A6-04","sheet":"P3","no":"1","minute_offset":30,"mode":"paper_practice","theory_visible":true,"kp":"CONJ","type":"fill","answer_key":"x"},
  {"id":"t1-04-c","session_id":"t-sess-1","student_code":"A6-04","sheet":"P5","no":"1","minute_offset":60,"mode":"paper_exit","theory_visible":false,"kp":"ADJ","type":"fill","answer_key":"x"},
  {"id":"t1-04-d","session_id":"t-sess-1","student_code":"A6-04","sheet":"P5","no":"2","minute_offset":61,"mode":"paper_exit","theory_visible":false,"kp":"SUP","type":"fill","answer_key":"x"},
  {"id":"t1-04-e","session_id":"t-sess-1","student_code":"A6-04","sheet":"P5","no":"3","minute_offset":62,"mode":"paper_exit","theory_visible":false,"kp":"PHV","type":"fill","answer_key":"x"}],
 "answers":[
  {"item_id":"t1-03-a","student_code":"A6-03","response":"r","verdict":"W","error_codes":["SPELL"]},
  {"item_id":"t1-03-b","student_code":"A6-03","response":"r","verdict":"R"},
  {"item_id":"t1-03-c","student_code":"A6-03","response":"r","verdict":"R"},
  {"item_id":"t1-03-d","student_code":"A6-03","response":"r","verdict":"W"},
  {"item_id":"t1-03-e","student_code":"A6-03","response":"r","verdict":"B","conf":"L"},
  {"item_id":"t1-04-a","student_code":"A6-04","response":"r","verdict":"R"},
  {"item_id":"t1-04-b","student_code":"A6-04","response":"r","verdict":"R","mark_conflict":true},
  {"item_id":"t1-04-c","student_code":"A6-04","response":"r","verdict":"R"},
  {"item_id":"t1-04-d","student_code":"A6-04","response":"r","verdict":"R"},
  {"item_id":"t1-04-e","student_code":"A6-04","response":"r","verdict":"P","conf":"M"}]}$J$);
insert into r select 'imp', anh_import_paper((select v from j where k = 'paper'))::text;
select is((select v::jsonb->>'need_review' from r where k = 'imp')::int, 3, 'nhập: 3 dòng cần chị xem (conf ≠ H hoặc lệch dấu chấm)');
select is((select count(*)::int from events where kind = 'answer' and payload->>'source' = 'paper' and payload->>'id' like 't1-%'), 0, 'chưa xác nhận: chưa vào events');
-- nhập lại không đè dòng chị đã sửa
select anh_review_paper((select id from paper_staging where item_id = 't1-04-e'), '{"verdict":"W","error_codes":["PHV_FORM"]}');
select anh_import_paper((select v from j where k = 'paper'));
select is((select verdict from paper_staging where item_id = 't1-04-e'), 'W', 'nhập lại không đè chỗ chị đã sửa');
select is((select count(*)::int from paper_staging where item_id like 't1-%'), 10, 'nhập lại không thêm dòng');

-- ===== xác nhận =====
insert into r select 'c1', anh_confirm_paper('t-sess-1')::text;
select is((select v::jsonb->>'events' from r where k = 'c1')::int, 10, 'xác nhận: 10 câu');
select is((select count(*)::int from v_anh_answers_all where source = 'paper' and item_id like 't1-%'), 10, 'view có 10 câu giấy');
insert into r select 'c2', anh_confirm_paper('t-sess-1')::text;
select is((select v::jsonb from r where k = 'c2'), '{"session":"t-sess-1","events":0,"stars":0}'::jsonb, 'xác nhận lần 2 không đổi gì');
select is((select count(*)::int from events where kind = 'answer' and payload->>'source' = 'paper' and payload->>'id' like 't1-%'), 10, 'không ghi trùng event');

-- ===== mức thạo =====
-- A6-03 ADJ: sai đầu buổi (không hỗ trợ), đúng có lý thuyết, đúng phiếu cuối → 2
select is((select level from v_anh_kp_level where student_code = 'A6-03' and kp = 'ADJ'), 2, 'A6-03 ADJ: sai đầu buổi, đúng phiếu cuối → mức 2');
select is((select level from v_anh_kp_level where student_code = 'A6-03' and kp = 'CONJ'), 0, 'A6-03 CONJ: sai không hỗ trợ → 0');
select is((select level from v_anh_kp_level where student_code = 'A6-04' and kp = 'CONJ'), 1, 'A6-04 CONJ: chỉ đúng khi có lý thuyết → 1');
select is((select level from v_anh_kp_level where student_code = 'A6-04' and kp = 'ADJ'), 2, 'A6-04 ADJ: đúng không hỗ trợ cùng ngày → 2 (chưa đủ 7 ngày)');

-- ===== sao giấy =====
select is((select delta from star_ledger where student_code = 'A6-04' and reason_key = 'paper:t-sess-1'), 2, 'A6-04 đạt phiếu cuối (2/3) → +2');
select is((select count(*)::int from star_ledger where student_code = 'A6-03' and kind = 'paper_exit'), 0, 'A6-03 phiếu cuối 1/3 → không sao');
select is((select count(*)::int from star_ledger where student_code = 'A6-04' and kind = 'paper_level2'), 2, 'A6-04: ADJ, SUP lên mức 2 → 2 lần sao');
select is((select sum(delta)::int from star_ledger where student_code = 'A6-04' and kind = 'paper_level2'), 4, 'mỗi lần +2');

select is(anh_import_plan('{"observations":[{"id":"cccccccc-0000-4000-8000-0000000000aa","app":"anh6-hk1","student_code":"A6-03","session_id":"t-sess-1","kind":"other","text":"t"}]}')->>'observations',
  '1', 'nhập lại sau khi có buổi: gắn buổi');
select is((select session_id from observations where id = 'cccccccc-0000-4000-8000-0000000000aa'), 't-sess-1', 'ghi chú đã gắn buổi');
select is((select count(*)::int from v_anh_chi_answers where item_id like 't1-%'), 0, 'trang Theo dõi lớp (170) không tính câu giấy');

-- ===== sửa sau xác nhận =====
select anh_amend_paper((select id from paper_staging where item_id = 't1-03-d'), '{"verdict":"R"}');
select is((select verdict from v_anh_answers_all where item_id = 't1-03-d'), 'R', 'sửa sau xác nhận: view dùng bản mới');
select is((select payload->>'verdict' from events where kind = 'answer' and payload->>'id' = 't1-03-d'), 'W', 'event gốc giữ nguyên');
select is((select delta from star_ledger where student_code = 'A6-03' and reason_key = 'lvl2:CONJ'), 2, '183: sửa làm mục lên mức 2 → có sao mức 2');
select throws_ok($$select anh_review_paper((select id from paper_staging where item_id = 't1-03-d'), '{"verdict":"W"}')$$,
  'P0001', 'not_draft', 'đã xác nhận thì không dùng anh_review_paper');

-- ===== buổi thứ 2 sau 8 ngày: mức 3, sao mức 3 =====
insert into j values ('paper2', $J${
 "session":{"id":"t-sess-2","app":"anh6-hk1","held_on":"2026-12-09","starts_at":"2026-12-09T08:00:00+07:00"},
 "items":[{"id":"t2-04-a","session_id":"t-sess-2","student_code":"A6-04","sheet":"P1","no":"1","mode":"paper_check","theory_visible":false,"kp":"ADJ","type":"fill","answer_key":"x"}],
 "answers":[{"item_id":"t2-04-a","student_code":"A6-04","response":"r","verdict":"R"}]}$J$);
select anh_import_paper((select v from j where k = 'paper2'));
insert into r select 'c3', anh_confirm_paper('t-sess-2')::text;
select is((select level from v_anh_kp_level where student_code = 'A6-04' and kp = 'ADJ'), 3, 'đúng không hỗ trợ trải 8 ngày → mức 3');
select is((select delta from star_ledger where student_code = 'A6-04' and reason_key = 'lvl3:ADJ'), 3, 'lên mức 3 → +3 (paper_level3)');

-- ===== câu kiểm web (chèn thẳng event: quyền postgres) =====
reset role;
insert into events(student_code, cid, ts, kind, payload) values
 ('A6-04','t-wc-1','2026-12-10T13:00:00Z','answer','{"mode":"web_check","id":"ADJ-21","kp":"ADJ","skill":"ADJ","out":"W","first":false}');
select is((select level from v_anh_kp_level where student_code = 'A6-04' and kp = 'ADJ'), 0, 'câu kiểm web sai → mất mức giấy (0)');
insert into events(student_code, cid, ts, kind, payload) values
 ('A6-04','t-wc-2','2026-12-11T13:00:00Z','answer','{"mode":"web_check","id":"ADJ-22","kp":"ADJ","skill":"ADJ","out":"R","first":true}');
select is((select level from v_anh_kp_level where student_code = 'A6-04' and kp = 'ADJ'), 1, 'câu kiểm web đúng sau đó → chỉ mức 1');
-- web luyện: câu đã gặp đúng không thành bằng chứng
insert into events(student_code, cid, ts, kind, payload) values
 ('A6-03','t-w-1','2026-12-10T13:00:00Z','answer','{"mode":"kp","id":"SUP-01","kp":"SUP","skill":"SUP","first":false}'),
 ('A6-03','t-w-2','2026-12-11T13:00:00Z','answer','{"mode":"kp","id":"SUP-01","kp":"SUP","skill":"SUP","first":true}');
select is((select level from v_anh_kp_level where student_code = 'A6-03' and kp = 'SUP'), 0, 'đúng ở câu đã gặp trên web: không lên mức 1');
set local role authenticated;

-- ===== kế hoạch và bài giao =====
insert into j values ('plan', $J${
 "plan_items":[{"id":"aaaaaaaa-0000-4000-8000-000000000001","app":"anh6-hk1","student_code":"A6-04","kp":"ADJ","action":"web_practice","detail":"d","reason":"r","start_on":"2026-12-14","check_on":"2026-12-20"},
               {"id":"aaaaaaaa-0000-4000-8000-000000000002","app":"anh6-hk1","student_code":"A6-04","kp":null,"action":"attitude","detail":"d","reason":"r","start_on":"2026-12-14"}],
 "assignments":[{"id":"bbbbbbbb-0000-4000-8000-000000000001","app":"anh6-hk1","student_code":"A6-04","plan_item_id":"aaaaaaaa-0000-4000-8000-000000000001",
   "channel":"web","kps":["ADJ","SUP"],"spec":{"minutes":10,"max_items":12,"input":"typed"},"start_on":"2000-01-01","end_on":"2100-01-01"}],
 "observations":[{"id":"cccccccc-0000-4000-8000-000000000001","app":"anh6-hk1","student_code":"A6-04","kind":"strategy","text":"t"}]}$J$);
select is(anh_import_plan((select v from j where k = 'plan')), '{"plan_items":2,"assignments":1,"observations":1}'::jsonb, 'nhập kế hoạch');
select is(anh_import_plan((select v from j where k = 'plan'))->>'observations', '0', 'nhập lại: ghi chú không trùng');
select anh_decide_plan('aaaaaaaa-0000-4000-8000-000000000001', 'active');
select is((select status from assignments where id = 'bbbbbbbb-0000-4000-8000-000000000001'), 'active', 'duyệt việc → bài giao kèm theo chạy');
select throws_ok($$select anh_decide_plan('aaaaaaaa-0000-4000-8000-000000000001', 'active')$$, 'P0001', 'not_proposed', 'không duyệt 2 lần');
select ok((select count(*) from v_anh_plan_board where id = 'aaaaaaaa-0000-4000-8000-000000000001') = 1, 'bảng kế hoạch có việc vừa duyệt');

-- ===== nhiệm vụ web của em: xem, xong, nhận sao một lần =====
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000604","role":"authenticated"}', true);
insert into r select 'm', anh_missions('')::text;
select is(jsonb_array_length((select v::jsonb->'missions' from r where k = 'm')), 1, 'em thấy 1 nhiệm vụ đang chạy');
select ok((select v::jsonb->'seen_items' from r where k = 'm') ? 'ADJ-21', 'seen_items có câu em đã gặp');
select is(((select v::jsonb from r where k = 'm')#>>'{kp_info,ADJ,kind}'), 'rule', 'kp_info có loại mục');
insert into r values ('day', to_char((now() at time zone 'Asia/Ho_Chi_Minh')::date, 'YYYY-MM-DD'));
-- chưa đủ câu → không sao
select anh_log_events('', jsonb_build_array(jsonb_build_object('cid','ev:mission:' || (select v from r where k = 'day'), 'k','mission_finish',
  't', extract(epoch from now()) * 1000, 'assignment_id','bbbbbbbb-0000-4000-8000-000000000001','done',true,
  'key','mission:' || (select v from r where k = 'day'), 'day', (select v from r where k = 'day'))));
select throws_ok($$select anh_claim_stars('', 'mission', 'mission:' || (select v from r where k = 'day'), 'ev:mission:' || (select v from r where k = 'day'))$$,
  'P0001', 'no_evidence', 'mission_finish mà server không thấy câu nào → không sao');
select anh_log_events('', '[{"cid":"t-mc-1","k":"answer","mode":"web_check","id":"ADJ-29","skill":"ADJ","kp":"ADJ","first":true,"mission_id":"bbbbbbbb-0000-4000-8000-000000000001"},
  {"cid":"t-mc-2","k":"answer","mode":"web_check","id":"SUP-29","skill":"SUP","kp":"SUP","first":false,"mission_id":"bbbbbbbb-0000-4000-8000-000000000001"}]'::jsonb);
select anh_log_events('', (select jsonb_agg(jsonb_build_object('cid','t-ma-' || g, 'k','answer', 't', extract(epoch from now()) * 1000,
  'mode','kp','id','ADJ-2' || g, 'skill','ADJ','kp','ADJ','first',true,'mission_id','bbbbbbbb-0000-4000-8000-000000000001')) from generate_series(3, 5) g));
select is((anh_claim_stars('', 'mission', 'mission:' || (select v from r where k = 'day'), 'ev:mission:' || (select v from r where k = 'day'))->>'delta')::int, 1,
  'xong nhiệm vụ (3 câu) → +1');
select is((anh_claim_stars('', 'mission', 'mission:' || (select v from r where k = 'day'), 'ev:mission:' || (select v from r where k = 'day'))->>'duplicate')::boolean, true,
  'xin lại cùng ngày → không cộng thêm');
select is((select (v::jsonb->'missions'->0->>'done_today')::boolean from (select anh_missions('')::text v) x), true, 'thẻ nhiệm vụ: đã xong hôm nay');

-- ===== sao bài viết ở nhà =====
select set_config('request.jwt.claims', '{"email":"chi@test.local","role":"authenticated"}', true);
select is(anh_grant_home('A6-04', date '2026-12-15'), 1, 'chị bấm đã nhận bài viết → +1');
select is(anh_grant_home('A6-04', date '2026-12-15'), 0, 'bấm lại cùng ngày → 0');
reset role;

select * from finish();
rollback;
