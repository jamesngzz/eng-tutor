-- Kinh tế sao (migration 160): nhớ lâu đúng hạn, không thưởng khi chưa đến hạn, trừ khi quên (server tự ghi),
-- vòng luyện lại, idempotent, bộ đề câu cũ / làm vội ít sao, quyền.
-- Giờ giả: event chèn thẳng với received_at chọn trước, hàm lõi anh__claim(..., p_now).
begin;
select plan(32);

-- 182 (T-027 bản 2) đặt sao luyện web = 0 qua reward_rules. File này kiểm LOGIC nhận sao với số của 160;
-- số mới và sao nhiệm vụ / bài giấy kiểm ở 08_loop.test.sql.
update reward_rules set amount = 1 where app = 'anh6-hk1' and kind = 'kp_mastered';
update reward_rules set amount = 2 where app = 'anh6-hk1' and kind in ('review', 'exam_set');
update reward_rules set amount = 1 where app = 'anh6-hk1' and kind = 'exam_set_bonus';


-- dọn dữ liệu cũ của 2 em dùng trong test (rollback ở cuối)
delete from star_ledger where student_code in ('A6-03','A6-04') and kind <> 'class_start';
delete from events where student_code in ('A6-03','A6-04');

-- ===== nhớ lâu: SVA của A6-04 =====
-- T0 = 10/12 10:00 giờ VN
insert into events(student_code, cid, ts, kind, payload, received_at) values
 ('A6-04','ev:mas:SVA','2026-12-10T03:00:00Z','kp_mastered','{"key":"mas:SVA","kp":"SVA","kp_name":"Chia động từ"}','2026-12-10T03:00:00Z'),
 ('A6-04','ev:rev:SVA:2','2026-12-11T03:00:00Z','review_done','{"key":"rev:SVA:2","kp":"SVA","stage":"2","ok":true,"kp_name":"Chia động từ"}','2026-12-11T03:00:00Z'),
 ('A6-04','ev:rev:SVA:3','2026-12-13T03:00:00Z','review_done','{"key":"rev:SVA:3","kp":"SVA","stage":"3","ok":true,"kp_name":"Chia động từ"}','2026-12-13T03:00:00Z');

select is((anh__claim('A6-04','kp_mastered','mas:SVA','ev:mas:SVA','student','2026-12-10T03:00:00Z')->>'delta')::int, 1,
  'thạo trong phiên (thạo tạm): +1');
select throws_ok($$select anh__claim('A6-04','review','rev:SVA:2','ev:rev:SVA:2','student','2026-12-11T03:00:00Z')$$,
  'P0001', 'not_due', 'ôn sau 1 ngày (chưa đến hạn 2 ngày theo giờ server): không thưởng');
select throws_ok($$select anh__claim('A6-04','review','rev:SVA:3','ev:rev:SVA:3','student','2026-12-20T03:00:00Z')$$,
  'P0001', 'not_due', 'chưa ôn lần 1 thì không nhận được lần 2');
select is((anh__claim('A6-04','review','rev:SVA:2','ev:rev:SVA:2','student','2026-12-12T03:00:00Z')->>'delta')::int, 2,
  'ôn đúng khi đến hạn (sau 2 ngày): +2');
select is((select reason from star_ledger where student_code = 'A6-04' and reason_key = 'rev:SVA:2'),
  'Nhớ lâu: Chia động từ (ôn đúng sau 2 ngày)', 'lịch sử ghi "Nhớ lâu"');
select is((anh__claim('A6-04','review','rev:SVA:2','ev:rev:SVA:2','student','2026-12-12T04:00:00Z')->>'duplicate')::boolean, true,
  'xin lại cùng key → trả bản cũ, không cộng thêm');
select throws_ok($$select anh__claim('A6-04','review','rev:SVA:3','ev:rev:SVA:3','student','2026-12-16T03:00:00Z')$$,
  'P0001', 'not_due', 'ôn lần 2 sau 4 ngày (hạn 5 ngày): không thưởng');
select is((anh__claim('A6-04','review','rev:SVA:3','ev:rev:SVA:3','student','2026-12-17T03:00:00Z')->>'delta')::int, 2,
  'ôn lần 2 đúng hạn (5 ngày): +2');
