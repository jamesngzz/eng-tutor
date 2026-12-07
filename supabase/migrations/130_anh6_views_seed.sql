-- Anh 6 · P0.5 · view cho trang chị + luật/thiết lập mặc định (D-020)
-- Mọi view lọc bỏ em test A6-99 và chạy theo quyền người xem (security_invoker).

create view v_anh_answers with (security_invoker = true) as
select e.student_code, e.ts, (e.ts at time zone 'Asia/Ho_Chi_Minh') as luc, e.sid,
  e.payload->>'mode' as mode, e.payload->>'id' as item_id, e.payload->>'kp' as kp, e.payload->>'skill' as skill,
  e.payload->>'set_cid' as set_cid, e.payload->>'q' as q, e.payload->>'key' as answer_key,
  e.payload->'resps' as resps, e.payload->>'out' as out,
  (e.payload->>'first')::boolean as first, (e.payload->>'correct')::boolean as correct,
  e.payload->>'cause' as cause, (e.payload->>'typo')::boolean as typo,
  (e.payload->>'hints')::int as hints, (e.payload->>'sol')::boolean as sol, e.payload->>'self' as self,
  (e.payload->>'active_ms')::bigint as active_ms, (e.payload->>'wall_ms')::bigint as wall_ms,
  e.payload->>'where' as where_, coalesce((e.payload->>'legacy')::boolean, false) as legacy
from events e join students s on s.code = e.student_code
where e.kind = 'answer' and s.class = 'anh6-hk1' and s.code <> 'A6-99';

-- kết luận dò mới nhất mỗi em × mục, kèm đã thạo chưa
create view v_anh_kp_status with (security_invoker = true) as
select d.student_code, d.kp, d.status, d.probes, d.ts,
  exists(select 1 from events m where m.student_code = d.student_code and m.kind = 'kp_mastered'
          and m.payload->>'kp' = d.kp) as mastered
from (
  select distinct on (e.student_code, e.payload->>'kp')
    e.student_code, e.payload->>'kp' as kp, e.payload->>'status' as status, e.payload->'probes' as probes, e.ts
  from events e join students s on s.code = e.student_code
  where e.kind = 'diag_kp_result' and s.code <> 'A6-99'
  order by e.student_code, e.payload->>'kp', e.ts desc
) d;

create view v_anh_star_balance with (security_invoker = true) as
select s.code as student_code, s.clc, s.active,
  coalesce(l.earned, 0) - coalesce(r.held, 0) - coalesce(r.spent, 0) as balance,
  coalesce(l.earned, 0) as earned, coalesce(r.held, 0) as held, coalesce(r.spent, 0) as spent,
  coalesce(l.today_practice, 0) as today_practice, r.pending_count
from students s
left join (select student_code, sum(delta) as earned,
             sum(delta) filter (where cap_day = (now() at time zone 'Asia/Ho_Chi_Minh')::date) as today_practice
           from star_ledger where app = 'anh6-hk1' group by 1) l on l.student_code = s.code
left join (select student_code, sum(stars) filter (where status = 'pending') as held,
             sum(stars) filter (where status = 'given') as spent, count(*) filter (where status = 'pending') as pending_count
           from redemptions where app = 'anh6-hk1' group by 1) r on r.student_code = s.code
where s.class = 'anh6-hk1' and s.code <> 'A6-99';

-- hoạt động theo ngày (giống v_activity của Toán)
create view v_anh_activity with (security_invoker = true) as
select e.student_code, date(e.ts at time zone 'Asia/Ho_Chi_Minh') as ngay,
  count(*) filter (where e.kind = 'answer') as so_cau,
  count(*) filter (where e.kind = 'answer' and (e.payload->>'first')::boolean) as dung_ngay,
  round(coalesce(sum((e.payload->>'active_ms')::numeric) filter (where e.kind = 'answer'), 0) / 60000) as phut,
  count(*) filter (where e.kind = 'error') as loi,
  count(distinct e.sid) as so_lan_mo_web,
  max(e.ts) as lan_cuoi,
  max(e.received_at) as lan_cuoi_nhan
from events e join students s on s.code = e.student_code
where s.class = 'anh6-hk1' and s.code <> 'A6-99'
group by 1, 2;

revoke all on v_anh_answers, v_anh_kp_status, v_anh_star_balance, v_anh_activity from anon, public;
grant select on v_anh_answers, v_anh_kp_status, v_anh_star_balance, v_anh_activity to authenticated;

-- ===== luật sao (D-020, đúng STAR_RULES của legacy) =====
insert into reward_rules(kind, amount, daily_capped, evidence_kind, key_pattern) values
  ('diag',           5, false, 'diag_finish', '^diag$'),
  ('clc',            5, false, 'clc_finish',  '^clc$'),
  ('kp_mastered',    2, true,  'kp_mastered', '^mas:[A-Z0-9_]{1,12}$'),
  ('exam_set',       2, true,  'set_finish',  '^set:[0-9]{10,16}$'),
  ('exam_set_bonus', 1, true,  'set_finish',  '^set:[0-9]{10,16}$'),
  ('review',         1, true,  'review_done', '^rev:[A-Z0-9_]{1,12}:[0-9]{1,2}$');

insert into app_settings(key, value) values
  ('daily_cap', '20'),
  ('star_vnd', '4000'),
  ('set_n', '10'),
  ('own_gift_limit', '20'),
  ('rate_per_min', '60'),
  ('gift_hosts', '["shopee.vn","s.shopee.vn","shp.ee","tiktok.com","vt.tiktok.com","lazada.vn"]'),
  ('legacy_cutoff', '"2026-12-11T00:00:00+07:00"');
