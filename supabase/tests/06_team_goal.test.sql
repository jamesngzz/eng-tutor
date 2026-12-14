-- Mục tiêu chung cả lớp (đi ăn lẩu tháng 12): tổng sao tháng, phần của em, số bạn đạt điểm, không lộ từng bạn, quyền.
begin;
select plan(17);

-- 182 (T-027 bản 2) đặt sao luyện web = 0 qua reward_rules. File này kiểm LOGIC nhận sao với số của 160;
-- số mới và sao nhiệm vụ / bài giấy kiểm ở 08_loop.test.sql.
update reward_rules set amount = 1 where app = 'anh6-hk1' and kind = 'kp_mastered';
update reward_rules set amount = 2 where app = 'anh6-hk1' and kind in ('review', 'exam_set');
update reward_rules set amount = 1 where app = 'anh6-hk1' and kind = 'exam_set_bonus';

delete from star_ledger where student_code in ('A6-01','A6-02','A6-03','A6-04','A6-99') and kind <> 'class_start';
delete from events where student_code in ('A6-01','A6-02','A6-03','A6-04','A6-99') and kind = 'predict';

insert into star_ledger(student_code, delta, requested, kind, reason, reason_key, created_by, created_at) values
 ('A6-01', 20, 20, 'exam_set',    'x', 't1', 'student', '2026-12-05T03:00:00Z'),
 ('A6-01',  5,  5, 'diag',        'x', 't2', 'student', '2026-12-01T00:30:00Z'),   -- 01/12 07:30 giờ VN: trong tháng
 ('A6-01', -2, -2, 'lapse',       'x', 't3', 'system',  '2026-12-12T03:00:00Z'),   -- phạt cũng tính
 ('A6-01', 30, 30, 'kp_mastered', 'x', 't4', 'student', '2026-11-30T16:30:00Z'),   -- 30/11 23:30 giờ VN: tháng trước
 ('A6-01', 50, 50, 'class_adjust','x', 't5', 'teacher', '2026-12-05T03:00:00Z'),   -- chị chỉnh tay: không tính
 ('A6-02', 10, 10, 'review',      'x', 't6', 'student', '2026-12-06T03:00:00Z'),
 ('A6-02',  7,  7, 'exam_set',    'x', 't7', 'student', '2026-12-25T03:00:00Z'),   -- sau mốc p_now: chưa tính
 ('A6-99', 40, 40, 'exam_set',    'x', 't8', 'student', '2026-12-05T03:00:00Z');   -- em test: không vào lớp
insert into redemptions(student_code, gift_id, gift_snapshot, stars, status)
select 'A6-01', id, '{}', 3, 'given' from gifts where legacy_id = 'sticker' and owner_code is null;  -- đổi quà không trừ vào mục tiêu

insert into events(student_code, cid, ts, kind, payload, received_at) values
 ('A6-01','p1','2026-12-05T03:00:00Z','predict','{"score":8.4}','2026-12-05T03:00:00Z'),
 ('A6-01','p2','2026-12-06T03:00:00Z','predict','{"score":7.9}','2026-12-06T03:00:00Z'),   -- mới nhất
 ('A6-02','p3','2026-12-06T03:00:00Z','predict','{"score":8.0}','2026-12-06T03:00:00Z'),
 ('A6-03','p4','2026-12-06T03:00:00Z','predict','{"score":9.1}','2026-12-06T03:00:00Z'),
 ('A6-04','p5','2026-12-06T03:00:00Z','predict','{"score":null}','2026-12-06T03:00:00Z'),
 ('A6-99','p6','2026-12-06T03:00:00Z','predict','{"score":10}','2026-12-06T03:00:00Z');

-- 20/12 12:00 giờ VN
create temp table t on commit drop as select anh__team('A6-01', '2026-12-20T05:00:00Z') as j;
select is((select (j->>'stars_total')::int from t), 20 + 5 - 2 + 10, 'tổng sao tháng cả lớp: gồm phạt; bỏ tháng trước, chị chỉnh tay, em test, sau mốc');
select is((select (j->>'my_stars')::int from t), 23, 'phần của em');
select is((select (j->>'stars_target')::int from t), 300, 'chỉ tiêu mặc định 300');
select is((select (j->>'members')::int from t), 4, 'lớp 4 em (không có A6-99)');
select is((select (j->>'n_reached')::int from t), 2, 'số bạn đạt ≥ 8,0 theo điểm dự đoán MỚI NHẤT');
select is((select (j->>'my_score')::numeric from t), 7.9, 'điểm của em = lần dự đoán mới nhất');
select is((select (j->>'my_reached')::boolean from t), false, 'em chưa đạt');
select is((select (j->>'score_need')::int from t), 3, 'cần 3/4 bạn');
select is((select (j->>'days_left')::int from t), 12, 'còn 12 ngày (20 → 31/12, tính cả hôm nay)');
select is((select (j->>'per_day')::int from t), ceil((300 - 33) / 12.0)::int, 'mỗi ngày cả lớp cần thêm');
select ok((select j::text not like '%A6-0%' and j::text not like '%9.1%' from t), 'không lộ mã hay điểm của bạn khác');

-- em test A6-99: xem được tiến độ lớp, không nằm trong lớp
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000699","role":"authenticated"}', true);
select is((anh_team_goal(null)->>'in_team')::boolean, false, 'A6-99 không thuộc lớp');
select is((anh_team_goal(null)->>'my_stars')::int, 40, 'A6-99 vẫn thấy phần của mình');
select throws_ok($$select anh__team('A6-01', now())$$, '42501', null, 'em không gọi hàm lõi với mã bạn khác');
select is((select count(*)::int from v_anh_team_month), 0, 'em đọc view của chị ra 0 dòng (RLS)');
select set_config('request.jwt.claims', '{"email":"la@nguoi.khac","role":"authenticated"}', true);
select throws_ok($$select anh_team_goal(null)$$, 'P0001', 'not_logged_in', 'không phải em → bị chặn');
reset role;
set local role anon;
select throws_ok($$select anh_team_goal(null)$$, '42501', null, 'anon không gọi được');
reset role;

select * from finish();
rollback;
