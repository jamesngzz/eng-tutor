-- 183 · T-027 khi đưa lên thật (14/12):
--  1. Trang "Theo dõi lớp" (170) chỉ tính câu WEB: câu giấy (events.kind='answer', payload.source='paper') đã làm lệch
--     số câu, % đúng ngay, mode lạ; "lần cuối vào web" không tính event chị ghi (đã nhận bài viết, sửa bài giấy).
--  2. Nhập file kế hoạch không còn phụ thuộc thứ tự: ghi chú trỏ tới buổi chưa nhập thì session_id để trống
--     (nội dung ghi chú giữ nguyên) thay vì lỗi khoá ngoại.
--  3. Sửa bài giấy sau khi xác nhận (anh_amend_paper) cũng cộng sao mức 2/3 nếu mục vừa lên mức (như lúc xác nhận).

create or replace view v_anh_chi_answers with (security_invoker = true) as
select e.id, e.student_code, s.code = 'A6-99' as test, e.ts, e.received_at,
  date(e.ts at time zone 'Asia/Ho_Chi_Minh') as ngay, e.sid,
  e.payload->>'mode' as mode, e.payload->>'id' as item_id, e.payload->>'skill' as skill, e.payload->>'kp' as kp,
  e.payload->>'set_cid' as set_cid, e.payload->>'q' as q, e.payload->>'key' as answer_key,
  e.payload->'resps' as resps, e.payload->>'out' as out,
  coalesce((e.payload->>'first')::boolean, false) as first, coalesce((e.payload->>'correct')::boolean, false) as correct,
  e.payload->>'cause' as cause, coalesce((e.payload->>'typo')::boolean, false) as typo,
  coalesce((e.payload->>'unsure')::boolean, false) as unsure,
  coalesce((e.payload->>'hints')::int, 0) as hints, coalesce((e.payload->>'sol')::boolean, false) as sol,
  e.payload->>'self' as self,
  (e.payload->>'active_ms')::bigint as active_ms, (e.payload->>'wall_ms')::bigint as wall_ms,
  coalesce((e.payload->>'tabs')::int, 0) as tabs,
  -- làm vội: cùng ngưỡng với luật sao bộ đề (app_settings.rush_ms theo dạng, mặc định 3 giây)
  ((e.payload->>'wall_ms')::bigint is not null and (e.payload->>'wall_ms')::bigint <
     coalesce((rs.value->>(e.payload->>'skill'))::bigint, (rs.value->>'default')::bigint, 3000)) as rushed,
  e.payload->>'where' as where_, coalesce((e.payload->>'legacy')::boolean, false) as legacy
from events e
join students s on s.code = e.student_code
left join app_settings rs on rs.app = 'anh6-hk1' and rs.key = 'rush_ms'
where e.kind = 'answer' and s.class = 'anh6-hk1'
  and coalesce(e.payload->>'source', 'web') = 'web';   -- 183: chỉ câu web (câu giấy xem ở v_anh_answers_all)

create or replace view v_anh_chi_overview with (security_invoker = true) as
with t as (select (now() at time zone 'Asia/Ho_Chi_Minh')::date as today,
                  date_trunc('month', now() at time zone 'Asia/Ho_Chi_Minh') at time zone 'Asia/Ho_Chi_Minh' as m0,
                  coalesce((select value::int from app_settings where app = 'anh6-hk1' and key = 'daily_cap'), 15) as cap),
a as (
  select student_code,
    count(*) as n, count(distinct item_id) as n_items,
    count(*) filter (where mode = 'diag') as n_diag, count(*) filter (where mode = 'kp') as n_kp,
    count(*) filter (where mode = 'exam') as n_exam, count(*) filter (where mode = 'review') as n_review,
    count(*) filter (where first) as n_first, count(*) filter (where correct and not first) as n_fixed,
    coalesce(sum(active_ms) filter (where ngay = (select today from t)), 0) as active_today,
    coalesce(sum(wall_ms) filter (where ngay = (select today from t)), 0) as wall_today,
    coalesce(sum(active_ms) filter (where ngay > (select today from t) - 7), 0) as active_7d,
    coalesce(sum(wall_ms) filter (where ngay > (select today from t) - 7), 0) as wall_7d,
    coalesce(sum(active_ms), 0) as active_all, coalesce(sum(wall_ms), 0) as wall_all,
    count(*) filter (where ngay = (select today from t)) as n_today,
    count(*) filter (where ngay > (select today from t) - 7) as n_7d,
    count(distinct ngay) as days_active,
    coalesce(sum(tabs), 0) as tabs, coalesce(sum(tabs) filter (where mode = 'diag'), 0) as tabs_diag,
    count(*) filter (where tabs > 0) as n_tab_answers,
    count(*) filter (where rushed) as n_rushed, count(*) filter (where rushed and ngay > (select today from t) - 7) as n_rushed_7d,
    count(*) filter (where unsure) as n_unsure, count(*) filter (where sol) as n_sol
  from v_anh_chi_answers group by 1),
