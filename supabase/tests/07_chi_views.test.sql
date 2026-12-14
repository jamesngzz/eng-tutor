-- Trang chị (migration 170): quyền đọc view tổng hợp + vài phép tính (rời tab, chưa chắc, làm vội, ngày giờ VN, em test).
begin;
select plan(20);

-- 182 (T-027 bản 2) đặt sao luyện web = 0 qua reward_rules. File này kiểm LOGIC nhận sao với số của 160;
-- số mới và sao nhiệm vụ / bài giấy kiểm ở 08_loop.test.sql.
update reward_rules set amount = 1 where app = 'anh6-hk1' and kind = 'kp_mastered';
update reward_rules set amount = 2 where app = 'anh6-hk1' and kind in ('review', 'exam_set');
update reward_rules set amount = 1 where app = 'anh6-hk1' and kind = 'exam_set_bonus';

delete from events where student_code in ('A6-02', 'A6-99');
insert into events(student_code, cid, sid, ts, kind, payload) values
 -- 08/12 23:30 giờ VN (= 16:30Z): tính vào ngày 08/12, không phải 09/12
 ('A6-02','c1','s1','2026-12-08T16:30:00Z','answer','{"mode":"diag","id":"D1","skill":"DO","first":true,"correct":true,"unsure":true,"tabs":2,"wall_ms":2000,"active_ms":1500}'),
 ('A6-02','c2','s1','2026-12-08T16:31:00Z','answer','{"mode":"exam","id":"R1","skill":"R_COMP","first":false,"correct":true,"tabs":0,"wall_ms":7000,"active_ms":6000}'),
 ('A6-02','c3','s1','2026-12-08T16:32:00Z','answer','{"mode":"exam","id":"R1","skill":"R_COMP","first":false,"correct":false,"tabs":1,"wall_ms":20000,"active_ms":9000,"sol":true}'),
 ('A6-02','c4','s1','2026-12-08T16:33:00Z','vis','{"s":"hidden"}'),
 ('A6-02','c5','s1','2026-12-08T16:34:00Z','flag','{"kp":"DO","id":"D1","reason":"x"}'),
 ('A6-02','c6','s1',now(),'error','{"msg":"x"}'),
 ('A6-02','c7','s1','2026-12-08T16:35:00Z','diag_kp_result','{"kp":"DO","status":"AU","probes":[]}'),
 ('A6-99','c8','s2','2026-12-08T03:00:00Z','answer','{"mode":"kp","id":"K1","skill":"DO","first":true,"correct":true}');
insert into snapshots(student_code, state) values ('A6-02', jsonb_build_object('mastery', jsonb_build_object(
  'DO',   jsonb_build_object('streak', 3, 'mastered', 1765000000000, 'stage', 1, 'due', (extract(epoch from now() - interval '3 days') * 1000)::bigint),
  'SVA',  jsonb_build_object('streak', 3, 'mastered', 1765000000000, 'stage', 2, 'due', (extract(epoch from now() + interval '3 days') * 1000)::bigint),
  'HOW',  jsonb_build_object('streak', 1, 'mastered', null, 'stage', 0, 'due', 0))))
on conflict (student_code) do update set state = excluded.state;

-- ===== anon: không có quyền =====
set local role anon;
select throws_ok($$select * from v_anh_chi_overview$$, '42501', null, 'anon không đọc được v_anh_chi_overview');
select throws_ok($$select * from v_anh_chi_answers$$, '42501', null, 'anon không đọc được v_anh_chi_answers');
select throws_ok($$select * from v_anh_chi_daily$$, '42501', null, 'anon không đọc được v_anh_chi_daily');
select throws_ok($$select * from v_anh_chi_items$$, '42501', null, 'anon không đọc được v_anh_chi_items');
select throws_ok($$select * from v_anh_chi_kp$$, '42501', null, 'anon không đọc được v_anh_chi_kp');
select throws_ok($$select * from v_anh_chi_mastery$$, '42501', null, 'anon không đọc được v_anh_chi_mastery');
reset role;

select ok((select bool_and(coalesce(c.reloptions::text like '%security_invoker=true%', false))
             from pg_class c where c.relname like 'v_anh_chi_%' and c.relkind = 'v'), 'mọi view v_anh_chi_* chạy theo quyền người xem');

-- ===== em đăng nhập (A6-02): 0 dòng =====
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000602","email":"a6-02@anh6.example.com","role":"authenticated"}', true);
select is((select count(*)::int from v_anh_chi_overview), 0, 'em không thấy tổng quan');
select is((select count(*)::int from v_anh_chi_answers), 0, 'em không thấy câu trả lời (kể cả của mình qua view chị)');
select is((select count(*)::int from v_anh_chi_daily) + (select count(*)::int from v_anh_chi_items)
          + (select count(*)::int from v_anh_chi_kp) + (select count(*)::int from v_anh_chi_mastery), 0, 'em không thấy view nào khác');

-- ===== chị =====
select set_config('request.jwt.claims', '{"email":"chi@test.local","role":"authenticated"}', true);
create temp table o on commit drop as select * from v_anh_chi_overview where student_code = 'A6-02';
select is((select n::int from o), 3, 'chị thấy số câu của em');
select is((select (tabs, tabs_diag, n_hidden)::text from o), '(3,2,1)', 'rời tab: trong câu trả lời 3 (bài dò 2), event vis ẩn 1');
select is((select (n_unsure, n_rushed, n_sol, n_flag, n_error_24h)::text from o), '(1,2,1,1,1)',
  'chưa chắc 1; làm vội 2 (dò 2s < 3s, đọc hiểu 7s < 8s); xem lời giải 1; "Em không hiểu" 1; lỗi 24 giờ 1');
select is((select (n_diag, n_exam, n_first, n_fixed, n_items)::text from o), '(1,2,1,1,2)', 'theo chế độ, đúng ngay, tự sửa, số câu khác nhau');
select is((select (n_mastered, n_due, n_overdue)::text from o), '(2,1,1)', 'từ bài lưu: thạo 2, đến hạn 1, quá hạn >2 ngày 1');
select is((select kp_au::int from o), 1, 'bản đồ kiến thức: 1 mục ẩu');
select is((select array_agg(ngay::text) from v_anh_chi_daily where student_code = 'A6-02' and so_cau > 0), array['2026-12-08'],
  '23:30 giờ VN vẫn là ngày 08/12');
select is((select sai::int from v_anh_chi_items where student_code = 'A6-02' and item_id = 'R1'), 2, 'câu R1: 2 lượt chưa đúng ngay');
select is((select test from v_anh_chi_overview where student_code = 'A6-99'), true, 'em test có trong view, đánh dấu test');
select is((select count(*)::int from v_anh_chi_answers where test), 1, 'câu của em test tách được bằng cột test');
reset role;

select * from finish();
rollback;
