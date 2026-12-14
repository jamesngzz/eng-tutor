-- (14/12) CHƯA CHẠY trên project thật, trùng số 180 với 180_anh6_loop (T-027) đã chạy. Bản 3 luật sao (T027_v3) thay phần này.

-- Anh 6 · chỉnh sao chống "lạm phát" (chị 11/12: giảm ít nhất 30%, +2 không dễ, có phạt làm ẩu, GIỮ trần cao để em cố thêm).
-- Mục tiêu: càng luyện nhiều, càng đúng ngay thì càng nhiều sao; làm nhanh ẩu thì mất sao.
-- Giữ nguyên: thạo +1, nhớ lâu +2, quên −2, giá quà, trần ngày 15, sao đã có.
--  1. Bộ đề / Từ vựng mỗi ngày (≥ 70% câu mới, không vội như cũ) chấm theo bậc đúng ngay:
--       ≥ 90% → +3 · ≥ 70% → +2 · ≥ 50% → +1 · dưới 50% → 0   (cũ: ≥ 80% → +3, còn lại +2)
--     Ít câu tính được (30–69%) → +1 như cũ.
--  2. Phạt làm ẩu: cứ 3 câu làm vội trong bộ → −1 sao; bộ có thể âm, thấp nhất −2 (ghi lý do). Sao âm không tính trần.
--  3. "Từ vựng mỗi ngày": bộ đầu trong ngày chấm đủ, từ bộ 2 tối đa +1 (câu trắc nghiệm nghĩa dễ hơn bộ đề).
-- Chấm lại dữ liệu 07–09/12 (39 bộ): 89 → 61 sao (−31%).
-- Mọi con số nằm trong app_settings.set_rules (chị đổi bằng một lệnh update). Web mirror: economy.js SET_RULES.
-- (Không dùng dấu "nhỏ hơn" trong file: chép qua chat/trình duyệt có thể bị cắt mất phần sau dấu đó.)
-- anh__cap + daily_cap_schedule: để sẵn (lịch rỗng = trần theo daily_cap như cũ).

insert into app_settings(key, value) values
  ('set_rules', '{"counted_min":0.7,"half_min":0.3,"tiers":[[0.9,3],[0.7,2],[0.5,1]],"rush_per_penalty":3,"min_stars":-2,"repeat_full":99,"repeat_full_by_skill":{"TUVUNG":1},"repeat_max":1}'),
  ('daily_cap_schedule', '[]')
on conflict (app, key) do update set value = excluded.value;

-- trần ngày của một ngày (giờ VN): mức cuối cùng trong lịch có "from" ≤ ngày đó; chưa tới mốc nào thì theo daily_cap
create or replace function anh__cap(p_day date) returns int
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare c int := coalesce((anh__setting('daily_cap'))::int, 15); s jsonb := anh__setting('daily_cap_schedule'); e jsonb; best date;
begin
  if s is not null and jsonb_typeof(s) = 'array' then
    for e in select * from jsonb_array_elements(s) loop
      if p_day >= (e->>'from')::date and (best is null or (e->>'from')::date >= best) then
        best := (e->>'from')::date; c := (e->>'cap')::int;
      end if;
    end loop;
  end if;
  return c;
end $$;

