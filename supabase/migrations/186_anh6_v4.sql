-- 186 · T-027 bản 4 (2 trụ) — M1. Spec: anh6/t027-v2/T027_v4_HAI_TRU.md; hợp đồng + quyết định của chị: anh6/t027-v2/V4_CONTRACT.md.
--  * Nhiệm vụ mỗi ngày tự sinh từ hàng luyện (không cần chị duyệt), 3 phần ①②③ mỗi phần +1, rương +2, chuỗi tuần 3/5 ngày +5/+5.
--  * Luật đếm "hoài nghi" (thay độ chắc): 3 câu chưa gặp đúng ngay liên tiếp, tự gõ, không vội, rải ≥ 2 ngày; đứt chuỗi có tính
--    (câu kiểm/ôn/giấy, ≥ 2 câu đề trong 7 ngày) → 3 bậc: về 0 · cần 4 + ôn lý thuyết · cờ "cần chị giảng".
--  * Bộ đề: gợi ý 2 / tự chọn 1, trần 6, "sao chờ" khi chưa mở rương hôm nay.
--  * Bài viết không sao; ôn không sao riêng (nằm trong phần ①); mức 2/3 cộng khi em mở web.

-- ===================================================================== luật, thiết lập
alter table star_ledger add column if not exists pending boolean not null default false;

