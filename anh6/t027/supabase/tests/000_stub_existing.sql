-- CHỈ DÙNG ĐỂ TEST CỤC BỘ. Mô phỏng tối thiểu phần schema đang chạy (Toán v2 + Anh P0.5)
-- theo đúng cột của file xuất 13/12. KHÔNG chạy file này trên project thật.
create extension if not exists pgcrypto;
do $$ begin create role anon nologin; exception when duplicate_object then null; end $$;
do $$ begin create role authenticated nologin; exception when duplicate_object then null; end $$;
-- Giống mặc định của Supabase: anon/authenticated có quyền trên mọi bảng, hàm mới trong public (RLS mới là lớp chặn)
grant usage on schema public to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant all on sequences to anon, authenticated;
alter default privileges in schema public grant execute on functions to anon, authenticated;

create table students (code text primary key, token text unique, class text not null, active boolean not null default true);
create table events (
  id bigserial primary key, student_code text not null references students(code),
  cid text not null, sid text, ts timestamptz not null, kind text not null, payload jsonb not null,
  received_at timestamptz not null default now(), unique (student_code, cid));
create or replace function is_teacher() returns boolean language sql stable as
$$ select coalesce(nullif(current_setting('test.is_teacher', true), ''), 'false')::boolean $$;

create table app_settings (app text, key text, value jsonb, primary key (app, key));
create table reward_rules (app text, kind text, amount int not null, daily_capped boolean not null,
  evidence_kind text, primary key (app, kind));
create table star_ledger (
  id uuid primary key default gen_random_uuid(), student_code text not null references students(code),
  app text not null, delta int not null, requested int, kind text not null, reason text not null,
  reason_key text not null, evidence_cid text,
  created_by text not null check (created_by in ('student','teacher','system')),
  created_at timestamptz not null default now(), unique (student_code, app, reason_key));

-- hàm kiểm tra token: bản thật đã có trong các hàm anh_*; Claude Code thay bằng helper thật
create or replace function anh_student_by_token(p_token text) returns text language sql stable security definer as
$$ select code from students where token = p_token and active and class = 'anh6-hk1' $$;

insert into students values ('A6-01','t1','anh6-hk1',true),('A6-02','t2','anh6-hk1',true),
  ('A6-03','t3','anh6-hk1',true),('A6-04','t4','anh6-hk1',true),('A6-99','t99','anh6-hk1',true);
insert into reward_rules values ('anh6-hk1','diag',5,false,'diag_finish'),('anh6-hk1','kp_mastered',2,true,'kp_mastered'),
  ('anh6-hk1','exam_set',2,true,'set_finish'),('anh6-hk1','exam_set_bonus',1,true,'set_finish'),('anh6-hk1','review',1,true,'review_done');