select is((select count(*)::int from star_ledger where student_code = 'A6-04' and kind = 'review' and cap_day is null), 2,
  'sao nhớ lâu không tính trần ngày');

-- ===== quên: DO của A6-04 =====
insert into events(student_code, cid, ts, kind, payload, received_at) values
 ('A6-04','ev:mas:DO','2026-12-10T03:00:00Z','kp_mastered','{"key":"mas:DO","kp":"DO","kp_name":"do/does"}','2026-12-10T03:00:00Z');
select is((anh__claim('A6-04','kp_mastered','mas:DO','ev:mas:DO','student','2026-12-10T03:00:00Z')->>'delta')::int, 1, 'thạo DO: +1');
-- em (client) chỉ gửi câu trả lời; KHÔNG gửi xin phạt
insert into events(student_code, cid, ts, kind, payload, received_at) values
 ('A6-04','a-do-1','2026-12-13T03:00:00Z','answer','{"mode":"review","skill":"DO","kp":"DO","id":"DO-01","first":false,"correct":false}','2026-12-13T03:00:00Z');
select is((select delta from star_ledger where student_code = 'A6-04' and reason_key = 'lapse:DO:1'), -2,
  'ôn đến hạn mà sai: server tự ghi −2');
select is((select created_by from star_ledger where student_code = 'A6-04' and reason_key = 'lapse:DO:1'), 'system', 'phạt do hệ thống ghi');
select ok((select reason from star_ledger where student_code = 'A6-04' and reason_key = 'lapse:DO:1') like 'Quên mục do/does%', 'lý do có tên mục');
-- gửi lại cùng câu trả lời (hàng chờ gửi lại) → không trừ 2 lần
select is(anh__log('A6-04', '[{"cid":"a-do-1","t":1765594800000,"k":"answer","mode":"review","skill":"DO","id":"DO-01","first":false}]'::jsonb), 0,
  'event trùng cid bị bỏ');
select is((select count(*)::int from star_ledger where student_code = 'A6-04' and kind = 'lapse'), 1, 'phạt idempotent');
-- vòng mới: key cũ đã dùng; luyện lại thạo → mas:DO:2 (+1); key sai vòng bị từ chối
insert into events(student_code, cid, ts, kind, payload, received_at) values
 ('A6-04','ev:mas:DO:2','2026-12-13T04:00:00Z','kp_mastered','{"key":"mas:DO:2","kp":"DO","kp_name":"do/does"}','2026-12-13T04:00:00Z'),
 ('A6-04','ev:mas:DO:3','2026-12-13T04:00:00Z','kp_mastered','{"key":"mas:DO:3","kp":"DO","kp_name":"do/does"}','2026-12-13T04:00:00Z');
select throws_ok($$select anh__claim('A6-04','kp_mastered','mas:DO:3','ev:mas:DO:3','student','2026-12-13T04:00:00Z')$$,
  'P0001', 'bad_cycle', 'key vòng không khớp số lần quên trên server → từ chối');
select is((anh__claim('A6-04','kp_mastered','mas:DO:2','ev:mas:DO:2','student','2026-12-13T04:00:00Z')->>'delta')::int, 1,
  'luyện lại thạo (vòng 2): +1 lần nữa');
-- ôn sai mà chưa đến hạn (đồng hồ máy em chạy nhanh): không phạt
insert into events(student_code, cid, ts, kind, payload, received_at) values
 ('A6-04','a-do-2','2026-12-20T04:00:00Z','answer','{"mode":"review","skill":"DO","id":"DO-02","first":false}','2026-12-14T04:00:00Z');
select is((select count(*)::int from star_ledger where student_code = 'A6-04' and kind = 'lapse'), 1,
  'ôn sai khi server thấy chưa đến hạn: không trừ');
-- ôn ĐÚNG không bị phạt; câu ôn của dữ liệu bản cũ (legacy) không bị phạt
insert into events(student_code, cid, ts, kind, payload, received_at) values
 ('A6-04','ev:mas:BE','2026-12-01T03:00:00Z','kp_mastered','{"key":"mas:BE","kp":"BE"}','2026-12-01T03:00:00Z'),
 ('A6-04','a-be-ok','2026-12-05T03:00:00Z','answer','{"mode":"review","skill":"BE","id":"BE-01","first":true}','2026-12-05T03:00:00Z'),
 ('A6-04','a-be-lg','2026-12-05T03:00:00Z','answer','{"mode":"review","skill":"BE","id":"BE-02","first":false,"legacy":true}','2026-12-05T03:00:00Z');
