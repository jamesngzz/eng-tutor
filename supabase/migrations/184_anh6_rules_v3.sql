-- 184 · T-027 bản 3: luật sao, mục tiêu tuần, mục tiêu lớp (anh6/t027-v2/T027_v3_SAO_VA_MUC_TIEU.md, chị chốt 14/12).
-- Hợp đồng với web: anh6/t027-v2/V3_CONTRACT.md. Đổi tỉ giá + nhân đôi sao nằm riêng ở 185 (không đảo ngược được).
--  * Nhiệm vụ 3 (điều kiện 2.2 kiểm trên server), đủ 4 ngày/tuần +5 (server tự ghi).
--  * Bộ đề: chỉ có sao sau khi xong nhiệm vụ hôm nay; câu tính được = câu CHƯA TỪNG GẶP ở mọi chế độ và không vội;
--    ≥ 70% → bộ gợi ý 3 / bộ tự chọn 1; không thưởng theo điểm đúng. Ôn 1 (đúng hay sai). Trần 9 cho bộ đề + ôn.
--  * Quên không trừ sao (lapse 0; dòng 0 sao vẫn ghi để giữ lịch vòng ôn). Thạo trên web 0.
--  * Câu ôn nằm trong phần câu kiểm của nhiệm vụ: answer mode 'web_check' + review = true → server coi như câu ôn.
--  * Sao giấy: phiếu cuối, mức 2, mức 3 gom vào anh__paper_stars(buổi), gọi khi xác nhận và khi sửa sau xác nhận.

