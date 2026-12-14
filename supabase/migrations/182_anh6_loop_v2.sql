-- 182_anh6_loop_v2.sql · T-027 bản 2 (14/12, 14:30) · chạy SAU 180 và 181. Chạy lại được.
-- Bản gốc: anh6/t027-v2/supabase/migrations/132_anh6_loop_v2.sql; đổi theo schema thật như 180
-- (anh__need_teacher, reward_rules.key_pattern). Khác biệt ghi ở anh6/PLAN.md › Ghi chú triển khai (T-027).
-- Thay đổi so với bản 1 (theo founder: sao còn nhiều; gốc là lặp câu và thuật toán kéo về câu dễ):
--   1. Câu kiểm web (mode 'web_check') là bằng chứng không hỗ trợ: sai thì xoá mức thạo trước đó.
--   2. Thêm sao mức 3 (paper_level3) khi xác nhận bài giấy.
--   3. Cắt sao: nhiệm vụ 3→1, bài viết 2→1, phiếu cuối 3→2; sao theo khối lượng trên web về 0.

-- Mức thạo 0–4 cho từng em × từng mục (D-024).
--   "Không hỗ trợ" = câu giấy làm khi không có lý thuyết trên trang, hoặc câu kiểm trên web (mode 'web_check':
--   câu chưa gặp, đầu nhiệm vụ, không gợi ý, không lý thuyết, không cho làm lại).
--   Lần thất bại không hỗ trợ gần nhất (W, P, B) xoá mọi thành công trước nó.
--   1 nghi thạo : đúng ngay trên web ở câu chưa gặp, hoặc đúng trên giấy khi có lý thuyết (sau lần thất bại gần nhất)
--   2 thạo lần đầu : ≥ 1 câu giấy không hỗ trợ đúng
--   3 thạo : đạt 2, và các câu đúng không hỗ trợ (giấy hoặc câu kiểm web) trải ≥ 7 ngày
--   4 dùng được : đạt 3 và có ít nhất 1 câu tự đặt (paper_free / paper_home) không hỗ trợ đúng
create or replace view v_anh_kp_level with (security_invoker = true) as
with a as (
  select * from v_anh_answers_all where kp is not null and verdict <> 'X'
), u as (
  select * from a where (source = 'paper' and not theory_visible) or (source = 'web' and mode = 'web_check')
), lf as (
  select student_code, kp, max(ts) last_fail from u where verdict in ('W','P','B') group by 1, 2
), s as (
  select u.student_code, u.kp, count(distinct u.item_id) filter (where u.source = 'paper') n_succ,
         max(u.ts)::date - min(u.ts)::date span_days,
         bool_or(u.mode in ('paper_free','paper_home')) any_free
  from u left join lf using (student_code, kp)
  where u.verdict = 'R' and (lf.last_fail is null or u.ts > lf.last_fail)
  group by 1, 2
), c as (
  select a.student_code, a.kp, count(*) n_cand
  from a left join lf using (student_code, kp)
  where (lf.last_fail is null or a.ts > lf.last_fail)
    and ((a.source = 'web' and a.verdict = 'R' and not a.seen_before and a.mode <> 'web_check')
      or (a.source = 'web' and a.mode = 'web_check' and a.verdict = 'R')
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

-- Xác nhận cả buổi: ghi event 'answer' cho mọi dòng draft, rồi cộng sao giấy (D-025).
create or replace function anh_confirm_paper(p_session text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_sid text := md5('session:' || p_session)::uuid::text; n_ev int; n_star int := 0; r record;
        exit_amt int; lvl_amt int;
begin
  perform anh__need_teacher();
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
  -- Lần đầu một mục lên mức "thạo" (giữ được ≥ 7 ngày) → sao, một lần mỗi mục.
  select amount into lvl_amt from reward_rules where app = 'anh6-hk1' and kind = 'paper_level3';
  if lvl_amt is not null then
    for r in
      select l.student_code, l.kp from v_anh_kp_level l
      where l.level >= 3 and l.student_code in (select distinct ps.student_code from paper_staging ps
                                                join paper_items pi on pi.id = ps.item_id where pi.session_id = p_session)
    loop
      insert into star_ledger (student_code, app, delta, requested, kind, reason, reason_key, created_by)
      values (r.student_code, 'anh6-hk1', lvl_amt, lvl_amt, 'paper_level3', 'Vẫn làm đúng sau ít nhất 1 tuần: ' || r.kp, 'lvl3:' || r.kp, 'teacher')
      on conflict do nothing;
      if found then n_star := n_star + lvl_amt; end if;
    end loop;
  end if;
  return jsonb_build_object('session', p_session, 'events', n_ev, 'stars', n_star);
end $$;

revoke all on function anh_confirm_paper(text) from public, anon, authenticated;
grant execute on function anh_confirm_paper(text) to authenticated;
revoke all on v_anh_kp_level from anon, authenticated, public;
grant select on v_anh_kp_level to authenticated;

-- ============================================================ 9. Luật sao mới (D-025, ĐỀ XUẤT; chị đổi số ở đây, không cần sửa code)
-- Sao chỉ trả cho (a) việc học đã được xác nhận và (b) giữ thói quen ở mức tối thiểu. Luyện nhiều không được thêm sao.
insert into reward_rules (app, kind, amount, daily_capped, evidence_kind, key_pattern) values
  ('anh6-hk1', 'mission',      1, false, 'mission_finish', '^mission:[0-9]{4}-[0-9]{2}-[0-9]{2}$'),  -- xong nhiệm vụ web trong ngày
  ('anh6-hk1', 'paper_home',   1, false, null, '^home:[0-9]{4}-[0-9]{2}-[0-9]{2}$'),                 -- chị bấm đã nhận bài viết
  ('anh6-hk1', 'paper_exit',   2, false, null, '^paper:[A-Za-z0-9_-]{1,40}$'),                       -- đạt phiếu cuối buổi
  ('anh6-hk1', 'paper_level2', 2, false, null, '^lvl2:[A-Z0-9_]{1,12}$'),                            -- lần đầu đúng trên giấy không cần lý thuyết
  ('anh6-hk1', 'paper_level3', 3, false, null, '^lvl3:[A-Z0-9_]{1,12}$')                             -- vẫn đúng sau ≥ 7 ngày
on conflict (app, kind) do update set amount = excluded.amount, daily_capped = excluded.daily_capped,
  evidence_kind = excluded.evidence_kind, key_pattern = excluded.key_pattern;
-- Tắt sao theo khối lượng luyện trên web (bộ dạng đề, ôn lại, "thạo" trên web): đây là chỗ kéo em về câu dễ và câu lặp.
update reward_rules set amount = 0 where app = 'anh6-hk1' and kind in ('kp_mastered', 'exam_set', 'exam_set_bonus', 'review');