ev as (
  select e.student_code, max(e.ts) as last_seen, max(e.received_at) as last_received,
    count(*) filter (where e.kind = 'vis' and e.payload->>'s' = 'hidden') as n_hidden,
    count(*) filter (where e.kind = 'flag') as n_flag,
    count(*) filter (where e.kind = 'solution_view') as n_solution_view,
    count(*) filter (where e.kind = 'error' and e.received_at > now() - interval '24 hours') as n_error_24h,
    count(distinct e.sid) filter (where e.kind = 'open') as n_open
  from events e
  where coalesce(e.payload->>'source', 'web') = 'web' and e.kind not in ('paper_home_received', 'answer_amend')  -- 183: việc chị ghi không phải em vào web
  group by 1),
l as (
  select student_code,
    sum(delta) filter (where created_at >= (select m0 from t) and kind in (select kind from reward_rules where app = 'anh6-hk1')) as earned_month,
    sum(delta) filter (where created_at >= (select m0 from t) and kind = 'lapse') as lapse_month,
    sum(delta) filter (where kind = 'lapse') as lapse_all,
    count(*) filter (where kind = 'lapse') as n_lapse,
    count(*) filter (where delta < requested) as n_capped,
    sum(delta) filter (where cap_day = (select today from t)) as today_capped
  from star_ledger where app = 'anh6-hk1' group by 1),
cd as (
  select student_code, count(*) as cap_days from (
    select student_code, cap_day from star_ledger where app = 'anh6-hk1' and cap_day is not null
    group by 1, 2 having sum(delta) >= (select cap from t) or bool_or(delta < requested)) x group by 1),
k as (
  select student_code,
    count(*) filter (where status = 'VUNG') as kp_vung, count(*) filter (where status = 'AU') as kp_au,
    count(*) filter (where status = 'HONG') as kp_hong, count(*) filter (where status = 'CHUA') as kp_chua
  from v_anh_chi_kp group by 1),
m as (
  select student_code,
    count(*) filter (where mastered_at is not null) as n_mastered,
    count(*) filter (where mastered_at is not null and stage >= 3) as n_long,
    count(*) filter (where mastered_at is not null and stage < 3 and due_at <= now()) as n_due,
    count(*) filter (where mastered_at is not null and stage < 3 and due_at < now() - interval '2 days') as n_overdue,
    min(due_at) filter (where mastered_at is not null and stage < 3) as next_due
  from v_anh_chi_mastery group by 1),
p as (
  select distinct on (e.student_code) e.student_code, (e.payload->>'score')::numeric as score, e.ts as score_at
  from events e where e.kind = 'predict' and jsonb_typeof(e.payload->'score') = 'number'
  order by e.student_code, e.id desc)
select s.code as student_code, s.code = 'A6-99' as test, s.clc, s.active,
  b.balance, b.start, b.earned, b.held, b.spent,
  coalesce(l.earned_month, 0) as earned_month, coalesce(l.lapse_month, 0) as lapse_month,
  coalesce(l.lapse_all, 0) as lapse_all, coalesce(l.n_lapse, 0) as n_lapse,
  coalesce(l.today_capped, 0) as today_capped, (select cap from t) as daily_cap,
  coalesce(cd.cap_days, 0) as cap_days, coalesce(l.n_capped, 0) as n_capped,
  coalesce((select count(*) from redemptions r where r.student_code = s.code and r.app = 'anh6-hk1' and r.status = 'pending'), 0) as pending_count,
  coalesce(a.n, 0) as n, coalesce(a.n_items, 0) as n_items,
  coalesce(a.n_diag, 0) as n_diag, coalesce(a.n_kp, 0) as n_kp, coalesce(a.n_exam, 0) as n_exam, coalesce(a.n_review, 0) as n_review,
  coalesce(a.n_first, 0) as n_first, coalesce(a.n_fixed, 0) as n_fixed,
  coalesce(a.n_today, 0) as n_today, coalesce(a.n_7d, 0) as n_7d,
  coalesce(a.active_today, 0) as active_today, coalesce(a.wall_today, 0) as wall_today,
  coalesce(a.active_7d, 0) as active_7d, coalesce(a.wall_7d, 0) as wall_7d,
  coalesce(a.active_all, 0) as active_all, coalesce(a.wall_all, 0) as wall_all,
  coalesce(a.days_active, 0) as days_active,
  ev.last_seen, ev.last_received, coalesce(ev.n_open, 0) as n_open,
  coalesce(a.tabs, 0) as tabs, coalesce(a.tabs_diag, 0) as tabs_diag, coalesce(a.n_tab_answers, 0) as n_tab_answers,
  coalesce(ev.n_hidden, 0) as n_hidden,
  coalesce(a.n_rushed, 0) as n_rushed, coalesce(a.n_rushed_7d, 0) as n_rushed_7d,
  coalesce(a.n_unsure, 0) as n_unsure, coalesce(a.n_sol, 0) as n_sol,
  coalesce(ev.n_solution_view, 0) as n_solution_view, coalesce(ev.n_flag, 0) as n_flag,
  coalesce(ev.n_error_24h, 0) as n_error_24h,
  coalesce(k.kp_vung, 0) as kp_vung, coalesce(k.kp_au, 0) as kp_au, coalesce(k.kp_hong, 0) as kp_hong, coalesce(k.kp_chua, 0) as kp_chua,
  coalesce(m.n_mastered, 0) as n_mastered, coalesce(m.n_long, 0) as n_long,
  coalesce(m.n_due, 0) as n_due, coalesce(m.n_overdue, 0) as n_overdue, m.next_due,
  p.score, p.score_at
