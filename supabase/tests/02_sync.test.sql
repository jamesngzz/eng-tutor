-- Đăng nhập + 3 hàm đồng bộ (anh_log_events / anh_save_state / anh_load_state)
begin;
select plan(14);

set local role anon;
select throws_ok($$select anh_boot(null)$$, '42501', null, 'chưa đăng nhập (anon) → bị chặn');
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"role":"authenticated"}', true);
select throws_ok($$select anh_boot(null)$$, 'P0001', 'not_logged_in', 'không có user → not_logged_in');
select set_config('request.jwt.claims', '{"sub":"11111111-1111-4111-8111-111111111111","role":"authenticated"}', true);
select throws_ok($$select anh_boot(null)$$, 'P0001', 'not_student', 'user không gắn với em nào → not_student');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000604","email":"chi@test.local","role":"authenticated"}', true);
reset role;
update students set active = false where code = 'A6-04';
set local role authenticated;
select throws_ok($$select anh_boot(null)$$, 'P0001', 'not_student', 'em bị khoá (active=false) → not_student');
select throws_ok($$select anh_log_events(null, '[]')$$, 'P0001', 'not_student', 'log_events cũng kiểm em');
select set_config('request.jwt.claims', '{"email":"chi@test.local","role":"authenticated"}', true);
select throws_ok($$select anh_boot(null)$$, 'P0001', 'not_logged_in', 'chị (không phải em) không gọi hàm của em');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000601","role":"authenticated"}', true);
select is(anh_boot('bất kỳ')->>'code', 'A6-01', 'em nhận diện bằng tài khoản, bỏ qua p_token');
select is(anh_log_events(null, '[{"cid":"c1","sid":"s1","t":1765100000000,"k":"open","ua":"x"},
                                 {"cid":"c2","sid":"s1","t":1765100001000,"k":"answer","id":"SVA-01"}]'), 2, 'ghi 2 sự kiện');
select is(anh_log_events(null, '[{"cid":"c1","sid":"s1","t":1765100000000,"k":"open"},
                                 {"cid":"c3","sid":"s1","t":1765100002000,"k":"vis"}]'), 1, 'gửi lại cid cũ không lưu trùng');
select throws_ok($$select anh_log_events(null, '[{"k":"open"}]')$$, 'P0001', 'bad_batch', 'thiếu cid → bad_batch');
select is(anh_load_state(null), null, 'chưa có state → null');
select isnt(anh_save_state(null, '{"code":"A6-01","attempts":[1]}'), null, 'save_state trả giờ lưu');
select lives_ok($$select anh_save_state(null, '{"code":"A6-01","attempts":[1,2]}')$$, 'save_state ghi đè');
select is(anh_load_state(null), '{"code":"A6-01","attempts":[1,2]}'::jsonb, 'load_state trả bản mới nhất');
reset role;

select * from finish();
rollback;
