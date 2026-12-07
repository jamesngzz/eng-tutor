-- Token + 3 hàm đồng bộ (anh_log_events / anh_save_state / anh_load_state): hồi quy theo hành vi Toán bản 2
begin;
select plan(13);

insert into students(code, token, class) values ('T7-01', 'tok-toan', 'toan7-hk1');
insert into students(code, token, active) values ('A6-50', 'tok-off', false);

set local role anon;
select throws_ok($$select anh_boot('sai')$$, 'P0001', 'invalid_token', 'token sai → invalid_token');
select throws_ok($$select anh_boot('tok-off')$$, 'P0001', 'invalid_token', 'em active=false → invalid_token');
select throws_ok($$select anh_boot('tok-toan')$$, 'P0001', 'invalid_token', 'token lớp khác không gọi được hàm anh_*');
select throws_ok($$select anh_log_events('tok-off', '[]')$$, 'P0001', 'invalid_token', 'log_events cũng kiểm token');

select is(anh_log_events('tok-a6-01', '[{"cid":"c1","sid":"s1","t":1765100000000,"k":"open","ua":"x"},
                                        {"cid":"c2","sid":"s1","t":1765100001000,"k":"answer","id":"SVA-01"}]'), 2, 'ghi 2 sự kiện');
select is(anh_log_events('tok-a6-01', '[{"cid":"c1","sid":"s1","t":1765100000000,"k":"open"},
                                        {"cid":"c3","sid":"s1","t":1765100002000,"k":"vis"}]'), 1, 'gửi lại cid cũ không lưu trùng');
select is(anh_log_events('tok-a6-02', '[{"cid":"c1","t":1765100000000,"k":"open"}]'), 1, 'cùng cid nhưng em khác vẫn lưu');
select throws_ok($$select anh_log_events('tok-a6-01', '{"cid":"x"}')$$, 'P0001', 'bad_batch', 'không phải mảng → bad_batch');
select throws_ok($$select anh_log_events('tok-a6-01', '[{"k":"open"}]')$$, 'P0001', 'bad_batch', 'thiếu cid → bad_batch');

select is(anh_load_state('tok-a6-01'), null, 'chưa có state → null');
select lives_ok($$select anh_save_state('tok-a6-01', '{"code":"A6-01","attempts":[1]}')$$, 'save_state');
select lives_ok($$select anh_save_state('tok-a6-01', '{"code":"A6-01","attempts":[1,2]}')$$, 'save_state ghi đè');
select is(anh_load_state('tok-a6-01'), '{"code":"A6-01","attempts":[1,2]}'::jsonb, 'load_state trả bản mới nhất');
reset role;

select * from finish();
rollback;