-- ===================================================================== luật và thiết lập
insert into reward_rules (app, kind, amount, daily_capped, evidence_kind, key_pattern) values
  ('anh6-hk1', 'mission',       3, false, 'mission_finish', '^mission:[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
  ('anh6-hk1', 'mission_week',  5, false, null, '^week:[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
  ('anh6-hk1', 'exam_set',      0, true,  'set_finish', '^set:[0-9]{10,16}$'),      -- web xin bằng kind này; server ghi rec/free
  ('anh6-hk1', 'exam_set_rec',  3, true,  null, '^set:[0-9]{10,16}$'),
  ('anh6-hk1', 'exam_set_free', 1, true,  null, '^set:[0-9]{10,16}$'),
  ('anh6-hk1', 'exam_set_bonus',0, true,  'set_finish', '^set:[0-9]{10,16}$'),
  ('anh6-hk1', 'review',        1, true,  'review_done', '^rev:[A-Z0-9_]{1,12}:[0-9]{1,2}(:[0-9]{1,3})?$'),
  ('anh6-hk1', 'kp_mastered',   0, true,  'kp_mastered', '^mas:[A-Z0-9_]{1,12}(:[0-9]{1,3})?$'),
  ('anh6-hk1', 'lapse',         0, false, null, '^lapse:[A-Z0-9_]{1,12}:[0-9]{1,3}$'),
  ('anh6-hk1', 'paper_home',    2, false, null, '^home:[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
  ('anh6-hk1', 'paper_exit',    4, false, null, '^paper:[A-Za-z0-9_-]{1,40}$'),
  ('anh6-hk1', 'paper_level2',  3, false, null, '^lvl2:[A-Z0-9_]{1,12}$'),
  ('anh6-hk1', 'paper_level3',  5, false, null, '^lvl3:[A-Z0-9_]{1,12}$'),
  ('anh6-hk1', 'paper_mock',    5, false, null, '^mock:[A-Za-z0-9_-]{1,40}$'),
  ('anh6-hk1', 'rate_change',   0, false, null, '^rate:[0-9]{4}-[0-9]{2}$')
on conflict (app, kind) do update set amount = excluded.amount, daily_capped = excluded.daily_capped,
  evidence_kind = excluded.evidence_kind, key_pattern = excluded.key_pattern;

insert into app_settings(key, value) values
  ('daily_cap', '9'),
  ('rules_version', '3'),
  ('mission_rules', '{"min_items":8,"min_minutes":8,"max_rush":0.2,"min_pool":3,"week_days":4}'),
  ('set_rules_v3', '{"counted_min":0.7}'),
  ('week_goals', '{"mission_days":4,"home":4,"kp_up":2}'),
  ('class_goal', '{"per_student_l2":6,"class_l3":8,"deadline":"2026-12-27","title":"Đi ăn lẩu cả lớp","emoji":"🍲","members":["A6-01","A6-02","A6-03","A6-04"]}'),
  ('exam_weights', '{"VOC":3,"G_PS":3,"G_COMP":3,"R_CLOZE":3,"R_COMP":3,"W_CUE":3,"W_RW":3,"G_QTY":2,"G_MOD":2,"G_PC":2,"G_PREP":2,"PRON":2,"STRESS":2,"COMM":2,"ERR":2,"WF":2,"W_ORDER":2,"G_THERE":1,"G_WILL":1,"SIGN":1}')
on conflict (app, key) do update set value = excluded.value;

-- ===================================================================== câu ôn trong phần câu kiểm
create or replace function anh__is_review(p jsonb) returns boolean
language sql immutable security definer set search_path = public, pg_temp as $$
  select p->>'mode' = 'review' or (p->>'mode' = 'web_check' and coalesce((p->>'review')::boolean, false));
$$;

create or replace function anh__cycle(p_code text, p_sk text, p_before bigint default null) returns int
language sql stable security definer set search_path = public, pg_temp as $$
  select 1 + count(*)::int from events
   where student_code = p_code and kind = 'answer' and anh__is_review(payload)
     and coalesce(payload->>'kp', payload->>'skill') = p_sk
     and (payload->>'first')::boolean is false and (p_before is null or id < p_before);
$$;

create or replace function anh__review_base(p_code text, p_sk text, p_cycle int, p_stage int, p_before bigint default null) returns timestamptz
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare b timestamptz; lastfail bigint;
begin
  if p_stage = 2 then
    select created_at into b from star_ledger
     where student_code = p_code and app = 'anh6-hk1' and reason_key = 'mas:' || p_sk || anh__sfx(p_cycle);
    if b is null then
      select max(id) into lastfail from events
       where student_code = p_code and kind = 'answer' and anh__is_review(payload)
         and coalesce(payload->>'kp', payload->>'skill') = p_sk
         and (payload->>'first')::boolean is false and (p_before is null or id < p_before);
      select max(received_at) into b from events
       where student_code = p_code and kind = 'kp_mastered' and payload->>'kp' = p_sk
         and id > coalesce(lastfail, 0) and (p_before is null or id < p_before);
    end if;
  elsif p_stage = 3 then
    select created_at into b from star_ledger
     where student_code = p_code and app = 'anh6-hk1' and reason_key = 'rev:' || p_sk || ':2' || anh__sfx(p_cycle);
  end if;
  return b;
end $$;

create or replace function anh__lapse(p_ev events) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare sk text := coalesce(p_ev.payload->>'kp', p_ev.payload->>'skill'); c int; st int; base timestamptz; amt int;
begin
  if p_ev.kind <> 'answer' or not anh__is_review(p_ev.payload)
     or (p_ev.payload->>'first')::boolean is not false
     or coalesce((p_ev.payload->>'legacy')::boolean, false) then return; end if;
  if sk is null or sk !~ '^[A-Z0-9_]{1,12}$' then return; end if;
  perform 1 from students where code = p_ev.student_code for update;
  c := anh__cycle(p_ev.student_code, sk, p_ev.id);
  if exists(select 1 from star_ledger where student_code = p_ev.student_code and app = 'anh6-hk1'
             and reason_key = 'rev:' || sk || ':3' || anh__sfx(c)) then return; end if;
  st := case when exists(select 1 from star_ledger where student_code = p_ev.student_code and app = 'anh6-hk1'
                          and reason_key = 'rev:' || sk || ':2' || anh__sfx(c)) then 3 else 2 end;
  base := anh__review_base(p_ev.student_code, sk, c, st, p_ev.id);
  if base is null or p_ev.received_at < base + anh__due_after(st) then return; end if;
  amt := coalesce((select amount from reward_rules where app = 'anh6-hk1' and kind = 'lapse'), 0);
  insert into star_ledger(student_code, delta, requested, kind, reason, reason_key, evidence_cid, created_by, created_at)
  values (p_ev.student_code, amt, amt, 'lapse',
          case when amt = 0 then 'Ôn lại chưa nhớ mục ' || anh__kp_name(p_ev.student_code, sk) || ': mình luyện lại nhé (không trừ sao)'
               else 'Quên mục ' || anh__kp_name(p_ev.student_code, sk) || ' khi ôn lại (luyện lại để lấy lại sao)' end,
          'lapse:' || sk || ':' || c, p_ev.cid, 'system', p_ev.received_at)
  on conflict (student_code, app, reason_key) do nothing;
end $$;

create or replace function anh__events_after() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.kind = 'answer' and anh__is_review(new.payload) then perform anh__lapse(new); end if;
  return null;
end $$;

-- ===================================================================== bộ đề
-- Câu tính được: câu chưa từng có câu trả lời nào của em trước khi bộ bắt đầu (mọi chế độ) và không vội.
create or replace function anh__set_eval3(p_code text, p_set_cid text, p_skill text) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare rush jsonb := coalesce(anh__setting('rush_ms'), '{}'::jsonb); lim int; t0 bigint; n int; nw int; ru int; q int; f int;
begin
  lim := coalesce((rush->>p_skill)::int, (rush->>'default')::int, 3000);
  select min(id) into t0 from events
   where student_code = p_code and kind = 'answer' and payload->>'set_cid' = p_set_cid;
  with a as (
    select e.id, e.payload->>'id' item, coalesce((e.payload->>'first')::boolean, false) first,
           coalesce((e.payload->>'wall_ms')::bigint, (e.payload->>'active_ms')::bigint) ms,
           row_number() over (partition by e.payload->>'id' order by e.id) rn
      from events e
     where e.student_code = p_code and e.kind = 'answer' and e.payload->>'set_cid' = p_set_cid
     order by e.id limit 50
  ), x as (
    select a.*, a.rn = 1 and not exists(select 1 from events p
         where p.student_code = p_code and p.kind = 'answer' and p.payload->>'id' = a.item and p.id < t0) as fresh,
      a.ms is not null and a.ms < lim as rushed
    from a
  )
  select count(*)::int, count(*) filter (where fresh)::int, count(*) filter (where rushed)::int,
         count(*) filter (where fresh and not rushed)::int, count(*) filter (where first)::int
    into n, nw, ru, q, f from x;
  return jsonb_build_object('n', n, 'fresh', nw, 'rushed', ru, 'counted', q, 'first', f, 'rush_ms', lim);
end $$;

-- hôm nay (giờ VN) em có nhiệm vụ web đang chạy không / đã xong chưa
create or replace function anh__mission_state(p_code text, p_day date) returns text
language sql stable security definer set search_path = public, pg_temp as $$
  select case
    when exists(select 1 from star_ledger where student_code = p_code and app = 'anh6-hk1'
                 and reason_key = 'mission:' || to_char(p_day, 'YYYY-MM-DD')) then 'done'
    when exists(select 1 from assignments a where a.student_code = p_code and a.channel = 'web' and a.status = 'active'
                 and p_day between a.start_on and a.end_on) then 'todo'
    else 'none' end;
$$;

-- ===================================================================== gợi ý bộ đề trong ngày
create or replace function anh__recommend(p_code text, p_day date) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare w jsonb := coalesce(anh__setting('exam_weights'), '{}'::jsonb); got jsonb; res jsonb;
begin
  select payload->'skills' into got from events where student_code = p_code and cid = 'rec:' || p_day;
  if got is not null then return got; end if;
  with wt as (select key wsk, value::numeric wt from jsonb_each_text(w)),
  firsts as (   -- lần đầu em gặp mỗi câu của dạng (câu mới), 20 câu gần nhất mỗi dạng
    select x.skill, x.first, row_number() over (partition by x.skill order by x.id desc) rk from (
      select e.id, e.payload->>'skill' skill, coalesce((e.payload->>'first')::boolean, false) first,
             row_number() over (partition by e.payload->>'id' order by e.id) rn
        from events e where e.student_code = p_code and e.kind = 'answer' and e.payload->>'skill' in (select wsk from wt)) x
    where x.rn = 1),
  acc as (select skill, avg(case when first then 1 else 0 end) a from firsts where rk <= 20 group by 1),
  busy as (select payload->>'skill' skill from events
            where student_code = p_code and kind = 'set_finish'
              and (ts at time zone 'Asia/Ho_Chi_Minh')::date between p_day - 1 and p_day
            group by 1 having count(*) >= 2)
  select coalesce(jsonb_agg(s.wsk order by s.pr desc, s.wsk), '[]') into res from (
    select wt.wsk, wt.wt * (1 - coalesce(acc.a, 0.5)) pr from wt left join acc on acc.skill = wt.wsk
     where wt.wsk not in (select skill from busy where skill is not null)
     order by 2 desc, 1 limit 2) s;
  insert into events(student_code, cid, sid, ts, kind, payload)
  values (p_code, 'rec:' || p_day, null, now(), 'recommend_shown',
          jsonb_build_object('k', 'recommend_shown', 'app', 'anh6-hk1', 'skills', res, 'day', p_day, 'by', 'server'))
  on conflict (student_code, cid) do nothing;
  select payload->'skills' into got from events where student_code = p_code and cid = 'rec:' || p_day;
  return got;
end $$;

create or replace function anh_recommend(p_token text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare c text := anh__student(p_token); d date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
begin
  perform anh__rate(c);
  return jsonb_build_object('day', d, 'skills', anh__recommend(c, d), 'mission', anh__mission_state(c, d),
                            'mission_done', anh__mission_state(c, d) <> 'todo');
end $$;

-- ===================================================================== nhận sao (thay 180)
create or replace function anh__claim(p_code text, p_kind text, p_reason_key text, p_evidence_cid text,
                           p_by text, p_now timestamptz) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  r reward_rules; ev events; old star_ledger; la jsonb := coalesce(anh__setting('legacy_amounts'), '{}'::jsonb);
  mr jsonb := coalesce(anh__setting('mission_rules'), '{}'::jsonb);
  amt int; req int; d int; day date; used int; cap int; why text; kp text; stage text; n int; first int;
  legacy boolean := false; cyc int; base timestamptz; se jsonb; nm text; rec_kind text := p_kind; why_code text;
  aid text; n_chk int; n_pr int; act bigint; n_rush int; n_all int; empty boolean; missing int; wk date; wdays int; wamt int; wbonus int := 0;
  rush jsonb := coalesce(anh__setting('rush_ms'), '{}'::jsonb);
begin
  select * into r from reward_rules where app = 'anh6-hk1' and kind = p_kind;
  if r.kind is null or p_kind in ('exam_set_bonus', 'exam_set_rec', 'exam_set_free', 'lapse', 'mission_week', 'rate_change',
                                  'paper_home', 'paper_exit', 'paper_level2', 'paper_level3', 'paper_mock') then
    raise exception 'bad_kind' using errcode = 'P0001';
  end if;
  if p_reason_key is null or p_reason_key !~ r.key_pattern then raise exception 'bad_key' using errcode = 'P0001'; end if;

  perform 1 from students where code = p_code for update;

  select * into old from star_ledger where student_code = p_code and app = 'anh6-hk1' and reason_key = p_reason_key;
  if found then
    return anh__balance(p_code) || jsonb_build_object('delta', old.delta, 'requested', old.requested, 'duplicate', true,
      'reason', old.reason, 'kind', old.kind);
  end if;

  if r.evidence_kind is not null then
    select * into ev from events
     where student_code = p_code and cid = p_evidence_cid and kind = r.evidence_kind and payload->>'key' = p_reason_key;
    if ev.id is null then raise exception 'no_evidence' using errcode = 'P0001'; end if;
    legacy := coalesce((ev.payload->>'legacy')::boolean, false)
              and ev.ts < coalesce((anh__setting('legacy_cutoff')#>>'{}')::timestamptz, '-infinity');
  end if;

  amt := r.amount;
  if p_kind = 'kp_mastered' then
    kp := split_part(p_reason_key, ':', 2);
    cyc := coalesce(nullif(split_part(p_reason_key, ':', 3), '')::int, 1);
    if ev.payload->>'kp' is distinct from kp then raise exception 'no_evidence' using errcode = 'P0001'; end if;
    if legacy then amt := coalesce((la->>'kp_mastered')::int, amt);
    elsif cyc <> anh__cycle(p_code, kp) then raise exception 'bad_cycle' using errcode = 'P0001';
    end if;
    why := 'Thạo mục ' || coalesce(ev.payload->>'kp_name', kp) || case when cyc > 1 then ' (luyện lại)' else '' end;
  elsif p_kind = 'review' then
    kp := split_part(p_reason_key, ':', 2); stage := split_part(p_reason_key, ':', 3);
    cyc := coalesce(nullif(split_part(p_reason_key, ':', 4), '')::int, 1);
    if ev.payload->>'kp' is distinct from kp or ev.payload->>'stage' is distinct from stage then
      raise exception 'no_evidence' using errcode = 'P0001';
    end if;
    nm := coalesce(ev.payload->>'kp_name', kp);
    if legacy then
      if coalesce((ev.payload->>'ok')::boolean, false) is not true then raise exception 'no_evidence' using errcode = 'P0001'; end if;
      amt := coalesce((la->>'review')::int, 1);
      why := 'Ôn lại đúng hạn: ' || nm;
    else
      if stage not in ('2', '3') then raise exception 'no_evidence' using errcode = 'P0001'; end if;
      -- bản 3: làm câu ôn đúng hạn là có sao, đúng hay sai. Câu sai đã làm vòng tăng lên → so với vòng trước câu sai đó.
      -- câu ôn sai đã làm vòng tăng lên (anh__cycle đếm câu ôn sai) → vòng của lần ôn này là vòng trước câu sai đó
      if cyc <> (anh__cycle(p_code, kp, ev.id) - (case when coalesce((ev.payload->>'ok')::boolean, false) then 0 else 1 end)) then
        raise exception 'bad_cycle' using errcode = 'P0001';
      end if;
      base := anh__review_base(p_code, kp, cyc, stage::int);
      if base is null or p_now < base + anh__due_after(stage::int) then raise exception 'not_due' using errcode = 'P0001'; end if;
      why := 'Ôn đúng hạn: ' || nm || case when coalesce((ev.payload->>'ok')::boolean, false) then ' (nhớ được)' else ' (luyện lại nhé)' end;
    end if;
  elsif p_kind = 'exam_set' then
    if legacy then
      n := (ev.payload->>'n')::int; first := (ev.payload->>'first')::int;
      if n is null or first is null or n < 1 or n > 50 or first < 0 or first > n then raise exception 'no_evidence' using errcode = 'P0001'; end if;
      amt := coalesce((la->>'exam_set')::int, 2) + case when first >= ceil(0.8 * n) then coalesce((la->>'exam_set_bonus')::int, 1) else 0 end;
      why := 'Xong bộ ' || coalesce(ev.payload->>'skill_name', ev.payload->>'skill', '');
    else
      if coalesce(ev.payload->>'set_cid', '') = '' then raise exception 'no_evidence' using errcode = 'P0001'; end if;
      day := (p_now at time zone 'Asia/Ho_Chi_Minh')::date;
      se := anh__set_eval3(p_code, ev.payload->>'set_cid', ev.payload->>'skill');
      why := 'Xong bộ ' || coalesce(ev.payload->>'skill_name', ev.payload->>'skill', '');
      if anh__mission_state(p_code, day) = 'todo' then
        amt := 0; why_code := 'no_mission'; why := why || ' (chưa có sao vì em chưa xong nhiệm vụ hôm nay)';
      elsif (se->>'n')::int = 0 or (se->>'counted')::int < ceil(coalesce((anh__setting('set_rules_v3')->>'counted_min')::numeric, 0.7) * (se->>'n')::int) then
        amt := 0; why_code := 'few_new';
        why := why || ' (' || coalesce((se->>'counted'), '0') || '/' || coalesce((se->>'n'), '0') || ' câu mới làm kỹ: chưa đủ 70% nên chưa có sao)';
      elsif coalesce(anh__recommend(p_code, day), '[]'::jsonb) ? (ev.payload->>'skill') then
        rec_kind := 'exam_set_rec';
        amt := (select amount from reward_rules where app = 'anh6-hk1' and kind = 'exam_set_rec');
        why := why || ' (bộ chị gợi ý, ' || (se->>'counted') || '/' || (se->>'n') || ' câu mới)';
      else
        rec_kind := 'exam_set_free';
        amt := (select amount from reward_rules where app = 'anh6-hk1' and kind = 'exam_set_free');
        why := why || ' (bộ em tự chọn, ' || (se->>'counted') || '/' || (se->>'n') || ' câu mới)';
      end if;
    end if;
  elsif p_kind = 'mission' then
    -- Điều kiện 2.2 (bản 3)
    day := (ev.ts at time zone 'Asia/Ho_Chi_Minh')::date;
    aid := ev.payload->>'assignment_id';
    if coalesce((ev.payload->>'done')::boolean, false) is not true
       or p_reason_key <> 'mission:' || to_char(day, 'YYYY-MM-DD')
       or abs(extract(epoch from p_now - ev.ts)) > 2 * 86400
       or not exists(select 1 from assignments a where a.id::text = aid and a.student_code = p_code
                       and a.channel = 'web' and a.status = 'active' and day between a.start_on and a.end_on) then
      raise exception 'no_evidence' using errcode = 'P0001';
    end if;
    select count(*) filter (where x.payload->>'mode' = 'web_check'),
           count(*) filter (where x.payload->>'mode' is distinct from 'web_check'),
           coalesce(sum((x.payload->>'active_ms')::bigint) filter (where x.payload->>'mode' is distinct from 'web_check'), 0),
           count(*) filter (where coalesce((x.payload->>'wall_ms')::bigint, (x.payload->>'active_ms')::bigint)
                                  < coalesce((rush->>(x.payload->>'skill'))::int, (rush->>'default')::int, 3000)),
           count(*)
      into n_chk, n_pr, act, n_rush, n_all
      from events x where x.student_code = p_code and x.kind = 'answer' and x.payload->>'mission_id' = aid
       and (x.ts at time zone 'Asia/Ho_Chi_Minh')::date = day;
    empty := exists(select 1 from events x where x.student_code = p_code and x.kind = 'mission_pool_empty'
                     and x.payload->>'assignment_id' = aid and (x.ts at time zone 'Asia/Ho_Chi_Minh')::date = day);
    -- (1) đủ câu kiểm: mỗi mục được giao có câu kiểm hôm đó, trừ mục đã hết câu chưa gặp
    select count(*) into missing from assignments a, unnest(a.kps) k
     where a.id::text = aid
       and not exists(select 1 from events x where x.student_code = p_code and x.kind = 'answer' and x.payload->>'mission_id' = aid
                        and x.payload->>'mode' = 'web_check' and coalesce(x.payload->>'kp', x.payload->>'skill') = k
                        and (x.ts at time zone 'Asia/Ho_Chi_Minh')::date = day)
       and not exists(select 1 from events x where x.student_code = p_code and x.kind = 'mission_pool_empty'
                        and x.payload->>'assignment_id' = aid and x.payload->>'kp' = k);
    if missing > 0 or n_chk = 0 then raise exception 'no_evidence' using errcode = 'P0001', hint = 'check'; end if;
    -- (2) ≥ 8 câu luyện hoặc ≥ 8 phút; hết câu thì tối thiểu 3
    if not (n_pr >= coalesce((mr->>'min_items')::int, 8)
            or act >= coalesce((mr->>'min_minutes')::int, 8) * 60000
            or (empty and n_pr >= coalesce((mr->>'min_pool')::int, 3))) then
      raise exception 'no_evidence' using errcode = 'P0001', hint = 'few';
    end if;
    -- (3) dưới 20% câu làm vội
    if n_all > 0 and n_rush >= coalesce((mr->>'max_rush')::numeric, 0.2) * n_all then
      raise exception 'no_evidence' using errcode = 'P0001', hint = 'rush';
    end if;
    why := 'Xong nhiệm vụ hôm nay (' || to_char(day, 'DD/MM') || ')';
  elsif p_kind = 'diag' then
    why := 'Làm xong bài dò kiến thức';
  elsif p_kind = 'clc' then
    if not (select clc from students where code = p_code) then raise exception 'not_clc' using errcode = 'P0001'; end if;
    why := 'Làm xong bộ nâng cao CLC';
  end if;

  req := amt; d := amt;
  if (r.daily_capped and amt > 0) or (legacy and p_kind in ('kp_mastered', 'exam_set')) then
    if legacy then day := (ev.ts at time zone 'Asia/Ho_Chi_Minh')::date; cap := 20;
    else
      day := (p_now at time zone 'Asia/Ho_Chi_Minh')::date;
      cap := coalesce((anh__setting('daily_cap'))::int, 9);
    end if;
    select coalesce(sum(delta), 0) into used from star_ledger
     where student_code = p_code and app = 'anh6-hk1' and cap_day = day and delta > 0;
    d := greatest(0, least(amt, cap - used));
    if d < amt then why := why || ' (đủ ' || cap || ' sao luyện đề hôm nay)'; why_code := coalesce(why_code, 'cap'); end if;
  end if;

  insert into star_ledger(student_code, delta, requested, kind, reason, reason_key, cap_day, evidence_cid, created_by, created_at)
  values (p_code, d, req, rec_kind, why, p_reason_key,
          case when (r.daily_capped and amt > 0) or (legacy and p_kind in ('kp_mastered', 'exam_set')) then day end,
          p_evidence_cid, p_by, p_now);

  -- đủ 4 ngày nhiệm vụ trong tuần (T2–CN giờ VN) → +5 một lần
  if p_kind = 'mission' then
    wk := date_trunc('week', day)::date;
    select count(distinct split_part(reason_key, ':', 2)) into wdays from star_ledger
     where student_code = p_code and app = 'anh6-hk1' and kind = 'mission' and reason_key ~ '^mission:[0-9]{4}-[0-9]{2}-[0-9]{2}$'
       and split_part(reason_key, ':', 2)::date between wk and wk + 6;
    if wdays >= coalesce((mr->>'week_days')::int, 4) then
      wamt := (select amount from reward_rules where app = 'anh6-hk1' and kind = 'mission_week');
      insert into star_ledger(student_code, delta, requested, kind, reason, reason_key, created_by, created_at)
      values (p_code, wamt, wamt, 'mission_week', 'Làm đủ ' || wdays || ' ngày nhiệm vụ tuần ' || to_char(wk, 'DD/MM'),
              'week:' || to_char(wk, 'YYYY-MM-DD'), 'system', p_now)
      on conflict (student_code, app, reason_key) do nothing;
      if found then wbonus := wamt; end if;
    end if;
  end if;

  return anh__balance(p_code) || jsonb_build_object('delta', d, 'requested', req, 'duplicate', false, 'reason', why,
    'kind', rec_kind, 'set_kind', case rec_kind when 'exam_set_rec' then 'rec' when 'exam_set_free' then 'free' end,
    'why', why_code, 'week_bonus', wbonus);
end $$;

-- ===================================================================== mục tiêu tuần và lớp
create or replace function anh__goals(p_code text, p_now timestamptz, p_write boolean default true) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare wg jsonb := coalesce(anh__setting('week_goals'), '{}'::jsonb); cg jsonb := coalesce(anh__setting('class_goal'), '{}'::jsonb);
        today date := (p_now at time zone 'Asia/Ho_Chi_Minh')::date; wk date; md int; hm int; ku int; done boolean;
        mem text[]; my2 int; c3 int; ok int; per int; dl date;
begin
  wk := date_trunc('week', today)::date;
  select count(distinct split_part(reason_key, ':', 2)) into md from star_ledger
   where student_code = p_code and app = 'anh6-hk1' and kind = 'mission' and reason_key ~ '^mission:[0-9]{4}-[0-9]{2}-[0-9]{2}$' and split_part(reason_key, ':', 2)::date between wk and wk + 6;
  select count(*) into hm from star_ledger
   where student_code = p_code and app = 'anh6-hk1' and kind = 'paper_home' and reason_key ~ '^home:[0-9]{4}-[0-9]{2}-[0-9]{2}$' and split_part(reason_key, ':', 2)::date between wk and wk + 6;
  select count(*) into ku from star_ledger
   where student_code = p_code and app = 'anh6-hk1' and kind = 'paper_level2'
     and (created_at at time zone 'Asia/Ho_Chi_Minh')::date between wk and wk + 6;
  done := md >= coalesce((wg->>'mission_days')::int, 4) and hm >= coalesce((wg->>'home')::int, 4) and ku >= coalesce((wg->>'kp_up')::int, 2);
  if done and p_write then
    insert into events(student_code, cid, sid, ts, kind, payload)
    values (p_code, 'wg:' || wk, null, p_now, 'week_goal_done', jsonb_build_object('k', 'week_goal_done', 'app', 'anh6-hk1', 'week', wk, 'by', 'server'))
    on conflict (student_code, cid) do nothing;
  end if;

  select coalesce(array_agg(x), '{}') into mem from jsonb_array_elements_text(coalesce(cg->'members', '[]'::jsonb)) x;
  if cardinality(mem) = 0 then
    select coalesce(array_agg(code), '{}') into mem from students where class = 'anh6-hk1' and active and code <> 'A6-99';
  end if;
  per := coalesce((cg->>'per_student_l2')::int, 6);
  dl := coalesce((cg->>'deadline')::date, date '2026-12-27');
  -- mức thạo tính MỘT lần cho em + các bạn trong mục tiêu (view nặng)
  with lv as (select student_code, count(*) filter (where level >= 2) l2, count(*) filter (where level >= 3) l3
                from v_anh_kp_level where student_code = any(mem || p_code) group by 1)
  select coalesce((select l2 from lv where student_code = p_code), 0),
         coalesce((select sum(l3) from lv where student_code = any(mem)), 0),
         (select count(*) from lv where student_code = any(mem) and l2 >= per)
    into my2, c3, ok;
  return jsonb_build_object(
    'week', jsonb_build_object('start', wk, 'end', wk + 6, 'days_left', greatest(0, wk + 6 - today + 1),
      'mission_days', md, 'mission_target', coalesce((wg->>'mission_days')::int, 4),
      'home', hm, 'home_target', coalesce((wg->>'home')::int, 4),
      'kp_up', ku, 'kp_up_target', coalesce((wg->>'kp_up')::int, 2), 'done', done),
    'klass', jsonb_build_object('title', cg->>'title', 'emoji', cg->>'emoji', 'deadline', dl, 'days_left', greatest(0, dl - today + 1),
      'my_l2', my2, 'per_student_l2', per, 'class_l3', c3, 'class_l3_target', coalesce((cg->>'class_l3')::int, 8),
      'students_ok', ok, 'students_total', cardinality(mem), 'member', p_code = any(mem)));
end $$;

-- bản chỉ đọc cho view trang chị: chỉ chị gọi được (em gọi thì trả null)
create or replace function anh__goals_ro(p_code text, p_now timestamptz) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not anh_is_teacher() then return null; end if;
  return anh__goals(p_code, p_now, false);
end $$;

create or replace function anh_goals(p_token text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare c text := anh__student(p_token);
begin
  perform anh__rate(c);
  return anh__goals(c, now());
end $$;

-- ===================================================================== anh_boot (thay 160)
create or replace function anh_boot(p_token text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare c text; s students; today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
begin
  c := anh__student(p_token);
  perform anh__rate(c);
  select * into s from students where code = c;
  return jsonb_build_object(
    'code', c,
    'clc', s.clc,
    'priors', (select jsonb_build_object('suspect_kps', to_jsonb(p.suspect_kps), 'paper', p.paper)
                 from student_priors p where p.student_code = c),
    'stars', anh__balance(c) || jsonb_build_object('recent', coalesce((
        select jsonb_agg(jsonb_build_object('delta', l.delta, 'requested', l.requested, 'kind', l.kind,
                 'reason', l.reason, 'reason_key', l.reason_key, 'at', l.created_at) order by l.created_at desc)
          from (select * from star_ledger where student_code = c and app = 'anh6-hk1'
                order by created_at desc limit 30) l), '[]'::jsonb)),
    'gifts', coalesce((select jsonb_agg(anh__gift_json(g) order by g.owner_code nulls first, g.sort, g.created_at)
                         from gifts g where g.app = 'anh6-hk1' and g.active
                          and (g.owner_code is null or g.owner_code = c)), '[]'::jsonb),
    'redemptions', coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'gift_id', r.gift_id, 'gift', r.gift_snapshot,
                         'stars', r.stars, 'status', r.status, 'requested_at', r.requested_at,
                         'decided_at', r.decided_at, 'legacy_key', r.legacy_key) order by r.requested_at)
                         from redemptions r where r.student_code = c and r.app = 'anh6-hk1'), '[]'::jsonb),
    'settings', coalesce((select jsonb_object_agg(key, value) from app_settings
                           where app = 'anh6-hk1' and key in ('daily_cap','star_vnd','set_n','own_gift_limit','gift_hosts',
                             'review_days','review_slack_hours','set_fresh_days','rush_ms','set_rules',
                             'rules_version','week_goals','class_goal','exam_weights','mission_rules','set_rules_v3')), '{}'::jsonb),
    'rules', coalesce((select jsonb_object_agg(kind, amount) from reward_rules where app = 'anh6-hk1'), '{}'::jsonb),
    'team', null,
    'rate_change', (select payload->'rate' from events where student_code = c and cid = 'rules:3'),   -- 185: {from, to, star_vnd}
    'today_cap', jsonb_build_object('used', (select coalesce(sum(delta), 0) from star_ledger
                                                where student_code = c and app = 'anh6-hk1' and cap_day = today and delta > 0),
                                    'cap', coalesce((anh__setting('daily_cap'))::int, 9)),
    'state_updated_at', (select updated_at from snapshots where student_code = c),
    'server_time', now()
  );
end $$;

-- ===================================================================== sao giấy (hàm chung)
create or replace function anh__paper_stars(p_session text) returns int
language plpgsql security definer set search_path = public, pg_temp as $$
declare n int := 0; r record; exit_amt int;
begin
  select amount into exit_amt from reward_rules where app = 'anh6-hk1' and kind = 'paper_exit';
  if exit_amt is not null then
    for r in
      select ps.student_code from paper_staging ps join paper_items pi on pi.id = ps.item_id
      where pi.session_id = p_session and pi.mode = 'paper_exit' and ps.status = 'confirmed'
      group by 1 having 3 * count(*) filter (where ps.verdict = 'R') >= 2 * count(*)
    loop
      insert into star_ledger (student_code, app, delta, requested, kind, reason, reason_key, created_by)
      values (r.student_code, 'anh6-hk1', exit_amt, exit_amt, 'paper_exit', 'Đạt phiếu cuối buổi ' || p_session, 'paper:' || p_session, 'teacher')
      on conflict do nothing;
      if found then n := n + exit_amt; end if;
    end loop;
  end if;
  for r in select distinct ps.student_code from paper_staging ps join paper_items pi on pi.id = ps.item_id where pi.session_id = p_session loop
    n := n + anh__paper_level_stars(r.student_code);
  end loop;
  return n;
end $$;

create or replace function anh_confirm_paper(p_session text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_sid text := md5('session:' || p_session)::uuid::text; n_ev int;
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
  return jsonb_build_object('session', p_session, 'events', n_ev, 'stars', anh__paper_stars(p_session));
end $$;

create or replace function anh_amend_paper(p_id uuid, p_patch jsonb) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare r paper_staging; s text;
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
  select session_id into s from paper_items where id = r.item_id;
  perform anh__paper_stars(s);   -- sửa làm đạt phiếu cuối / lên mức → cộng; tụt mức thì giữ sao đã cộng
end $$;

-- ===================================================================== trang chị: luật, thi thử, nhật ký sửa
create table if not exists rules_edits (
  id bigserial primary key,
  app text not null default 'anh6-hk1',
  at timestamptz not null default now(),
  by_email text,
  what text not null,          -- 'rule:<kind>' | 'setting:<key>'
  from_value jsonb,
  to_value jsonb
);
alter table rules_edits enable row level security;
drop policy if exists teacher_read on rules_edits;
create policy teacher_read on rules_edits for select to authenticated using (anh_is_teacher());
revoke all on rules_edits from anon, authenticated, public;
grant select on rules_edits to authenticated;

create or replace function anh_set_rule(p_kind text, p_amount int) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare old int;
begin
  perform anh__need_teacher();
  if p_amount is null or abs(p_amount) > 100 then raise exception 'bad_amount' using errcode = 'P0001'; end if;
  select amount into old from reward_rules where app = 'anh6-hk1' and kind = p_kind;
  if not found or p_kind in ('rate_change') then raise exception 'bad_kind' using errcode = 'P0001'; end if;
  update reward_rules set amount = p_amount where app = 'anh6-hk1' and kind = p_kind;
  insert into rules_edits(by_email, what, from_value, to_value) values (auth.jwt()->>'email', 'rule:' || p_kind, to_jsonb(old), to_jsonb(p_amount));
  return jsonb_build_object('kind', p_kind, 'from', old, 'to', p_amount);
end $$;

create or replace function anh_set_setting(p_key text, p_value jsonb) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare old jsonb;
begin
  perform anh__need_teacher();
  if p_key not in ('daily_cap', 'star_vnd', 'week_goals', 'class_goal', 'exam_weights', 'mission_rules') then
    raise exception 'bad_key' using errcode = 'P0001';
  end if;
  if p_key in ('daily_cap', 'star_vnd') and (jsonb_typeof(p_value) <> 'number' or (p_value#>>'{}')::numeric <= 0) then
    raise exception 'bad_value' using errcode = 'P0001';
  end if;
  if p_key in ('week_goals', 'class_goal', 'exam_weights', 'mission_rules') and jsonb_typeof(p_value) <> 'object' then
    raise exception 'bad_value' using errcode = 'P0001';
  end if;
  select value into old from app_settings where app = 'anh6-hk1' and key = p_key;
  insert into app_settings(app, key, value) values ('anh6-hk1', p_key, p_value)
  on conflict (app, key) do update set value = excluded.value;
  insert into rules_edits(by_email, what, from_value, to_value) values (auth.jwt()->>'email', 'setting:' || p_key, old, p_value);
  return jsonb_build_object('key', p_key, 'from', old, 'to', p_value);
end $$;

create or replace function anh_grant_mock(p_code text, p_session text) returns int
language plpgsql security definer set search_path = public, pg_temp as $$
declare amt int;
begin
  perform anh__need_teacher();
  if not exists(select 1 from students where code = p_code) then raise exception 'not_found' using errcode = 'P0001'; end if;
  if coalesce(p_session, '') !~ '^[A-Za-z0-9_-]{1,40}$' then raise exception 'bad_key' using errcode = 'P0001'; end if;
  select amount into amt from reward_rules where app = 'anh6-hk1' and kind = 'paper_mock';
  if amt is null then return 0; end if;
  insert into star_ledger (student_code, app, delta, requested, kind, reason, reason_key, created_by)
  values (p_code, 'anh6-hk1', amt, amt, 'paper_mock', 'Làm đủ đề thi thử ' || p_session, 'mock:' || p_session, 'teacher')
  on conflict do nothing;
  return case when found then amt else 0 end;
end $$;

-- sao mỗi em × tuần × loại (chị xem sao chảy về đâu)
create or replace view v_anh_star_week with (security_invoker = true) as
select l.student_code, date_trunc('week', (l.created_at at time zone 'Asia/Ho_Chi_Minh'))::date as week_start,
       l.kind, count(*) as n, sum(l.delta) as stars
from star_ledger l join students s on s.code = l.student_code
where l.app = 'anh6-hk1' and s.class = 'anh6-hk1'
group by 1, 2, 3;

-- tiến độ mục tiêu cho trang chị (mọi em, tuần hiện tại)
create or replace view v_anh_goals_chi with (security_invoker = true) as
select s.code as student_code, s.code = 'A6-99' as test,
       (g->'week'->>'start')::date as week_start,
       (g->'week'->>'mission_days')::int as mission_days, (g->'week'->>'mission_target')::int as mission_target,
       (g->'week'->>'home')::int as home, (g->'week'->>'home_target')::int as home_target,
       (g->'week'->>'kp_up')::int as kp_up, (g->'week'->>'kp_up_target')::int as kp_up_target,
       (g->'week'->>'done')::boolean as week_done,
       (g->'klass'->>'my_l2')::int as l2_count, (g->'klass'->>'per_student_l2')::int as per_student_l2,
       (g->'klass'->>'class_l3')::int as class_l3, (g->'klass'->>'class_l3_target')::int as class_l3_target,
       (g->'klass'->>'students_ok')::int as students_ok, (g->'klass'->>'deadline')::date as deadline,
       (select count(*) from v_anh_kp_level l where l.student_code = s.code and l.level >= 3)::int as l3_count
from students s, lateral (select anh__goals_ro(s.code, now()) g) x
where s.class = 'anh6-hk1' and s.active
  and (s.code = 'A6-99'
       or s.code in (select jsonb_array_elements_text(coalesce(cg.value->'members', '[]'::jsonb)) from app_settings cg
                      where cg.app = 'anh6-hk1' and cg.key = 'class_goal')
       or not exists(select 1 from app_settings cg where cg.app = 'anh6-hk1' and cg.key = 'class_goal' and cg.value ? 'members'));

-- ===================================================================== quyền
revoke all on function anh__is_review(jsonb), anh__set_eval3(text, text, text), anh__mission_state(text, date),
  anh__recommend(text, date), anh__goals(text, timestamptz, boolean), anh__paper_stars(text) from public, anon, authenticated;
revoke all on function anh__goals_ro(text, timestamptz) from public, anon;
grant execute on function anh__goals_ro(text, timestamptz) to authenticated;   -- tự kiểm chị bên trong
revoke all on function anh_recommend(text), anh_goals(text), anh_set_rule(text, int), anh_set_setting(text, jsonb),
  anh_grant_mock(text, text) from public, anon;
grant execute on function anh_recommend(text), anh_goals(text), anh_set_rule(text, int), anh_set_setting(text, jsonb),
  anh_grant_mock(text, text) to authenticated;
grant execute on function anh__is_review(jsonb) to authenticated;   -- dùng trong view (security_invoker)
revoke all on v_anh_star_week, v_anh_goals_chi from anon, public;
grant select on v_anh_star_week, v_anh_goals_chi to authenticated;
