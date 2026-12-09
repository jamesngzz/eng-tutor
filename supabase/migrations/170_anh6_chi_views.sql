-- Anh 6 · trang theo dõi của chị (chi.html, 09/12): view tổng hợp để trang chị tải nhanh, gọn.
-- Chỉ đọc. Mọi view chạy theo quyền người xem (security_invoker) → RLS của bảng gốc quyết định:
-- chị (email trong teachers) thấy mọi em; em hay người khác đăng nhập thấy 0 dòng; anon không có quyền select.
-- Khác các view cũ (130/160): KHÔNG lọc em test, mà có cột `test` (A6-99) để trang chị cho xem riêng.
-- Ngày tính theo giờ Asia/Ho_Chi_Minh.

-- ===== câu trả lời (thêm tabs, unsure, làm vội, ngày VN) =====
create view v_anh_chi_answers with (security_invoker = true) as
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
where e.kind = 'answer' and s.class = 'anh6-hk1';

-- ===== theo ngày: số câu, phút, % đúng ngay, rời tab, làm vội, sao =====
create view v_anh_chi_daily with (security_invoker = true) as
with a as (
  select student_code, ngay, count(*) as so_cau, count(*) filter (where first) as dung_ngay,
    count(*) filter (where correct and not first) as tu_sua,
    coalesce(sum(active_ms), 0) as active_ms, coalesce(sum(wall_ms), 0) as wall_ms,
    coalesce(sum(tabs), 0) as roi_tab, count(*) filter (where rushed) as lam_voi,
    count(*) filter (where mode = 'diag') as n_diag, count(*) filter (where mode = 'kp') as n_kp,
    count(*) filter (where mode = 'exam') as n_exam, count(*) filter (where mode = 'review') as n_review
  from v_anh_chi_answers group by 1, 2),
l as (
  select student_code, date(created_at at time zone 'Asia/Ho_Chi_Minh') as ngay,
    sum(delta) filter (where kind in (select kind from reward_rules where app = 'anh6-hk1')) as sao,
    sum(delta) filter (where kind = 'lapse') as sao_tru
  from star_ledger where app = 'anh6-hk1' group by 1, 2)
select coalesce(a.student_code, l.student_code) as student_code, coalesce(a.ngay, l.ngay) as ngay,
  coalesce(a.so_cau, 0) as so_cau, coalesce(a.dung_ngay, 0) as dung_ngay, coalesce(a.tu_sua, 0) as tu_sua,
  coalesce(a.active_ms, 0) as active_ms, coalesce(a.wall_ms, 0) as wall_ms,
  coalesce(a.roi_tab, 0) as roi_tab, coalesce(a.lam_voi, 0) as lam_voi,
  coalesce(a.n_diag, 0) as n_diag, coalesce(a.n_kp, 0) as n_kp, coalesce(a.n_exam, 0) as n_exam, coalesce(a.n_review, 0) as n_review,
  coalesce(l.sao, 0) as sao, coalesce(l.sao_tru, 0) as sao_tru
from a full join l on l.student_code = a.student_code and l.ngay = a.ngay;

-- ===== từng câu của từng em: số lượt, sai bao nhiêu (để tìm câu em sai nhiều nhất) =====
create view v_anh_chi_items with (security_invoker = true) as
select student_code, item_id, max(skill) as skill, max(q) as q, max(answer_key) as answer_key,
  count(*) as luot, count(*) filter (where first) as dung_ngay, count(*) filter (where not first) as sai,
  count(*) filter (where not correct) as sai_han, max(ts) as lan_cuoi
from v_anh_chi_answers where item_id is not null
group by 1, 2;

-- ===== bản đồ kiến thức: kết luận dò mới nhất (cả em test) + lịch thạo/ôn từ bài lưu (snapshot) =====
create view v_anh_chi_kp with (security_invoker = true) as
select distinct on (e.student_code, e.payload->>'kp')
  e.student_code, e.payload->>'kp' as kp, e.payload->>'status' as status, e.payload->'probes' as probes, e.ts
from events e join students s on s.code = e.student_code
where e.kind = 'diag_kp_result' and s.class = 'anh6-hk1'
order by e.student_code, e.payload->>'kp', e.ts desc;

-- S.mastery[skill] = {streak, mastered (epoch ms|null), stage 0..3, due (epoch ms)}: đúng trạng thái engine trên máy em
create view v_anh_chi_mastery with (security_invoker = true) as
select sn.student_code, m.key as skill,
  coalesce((m.value->>'streak')::int, 0) as streak,
  case when jsonb_typeof(m.value->'mastered') = 'number' then to_timestamp((m.value->>'mastered')::double precision / 1000) end as mastered_at,
  coalesce((m.value->>'stage')::int, 0) as stage,
  case when coalesce((m.value->>'due')::double precision, 0) > 0 then to_timestamp((m.value->>'due')::double precision / 1000) end as due_at,
  sn.updated_at as state_at
from snapshots sn join students s on s.code = sn.student_code
cross join lateral jsonb_each(case when jsonb_typeof(sn.state->'mastery') = 'object' then sn.state->'mastery' else '{}'::jsonb end) m
where s.class = 'anh6-hk1' and jsonb_typeof(m.value) = 'object';

-- ===== tổng quan mỗi em một dòng =====
create view v_anh_chi_overview with (security_invoker = true) as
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
  from events e group by 1),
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

-- ===== quyền: chỉ người đã đăng nhập (RLS lọc còn chị); anon không đọc được =====
revoke all on v_anh_chi_answers, v_anh_chi_daily, v_anh_chi_items, v_anh_chi_kp, v_anh_chi_mastery, v_anh_chi_overview
  from anon, public, authenticated;
grant select on v_anh_chi_answers, v_anh_chi_daily, v_anh_chi_items, v_anh_chi_kp, v_anh_chi_mastery, v_anh_chi_overview
  to authenticated;