insert into reward_rules (app, kind, amount, daily_capped, evidence_kind, key_pattern) values
  ('anh6-hk1', 'mis_p1',        1, false, 'mission_part', '^p1:[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
  ('anh6-hk1', 'mis_p2',        1, false, 'mission_part', '^p2:[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
  ('anh6-hk1', 'mis_p3',        1, false, 'mission_part', '^p3:[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
  ('anh6-hk1', 'chest',         2, false, null, '^chest:[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
  ('anh6-hk1', 'streak3',       5, false, null, '^wk3:[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
  ('anh6-hk1', 'streak5',       5, false, null, '^wk5:[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
  ('anh6-hk1', 'exam_set_rec',  2, true,  null, '^set:[0-9]{10,16}$'),
  ('anh6-hk1', 'exam_set_free', 1, true,  null, '^set:[0-9]{10,16}$')
on conflict (app, kind) do update set amount = excluded.amount, daily_capped = excluded.daily_capped,
  evidence_kind = excluded.evidence_kind, key_pattern = excluded.key_pattern;
update reward_rules set amount = 0 where app = 'anh6-hk1' and kind in ('review', 'mission', 'mission_week', 'paper_home', 'kp_mastered', 'lapse', 'exam_set_bonus');
update reward_rules set daily_capped = false where app = 'anh6-hk1' and kind = 'review';   -- không sao → không tính trần

insert into app_settings(key, value) values
  ('daily_cap', '6'),
  ('rules_version', '4'),
  ('v4_since', to_jsonb(now())),     -- event kp_mastered trước mốc này = "thạo" kiểu cũ (độ chắc)
  ('v4_grandfather', 'false'),        -- false: KHÔNG công nhận thạo cũ là "chắc" (chị nghi thạo giả); true thì công nhận
  ('mission_v4', '{"checks":3,"reviews":5,"practice_kps":3,"p2_items":8,"p2_minutes":7,"p3_items":5,"max_rush":0.2,"writing_days":[3,5],"exam_reopen":2,"window_days":7}')
on conflict (app, key) do update set value = excluded.value;

-- ===================================================================== trạng thái từng mục (luật đếm)
-- Trả {KP: {chain, need, days, solid, solid_at, stage, due, breaks7, lesson, flag, reopened, diag, last_wrong14, …}}
create or replace function anh__kp_state(p_code text, p_now timestamptz) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  e record; st jsonb := '{}'; s jsonb; kp text; item text; mode text; ok boolean; seen jsonb := '{}';
  rush jsonb := coalesce(anh__setting('rush_ms'), '{}'::jsonb); lim int; rushed boolean; typed boolean;
  unsup boolean; is_exam boolean; is_paper boolean; d date; need int; chain int; days jsonb; br jsonb; ex jsonb;
  since timestamptz := coalesce((anh__setting('v4_since')#>>'{}')::timestamptz, 'infinity');
  phon text[] := coalesce((select array_agg(code) from kps where app = 'anh6-hk1' and kind = 'phon'), '{}');
  w int := coalesce((anh__setting('mission_v4')->>'window_days')::int, 7);
  reo int := coalesce((anh__setting('mission_v4')->>'exam_reopen')::int, 2);
  out jsonb := '{}'; k text; b7 int; lastl timestamptz; b2 timestamptz; lastb timestamptz;
  webkp text[] := coalesce((select array_agg(code) from kps where app = 'anh6-hk1' and code not in ('ART', 'WFX', 'VOCR')), '{}');
  grand boolean := coalesce((anh__setting('v4_grandfather')#>>'{}')::boolean, false);
begin
  for e in
    select ev.id, ev.ts, ev.kind, ev.payload p from events ev
     where ev.student_code = p_code and ev.ts <= p_now
       and ev.kind in ('answer', 'kp_mastered', 'lesson_view', 'diag_kp_result')
     order by ev.ts, ev.id
  loop
    if e.kind = 'diag_kp_result' then
      kp := e.p->>'kp'; if kp is null then continue; end if;
      s := coalesce(st->kp, '{}'); st := jsonb_set(st, array[kp], s || jsonb_build_object('diag', e.p->>'status'));
      continue;
    elsif e.kind = 'lesson_view' then
      kp := e.p->>'kp'; if kp is null then continue; end if;
      s := coalesce(st->kp, '{}'); st := jsonb_set(st, array[kp], s || jsonb_build_object('lesson_at', e.ts));
      continue;
    elsif e.kind = 'kp_mastered' then
      kp := e.p->>'kp'; if kp is null or e.ts >= since or not grand or not kp = any(webkp) then continue; end if;
      s := coalesce(st->kp, '{}');
      if not coalesce((s->>'solid')::boolean, false) then
        st := jsonb_set(st, array[kp], s || jsonb_build_object('solid', true, 'solid_at', e.ts, 'stage', 1, 'rev_base', e.ts,
                                                               'chain', 0, 'days', '[]'::jsonb));
      end if;
      continue;
    end if;

    -- answer
    item := e.p->>'id';
    kp := coalesce(e.p->>'kp', e.p->'kps'->>0,
                   case when e.p->>'mode' in ('kp', 'review', 'web_check', 'vocab') then e.p->>'skill' end);
    if item is not null and seen ? item then continue; end if;          -- câu đã gặp: không bao giờ tính
    if item is not null then seen := seen || jsonb_build_object(item, true); end if;
    mode := e.p->>'mode';
    if kp is null or mode = 'diag' or mode = 'vocab' or not kp = any(webkp) then continue; end if;   -- chỉ mục kiến thức (không dạng đề)
    is_paper := e.p->>'source' = 'paper';
    is_exam := mode in ('exam', 'mock');
    unsup := mode in ('web_check', 'review') or (is_paper and not coalesce((e.p->>'theory_visible')::boolean, false));
    ok := case when is_paper then e.p->>'verdict' = 'R' else coalesce((e.p->>'first')::boolean, false) end;
    if is_paper and e.p->>'verdict' = 'X' then continue; end if;
    lim := coalesce((rush->>(e.p->>'skill'))::int, (rush->>'default')::int, 3000);
    rushed := not is_paper and mode <> 'web_check'
              and coalesce((e.p->>'wall_ms')::bigint, (e.p->>'active_ms')::bigint, 999999) < lim;
    typed := coalesce(e.p->>'item_t', case when is_paper then 'txt' when mode in ('kp', 'web_check', 'review') then 'txt' end) in ('txt', 'ord', 'fill')
             or kp = any(phon);
    d := (e.ts at time zone 'Asia/Ho_Chi_Minh')::date;
    s := coalesce(st->kp, '{}');
    chain := coalesce((s->>'chain')::int, 0); days := coalesce(s->'days', '[]'); br := coalesce(s->'breaks', '[]'); ex := coalesce(s->'exam_wrong', '[]');
    need := case when (select count(*) from jsonb_array_elements_text(br) x where x::timestamptz > e.ts - make_interval(days => w)) >= 2 then 4 else 3 end;

    if ok then
      if not rushed and typed then
        chain := chain + 1;
        if not days ? d::text then days := days || to_jsonb(d::text); end if;
        if not coalesce((s->>'solid')::boolean, false) and chain >= need and jsonb_array_length(days) >= 2 then
          s := s || jsonb_build_object('solid', true, 'solid_at', e.ts, 'stage', 1, 'rev_base', e.ts);
        end if;
      end if;
      -- câu ôn đúng → lên bậc ôn
      if coalesce((s->>'solid')::boolean, false) and anh__is_review(e.p) then
        if coalesce((s->>'stage')::int, 1) = 1 then s := s || jsonb_build_object('stage', 2, 'rev_base', e.ts);
        elsif (s->>'stage')::int = 2 then s := s || jsonb_build_object('stage', 3); end if;
      end if;
    else
      if is_exam then
        ex := ex || to_jsonb(e.ts);
        if (select count(*) from jsonb_array_elements_text(ex) x where x::timestamptz > e.ts - make_interval(days => w)) >= reo then
          s := s || jsonb_build_object('reopened_at', e.ts);
          if chain >= 1 or coalesce((s->>'solid')::boolean, false) then br := br || to_jsonb(e.ts); end if;
          s := s || jsonb_build_object('solid', false);
        end if;
      elsif unsup then
        if chain >= 1 or coalesce((s->>'solid')::boolean, false) then br := br || to_jsonb(e.ts); end if;
        s := s || jsonb_build_object('solid', false, 'broke_at', e.ts);
      end if;
      chain := 0; days := '[]';
      s := s || jsonb_build_object('last_wrong', e.ts, 'wrongs', coalesce(s->'wrongs', '[]') || to_jsonb(e.ts));
    end if;
    st := jsonb_set(st, array[kp], s || jsonb_build_object('chain', chain, 'days', days, 'breaks', br, 'exam_wrong', ex));
  end loop;

  -- kết quả gọn cho web/chị
  for k, s in select * from jsonb_each(st) loop
    b7 := (select count(*) from jsonb_array_elements_text(coalesce(s->'breaks', '[]')) x where x::timestamptz > p_now - make_interval(days => w));
    lastl := (s->>'lesson_at')::timestamptz;
    lastb := (select max(x::timestamptz) from jsonb_array_elements_text(coalesce(s->'breaks', '[]')) x);
    b2 := (select x::timestamptz from jsonb_array_elements_text(coalesce(s->'breaks', '[]')) x
            where x::timestamptz > p_now - make_interval(days => w) order by 1 offset 1 limit 1);   -- lần đứt thứ 2 trong cửa sổ
    out := out || jsonb_build_object(k, jsonb_build_object(
      'chain', coalesce((s->>'chain')::int, 0),
      'need', case when b7 >= 2 then 4 else 3 end,
      'days', jsonb_array_length(coalesce(s->'days', '[]')),
      'solid', coalesce((s->>'solid')::boolean, false),
      'solid_at', s->'solid_at',
      'stage', case when coalesce((s->>'solid')::boolean, false) then coalesce((s->>'stage')::int, 1) end,
      'due', case when coalesce((s->>'solid')::boolean, false) and coalesce((s->>'stage')::int, 1) = 1
                    then (s->>'rev_base')::timestamptz + anh__due_after(2)
                  when coalesce((s->>'solid')::boolean, false) and (s->>'stage')::int = 2
                    then (s->>'rev_base')::timestamptz + anh__due_after(3) end,
      'breaks7', b7,
      'lesson', b7 >= 2 and (lastl is null or (b2 is not null and lastl < b2)),
      'flag', b7 >= 3 and lastl is not null and lastb > lastl,
      'reopened', (s->>'reopened_at') is not null and (s->>'reopened_at')::timestamptz > p_now - make_interval(days => w)
                  and not coalesce((s->>'solid')::boolean, false),
      'broke', (s->>'broke_at') is not null and not coalesce((s->>'solid')::boolean, false),
      'diag', s->>'diag',
      'wrong14', (select count(*) from jsonb_array_elements_text(coalesce(s->'wrongs', '[]')) x where x::timestamptz > p_now - interval '14 days'),
      'last_wrong', s->'last_wrong'));
  end loop;
  return out;
end $$;

-- ===================================================================== hàng luyện + kế hoạch trong ngày
create or replace function anh__queue(p_code text, p_day date, p_state jsonb) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare clc boolean := (select clc from students where code = p_code); res jsonb;
begin
  with act as (    -- mục web của em (bỏ mục chỉ dùng cho giấy / từ vựng; CLC chỉ khi em CLC)
    select code, sort from kps where app = 'anh6-hk1' and code not in ('ART', 'WFX', 'VOCR') and (scope <> 'clc' or clc)
  ), asg as (
    select distinct unnest(a.kps) kp from assignments a
     where a.student_code = p_code and a.channel = 'web' and a.status = 'active' and p_day between a.start_on and a.end_on
  ), c as (
    select a.code kp, a.sort, p_state->a.code s,
      (a.code in (select kp from asg)) as r_asg,
      coalesce((p_state->a.code->>'reopened')::boolean, false) as r_exam,
      (p_state->a.code->>'diag' in ('HONG', 'CHUA', 'AU') and not coalesce((p_state->a.code->>'solid')::boolean, false)) as r_diag,
      coalesce((p_state->a.code->>'broke')::boolean, false) as r_break,
      coalesce((p_state->a.code->>'solid')::boolean, false) as solid,
      coalesce((p_state->a.code->>'wrong14')::int, 0) as w14
    from act a
  )
  select coalesce(jsonb_agg(jsonb_build_object('kp', kp, 'reasons',
           to_jsonb(array_remove(array[case when r_asg then 'assigned' end, case when r_exam then 'exam' end,
                                       case when r_diag then 'diag' end, case when r_break then 'break' end], null)))
           order by case when r_asg then 0 when r_exam then 1 else 2 end, (1 + w14) desc, sort), '[]')
    into res
    from c where r_asg or r_exam or r_diag or r_break;
  if jsonb_array_length(res) = 0 then   -- A2: chắc trên web nhưng giấy < 2, rồi mục chưa chắc
    select coalesce(jsonb_agg(jsonb_build_object('kp', a.code, 'reasons', '["fallback"]'::jsonb)
             order by case when coalesce((p_state->a.code->>'solid')::boolean, false) then 0 else 1 end, a.sort), '[]')
      into res
      from (select code, sort from kps where app = 'anh6-hk1' and code not in ('ART', 'WFX', 'VOCR') and (scope <> 'clc' or clc)) a
      left join v_anh_kp_level l on l.student_code = p_code and l.kp = a.code
     where coalesce(l.level, 0) < 2;
  end if;
  return res;
end $$;

create or replace function anh__plan(p_code text, p_day date, p_now timestamptz) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare pl jsonb; mv jsonb := coalesce(anh__setting('mission_v4'), '{}'::jsonb); st jsonb; q jsonb; wk boolean; prac jsonb; chk jsonb; rev jsonb;
        asg text[]; n int; off int; picked text[] := '{}'; x jsonb;
begin
  select payload into pl from events where student_code = p_code and cid = 'plan:' || p_day;
  if pl is not null then return pl; end if;
  st := anh__kp_state(p_code, p_now);
  q := anh__queue(p_code, p_day, st);
  wk := extract(isodow from p_day) in (6, 7);
  -- mục chị giao: xoay vòng tối đa practice_kps mục/ngày
  select array_agg(qq->>'kp') into asg from jsonb_array_elements(q) qq where qq->'reasons' ? 'assigned';
  n := coalesce(cardinality(asg), 0);
  if n > 0 then
    off := ((p_day - date '2026-01-05') * coalesce((mv->>'practice_kps')::int, 3)) % n;
    if off < 0 then off := off + n; end if;
    for i in 0 .. least(n, coalesce((mv->>'practice_kps')::int, 3)) - 1 loop
      picked := picked || asg[1 + ((off + i) % n)];
    end loop;
  end if;
  for x in select * from jsonb_array_elements(q) loop
    exit when cardinality(picked) >= coalesce((mv->>'practice_kps')::int, 3);
    if not (x->>'kp') = any(picked) and not (x->'reasons' ? 'assigned') then picked := picked || (x->>'kp'); end if;
  end loop;
  prac := to_jsonb(picked);
  chk := (select coalesce(jsonb_agg(jsonb_build_object('kp', k, 'reason',
            (select y->'reasons'->>0 from jsonb_array_elements(q) y where y->>'kp' = k limit 1))), '[]')
          from unnest(picked[1:coalesce((mv->>'checks')::int, 3)]) k);
  rev := (select coalesce(jsonb_agg(jsonb_build_object('kp', key, 'stage', (value->>'stage')::int + 1) order by (value->>'due')::timestamptz), '[]')
          from (select key, value from jsonb_each(st)
                 where coalesce((value->>'solid')::boolean, false) and (value->>'due') is not null
                   and (value->>'due')::timestamptz <= p_now
                 order by (value->>'due')::timestamptz limit coalesce((mv->>'reviews')::int, 5)) r);
  pl := jsonb_build_object('k', 'mission_plan', 'app', 'anh6-hk1', 'day', p_day, 'weekend', wk,
          'parts', case when wk then '[1,3]'::jsonb else '[1,2,3]'::jsonb end,
          'checks', chk, 'reviews', rev, 'practice', case when wk then '[]'::jsonb else prac end, 'queue', q, 'by', 'server');
  insert into events(student_code, cid, sid, ts, kind, payload) values (p_code, 'plan:' || p_day, null, p_now, 'mission_plan', pl)
  on conflict (student_code, cid) do nothing;
  select payload into pl from events where student_code = p_code and cid = 'plan:' || p_day;
  return pl;
end $$;

-- ===================================================================== rương + chuỗi tuần + cộng sao chờ
create or replace function anh__chest(p_code text, p_day date, p_now timestamptz) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare pl jsonb; amt int; cb int := 0; sb int := 0; cv int := 0; wk date := date_trunc('week', p_day)::date; nd int;
begin
  select payload into pl from events where student_code = p_code and cid = 'plan:' || p_day;
  if pl is null then return '{}'; end if;
  if exists(select 1 from jsonb_array_elements_text(pl->'parts') pt
             where not exists(select 1 from star_ledger where student_code = p_code and app = 'anh6-hk1'
                                and reason_key = 'p' || pt || ':' || p_day)) then
    return '{}';
  end if;
  amt := (select amount from reward_rules where app = 'anh6-hk1' and kind = 'chest');
  insert into star_ledger(student_code, delta, requested, kind, reason, reason_key, created_by, created_at)
  values (p_code, amt, amt, 'chest', 'Rương hôm nay (' || to_char(p_day, 'DD/MM') || ')', 'chest:' || p_day, 'system', p_now)
  on conflict (student_code, app, reason_key) do nothing;
  if not found then return '{}'; end if;
  cb := amt;
  with u as (update star_ledger set delta = requested, pending = false
              where student_code = p_code and app = 'anh6-hk1' and pending and cap_day = p_day returning requested)
  select coalesce(sum(requested), 0) into cv from u;
  select count(*) into nd from star_ledger where student_code = p_code and app = 'anh6-hk1' and kind = 'chest'
     and reason_key ~ '^chest:[0-9]{4}-[0-9]{2}-[0-9]{2}$' and split_part(reason_key, ':', 2)::date between wk and wk + 6;
  if nd >= 3 then
    amt := (select amount from reward_rules where app = 'anh6-hk1' and kind = 'streak3');
    insert into star_ledger(student_code, delta, requested, kind, reason, reason_key, created_by, created_at)
    values (p_code, amt, amt, 'streak3', 'Chuỗi 3 ngày có rương (tuần ' || to_char(wk, 'DD/MM') || ')', 'wk3:' || wk, 'system', p_now)
    on conflict (student_code, app, reason_key) do nothing;
    if found then sb := sb + amt; end if;
  end if;
  if nd >= 5 then
    amt := (select amount from reward_rules where app = 'anh6-hk1' and kind = 'streak5');
    insert into star_ledger(student_code, delta, requested, kind, reason, reason_key, created_by, created_at)
    values (p_code, amt, amt, 'streak5', 'Chuỗi 5 ngày có rương (tuần ' || to_char(wk, 'DD/MM') || ')', 'wk5:' || wk, 'system', p_now)
    on conflict (student_code, app, reason_key) do nothing;
    if found then sb := sb + amt; end if;
  end if;
  return jsonb_build_object('chest', cb, 'streak', sb, 'converted', cv);
end $$;

-- ===================================================================== nhận sao (thay 184)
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
  mv jsonb := coalesce(anh__setting('mission_v4'), '{}'::jsonb); pl jsonb; part int; pend boolean := false; ch jsonb := '{}';
begin
  select * into r from reward_rules where app = 'anh6-hk1' and kind = p_kind;
  if r.kind is null or p_kind in ('chest', 'streak3', 'streak5', 'exam_set_bonus', 'exam_set_rec', 'exam_set_free', 'lapse', 'mission_week', 'rate_change',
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
      -- bản 4: không còn 0 sao vì chưa xong nhiệm vụ; thay bằng sao chờ (xem dưới)
      if (se->>'n')::int = 0 or (se->>'counted')::int < ceil(coalesce((anh__setting('set_rules_v3')->>'counted_min')::numeric, 0.7) * (se->>'n')::int) then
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
  elsif p_kind in ('mis_p1', 'mis_p2', 'mis_p3') then
    -- bản 4: từng phần của nhiệm vụ hôm nay, kiểm theo kế hoạch đã chốt của ngày đó (event plan:<ngày>)
    part := right(p_kind, 1)::int;
    day := split_part(p_reason_key, ':', 2)::date;
    if ev.payload->>'day' is distinct from day::text
       or day not between (p_now at time zone 'Asia/Ho_Chi_Minh')::date - 1 and (p_now at time zone 'Asia/Ho_Chi_Minh')::date + 1 then
      raise exception 'no_evidence' using errcode = 'P0001';
    end if;
    select payload into pl from events where student_code = p_code and cid = 'plan:' || day;
    if pl is null or not (pl->'parts') @> to_jsonb(part) then raise exception 'no_evidence' using errcode = 'P0001', hint = 'not_planned'; end if;
    if part = 1 then
      select count(*) into missing from (
        select c->>'kp' k from jsonb_array_elements(pl->'checks') c
        union select r2->>'kp' from jsonb_array_elements(pl->'reviews') r2) x
       where not exists(select 1 from events a where a.student_code = p_code and a.kind = 'answer' and a.payload->>'mode' = 'web_check'
                          and coalesce(a.payload->>'kp', a.payload->>'skill') = x.k
                          and coalesce(a.payload->>'day', ((a.ts at time zone 'Asia/Ho_Chi_Minh')::date)::text) = day::text)
         and not exists(select 1 from events a where a.student_code = p_code and a.kind = 'mission_pool_empty' and a.payload->>'kp' = x.k
                          and coalesce(a.payload->>'day', ((a.ts at time zone 'Asia/Ho_Chi_Minh')::date)::text) = day::text);
      if missing > 0 then raise exception 'no_evidence' using errcode = 'P0001', hint = 'check'; end if;
      why := 'Nhiệm vụ ① Kiểm và ôn';
    elsif part = 2 then
      select count(*), coalesce(sum((a.payload->>'active_ms')::bigint), 0),
             count(*) filter (where coalesce((a.payload->>'wall_ms')::bigint, (a.payload->>'active_ms')::bigint)
                                    < coalesce((rush->>(a.payload->>'skill'))::int, (rush->>'default')::int, 3000))
        into n_pr, act, n_rush
        from events a where a.student_code = p_code and a.kind = 'answer' and a.payload->>'part' = '2'
         and coalesce(a.payload->>'day', ((a.ts at time zone 'Asia/Ho_Chi_Minh')::date)::text) = day::text;
      empty := not exists(select 1 from jsonb_array_elements_text(pl->'practice') k
                           where not exists(select 1 from events a where a.student_code = p_code and a.kind = 'mission_pool_empty'
                                              and a.payload->>'kp' = k
                                              and coalesce(a.payload->>'day', ((a.ts at time zone 'Asia/Ho_Chi_Minh')::date)::text) = day::text));
      if not (n_pr >= coalesce((mv->>'p2_items')::int, 8) or act >= coalesce((mv->>'p2_minutes')::int, 7) * 60000 or empty) then
        raise exception 'no_evidence' using errcode = 'P0001', hint = 'few';
      end if;
      if n_pr > 0 and n_rush >= coalesce((mv->>'max_rush')::numeric, 0.2) * n_pr then
        raise exception 'no_evidence' using errcode = 'P0001', hint = 'rush';
      end if;
      why := 'Nhiệm vụ ② Luyện chỗ hổng';
    else
      select count(*) into n_pr from events a where a.student_code = p_code and a.kind = 'answer' and a.payload->>'part' = '3'
         and coalesce(a.payload->>'day', ((a.ts at time zone 'Asia/Ho_Chi_Minh')::date)::text) = day::text;
      if n_pr < coalesce((mv->>'p3_items')::int, 5)
         and not exists(select 1 from events a where a.student_code = p_code and a.kind = 'mission_pool_empty' and a.payload->>'kp' = 'VOCAB'
                          and coalesce(a.payload->>'day', ((a.ts at time zone 'Asia/Ho_Chi_Minh')::date)::text) = day::text) then
        raise exception 'no_evidence' using errcode = 'P0001', hint = 'few';
      end if;
      why := 'Nhiệm vụ ③ Từ vựng';
    end if;
    why := why || ' (' || to_char(day, 'DD/MM') || ')';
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
    -- sao chờ cũng chiếm chỗ trong trần
    select coalesce(sum(case when pending then requested else delta end), 0) into used from star_ledger
     where student_code = p_code and app = 'anh6-hk1' and cap_day = day and (delta > 0 or pending);
    d := greatest(0, least(amt, cap - used));
    if d < amt then why := why || ' (đủ ' || cap || ' sao luyện đề hôm nay)'; why_code := coalesce(why_code, 'cap'); end if;
  end if;
  -- bản 4: bộ đề làm khi chưa mở rương hôm nay → sao chờ (cộng khi rương mở trong ngày)
  if p_kind = 'exam_set' and not legacy and d > 0
     and not exists(select 1 from star_ledger where student_code = p_code and app = 'anh6-hk1' and reason_key = 'chest:' || day) then
    pend := true; why := why || ' (chờ: xong nhiệm vụ hôm nay để nhận)';
  end if;

  insert into star_ledger(student_code, delta, requested, kind, reason, reason_key, cap_day, evidence_cid, created_by, created_at, pending)
  values (p_code, case when pend then 0 else d end, case when pend then d else req end, rec_kind, why, p_reason_key,
          case when (r.daily_capped and amt > 0) or (legacy and p_kind in ('kp_mastered', 'exam_set')) then day end,
          p_evidence_cid, p_by, p_now, pend);
  if p_kind in ('mis_p1', 'mis_p2', 'mis_p3') then ch := anh__chest(p_code, day, p_now); end if;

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
    'why', why_code, 'week_bonus', wbonus, 'pending', pend,
    'chest', coalesce((ch->>'chest')::int, 0), 'streak', coalesce((ch->>'streak')::int, 0), 'converted', coalesce((ch->>'converted')::int, 0));
end $$;


-- ===================================================================== nhiệm vụ hôm nay cho web
create or replace function anh_today(p_token text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare c text := anh__student(p_token); now_ timestamptz := now(); d date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
        pl jsonb; st jsonb; q jsonb; ks jsonb := '{}'; k text; v jsonb; mv jsonb := coalesce(anh__setting('mission_v4'), '{}'::jsonb);
        wk date := date_trunc('week', d)::date; pa assignments;
begin
  perform anh__rate(c);
  pl := anh__plan(c, d, now_);
  st := anh__kp_state(c, now_);
  q := anh__queue(c, d, st);
  for k, v in select * from jsonb_each(st) loop
    ks := ks || jsonb_build_object(k, v || jsonb_build_object(
      'in_queue', exists(select 1 from jsonb_array_elements(q) x where x->>'kp' = k),
      'reasons', coalesce((select x->'reasons' from jsonb_array_elements(q) x where x->>'kp' = k limit 1), '[]'::jsonb)));
  end loop;
  for v in select * from jsonb_array_elements(q) loop          -- mục trong hàng luyện mà chưa có dữ liệu
    if not ks ? (v->>'kp') then
      ks := ks || jsonb_build_object(v->>'kp', jsonb_build_object('chain', 0, 'need', 3, 'days', 0, 'solid', false, 'breaks7', 0,
              'lesson', false, 'flag', false, 'in_queue', true, 'reasons', v->'reasons'));
    end if;
  end loop;
  select * into pa from assignments a where a.student_code = c and a.channel = 'paper' and a.status = 'active' and d between a.start_on and a.end_on
   order by a.start_on desc limit 1;
  return jsonb_build_object(
    'day', d, 'weekend', (pl->>'weekend')::boolean, 'parts', pl->'parts',
    'checks', pl->'checks', 'reviews', pl->'reviews', 'practice', pl->'practice',
    'kp_state', ks,
    'writing', jsonb_build_object('due', extract(isodow from d)::int in (select jsonb_array_elements_text(coalesce(mv->'writing_days', '[3,5]'))::int),
                                  'prompt', coalesce(pa.spec->>'prompt', 'Viết 3 câu dùng đúng phần em vừa luyện hôm nay.')),
    'assigned', (select jsonb_build_object('id', a.id, 'kps', a.kps, 'finish_prompt', a.spec->>'finish_prompt') from assignments a
                  where a.student_code = c and a.channel = 'web' and a.status = 'active' and d between a.start_on and a.end_on
                  order by a.start_on desc limit 1),
    'done', jsonb_build_object(
       'p1', exists(select 1 from star_ledger where student_code = c and app = 'anh6-hk1' and reason_key = 'p1:' || d),
       'p2', exists(select 1 from star_ledger where student_code = c and app = 'anh6-hk1' and reason_key = 'p2:' || d),
       'p3', exists(select 1 from star_ledger where student_code = c and app = 'anh6-hk1' and reason_key = 'p3:' || d),
       'chest', exists(select 1 from star_ledger where student_code = c and app = 'anh6-hk1' and reason_key = 'chest:' || d)),
    'pending', coalesce((select jsonb_agg(jsonb_build_object('reason_key', reason_key, 'requested', requested, 'kind', kind,
                                 'day', cap_day, 'reason', reason) order by created_at)
                         from star_ledger where student_code = c and app = 'anh6-hk1' and pending and cap_day >= d - 6), '[]'),
    'week', jsonb_build_object(
       'chest_days', (select count(*) from star_ledger where student_code = c and app = 'anh6-hk1' and kind = 'chest'
                        and reason_key ~ '^chest:[0-9]{4}-[0-9]{2}-[0-9]{2}$' and split_part(reason_key, ':', 2)::date between wk and wk + 6),
       'streak3', exists(select 1 from star_ledger where student_code = c and app = 'anh6-hk1' and reason_key = 'wk3:' || wk),
       'streak5', exists(select 1 from star_ledger where student_code = c and app = 'anh6-hk1' and reason_key = 'wk5:' || wk)),
    'seen_items', coalesce((select jsonb_agg(distinct e.payload->>'id') from events e
                            where e.student_code = c and e.kind = 'answer' and e.payload ? 'id'), '[]'),
    'levels', coalesce((select jsonb_object_agg(l.kp, l.level) from v_anh_kp_level l where l.student_code = c), '{}'),
    'kp_info', coalesce((select jsonb_object_agg(k2.code, jsonb_build_object('name', k2.name, 'kind', k2.kind, 'scope', k2.scope))
                         from kps k2 where k2.app = 'anh6-hk1'), '{}'));
end $$;

-- ===================================================================== anh_boot (thay 184): cộng mức 2/3 khi mở web
create or replace function anh_boot(p_token text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare c text; s students; today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
begin
  c := anh__student(p_token);
  perform anh__rate(c);
  perform anh__paper_level_stars(c);   -- bản 4: mức 2/3 lên nhờ câu kiểm web được cộng khi em mở web (không cần chờ bài giấy)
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
                             'rules_version','week_goals','class_goal','exam_weights','mission_rules','set_rules_v3','mission_v4')), '{}'::jsonb),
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


-- ===================================================================== trang chị: hàng luyện + cờ "cần chị giảng"
create or replace function anh__kp_state_ro(p_code text) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare st jsonb; q jsonb; d date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
begin
  if not anh_is_teacher() then return null; end if;
  st := anh__kp_state(p_code, now());
  q := anh__queue(p_code, d, st);
  return jsonb_build_object('state', st, 'queue', q);
end $$;

create or replace view v_anh_kp_state_chi with (security_invoker = true) as
with s as (
  select st.code, anh__kp_state_ro(st.code) x from students st
   where st.class = 'anh6-hk1' and st.active
     and (st.code = 'A6-99'
          or st.code in (select jsonb_array_elements_text(coalesce(cg.value->'members', '[]'::jsonb)) from app_settings cg
                          where cg.app = 'anh6-hk1' and cg.key = 'class_goal'))
), kp as (
  select s.code, k.key kp, k.value v, s.x from s, jsonb_each(coalesce(s.x->'state', '{}')) k
  union
  select s.code, q->>'kp', '{}'::jsonb, s.x from s, jsonb_array_elements(coalesce(s.x->'queue', '[]')) q
   where not coalesce(s.x->'state', '{}') ? (q->>'kp')
)
select code as student_code, kp,
  coalesce((v->>'chain')::int, 0) as chain, coalesce((v->>'need')::int, 3) as need,
  coalesce((v->>'solid')::boolean, false) as solid, coalesce((v->>'breaks7')::int, 0) as breaks7,
  coalesce((v->>'lesson')::boolean, false) as lesson, coalesce((v->>'flag')::boolean, false) as flag,
  exists(select 1 from jsonb_array_elements(coalesce(x->'queue', '[]')) q where q->>'kp' = kp) as in_queue,
  (select q->'reasons' from jsonb_array_elements(coalesce(x->'queue', '[]')) q where q->>'kp' = kp limit 1) as reasons,
  v->>'diag' as diag
from kp;

-- ===================================================================== quyền
revoke all on function anh__kp_state(text, timestamptz), anh__queue(text, date, jsonb), anh__plan(text, date, timestamptz),
  anh__chest(text, date, timestamptz) from public, anon, authenticated;
revoke all on function anh_today(text), anh__kp_state_ro(text) from public, anon;
grant execute on function anh_today(text) to authenticated;
grant execute on function anh__kp_state_ro(text) to authenticated;   -- tự kiểm chị bên trong
revoke all on v_anh_kp_state_chi from anon, public;
grant select on v_anh_kp_state_chi to authenticated;
