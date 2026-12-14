-- 130_anh6_loop.sql · T-027 · Vòng học lớp – web (D-024, D-025)
-- Chỉ thêm. Không alter/drop bảng hay hàm của Toán hoặc của Anh P0.5.
-- Bài giấy được ghi vào chính bảng `events` (kind = 'answer', payload.source = 'paper').
-- Chỗ nào khác schema thật (tên helper token, ràng buộc unique của events, cột của star_ledger)
-- thì theo schema thật và ghi vào PLAN.md › Ghi chú triển khai.

-- ============================================================ 1. Danh mục
create table if not exists kps (
  app   text not null,
  code  text not null,
  name  text not null,
  kind  text not null check (kind in ('rule','structure','reasoning','phon','vocab')),
  scope text not null check (scope in ('hk1','hk1_plus','clc')),
  sort  int  not null default 0,
  primary key (app, code)
);

create table if not exists error_codes (
  code text primary key,
  name text not null,
  a2   text not null check (a2 in ('K','C','A','P','B','T'))   -- nhóm mã lỗi A2 của system-design
);

-- ============================================================ 2. Buổi học và câu trên giấy
create table if not exists class_sessions (
  id        text primary key,                 -- 'anh6-2026-12-13'
  app       text not null,
  held_on   date not null,
  starts_at timestamptz not null,             -- dùng để xếp thứ tự các phần trong buổi
  title     text,
  plan_url  text,
  note      text,
  created_at timestamptz not null default now()
);

create table if not exists paper_items (
  id             text primary key,            -- in ở lề phiếu, vd 'p2612-01-P3c05'
  app            text not null default 'anh6-hk1',
  session_id     text not null references class_sessions(id),
  student_code   text references students(code),   -- null = phiếu chung
  sheet          text not null,               -- P1 … P5, HW (bài viết ở nhà)
  section        text,
  no             text not null,
  minute_offset  int  not null default 0,     -- phút tính từ starts_at
  mode           text not null check (mode in ('paper_check','paper_practice','paper_exit','paper_free','paper_home')),
  theory_visible boolean not null,            -- có lý thuyết ngay trên trang không
  kp             text not null,
  type           text not null,
  prompt         text,
  answer_key     text,
  created_at     timestamptz not null default now(),
  foreign key (app, kp) references kps(app, code)
);
create index if not exists paper_items_session on paper_items(session_id);

-- Kết quả Claude đọc từ ảnh. Chưa ảnh hưởng số liệu nào cho tới khi chị xác nhận.
create table if not exists paper_staging (
  id            uuid primary key default gen_random_uuid(),
  item_id       text not null references paper_items(id) on delete cascade,
  student_code  text not null references students(code),
  response      text,
  verdict       text not null check (verdict in ('R','P','W','B','X')),  -- đúng · một phần · sai · bỏ trống · lạc đề
  error_codes   text[] not null default '{}',
  teacher_mark  text,                         -- dấu chị chấm trên giấy, chép nguyên
  self_fix      boolean not null default false,
  conf          text not null default 'H' check (conf in ('H','M','L')),  -- độ chắc khi đọc chữ
  mark_conflict boolean not null default false,  -- dấu chị chấm khác đáp án
  note          text,
  photo         text,                         -- chỉ tên file; ảnh có tên thật nên không lưu
  status        text not null default 'draft' check (status in ('draft','confirmed','rejected')),
  edited_by     text check (edited_by in ('claude','teacher')),
  edited_at     timestamptz,
  confirmed_at  timestamptz,
  event_cid     text,               -- events.cid là text trong schema thật
  unique (item_id, student_code)
);

-- ============================================================ 3. Ghi chú, quyết định dạy, bài giao
create table if not exists observations (
  id           uuid primary key default gen_random_uuid(),
  app          text not null default 'anh6-hk1',
  student_code text not null references students(code),
  session_id   text references class_sessions(id),
  kind         text not null check (kind in ('attitude','motivation','interest','strategy','other')),
  text         text not null check (char_length(text) <= 500),
  created_by   text not null check (created_by in ('claude','teacher')),
  created_at   timestamptz not null default now()
);

