-- Nhận sao: bằng chứng, chống trùng, số sao do luật, trần 15/ngày theo giờ VN (luật 160), diag/CLC không trần
begin;
select plan(20);

-- 182 (T-027 bản 2) đặt sao luyện web = 0 qua reward_rules. File này kiểm LOGIC nhận sao với số của 160;
-- số mới và sao nhiệm vụ / bài giấy kiểm ở 08_loop.test.sql.
update reward_rules set amount = 1 where app = 'anh6-hk1' and kind = 'kp_mastered';
update reward_rules set amount = 2 where app = 'anh6-hk1' and kind in ('review', 'exam_set');
update reward_rules set amount = 1 where app = 'anh6-hk1' and kind = 'exam_set_bonus';
update reward_rules set amount = -2 where app = 'anh6-hk1' and kind = 'lapse';
update app_settings set value = '15' where app = 'anh6-hk1' and key = 'daily_cap';

-- A6-01 bắt đầu 51 sao (seed)
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000601","role":"authenticated"}', true);
select anh_log_events(null, $$[
 {"cid":"e-mas","t":1765100000000,"k":"kp_mastered","key":"mas:SVA","kp":"SVA","kp_name":"Chia động từ"},
 {"cid":"e-diag","t":1765100000000,"k":"diag_finish","key":"diag"},
 {"cid":"e-clc","t":1765100000000,"k":"clc_finish","key":"clc"},
 {"cid":"e-set1","t":1765100000000,"k":"set_finish","key":"set:1765100000000","set_cid":"S-khong-co","skill":"VOC","skill_name":"Từ vựng","n":10,"first":8},
 {"cid":"e-set2","t":1765100000000,"k":"set_finish","key":"set:1765100000001","skill":"VOC","skill_name":"Từ vựng","n":10,"first":7},
 {"cid":"e-rev-bad","t":1765100000000,"k":"review_done","key":"rev:SVA:2","kp":"SVA","stage":"2","ok":false},
 {"cid":"e-open","t":1765100000000,"k":"open","key":"mas:DO"}
]$$);

select throws_ok($$select anh_claim_stars(null,'kp_mastered','mas:DO','khong-co')$$, 'P0001', 'no_evidence', 'thiếu bằng chứng → từ chối');
select throws_ok($$select anh_claim_stars(null,'kp_mastered','mas:DO','e-open')$$, 'P0001', 'no_evidence', 'event sai kind không tính là bằng chứng');
select throws_ok($$select anh_claim_stars(null,'kp_mastered','mas:DO','e-mas')$$, 'P0001', 'no_evidence', 'bằng chứng của mục khác không dùng được');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000602","role":"authenticated"}', true);
select throws_ok($$select anh_claim_stars(null,'kp_mastered','mas:SVA','e-mas')$$, 'P0001', 'no_evidence', 'không dùng được bằng chứng của em khác');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000601","role":"authenticated"}', true);
select throws_ok($$select anh_claim_stars(null,'review','rev:SVA:2','e-rev-bad')$$, 'P0001', 'bad_cycle', 'bản 3: báo ôn sai mà server không có câu ôn sai nào → không nhận');
select throws_ok($$select anh_claim_stars(null,'exam_set_bonus','set:1765100000000','e-set1')$$, 'P0001', 'bad_kind', 'không xin riêng sao thưởng');
select throws_ok($$select anh_claim_stars(null,'kp_mastered','start','e-mas')$$, 'P0001', 'bad_key', 'không mượn key của sao trên lớp');
select throws_ok($$select anh_claim_stars(null,'clc','clc','e-clc')$$, 'P0001', 'not_clc', 'em không phải CLC không nhận sao CLC');

select is((anh_claim_stars(null,'kp_mastered','mas:SVA','e-mas')->>'delta')::int, 1, 'thạo mục (thạo tạm): +1 theo luật 160');
select is((anh_claim_stars(null,'kp_mastered','mas:SVA','e-mas')->>'duplicate')::boolean, true, 'trùng reason_key → trả bản cũ');
select is((anh_claim_stars(null,'exam_set','set:1765100000000','e-set1')->>'delta')::int, 0, 'bộ đề: server không thấy câu trả lời nào của bộ → 0 (không tin n/first em gửi)');
select ok((anh_claim_stars(null,'exam_set','set:1765100000000','e-set1')->>'reason') like '%chưa đủ 70%%', 'lý do 0 sao ghi rõ (bản 3)');
select is((anh_claim_stars(null,'diag','diag','e-diag')->>'balance')::int, 51 + 1 + 0 + 5, 'dò xong +5; số dư đúng');
reset role;

-- trần 20 sao/ngày theo giờ VN: dùng hàm lõi với giờ giả
update students set clc = true where code = 'A6-02';
insert into events(student_code, cid, ts, kind, payload)
select 'A6-02', 'm' || i, now(), 'kp_mastered', jsonb_build_object('key', 'mas:K' || i, 'kp', 'K' || i)
from generate_series(1, 18) i;
insert into events(student_code, cid, ts, kind, payload) values
 ('A6-02', 'd', now(), 'diag_finish', '{"key":"diag"}'), ('A6-02', 'c', now(), 'clc_finish', '{"key":"clc"}');

-- 23:59 ngày 08/12 (giờ VN) = 16:59Z
select is((select sum((anh__claim('A6-02','kp_mastered','mas:K'||i,'m'||i,'student','2026-12-08T16:59:00Z')->>'delta')::int)
           from generate_series(1, 15) i)::int, 15, '15 lần thạo mục trong ngày: đủ 15 thì dừng');
select is((anh__claim('A6-02','kp_mastered','mas:K16','m16','student','2026-12-08T16:59:30Z')->>'delta')::int, 0, '23:59: vượt trần → 0 sao');
select is((select reason from star_ledger where student_code = 'A6-02' and reason_key = 'mas:K16'),
          'Thạo mục K16 (đủ 15 sao luyện đề hôm nay)', 'lịch sử ghi rõ đủ trần (như legacy)');
select is((anh__claim('A6-02','kp_mastered','mas:K17','m17','student','2026-12-08T17:01:00Z')->>'delta')::int, 1, '00:01 hôm sau (giờ VN): có sao lại');
select is((anh__claim('A6-02','diag','diag','d','student','2026-12-08T16:59:40Z')->>'delta')::int, 5, 'dò xong không bị trần');
select is((anh__claim('A6-02','clc','clc','c','student','2026-12-08T16:59:50Z')->>'delta')::int, 5, 'CLC không bị trần');
select is((select count(*)::int from star_ledger where student_code = 'A6-02' and reason_key = 'mas:K16'), 1, 'key đã dùng (kể cả 0 sao) không xin lại được');

select * from finish();
rollback;
