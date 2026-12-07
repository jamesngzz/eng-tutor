-- Anh 6 · M3: client cần biết (1) giờ server lưu snapshot, để nhận ra em vừa làm trên máy khác;
-- (2) số sao trên lớp (class_start) để màn giới thiệu và "Lịch sử sao" hiện như bản cũ.

drop function anh_save_state(text, jsonb);
create function anh_save_state(p_token text, p_state jsonb) returns timestamptz
language plpgsql security definer set search_path = public, pg_temp as $$
declare c text; u timestamptz;
begin
  c := anh__student(p_token);
  if jsonb_typeof(p_state) <> 'object' or octet_length(p_state::text) > 2000000 then
    raise exception 'bad_state' using errcode = 'P0001';
  end if;
  insert into snapshots(student_code, state, updated_at) values (c, p_state, clock_timestamp())
  on conflict (student_code) do update set state = excluded.state, updated_at = excluded.updated_at
  returning updated_at into u;
  return u;
end $$;
revoke execute on function anh_save_state(text, jsonb) from public, anon, authenticated;
grant execute on function anh_save_state(text, jsonb) to anon, authenticated;

create or replace function anh__balance(p_code text) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select jsonb_build_object(
    'balance', coalesce((select sum(delta) from star_ledger where student_code = p_code and app = 'anh6-hk1'), 0)
             - coalesce((select sum(stars) from redemptions where student_code = p_code and app = 'anh6-hk1' and status in ('pending','given')), 0),
    'start', coalesce((select sum(delta) from star_ledger where student_code = p_code and app = 'anh6-hk1' and kind = 'class_start'), 0),
    'earned', coalesce((select sum(delta) from star_ledger where student_code = p_code and app = 'anh6-hk1'), 0),
    'held', coalesce((select sum(stars) from redemptions where student_code = p_code and app = 'anh6-hk1' and status = 'pending'), 0),
    'spent', coalesce((select sum(stars) from redemptions where student_code = p_code and app = 'anh6-hk1' and status = 'given'), 0),
    'today_practice', coalesce((select sum(delta) from star_ledger where student_code = p_code and app = 'anh6-hk1'
                                  and cap_day = (now() at time zone 'Asia/Ho_Chi_Minh')::date), 0)
  );
$$;