create table if not exists plan_items (
  id           uuid primary key,              -- Claude sinh uuid cố định → nhập lại không trùng
  app          text not null default 'anh6-hk1',
  student_code text not null references students(code),
  kp           text,                          -- null với action 'attitude'
  action       text not null check (action in ('reteach','web_practice','paper_write','maintain','attitude')),
  detail       text not null,
  reason       text not null,
  evidence     text[] not null default '{}',  -- id câu giấy hoặc cid event
  status       text not null default 'proposed' check (status in ('proposed','active','done','dropped')),
  start_on     date not null,
  check_on     date,
  outcome      text check (outcome in ('improved','same','worse','unknown')),
  outcome_note text,
  created_by   text not null check (created_by in ('claude','teacher')),
  decided_at   timestamptz,
  created_at   timestamptz not null default now(),
  check ((kp is null) = (action = 'attitude')),
  foreign key (app, kp) references kps(app, code)
);

create table if not exists assignments (
  id           uuid primary key,
  app          text not null default 'anh6-hk1',
  student_code text not null references students(code),
  plan_item_id uuid references plan_items(id),
  channel      text not null check (channel in ('web','paper')),
  kps          text[] not null default '{}',
  spec         jsonb not null,                -- web: minutes, max_items, input, new_only, finish_prompt · paper: sentences, prompt, send
  start_on     date not null,
  end_on       date not null,
  status       text not null default 'draft' check (status in ('draft','active','done','cancelled')),
  created_at   timestamptz not null default now(),
  check (end_on >= start_on)
);

-- ============================================================ 4. Quyền
alter table kps            enable row level security;
alter table error_codes    enable row level security;
alter table class_sessions enable row level security;
alter table paper_items    enable row level security;
alter table paper_staging  enable row level security;
alter table observations   enable row level security;
alter table plan_items     enable row level security;
alter table assignments    enable row level security;
do $$ declare t text; begin
  foreach t in array array['kps','error_codes','class_sessions','paper_items','paper_staging','observations','plan_items','assignments'] loop
    execute format('drop policy if exists teacher_read on %I', t);
    execute format('create policy teacher_read on %I for select to authenticated using (is_teacher())', t);
  end loop;
end $$;

-- ============================================================ 5. View
-- Mọi câu trả lời, web và giấy, một dòng một câu; áp dụng bản sửa mới nhất (answer_amend).
create or replace view v_anh_answers_all with (security_invoker = true) as
with base as (
  select e.student_code, e.cid, e.ts, e.payload p
  from events e join students s on s.code = e.student_code
  where e.kind = 'answer' and s.class = 'anh6-hk1' and s.code <> 'A6-99'
), amend as (
  select distinct on ((e.payload->>'ref_cid')) e.payload->>'ref_cid' ref_cid, e.payload p
  from events e where e.kind = 'answer_amend'
  order by (e.payload->>'ref_cid'), e.ts desc
), j as (
  select b.student_code, b.cid, b.ts,
         coalesce(b.p->>'source', 'web')                       as source,
         b.p->>'mode'                                          as mode,
         b.p->>'id'                                            as item_id,
         b.p->>'kp'                                            as kp,
         b.p->>'skill'                                         as skill,
         coalesce((b.p->>'theory_visible')::boolean, false)    as theory_visible,
         coalesce(a.p->>'verdict', b.p->>'verdict')            as verdict_paper,
         b.p->>'out'                                           as out_web,
         coalesce((b.p->>'first')::boolean, false)             as first_web,
         coalesce(a.p->'error_codes', b.p->'error_codes')      as error_codes,
         b.p->>'cause'                                         as cause,
         (a.ref_cid is not null)                               as amended
  from base b left join amend a on a.ref_cid = b.cid::text
)
select j.*,
  case when source = 'paper' then verdict_paper
       when first_web then 'R' else 'W' end                    as verdict,
  row_number() over (partition by student_code, item_id order by ts) > 1 as seen_before
from j;