select is((select count(*)::int from star_ledger where student_code = 'A6-04' and kind = 'lapse'), 1,
  'ôn đúng, hoặc dữ liệu bản cũ: không trừ');
-- dạng đề (không phải mục kiến thức) cũng theo cùng luật
insert into events(student_code, cid, ts, kind, payload, received_at) values
 ('A6-04','ev:mas:R_COMP','2026-12-10T03:00:00Z','kp_mastered','{"key":"mas:R_COMP","kp":"R_COMP","kp_name":"Đọc hiểu"}','2026-12-10T03:00:00Z'),
 ('A6-04','a-rc-rev','2026-12-12T09:00:00Z','answer','{"mode":"review","skill":"R_COMP","id":"RC-01","first":false}','2026-12-12T09:00:00Z');
select is((select delta from star_ledger where student_code = 'A6-04' and reason_key = 'lapse:R_COMP:1'), -2,
  'dạng đề thạo rồi quên: cũng −2 (mốc = event thạo server nhận, khi chưa có dòng sao)');
-- em không tự xin phạt / không xin sao phạt được
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000604","role":"authenticated"}', true);
select throws_ok($$select anh_claim_stars(null,'lapse','lapse:SVA:1',null)$$, 'P0001', 'bad_kind', 'em không xin được kind lapse');
select throws_ok($$select anh__claim('A6-04','review','rev:SVA:2','x','student',now())$$, '42501', null, 'em không gọi thẳng hàm lõi');
select throws_ok($$insert into star_ledger(student_code, delta, kind, reason, reason_key, created_by) values ('A6-04', 99, 'x', 'x', 'x', 'student')$$,
  '42501', null, 'em không ghi thẳng sổ sao');
reset role;

-- ===== bộ đề: A6-03 · Đọc hiểu (ngưỡng làm vội 8 giây) =====
insert into events(student_code, cid, ts, kind, payload, received_at)
select 'A6-03', 's1-' || i, '2026-12-10T03:00:00Z', 'answer',
  jsonb_build_object('mode','exam','skill','R_COMP','set_cid','S1','id','RC-' || i,'first', i <= 9,'wall_ms',20000), '2026-12-10T03:00:00Z'::timestamptz + i * interval '20 seconds'
from generate_series(1, 10) i;
insert into events(student_code, cid, ts, kind, payload, received_at) values
 ('A6-03','ev:set:1','2026-12-10T03:05:00Z','set_finish','{"key":"set:1765335900000","set_cid":"S1","skill":"R_COMP","skill_name":"Đọc hiểu","n":10,"first":10}','2026-12-10T03:05:00Z');
select is((anh__claim('A6-03','exam_set','set:1765335900000','ev:set:1','student','2026-12-10T03:05:00Z')->>'delta')::int, 3,
  'bộ 10 câu mới, làm kỹ, đúng ngay 9/10: 2 + 1 thưởng');

-- làm lại đúng 10 câu đó 1 giờ sau, nhanh (4 giây/câu), em khai 10/10 đúng ngay
insert into events(student_code, cid, ts, kind, payload, received_at)
select 'A6-03', 's2-' || i, '2026-12-10T04:00:00Z', 'answer',
  jsonb_build_object('mode','exam','skill','R_COMP','set_cid','S2','id','RC-' || i,'first', true,'wall_ms',4000), '2026-12-10T04:00:00Z'::timestamptz + i * interval '4 seconds'
from generate_series(1, 10) i;
insert into events(student_code, cid, ts, kind, payload, received_at) values
 ('A6-03','ev:set:2','2026-12-10T04:01:00Z','set_finish','{"key":"set:1765339260000","set_cid":"S2","skill":"R_COMP","skill_name":"Đọc hiểu","n":10,"first":10}','2026-12-10T04:01:00Z');
