-- 190 · giới hạn đề thi thử (chị duyệt 16/12): làm từ 15 phút (0,25 × 60) là có sao; tối đa 2 đề/ngày kể cả đề không có sao.
begin;
select plan(5);

delete from star_ledger where student_code = 'A6-04' and kind <> 'class_start';
delete from events where student_code = 'A6-04';

select is((select value#>>'{}' from app_settings where key = 'mock_min_time'), '0.25', 'mock_min_time = 0,25');

-- đề bắt đầu 16 phút trước, trả lời đủ → có sao (trước 190: < 30 phút là vội)
insert into events(student_code, cid, ts, received_at, kind, payload) values ('A6-04', 'mock:1765900000001', now() - interval '16 minutes', now() - interval '16 minutes', 'mock_start',
  jsonb_build_object('k', 'mock_start', 'by', 'server', 'mock_id', 'mock:1765900000001', 'minutes', 60, 'items', '["X1","X2"]'::jsonb));
insert into events(student_code, cid, ts, kind, payload) values
  ('A6-04', 'mock:1765900000001:1', now(), 'answer', '{"mode":"mock","mock_id":"mock:1765900000001","id":"X1","ok":true,"first":true,"blank":false}'),
  ('A6-04', 'mock:1765900000001:2', now(), 'answer', '{"mode":"mock","mock_id":"mock:1765900000001","id":"X2","ok":true,"first":true,"blank":false}'),
  ('A6-04', 'ev:mock:1765900000001', now(), 'mock_submit', '{"mock_id":"mock:1765900000001","n":2,"answered":2,"score":10}');
select ok((select (anh__claim('A6-04', 'mock', 'mock:1765900000001', 'ev:mock:1765900000001', 'student', now())->>'requested')::int = 5), 'làm 16 phút → có 5 sao (thường hoặc chờ)');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000604","role":"authenticated"}', true);
select ok((anh_mock_start('', '{"mock_id":"mock:1765900000002","items":["X3"],"sections":[]}')->>'ok')::boolean, 'đề thứ 2 trong ngày: bắt đầu được');
select throws_ok($$select anh_mock_start('', '{"mock_id":"mock:1765900000003","items":["X4"],"sections":[]}')$$, 'P0001', 'mock_limit', 'đề thứ 3 trong ngày → mock_limit');
select ok((anh_mock_start('', '{"mock_id":"mock:1765900000002","items":["X3"],"sections":[]}')->>'ok')::boolean, 'mở lại đề đang làm (đã đủ 2 đề) vẫn được');

select * from finish();
rollback;
