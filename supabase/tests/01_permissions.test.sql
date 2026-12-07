-- Quyền: RLS mọi bảng, anon không chạm bảng/view, anon chỉ thực thi đúng các hàm học sinh (PLAN 4.3, 6.2)
begin;
select plan(9);

select is(
  (select array_agg(c.relname::text order by c.relname) from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity),
  null, 'mọi bảng trong public đều bật RLS');

select is(
  (select array_agg(p.proname::text order by p.proname) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and has_function_privilege('anon', p.oid, 'execute')),
  array['anh_add_gift','anh_boot','anh_cancel_redeem','anh_claim_stars','anh_delete_gift',
        'anh_load_state','anh_log_events','anh_request_redeem','anh_save_state'],
  'anon chỉ thực thi được 9 hàm học sinh');

select is(
  (select array_agg(c.relname::text order by c.relname) from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('r','v')
      and (has_table_privilege('anon', c.oid, 'select') or has_table_privilege('anon', c.oid, 'insert')
        or has_table_privilege('anon', c.oid, 'update') or has_table_privilege('anon', c.oid, 'delete'))),
  null, 'anon không có quyền select/insert/update/delete trên bảng hay view nào');

select is(
  (select array_agg(p.proname::text order by p.proname) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname like 'anh%' and not p.prosecdef
      and p.proname <> 'anh__gift_json'),
  null, 'mọi hàm anh_* là security definer (trừ hàm định dạng thuần anh__gift_json)');

select is(
  (select array_agg(p.proname::text order by p.proname) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname like 'anh%' and p.prosecdef
      and not exists(select 1 from unnest(p.proconfig) c where c like 'search_path=%')),
  null, 'mọi hàm security definer đặt search_path');

set local role anon;
select throws_ok($$select * from students$$, '42501', null, 'anon select students bị chặn');
select throws_ok($$insert into events(student_code, cid, ts, kind, payload) values ('A6-01','x',now(),'x','{}')$$,
  '42501', null, 'anon insert events bị chặn');
reset role;

-- authenticated nhưng không phải chị: đọc bảng ra 0 dòng, gọi hàm chị bị từ chối
set local role authenticated;
set local request.jwt.claims = '{"email":"la@nguoi.khac","role":"authenticated"}';
select is((select count(*)::int from students), 0, 'người đăng nhập không phải chị không thấy em nào');
select throws_ok($$select anh_adjust_stars('A6-01', 5, 'x')$$, 'P0001', 'not_teacher', 'không phải chị → not_teacher');
reset role;

select * from finish();
rollback;