-- Mức thạo 0–4 cho từng em × từng mục (D-024).
--   "Không hỗ trợ" = câu giấy làm khi không có lý thuyết trên trang.
--   Lần thất bại không hỗ trợ gần nhất (W, P, B) xoá mọi thành công trước nó.
--   1 nghi thạo : đúng ngay trên web ở câu chưa gặp, hoặc đúng trên giấy khi có lý thuyết (sau lần thất bại gần nhất)
--   2 thạo lần đầu : ≥ 1 câu giấy không hỗ trợ đúng
--   3 thạo : các câu đúng không hỗ trợ trải ≥ 7 ngày
--   4 dùng được : đạt 3 và có ít nhất 1 câu tự đặt (paper_free / paper_home) không hỗ trợ đúng
create or replace view v_anh_kp_level with (security_invoker = true) as
with a as (
  select * from v_anh_answers_all where kp is not null and verdict <> 'X'
), u as (
  select * from a where source = 'paper' and not theory_visible
), lf as (
  select student_code, kp, max(ts) last_fail from u where verdict in ('W','P','B') group by 1, 2
), s as (
  select u.student_code, u.kp, count(distinct u.item_id) n_succ,
         max(u.ts)::date - min(u.ts)::date span_days,
         bool_or(u.mode in ('paper_free','paper_home')) any_free
  from u left join lf using (student_code, kp)
  where u.verdict = 'R' and (lf.last_fail is null or u.ts > lf.last_fail)
  group by 1, 2
), c as (
  select a.student_code, a.kp, count(*) n_cand
  from a left join lf using (student_code, kp)
  where (lf.last_fail is null or a.ts > lf.last_fail)
    and ((a.source = 'web' and a.verdict = 'R' and not a.seen_before)
      or (a.source = 'paper' and a.theory_visible and a.verdict = 'R'))
  group by 1, 2
), tot as (
  select student_code, kp,
         count(*) filter (where source = 'web')                              n_web,
         count(*) filter (where source = 'web' and verdict = 'R')            n_web_r,
         count(*) filter (where source = 'paper')                            n_paper,
         count(*) filter (where source = 'paper' and verdict = 'R')          n_paper_r,
         max(ts) last_ts
  from a group by 1, 2
)
select t.student_code, t.kp,
  case when s.n_succ >= 1 and s.span_days >= 7 and s.any_free then 4
       when s.n_succ >= 1 and s.span_days >= 7 then 3
       when s.n_succ >= 1 then 2
       when c.n_cand >= 1 then 1
       else 0 end                                as level,
  (lf.last_fail is not null)                     as paper_failed_once,
  lf.last_fail, coalesce(s.n_succ, 0)            as n_succ_unsupported,
  t.n_web, t.n_web_r, t.n_paper, t.n_paper_r, t.last_ts
from tot t
left join s  using (student_code, kp)
left join c  using (student_code, kp)
left join lf using (student_code, kp);

-- Bảng kế hoạch cho chi.html: mỗi việc kèm mức hiện tại và số câu đã làm từ ngày bắt đầu.
create or replace view v_anh_plan_board with (security_invoker = true) as
select p.*, k.name kp_name, k.kind kp_kind, k.scope kp_scope, l.level,
  (select count(*) from v_anh_answers_all x
    where x.student_code = p.student_code and x.kp = p.kp and x.ts::date >= p.start_on)          as n_since,
  (select count(*) from v_anh_answers_all x
    where x.student_code = p.student_code and x.kp = p.kp and x.ts::date >= p.start_on and x.verdict = 'R') as n_since_r
from plan_items p
left join kps k on k.app = p.app and k.code = p.kp
left join v_anh_kp_level l on l.student_code = p.student_code and l.kp = p.kp;

-- Mỗi em mỗi ngày: đã xong nhiệm vụ web chưa, đã nộp bài viết giấy chưa.
create or replace view v_anh_mission_days with (security_invoker = true) as
select e.student_code, coalesce((e.payload->>'day')::date, (e.ts at time zone 'Asia/Ho_Chi_Minh')::date) ngay,
  bool_or(e.kind = 'mission_finish')                                        as web_done,
  max((e.payload->>'active_ms')::bigint) filter (where e.kind = 'mission_finish') as web_active_ms,
  bool_or(e.kind = 'paper_home_received')                                   as paper_done
from events e join students s on s.code = e.student_code and s.class = 'anh6-hk1'
where e.kind in ('mission_start','mission_finish','paper_home_received')
group by 1, 2;

-- ============================================================ 6. Hàm giáo viên
create or replace function anh__require_teacher() returns void language plpgsql as $$
begin if not is_teacher() then raise exception 'not_teacher' using errcode = '42501'; end if; end $$;

