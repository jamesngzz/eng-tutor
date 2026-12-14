-- Quà, đổi quà, quyền của chị
begin;
select plan(23);

-- 182 (T-027 bản 2) đặt sao luyện web = 0 qua reward_rules. File này kiểm LOGIC nhận sao với số của 160;
-- số mới và sao nhiệm vụ / bài giấy kiểm ở 08_loop.test.sql.
update reward_rules set amount = 1 where app = 'anh6-hk1' and kind = 'kp_mastered';
update reward_rules set amount = 2 where app = 'anh6-hk1' and kind in ('review', 'exam_set');
update reward_rules set amount = 1 where app = 'anh6-hk1' and kind = 'exam_set_bonus';

-- id quà tra trước bằng quyền postgres (anon không đọc được bảng gifts)
create temp table ids(k text primary key, id uuid);
insert into ids select legacy_id, id from gifts where owner_code is null;
grant select, insert on ids to authenticated;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000603","role":"authenticated"}', true);
select is((anh_add_gift(null,'Gấu','https://shopee.vn/product/1/2',85000)->>'stars')::int, 22, '85.000đ → 22 sao');
select throws_ok($$select anh_add_gift(null,'x','http://shopee.vn/a',10000)$$, 'P0001', 'bad_url', 'link http:// bị từ chối');
select is((anh_add_gift(null,'x','https://la.example.com/a',10000)->>'url_ok')::boolean, false, 'host lạ → url_ok=false');
select is((anh_add_gift(null,'x','https://vt.tiktok.com/abc',10000)->>'url_ok')::boolean, true, 'host trong danh sách → url_ok');
select is((anh_add_gift(null,'','',4001)->>'name'), 'Quà em chọn', 'không tên, không link: như legacy');
select is((anh_add_gift(null,'','',4001)->>'stars')::int, 2, '4.001đ → 2 sao (làm tròn lên)');
select throws_ok($$select anh_add_gift(null,'x',null,0)$$, 'P0001', 'bad_price', 'giá 0 → bad_price');
insert into ids values ('c123', (anh_add_gift(null,'Gấu','https://shopee.vn/p',85000,'c123')->>'id')::uuid);
select is((anh_add_gift(null,'Gấu','https://shopee.vn/p',85000,'c123')->>'id')::uuid,
          (select id from ids where k = 'c123'), 'nhập lại quà bản cũ (legacy_id) không tạo trùng');
insert into ids values ('q1', (anh_add_gift(null,'q1',null,4000)->>'id')::uuid);
reset role;

-- đã có 7 quà riêng; thêm 13 → 20
insert into gifts(owner_code, name, stars) select 'A6-03', 'q' || (i + 1), 1 from generate_series(1, 13) i;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000603","role":"authenticated"}', true);
select throws_ok($$select anh_add_gift(null,'thừa',null,1000)$$, 'P0001', 'gift_limit', 'quá 20 quà riêng → gift_limit');

-- đổi quà: A6-03 có 24 sao
select is((anh_request_redeem(null, (select id from ids where k = 'so-be'))->>'balance')::int, 14, 'đổi sổ bé 10 sao → còn 14');
select throws_ok($$select anh_request_redeem(null, (select id from ids where k = 'so-to'))$$,
  'P0001', 'insufficient_stars', 'quà 20 sao khi còn 14 → không vượt số dư');
select throws_ok($$select anh_request_redeem(null, (select id from ids where k = 'kuromi'))$$,
  'P0001', 'gift_no_price', 'quà chị đang định giá chưa đổi được');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000601","role":"authenticated"}', true);
select throws_ok($$select anh_request_redeem(null, (select id from ids where k = 'q1'))$$,
  'P0001', 'gift_not_found', 'không đổi quà riêng của em khác');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000603","role":"authenticated"}', true);
select is((anh_cancel_redeem(null, (select (anh_boot(null)->'redemptions'->0->>'id')::uuid))->>'balance')::int,
  24, 'huỷ → trả sao');
select throws_ok($$select anh_cancel_redeem(null, (select (anh_boot(null)->'redemptions'->0->>'id')::uuid))$$,
  'P0001', 'not_pending', 'huỷ lần 2 → not_pending');
select is((anh_request_redeem(null, (select id from ids where k = 'sticker'), 'legacy-1')->>'id'),
          (anh_request_redeem(null, (select id from ids where k = 'sticker'), 'legacy-1')->>'id'),
          'nhập lại yêu cầu đổi bản cũ không trùng');
select lives_ok($$select anh_delete_gift(null, (select id from ids where k = 'c123'))$$, 'xoá quà riêng chưa có yêu cầu');
select anh_request_redeem(null, (select id from ids where k = 'q1'));
select throws_ok($$select anh_delete_gift(null, (select id from ids where k = 'q1'))$$,
  'P0001', 'has_pending', 'quà đang chờ trao thì không xoá được');
reset role;

-- chị
set local role authenticated;
set local request.jwt.claims = '{"email":"chi@test.local","role":"authenticated"}';
select throws_ok($$select anh_adjust_stars('A6-03', 5, '  ')$$, 'P0001', 'need_reason', 'cộng/trừ sao phải có lý do');
select is((anh_adjust_stars('A6-03', -4, 'Đổi quà trên lớp')->>'balance')::int, 24 - 3 - 1 - 4, 'trừ 4 sao có lý do');
select is((anh_decide_redemption((select id from redemptions where legacy_key = 'legacy-1'), 'given')->>'status'), 'given', 'chị bấm Đã trao');
select is((select balance::int from v_anh_star_balance where student_code = 'A6-03'), 16,
  'đã trao không trừ thêm: 24 − 3 (đã trao) − 1 (đang chờ) − 4');
select is((select count(*)::int from v_anh_star_balance where student_code = 'A6-99'), 0, 'view lọc bỏ em test A6-99');
reset role;

select * from finish();
rollback;
