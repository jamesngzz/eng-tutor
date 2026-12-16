-- 191: sự kiện hỏng bị bỏ riêng, các sự kiện khác trong lô vẫn được ghi; có dòng log_rejected.
begin;
select plan(3);
delete from events where student_code = 'A6-04';
select is(anh__log('A6-04', jsonb_build_array(
  jsonb_build_object('cid', 'ok-1', 'k', 'answer', 't', 1797346000000, 'id', 'X1'),
  jsonb_build_object('cid', 'big-1', 'k', 'answer', 't', 1797346000000, 'pad', repeat('x', 17000)),
  jsonb_build_object('cid', 'ok-2', 'k', 'answer', 't', 1797346000001, 'id', 'X2'))), 2, 'ghi 2 sự kiện tốt, bỏ sự kiện quá 16 KB');
select is((select count(*)::int from events where student_code = 'A6-04' and kind = 'log_rejected'), 1, 'có một dòng log_rejected');
select throws_ok($$select anh__log('A6-04', '{"a":1}')$$, 'P0001', 'bad_batch', 'không phải mảng → bad_batch');
select * from finish();
rollback;