from students s
left join lateral (
  select coalesce(sum(delta), 0) - coalesce((select sum(stars) from redemptions r where r.student_code = s.code and r.app = 'anh6-hk1' and r.status in ('pending','given')), 0) as balance,
    coalesce(sum(delta) filter (where kind = 'class_start'), 0) as start,
    coalesce(sum(delta), 0) as earned,
    coalesce((select sum(stars) from redemptions r where r.student_code = s.code and r.app = 'anh6-hk1' and r.status = 'pending'), 0) as held,
    coalesce((select sum(stars) from redemptions r where r.student_code = s.code and r.app = 'anh6-hk1' and r.status = 'given'), 0) as spent
  from star_ledger where student_code = s.code and app = 'anh6-hk1') b on true
left join a on a.student_code = s.code
left join ev on ev.student_code = s.code
left join l on l.student_code = s.code
left join cd on cd.student_code = s.code
left join k on k.student_code = s.code
left join m on m.student_code = s.code
left join p on p.student_code = s.code
where s.class = 'anh6-hk1';


-- ===== nhập kế hoạch: ghi chú trỏ buổi chưa có → session_id null =====
create or replace function anh_import_plan(p jsonb) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare n_p int; n_a int; n_o int;
begin
  perform anh__need_teacher();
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
  select (x->>'id')::uuid, x->>'app', x->>'student_code',
         (select cs.id from class_sessions cs where cs.id = x->>'session_id'),
         x->>'kind', x->>'text', coalesce(x->>'created_by','claude')
  from jsonb_array_elements(coalesce(p->'observations','[]')) x
  on conflict (id) do update set session_id = excluded.session_id
  where observations.session_id is null and excluded.session_id is not null;   -- nhập lại sau khi có buổi: gắn buổi
  get diagnostics n_o = row_count;
  return jsonb_build_object('plan_items', n_p, 'assignments', n_a, 'observations', n_o);
end $$;

-- ===== sao mức 2/3 dùng chung cho xác nhận và sửa sau xác nhận =====
create or replace function anh__paper_level_stars(p_code text) returns int
language plpgsql security definer set search_path = public, pg_temp as $$
declare n int := 0; r record; a2 int; a3 int;
begin
  select amount into a2 from reward_rules where app = 'anh6-hk1' and kind = 'paper_level2';
  select amount into a3 from reward_rules where app = 'anh6-hk1' and kind = 'paper_level3';
  for r in select l.kp, l.level from v_anh_kp_level l where l.student_code = p_code and l.level >= 2 loop
    if a2 is not null then
      insert into star_ledger (student_code, app, delta, requested, kind, reason, reason_key, created_by)
      values (p_code, 'anh6-hk1', a2, a2, 'paper_level2', 'Làm đúng trên giấy không cần lý thuyết: ' || r.kp, 'lvl2:' || r.kp, 'teacher')
      on conflict do nothing;
      if found then n := n + a2; end if;
    end if;
    if a3 is not null and r.level >= 3 then
      insert into star_ledger (student_code, app, delta, requested, kind, reason, reason_key, created_by)
      values (p_code, 'anh6-hk1', a3, a3, 'paper_level3', 'Vẫn làm đúng sau ít nhất 1 tuần: ' || r.kp, 'lvl3:' || r.kp, 'teacher')
      on conflict do nothing;
      if found then n := n + a3; end if;
    end if;
  end loop;
  return n;
end $$;

create or replace function anh_amend_paper(p_id uuid, p_patch jsonb) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare r paper_staging;
begin
  perform anh__need_teacher();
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
  perform anh__paper_level_stars(r.student_code);   -- 183: mục vừa lên mức nhờ bản sửa cũng được sao (một lần mỗi mục)
end $$;

revoke all on function anh__paper_level_stars(text) from public, anon, authenticated;
revoke all on function anh_import_plan(jsonb), anh_amend_paper(uuid, jsonb) from public, anon;
grant execute on function anh_import_plan(jsonb), anh_amend_paper(uuid, jsonb) to authenticated;
revoke all on v_anh_chi_answers, v_anh_chi_overview from anon, public;
grant select on v_anh_chi_answers, v_anh_chi_overview to authenticated;