-- Nhập file Claude sinh (paper_*.json): buổi, câu, kết quả đọc ảnh (draft).
create or replace function anh_import_paper(p jsonb) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare s jsonb := p->'session'; n_items int; n_rows int; n_review int;
begin
  perform anh__require_teacher();
  insert into class_sessions (id, app, held_on, starts_at, title, plan_url, note)
  values (s->>'id', s->>'app', (s->>'held_on')::date, (s->>'starts_at')::timestamptz, s->>'title', s->>'plan_url', s->>'note')
  on conflict (id) do update set title = excluded.title, plan_url = excluded.plan_url, note = excluded.note;

  insert into paper_items (id, app, session_id, student_code, sheet, section, no, minute_offset, mode, theory_visible, kp, type, prompt, answer_key)
  select i->>'id', coalesce(i->>'app', s->>'app'), i->>'session_id', i->>'student_code', i->>'sheet', i->>'section', i->>'no',
         coalesce((i->>'minute_offset')::int, 0), i->>'mode', (i->>'theory_visible')::boolean, i->>'kp', i->>'type', i->>'prompt', i->>'answer_key'
  from jsonb_array_elements(p->'items') i
  on conflict (id) do update set kp = excluded.kp, mode = excluded.mode, theory_visible = excluded.theory_visible,
     answer_key = excluded.answer_key, prompt = excluded.prompt, minute_offset = excluded.minute_offset;
  get diagnostics n_items = row_count;

  insert into paper_staging (item_id, student_code, response, verdict, error_codes, teacher_mark, self_fix, conf, mark_conflict, note, photo, edited_by, edited_at)
  select r->>'item_id', r->>'student_code', r->>'response', r->>'verdict',
         coalesce(array(select jsonb_array_elements_text(r->'error_codes')), '{}'),
         r->>'teacher_mark', coalesce((r->>'self_fix')::boolean, false), coalesce(r->>'conf', 'H'),
         coalesce((r->>'mark_conflict')::boolean, false), r->>'note', r->>'photo', 'claude', now()
  from jsonb_array_elements(p->'answers') r
  on conflict (item_id, student_code) do update set
     response = excluded.response, verdict = excluded.verdict, error_codes = excluded.error_codes,
     teacher_mark = excluded.teacher_mark, self_fix = excluded.self_fix, conf = excluded.conf,
     mark_conflict = excluded.mark_conflict, note = excluded.note, photo = excluded.photo,
     edited_by = 'claude', edited_at = now()
  where paper_staging.status = 'draft' and coalesce(paper_staging.edited_by, 'claude') = 'claude';  -- không đè chỗ chị đã sửa
  get diagnostics n_rows = row_count;

  select count(*) into n_review from paper_staging ps join paper_items pi on pi.id = ps.item_id
  where pi.session_id = s->>'id' and ps.status = 'draft' and (ps.conf <> 'H' or ps.mark_conflict);
  return jsonb_build_object('session', s->>'id', 'items', n_items, 'answers', n_rows, 'need_review', n_review);
end $$;

-- Chị sửa một dòng trước khi xác nhận.
create or replace function anh_review_paper(p_id uuid, p_patch jsonb) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform anh__require_teacher();
  update paper_staging set
    verdict     = coalesce(p_patch->>'verdict', verdict),
    error_codes = coalesce(array(select jsonb_array_elements_text(p_patch->'error_codes')), error_codes),
    note        = coalesce(p_patch->>'note', note),
    status      = case when p_patch->>'status' = 'rejected' then 'rejected' else status end,
    mark_conflict = false, conf = 'H', edited_by = 'teacher', edited_at = now()
  where id = p_id and status = 'draft';
  if not found then raise exception 'not_draft'; end if;
end $$;

