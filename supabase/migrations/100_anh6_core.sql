-- Anh 6 · P0.5 · bảng lõi + đồng bộ (project Supabase riêng của Anh, D-021b)
-- Thiết kế chép từ schema v2 của Toán (students/events/snapshots/teachers, token trong link,
-- chống trùng sự kiện bằng cid) để hai web cùng kiểu, dễ gộp ở P1.
-- Học sinh không đọc/ghi thẳng bảng; chỉ gọi hàm anh_* kèm token.

-- ===== bảng =====
create table students(
  code text primary key check (code ~ '^[A-Za-z0-9_-]{2,20}$'),  -- mã em, ví dụ A6-01 (không tên thật)
  token text unique not null,             -- mã bí mật trong link riêng của em (như Toán bản 2; băm ở P1)
  class text not null default 'anh6-hk1',
  active boolean not null default true,
  clc boolean not null default false,     -- em lớp CLC (link có &clc=1)
  created_at timestamptz not null default now()
);

create table events(
  id bigserial primary key,
  student_code text not null references students(code),
  cid text not null,                      -- mã sự kiện do máy em tạo: gửi lại nhiều lần cũng chỉ lưu 1 lần
  sid text,                               -- phiên mở web
  ts timestamptz not null,                -- lúc xảy ra trên máy em
  kind text not null,
  payload jsonb not null,
  received_at timestamptz not null default now(),
  unique (student_code, cid)
);
create index events_student_ts on events(student_code, ts);
create index events_kind on events(kind, student_code);
create index events_received on events(received_at desc);

create table snapshots(
  student_code text primary key references students(code),
  state jsonb not null,
  updated_at timestamptz not null default now()
);

create table teachers(
  email text primary key,
  name text
);

create table app_settings(
  app text not null default 'anh6-hk1',
  key text not null,
  value jsonb not null,
  primary key (app, key)
);

-- đếm số lần gọi hàm anh_* mỗi phút mỗi em
create table rate_buckets(
  student_code text not null references students(code),
  minute timestamptz not null,
  n int not null default 0,
  primary key (student_code, minute)
);

alter table students enable row level security;
alter table events enable row level security;
alter table snapshots enable row level security;
alter table teachers enable row level security;
alter table app_settings enable row level security;
alter table rate_buckets enable row level security;

-- ===== hàm nội bộ (không cấp cho anon) =====
create function anh_is_teacher() returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists(select 1 from teachers where lower(email) = lower(coalesce(auth.jwt()->>'email','')));
$$;

create function anh__setting(p_key text) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select value from app_settings where app = 'anh6-hk1' and key = p_key;
$$;

-- tìm em theo token; sai/khoá/không phải lớp Anh → invalid_token (không nói lý do)
create function anh__student(p_token text) returns text
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare c text;
begin
  select code into c from students
   where token = p_token and active and class = 'anh6-hk1';
  if c is null then raise exception 'invalid_token' using errcode = 'P0001'; end if;
  return c;
end $$;

-- giới hạn số lần gọi mỗi phút mỗi em (app_settings rate_per_min, mặc định 60)
create function anh__rate(p_code text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare lim int := coalesce((anh__setting('rate_per_min'))::int, 60); k int;
begin
  insert into rate_buckets(student_code, minute, n) values (p_code, date_trunc('minute', now()), 1)
  on conflict (student_code, minute) do update set n = rate_buckets.n + 1
  returning n into k;
  if k > lim then raise exception 'rate_limited' using errcode = 'P0001'; end if;
  delete from rate_buckets where student_code = p_code and minute < now() - interval '10 minutes';
end $$;

-- ===== đồng bộ (cùng định dạng log_events / save_state / load_state của Toán bản 2) =====
-- Mỗi phần tử: {cid, sid, t (epoch ms), k (kind), ...payload}. payload = cả phần tử.
create function anh_log_events(p_token text, p_events jsonb) returns int
language plpgsql security definer set search_path = public, pg_temp as $$
declare c text; n int;
begin
  c := anh__student(p_token);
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

create function anh_save_state(p_token text, p_state jsonb) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare c text;
begin
  c := anh__student(p_token);
  if jsonb_typeof(p_state) <> 'object' or octet_length(p_state::text) > 2000000 then
    raise exception 'bad_state' using errcode = 'P0001';
  end if;
  insert into snapshots(student_code, state, updated_at) values (c, p_state, now())
  on conflict (student_code) do update set state = excluded.state, updated_at = now();
end $$;

create function anh_load_state(p_token text) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare c text; s jsonb;
begin
  c := anh__student(p_token);
  select state into s from snapshots where student_code = c;
  return s;
end $$;

-- ===== chị: tạo em, tạo lại link =====
create function anh_create_student(p_code text, p_clc boolean default false) returns text
language plpgsql security definer set search_path = public, pg_temp as $$
declare t text;
begin
  if not anh_is_teacher() then raise exception 'not_teacher' using errcode = 'P0001'; end if;
  if p_code !~ '^[A-Za-z0-9_-]{2,20}$' then raise exception 'bad_code' using errcode = 'P0001'; end if;
  t := replace(gen_random_uuid()::text, '-', '');
  insert into students(code, token, clc) values (p_code, t, coalesce(p_clc, false))
  on conflict (code) do update set active = true returning token into t;
  return t;
end $$;

-- link bị lộ: đổi token, link cũ hết dùng được
create function anh_rotate_token(p_code text) returns text
language plpgsql security definer set search_path = public, pg_temp as $$
declare t text := replace(gen_random_uuid()::text, '-', '');
begin
  if not anh_is_teacher() then raise exception 'not_teacher' using errcode = 'P0001'; end if;
  update students set token = t where code = p_code;
  if not found then raise exception 'not_found' using errcode = 'P0001'; end if;
  return t;
end $$;

create function anh_set_active(p_code text, p_active boolean) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not anh_is_teacher() then raise exception 'not_teacher' using errcode = 'P0001'; end if;
  update students set active = p_active where code = p_code;
  if not found then raise exception 'not_found' using errcode = 'P0001'; end if;
end $$;

create function anh_set_flags(p_code text, p_clc boolean) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not anh_is_teacher() then raise exception 'not_teacher' using errcode = 'P0001'; end if;
  update students set clc = p_clc where code = p_code;
  if not found then raise exception 'not_found' using errcode = 'P0001'; end if;
end $$;
