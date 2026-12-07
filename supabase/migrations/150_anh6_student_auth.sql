-- Anh 6 · em đăng nhập bằng tài khoản Supabase Auth (chị chốt 07/12), bỏ cách vào bằng link ?t=token.
-- Mỗi em = 1 user Auth với email giả '<mã thường>@anh6.example.com' (không dùng email thật của em),
-- gắn vào students.user_id. Mọi hàm của em nhận diện em bằng auth.uid(); tham số p_token giữ lại
-- cho khỏi đổi chữ ký nhưng KHÔNG còn được dùng. Khoá anon không gọi được hàm nào.

alter table students add column user_id uuid unique references auth.users(id) on delete set null;
alter table students alter column token drop not null;   -- không còn dùng; giữ cột cho dữ liệu cũ

-- em đang đăng nhập là ai
create or replace function anh__student(p_token text) returns text
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare c text; u uuid := auth.uid();
begin
  if u is null then raise exception 'not_logged_in' using errcode = 'P0001'; end if;
  select code into c from students where user_id = u and active and class = 'anh6-hk1';
  if c is null then raise exception 'not_student' using errcode = 'P0001'; end if;
  return c;
end $$;

-- lõi ghi sự kiện / lưu bài theo mã em (dùng chung cho em và cho chị nhập dữ liệu cũ)
create function anh__log(c text, p_events jsonb) returns int
language plpgsql security definer set search_path = public, pg_temp as $$
declare n int;
begin
  if jsonb_typeof(p_events) <> 'array' or jsonb_array_length(p_events) > 500 then
    raise exception 'bad_batch' using errcode = 'P0001';
  end if;
  if exists(select 1 from jsonb_array_elements(p_events) e
             where jsonb_typeof(e) <> 'object'
                or coalesce(e->>'cid','') = '' or length(e->>'cid') > 64
                or length(coalesce(e->>'k','log')) > 40
                or octet_length(e::text) > 16384) then
    raise exception 'bad_batch' using errcode = 'P0001';
  end if;
  insert into events(student_code, cid, sid, ts, kind, payload)
  select c, e->>'cid', left(e->>'sid', 64),
         to_timestamp(coalesce((e->>'t')::double precision, extract(epoch from now())*1000) / 1000),
         coalesce(e->>'k','log'), e
  from jsonb_array_elements(p_events) e
  on conflict (student_code, cid) do nothing;
  get diagnostics n = row_count;
  return n;
end $$;

create function anh__save(c text, p_state jsonb) returns timestamptz
language plpgsql security definer set search_path = public, pg_temp as $$
declare u timestamptz;
begin
  if jsonb_typeof(p_state) <> 'object' or octet_length(p_state::text) > 2000000 then
    raise exception 'bad_state' using errcode = 'P0001';
  end if;
  insert into snapshots(student_code, state, updated_at) values (c, p_state, clock_timestamp())
  on conflict (student_code) do update set state = excluded.state, updated_at = excluded.updated_at
  returning updated_at into u;
  return u;
end $$;

create or replace function anh_log_events(p_token text, p_events jsonb) returns int
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  return anh__log(anh__student(p_token), p_events);
end $$;

create or replace function anh_save_state(p_token text, p_state jsonb) returns timestamptz
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  return anh__save(anh__student(p_token), p_state);
end $$;

create or replace function anh_teacher_log_events(p_code text, p_events jsonb) returns int
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform anh__need_teacher();
  if not exists(select 1 from students where code = p_code) then raise exception 'not_found' using errcode = 'P0001'; end if;
  return anh__log(p_code, p_events);
end $$;

create or replace function anh_teacher_save_state(p_code text, p_state jsonb) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform anh__need_teacher();
  if not exists(select 1 from students where code = p_code) then raise exception 'not_found' using errcode = 'P0001'; end if;
  perform anh__save(p_code, p_state);
end $$;

-- chị: tạo em và gắn với tài khoản Auth đã có (tạo user trong Authentication → Users với email '<mã>@anh6.example.com')
drop function anh_create_student(text, boolean);
create function anh_create_student(p_code text, p_clc boolean default false, p_email text default null) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare u uuid;
begin
  if not anh_is_teacher() then raise exception 'not_teacher' using errcode = 'P0001'; end if;
  if p_code !~ '^[A-Za-z0-9_-]{2,20}$' then raise exception 'bad_code' using errcode = 'P0001'; end if;
  u := (select id from auth.users where lower(email) = lower(coalesce(p_email, lower(p_code) || '@anh6.example.com')));
  if u is null then raise exception 'no_auth_user' using errcode = 'P0001'; end if;
  insert into students(code, token, clc, user_id) values (p_code, null, coalesce(p_clc, false), u)
  on conflict (code) do update set active = true, user_id = excluded.user_id;
end $$;
drop function anh_rotate_token(text);

-- quyền: em là 'authenticated' (có tài khoản), anon không gọi được gì
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function
  anh_boot(text), anh_log_events(text, jsonb), anh_save_state(text, jsonb), anh_load_state(text),
  anh_claim_stars(text, text, text, text), anh_add_gift(text, text, text, int, text),
  anh_delete_gift(text, uuid), anh_request_redeem(text, uuid, text), anh_cancel_redeem(text, uuid)
to authenticated;
grant execute on function
  anh_is_teacher(), anh_create_student(text, boolean, text), anh_set_active(text, boolean),
  anh_set_flags(text, boolean), anh_adjust_stars(text, int, text), anh_set_start_stars(text, int),
  anh_decide_redemption(uuid, text, text),
  anh_upsert_gift(uuid, text, int, text, text, text, int, int, boolean, text), anh_hide_student_gift(uuid),
  anh_set_priors(text, text[], jsonb), anh_teacher_log_events(text, jsonb),
  anh_teacher_claim_stars(text, text, text, text), anh_teacher_add_gift(text, text, text, int, text),
  anh_teacher_request_redeem(text, uuid, text), anh_teacher_save_state(text, jsonb)
to authenticated;