select is((anh__claim('A6-03','exam_set','set:1765339260000','ev:set:2','student','2026-12-10T04:01:00Z')->>'delta')::int, 0,
  'bộ toàn câu cũ làm vội: 0 sao');
select is((select reason from star_ledger where student_code = 'A6-03' and reason_key = 'set:1765339260000'),
  'Xong bộ Đọc hiểu (đúng ngay 10/10, 10 câu đã làm trong 3 ngày qua, 10 câu làm vội)', 'lý do hiện cho em');

-- câu mới nhưng làm vội (3 giây/câu đọc hiểu)
insert into events(student_code, cid, ts, kind, payload, received_at)
select 'A6-03', 's3-' || i, '2026-12-10T05:00:00Z', 'answer',
  jsonb_build_object('mode','exam','skill','R_COMP','set_cid','S3','id','RC-N' || i,'first', true,'wall_ms',3000), '2026-12-10T05:00:00Z'
from generate_series(1, 10) i;
insert into events(student_code, cid, ts, kind, payload, received_at) values
 ('A6-03','ev:set:3','2026-12-10T05:01:00Z','set_finish','{"key":"set:1765342860000","set_cid":"S3","skill":"R_COMP","skill_name":"Đọc hiểu"}','2026-12-10T05:01:00Z');
select is((anh__claim('A6-03','exam_set','set:1765342860000','ev:set:3','student','2026-12-10T05:01:00Z')->>'delta')::int, 0,
  'câu mới nhưng làm vội cả bộ: 0 sao');

-- nửa mới nửa cũ, làm kỹ → +1
insert into events(student_code, cid, ts, kind, payload, received_at)
select 'A6-03', 's4-' || i, '2026-12-10T06:00:00Z', 'answer',
  jsonb_build_object('mode','exam','skill','R_COMP','set_cid','S4','id', case when i <= 5 then 'RC-' || i else 'RC-M' || i end,'first', true,'wall_ms',15000), '2026-12-10T06:00:00Z'
from generate_series(1, 10) i;
insert into events(student_code, cid, ts, kind, payload, received_at) values
 ('A6-03','ev:set:4','2026-12-10T06:05:00Z','set_finish','{"key":"set:1765346700000","set_cid":"S4","skill":"R_COMP","skill_name":"Đọc hiểu"}','2026-12-10T06:05:00Z');
select is((anh__claim('A6-03','exam_set','set:1765346700000','ev:set:4','student','2026-12-10T06:05:00Z')->>'delta')::int, 1,
  'nửa câu cũ: +1');

-- 4 ngày sau làm lại bộ đầu: câu đã thành "mới" lại (ôn cách quãng) → +2/+3
insert into events(student_code, cid, ts, kind, payload, received_at)
select 'A6-03', 's5-' || i, '2026-12-14T03:00:00Z', 'answer',
  jsonb_build_object('mode','exam','skill','R_COMP','set_cid','S5','id','RC-' || (i + 5),'first', i <= 6,'wall_ms',15000), '2026-12-14T03:00:00Z'
from generate_series(1, 10) i;
insert into events(student_code, cid, ts, kind, payload, received_at) values
 ('A6-03','ev:set:5','2026-12-14T03:05:00Z','set_finish','{"key":"set:1765681500000","set_cid":"S5","skill":"R_COMP","skill_name":"Đọc hiểu"}','2026-12-14T03:05:00Z');
select is((anh__claim('A6-03','exam_set','set:1765681500000','ev:set:5','student','2026-12-14T03:05:00Z')->>'delta')::int, 2,
  'làm lại sau 4 ngày (quá 3 ngày) = câu mới; đúng ngay 6/10 → +2 không thưởng');

-- trần ngày 15 áp cho bộ đề
select is((select cap_day from star_ledger where student_code = 'A6-03' and reason_key = 'set:1765335900000'), '2026-12-10'::date,
  'bộ đề tính trần theo ngày giờ VN');

-- ===== boot trả luật + mục tiêu =====
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000603","role":"authenticated"}', true);
select is((anh_boot(null)->'rules'->>'review')::int, 2, 'boot trả luật sao cho client');
select ok(anh_boot(null)->'team' ? 'stars_target', 'boot có mục tiêu chung');
reset role;

select * from finish();
rollback;