create or replace function anh__set_eval2(p_code text, p_set_cid text, p_skill text, p_ev_id bigint, p_now timestamptz) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare days int := coalesce((anh__setting('set_fresh_days'))::int, 3);
        rush jsonb := coalesce(anh__setting('rush_ms'), '{}'::jsonb);
        sr jsonb := coalesce(anh__setting('set_rules'), '{}'::jsonb);
        c_min numeric := coalesce((sr->>'counted_min')::numeric, 0.7);
        h_min numeric := coalesce((sr->>'half_min')::numeric, 0.3);
        tiers jsonb := coalesce(sr->'tiers', '[[0.8,3],[0,2]]'::jsonb);
        rush_per int := coalesce((sr->>'rush_per_penalty')::int, 0);
        min_st int := coalesce((sr->>'min_stars')::int, 0);
        tr jsonb; base int; pen int := 0;
        full_n int := coalesce((sr#>>array['repeat_full_by_skill', p_skill])::int, (sr->>'repeat_full')::int, 999);
        rep_max int := coalesce((sr->>'repeat_max')::int, 1);
        lim int; t0 timestamptz; n int; fr int; ru int; q int; f int; st int; k int; bonus boolean; d date;
begin
  lim := coalesce((rush->>p_skill)::int, (rush->>'default')::int, 3000);
  select min(received_at) into t0 from events
   where student_code = p_code and kind = 'answer' and payload->>'set_cid' = p_set_cid and payload->>'mode' = 'exam';
  with a as (
    select e.id, e.payload->>'id' as item, coalesce((e.payload->>'first')::boolean, false) as first,
           coalesce((e.payload->>'wall_ms')::bigint, (e.payload->>'active_ms')::bigint) as ms,
           row_number() over (partition by e.payload->>'id' order by e.id) as rn
      from events e
     where e.student_code = p_code and e.kind = 'answer' and e.payload->>'set_cid' = p_set_cid and e.payload->>'mode' = 'exam'
     order by e.id limit 50
  ), x as (
    select a.*,
      a.rn = 1 and not exists(select 1 from events p
         where p.student_code = p_code and p.kind = 'answer' and p.payload->>'id' = a.item and a.id > p.id
           and p.payload->>'set_cid' is distinct from p_set_cid
           and p.received_at >= t0 - make_interval(days => days)) as fresh,
      a.ms is not null and lim > a.ms as rushed
    from a
  )
  select count(*)::int, count(*) filter (where fresh)::int, count(*) filter (where rushed)::int,
         count(*) filter (where fresh and not rushed)::int, count(*) filter (where first)::int
    into n, fr, ru, q, f from x;
  -- sao theo luật 180: bậc đúng ngay (tiers), trừ làm vội, Từ vựng mỗi ngày từ bộ 2 tối đa rep_max
  if n = 0 then base := 0;
  elsif q >= ceil(c_min * n) then
    base := 0;
    for tr in select * from jsonb_array_elements(tiers) loop
      if f >= ceil((tr->>0)::numeric * n) then base := (tr->>1)::int; exit; end if;
    end loop;
  elsif q >= ceil(h_min * n) then base := 1;
  else base := 0;
  end if;
  bonus := base >= 3;
  if rush_per > 0 then pen := floor(ru / rush_per::numeric)::int; end if;
  st := greatest(min_st, base - pen);
  pen := base - st;                       -- số sao thật sự bị trừ (đã chặn ở min_st)
  d := (p_now at time zone 'Asia/Ho_Chi_Minh')::date;
  select count(*)::int into k from events
   where student_code = p_code and kind = 'set_finish' and payload->>'skill' = p_skill
     and coalesce(payload->>'set_cid', '') != p_set_cid and coalesce(payload->>'legacy', 'false') != 'true'
     and (received_at at time zone 'Asia/Ho_Chi_Minh')::date = d and (p_ev_id is null or p_ev_id > id);
  if k >= full_n and st > rep_max then st := rep_max; bonus := false; end if;
  return jsonb_build_object('n', n, 'fresh', fr, 'rushed', ru, 'counted', q, 'first', f, 'fresh_days', days, 'rush_ms', lim,
    'stars', st, 'base', base, 'penalty', pen, 'bonus', bonus,
    'nth_today', k + 1, 'repeat_capped', k >= full_n);
end $$;

-- ===== nhận sao (thay bản 160: chấm bộ bằng anh__set_eval2, trần theo lịch) =====
create or replace function anh__claim(p_code text, p_kind text, p_reason_key text, p_evidence_cid text,
                           p_by text, p_now timestamptz) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  r reward_rules; ev events; old star_ledger; la jsonb := coalesce(anh__setting('legacy_amounts'), '{}'::jsonb);
  amt int; req int; d int; day date; used int; cap int; why text; kp text; stage text; n int; first int;
  legacy boolean := false; cyc int; base timestamptz; se jsonb; nm text;
begin
  select * into r from reward_rules where app = 'anh6-hk1' and kind = p_kind;
  if r.kind is null or p_kind in ('exam_set_bonus', 'lapse') then raise exception 'bad_kind' using errcode = 'P0001'; end if;
  if p_reason_key is null or p_reason_key !~ r.key_pattern then raise exception 'bad_key' using errcode = 'P0001'; end if;

  -- khoá theo em: trần ngày và chống trùng chạy tuần tự
  perform 1 from students where code = p_code for update;

  select * into old from star_ledger where student_code = p_code and app = 'anh6-hk1' and reason_key = p_reason_key;
  if found then
    return anh__balance(p_code) || jsonb_build_object('delta', old.delta, 'requested', old.requested, 'duplicate', true, 'reason', old.reason);
  end if;

  if r.evidence_kind is not null then
    select * into ev from events
     where student_code = p_code and cid = p_evidence_cid and kind = r.evidence_kind
       and payload->>'key' = p_reason_key;
    if ev.id is null then raise exception 'no_evidence' using errcode = 'P0001'; end if;
    legacy := coalesce((ev.payload->>'legacy')::boolean, false)
              and coalesce((anh__setting('legacy_cutoff')#>>'{}')::timestamptz, '-infinity') > ev.ts;
  end if;

  amt := r.amount;
  if p_kind = 'kp_mastered' then
    kp := split_part(p_reason_key, ':', 2);
    cyc := coalesce(nullif(split_part(p_reason_key, ':', 3), '')::int, 1);
    if ev.payload->>'kp' is distinct from kp then raise exception 'no_evidence' using errcode = 'P0001'; end if;
    if legacy then amt := coalesce((la->>'kp_mastered')::int, amt);
    elsif cyc != anh__cycle(p_code, kp) then raise exception 'bad_cycle' using errcode = 'P0001';
    end if;
    why := 'Thạo mục ' || coalesce(ev.payload->>'kp_name', kp) || case when cyc > 1 then ' (luyện lại)' else '' end;
  elsif p_kind = 'review' then
    kp := split_part(p_reason_key, ':', 2); stage := split_part(p_reason_key, ':', 3);
    cyc := coalesce(nullif(split_part(p_reason_key, ':', 4), '')::int, 1);
    if ev.payload->>'kp' is distinct from kp or ev.payload->>'stage' is distinct from stage
       or coalesce((ev.payload->>'ok')::boolean, false) is not true then
      raise exception 'no_evidence' using errcode = 'P0001';
    end if;
    nm := coalesce(ev.payload->>'kp_name', kp);
    if legacy then
      amt := coalesce((la->>'review')::int, 1);
      why := 'Ôn lại đúng hạn: ' || nm;
    else
      if stage not in ('2', '3') then raise exception 'no_evidence' using errcode = 'P0001'; end if;
      if cyc != anh__cycle(p_code, kp) then raise exception 'bad_cycle' using errcode = 'P0001'; end if;
      base := anh__review_base(p_code, kp, cyc, stage::int);
      -- chỉ thưởng khi thật sự đến hạn, đo bằng giờ server
      if base is null or base + anh__due_after(stage::int) > p_now then raise exception 'not_due' using errcode = 'P0001'; end if;
      why := 'Nhớ lâu: ' || nm || ' (ôn đúng sau ' || greatest(1, floor(extract(epoch from p_now - base) / 86400))::int || ' ngày)';
    end if;
  elsif p_kind = 'exam_set' then
    if legacy then
      n := (ev.payload->>'n')::int; first := (ev.payload->>'first')::int;
      if n is null or first is null or 1 > n or n > 50 or 0 > first or first > n then
        raise exception 'no_evidence' using errcode = 'P0001';
      end if;
      amt := coalesce((la->>'exam_set')::int, 2);
      if first >= ceil(0.8 * n) then
        amt := amt + coalesce((la->>'exam_set_bonus')::int, 1);
        why := 'Xong bộ ' || coalesce(ev.payload->>'skill_name', ev.payload->>'skill', '') || ' (đúng ngay ' || first || '/' || n || ')';
      else
        why := 'Xong bộ ' || coalesce(ev.payload->>'skill_name', ev.payload->>'skill', '');
      end if;
    else
      if coalesce(ev.payload->>'set_cid', '') = '' then raise exception 'no_evidence' using errcode = 'P0001'; end if;
      -- server tự chấm từ câu trả lời của bộ (không tin n/first em gửi)
      se := anh__set_eval2(p_code, ev.payload->>'set_cid', ev.payload->>'skill', ev.id, p_now);
      amt := (se->>'stars')::int;
      why := 'Xong bộ ' || coalesce(ev.payload->>'skill_name', ev.payload->>'skill', '');
      if (se->>'n')::int = 0 then
        why := why || ' (chị chưa nhận được câu trả lời của bộ này)';
      else
        why := why || ' (đúng ngay ' || (se->>'first') || '/' || (se->>'n')
          || case when (se->>'n')::int > (se->>'fresh')::int
                  then ', ' || ((se->>'n')::int - (se->>'fresh')::int) || ' câu đã làm trong ' || (se->>'fresh_days') || ' ngày qua' else '' end
          || case when (se->>'rushed')::int > 0 then ', ' || (se->>'rushed') || ' câu làm vội' else '' end
          || ')'
          || case when coalesce((se->>'penalty')::int, 0) > 0 then ' · −' || (se->>'penalty') || ' vì làm vội' else '' end
          || case when coalesce((se->>'repeat_capped')::boolean, false) then ' · bộ thứ ' || (se->>'nth_today') || ' hôm nay' else '' end;
      end if;
    end if;
  elsif p_kind = 'diag' then
    why := 'Làm xong bài dò kiến thức';
  elsif p_kind = 'clc' then
    if not (select clc from students where code = p_code) then raise exception 'not_clc' using errcode = 'P0001'; end if;
    why := 'Làm xong bộ nâng cao CLC';
  end if;

  req := amt; d := amt;
  if (r.daily_capped or (legacy and p_kind in ('kp_mastered', 'exam_set'))) and amt >= 0 then
    -- ngày tính trần theo giờ VN. Dữ liệu chuyển từ bản cũ tính theo ngày em làm thật.
    if legacy then
      day := (ev.ts at time zone 'Asia/Ho_Chi_Minh')::date;
      cap := 20;
    else
      day := (p_now at time zone 'Asia/Ho_Chi_Minh')::date;
      cap := anh__cap(day);
      -- giữ app_settings.daily_cap đúng mức hôm nay (web em và trang chị đọc từ đây)
      if cap is distinct from (anh__setting('daily_cap'))::int then
        update app_settings set value = to_jsonb(cap) where app = 'anh6-hk1' and key = 'daily_cap';
      end if;
    end if;
    select coalesce(sum(delta), 0) into used from star_ledger
     where student_code = p_code and app = 'anh6-hk1' and cap_day = day;
    d := greatest(0, least(amt, cap - used));
    if amt > d then why := why || ' (đủ trần ' || cap || ' sao/ngày)'; end if;
  end if;

  insert into star_ledger(student_code, delta, requested, kind, reason, reason_key, cap_day, evidence_cid, created_by, created_at)
  values (p_code, d, req, p_kind, why, p_reason_key,
          case when (r.daily_capped or (legacy and p_kind in ('kp_mastered', 'exam_set'))) and amt >= 0 then day end,
          p_evidence_cid, p_by, p_now);

  return anh__balance(p_code) || jsonb_build_object('delta', d, 'requested', req, 'duplicate', false, 'reason', why);
end $$;

revoke execute on function anh__cap(date), anh__set_eval2(text, text, text, bigint, timestamptz),
  anh__claim(text, text, text, text, text, timestamptz) from public, anon, authenticated;