-- Xác nhận cả buổi: ghi event 'answer' cho mọi dòng draft, rồi cộng sao giấy (D-025).
create or replace function anh_confirm_paper(p_session text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_sid text := md5('session:' || p_session)::uuid::text; n_ev int; n_star int := 0; r record;
        exit_amt int; lvl_amt int;
begin
  perform anh__require_teacher();
  with rows as (
    select ps.*, pi.session_id, pi.mode, pi.theory_visible, pi.kp, pi.type, pi.sheet, pi.answer_key, pi.prompt,
           cs.starts_at + make_interval(mins => pi.minute_offset) ts,
           md5('paper:' || ps.item_id || ':' || ps.student_code)::uuid::text cid
    from paper_staging ps join paper_items pi on pi.id = ps.item_id join class_sessions cs on cs.id = pi.session_id
    where pi.session_id = p_session and ps.status = 'draft'
  ), ins as (
    insert into events (student_code, cid, sid, ts, kind, payload)
    select student_code, cid, v_sid, ts, 'answer', jsonb_build_object(
      'k','answer','app','anh6-hk1','source','paper','session_id',session_id,'sheet',sheet,
      'mode',mode,'theory_visible',theory_visible,'id',item_id,'kp',kp,'type',type,
      'q',prompt,'key',answer_key,'resps',jsonb_build_array(response),'verdict',verdict,
      'out',case verdict when 'R' then 'R' else 'W' end,'first',verdict = 'R','correct',verdict = 'R',
      'error_codes',to_jsonb(error_codes),'teacher_mark',teacher_mark,'self_fix',self_fix,
      'conf',conf,'reviewed_by',coalesce(edited_by,'claude'),'photo',photo)
    from rows
    on conflict (student_code, cid) do nothing
    returning cid
  ), upd as (
    update paper_staging ps set status = 'confirmed', confirmed_at = now(), event_cid = rows.cid
    from rows where rows.id = ps.id returning 1
  )
  select count(*) into n_ev from upd;

  select amount into exit_amt from reward_rules where app = 'anh6-hk1' and kind = 'paper_exit';
  select amount into lvl_amt  from reward_rules where app = 'anh6-hk1' and kind = 'paper_level2';

  -- Phiếu cuối buổi đạt (≥ 2/3 câu đúng) → sao, một lần mỗi buổi.
  if exit_amt is not null then
    for r in
      select ps.student_code, count(*) n, count(*) filter (where ps.verdict = 'R') n_r
      from paper_staging ps join paper_items pi on pi.id = ps.item_id
      where pi.session_id = p_session and pi.mode = 'paper_exit' and ps.status = 'confirmed'
      group by 1 having 3 * count(*) filter (where ps.verdict = 'R') >= 2 * count(*)
    loop
      insert into star_ledger (student_code, app, delta, requested, kind, reason, reason_key, created_by)
      values (r.student_code, 'anh6-hk1', exit_amt, exit_amt, 'paper_exit', 'Đạt phiếu cuối buổi ' || p_session, 'paper:' || p_session, 'teacher')
      on conflict do nothing;
      if found then n_star := n_star + exit_amt; end if;
    end loop;
  end if;

  -- Lần đầu lên mức "thạo lần đầu" ở một mục → sao, một lần mỗi mục.
  if lvl_amt is not null then
    for r in
      select l.student_code, l.kp from v_anh_kp_level l
      where l.level >= 2 and l.student_code in (select distinct ps.student_code from paper_staging ps
                                                join paper_items pi on pi.id = ps.item_id where pi.session_id = p_session)
    loop
      insert into star_ledger (student_code, app, delta, requested, kind, reason, reason_key, created_by)
      values (r.student_code, 'anh6-hk1', lvl_amt, lvl_amt, 'paper_level2', 'Làm đúng trên giấy không cần lý thuyết: ' || r.kp, 'lvl2:' || r.kp, 'teacher')
      on conflict do nothing;
      if found then n_star := n_star + lvl_amt; end if;
    end loop;
  end if;
  return jsonb_build_object('session', p_session, 'events', n_ev, 'stars', n_star);
end $$;

-- Sửa sau khi đã xác nhận: không sửa event cũ, ghi thêm event 'answer_amend'.
create or replace function anh_amend_paper(p_id uuid, p_patch jsonb) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare r paper_staging;
begin
  perform anh__require_teacher();
  select * into r from paper_staging where id = p_id and status = 'confirmed';
  if not found then raise exception 'not_confirmed'; end if;
  insert into events (student_code, cid, sid, ts, kind, payload)
  values (r.student_code, gen_random_uuid()::text, null, now(), 'answer_amend', jsonb_build_object(
    'k','answer_amend','app','anh6-hk1','ref_cid',r.event_cid,
    'verdict', coalesce(p_patch->>'verdict', r.verdict),
    'error_codes', coalesce(p_patch->'error_codes', to_jsonb(r.error_codes)),
    'note', p_patch->>'note', 'by','teacher'));
  update paper_staging set verdict = coalesce(p_patch->>'verdict', verdict),
    error_codes = coalesce(array(select jsonb_array_elements_text(p_patch->'error_codes')), error_codes),
    edited_by = 'teacher', edited_at = now() where id = p_id;
end $$;

-- Nhập kế hoạch Claude đề xuất (plan_*.json): việc dạy (proposed), bài giao (draft), ghi chú.
create or replace function anh_import_plan(p jsonb) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare n_p int; n_a int; n_o int;
begin
  perform anh__require_teacher();
  insert into plan_items (id, app, student_code, kp, action, detail, reason, evidence, start_on, check_on, created_by)
  select (x->>'id')::uuid, x->>'app', x->>'student_code', x->>'kp', x->>'action', x->>'detail', x->>'reason',
         coalesce(array(select jsonb_array_elements_text(x->'evidence')), '{}'),
         (x->>'start_on')::date, (x->>'check_on')::date, coalesce(x->>'created_by','claude')
  from jsonb_array_elements(coalesce(p->'plan_items','[]')) x
  on conflict (id) do update set detail = excluded.detail, reason = excluded.reason, evidence = excluded.evidence,
     start_on = excluded.start_on, check_on = excluded.check_on
  where plan_items.status = 'proposed';
  get diagnostics n_p = row_count;

  insert into assignments (id, app, student_code, plan_item_id, channel, kps, spec, start_on, end_on)
  select (x->>'id')::uuid, x->>'app', x->>'student_code', (x->>'plan_item_id')::uuid, x->>'channel',
         coalesce(array(select jsonb_array_elements_text(x->'kps')), '{}'), x->'spec',
         (x->>'start_on')::date, (x->>'end_on')::date
  from jsonb_array_elements(coalesce(p->'assignments','[]')) x
  on conflict (id) do update set kps = excluded.kps, spec = excluded.spec, start_on = excluded.start_on, end_on = excluded.end_on
  where assignments.status = 'draft';
  get diagnostics n_a = row_count;

  insert into observations (id, app, student_code, session_id, kind, text, created_by)
  select (x->>'id')::uuid, x->>'app', x->>'student_code', x->>'session_id', x->>'kind', x->>'text', coalesce(x->>'created_by','claude')
  from jsonb_array_elements(coalesce(p->'observations','[]')) x
  on conflict (id) do nothing;
  get diagnostics n_o = row_count;
  return jsonb_build_object('plan_items', n_p, 'assignments', n_a, 'observations', n_o);
end $$;

-- Chị duyệt: plan → active/dropped. Bài giao: draft → active/cancelled.
create or replace function anh_decide_plan(p_id uuid, p_status text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform anh__require_teacher();
  if p_status not in ('active','dropped') then raise exception 'bad_status'; end if;
  update plan_items set status = p_status, decided_at = now() where id = p_id and status = 'proposed';
  if not found then raise exception 'not_proposed'; end if;
  update assignments set status = case p_status when 'active' then 'active' else 'cancelled' end
  where plan_item_id = p_id and status = 'draft';
end $$;

create or replace function anh_decide_assignment(p_id uuid, p_status text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform anh__require_teacher();
  if p_status not in ('active','cancelled','done') then raise exception 'bad_status'; end if;
  update assignments set status = p_status where id = p_id;
end $$;

create or replace function anh_close_plan(p_id uuid, p_outcome text, p_note text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform anh__require_teacher();
  update plan_items set status = 'done', outcome = p_outcome, outcome_note = p_note where id = p_id;
end $$;

create or replace function anh_add_observation(p_code text, p_kind text, p_text text, p_session text default null) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare v uuid;
begin
  perform anh__require_teacher();
  insert into observations (student_code, session_id, kind, text, created_by)
  values (p_code, p_session, p_kind, p_text, 'teacher') returning id into v;
  return v;
end $$;

-- Chị bấm "Đã nhận bài viết hôm nay" → event + sao (một lần mỗi ngày).
create or replace function anh_grant_home(p_code text, p_day date) returns int
language plpgsql security definer set search_path = public, pg_temp as $$
declare amt int;
begin
  perform anh__require_teacher();
  insert into events (student_code, cid, sid, ts, kind, payload)
  values (p_code, md5('home:' || p_code || ':' || p_day)::uuid::text, null, now(), 'paper_home_received',
          jsonb_build_object('k','paper_home_received','app','anh6-hk1','day',p_day))
  on conflict (student_code, cid) do nothing;
  select amount into amt from reward_rules where app = 'anh6-hk1' and kind = 'paper_home';
  if amt is null then return 0; end if;
  insert into star_ledger (student_code, app, delta, requested, kind, reason, reason_key, created_by)
  values (p_code, 'anh6-hk1', amt, amt, 'paper_home', 'Nộp bài viết ngày ' || to_char(p_day, 'DD/MM'), 'home:' || p_day, 'teacher')
  on conflict do nothing;
  return case when found then amt else 0 end;
end $$;

-- ============================================================ 7. Hàm học sinh (token)
-- Nhiệm vụ hôm nay của em + danh sách câu em đã gặp (để web chỉ ra câu mới).
create or replace function anh_missions(p_token text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_code text := anh_student_by_token(p_token);
        v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
begin
  if v_code is null then raise exception 'invalid_token'; end if;
  return jsonb_build_object(
    'today', v_today,
    'missions', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'channel', a.channel, 'kps', a.kps, 'spec', a.spec,
                                   'done_today', exists (select 1 from events e where e.student_code = v_code and e.kind = 'mission_finish'
                                                         and e.payload->>'assignment_id' = a.id::text
                                                         and (e.ts at time zone 'Asia/Ho_Chi_Minh')::date = v_today)))
                          from assignments a
                          where a.student_code = v_code and a.status = 'active' and v_today between a.start_on and a.end_on), '[]'),
    'seen_items', coalesce((select jsonb_agg(distinct e.payload->>'id') from events e
                            where e.student_code = v_code and e.kind = 'answer' and e.payload ? 'id'), '[]'));
end $$;

-- ============================================================ 8. Grant
-- Supabase mặc định cấp quyền cho anon/authenticated trên mọi bảng và hàm mới → thu hồi tường minh.
revoke all on kps, error_codes, class_sessions, paper_items, paper_staging, observations, plan_items, assignments,
  v_anh_answers_all, v_anh_kp_level, v_anh_plan_board, v_anh_mission_days from anon, authenticated;
grant select on kps, error_codes, class_sessions, paper_items, paper_staging, observations, plan_items, assignments to authenticated;
revoke all on function anh__require_teacher() from public, anon, authenticated;
revoke all on function anh_import_paper(jsonb), anh_review_paper(uuid, jsonb), anh_confirm_paper(text),
  anh_amend_paper(uuid, jsonb), anh_import_plan(jsonb), anh_decide_plan(uuid, text), anh_decide_assignment(uuid, text),
  anh_close_plan(uuid, text, text), anh_add_observation(text, text, text, text), anh_grant_home(text, date),
  anh_missions(text) from public, anon, authenticated;
grant execute on function anh_import_paper(jsonb), anh_review_paper(uuid, jsonb), anh_confirm_paper(text),
  anh_amend_paper(uuid, jsonb), anh_import_plan(jsonb), anh_decide_plan(uuid, text), anh_decide_assignment(uuid, text),
  anh_close_plan(uuid, text, text), anh_add_observation(text, text, text, text), anh_grant_home(text, date) to authenticated;
grant execute on function anh_missions(text) to anon, authenticated;
grant select on v_anh_answers_all, v_anh_kp_level, v_anh_plan_board, v_anh_mission_days to authenticated;

-- ============================================================ 9. Luật sao mới (D-025, ĐỀ XUẤT; chị đổi số ở đây, không cần sửa code)
insert into reward_rules (app, kind, amount, daily_capped, evidence_kind) values
  ('anh6-hk1', 'mission',      3, false, 'mission_finish'),   -- xong nhiệm vụ web trong ngày; reason_key 'mission:<ngày>'
  ('anh6-hk1', 'paper_home',   2, false, null),               -- chị bấm đã nhận bài viết
  ('anh6-hk1', 'paper_exit',   3, false, null),               -- đạt phiếu cuối buổi
  ('anh6-hk1', 'paper_level2', 2, false, null)                -- lần đầu đúng trên giấy không cần lý thuyết
on conflict (app, kind) do update set amount = excluded.amount, daily_capped = excluded.daily_capped, evidence_kind = excluded.evidence_kind;
-- Hạ sao luyện tự do trên web để sao đi theo việc được giao (chống lạm phát sao).
update reward_rules set amount = 1 where app = 'anh6-hk1' and kind in ('kp_mastered', 'exam_set');
update reward_rules set amount = 0 where app = 'anh6-hk1' and kind = 'exam_set_bonus';
