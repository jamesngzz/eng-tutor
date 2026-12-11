-- Anh 6 · chỉnh sao chống "lạm phát" nhẹ nhàng (chị 11/12: em đang quen tốc độ hiện tại, đừng đổi lộ liễu làm em nản).
-- Nguyên tắc: GIỮ NGUYÊN mệnh giá em đã quen (+1 thạo, +2/+3 bộ đề, +2 nhớ lâu, −2 quên), không đổi giá quà,
-- không thu lại sao đã có. Chỉ siết điều kiện theo hướng "làm kỹ, làm đa dạng" và hạ trần ngày từ từ.
--  1. Bộ đề / Từ vựng mỗi ngày: +2 cần thêm đúng ngay ≥ 60% số câu (trước đây chỉ cần câu mới, không vội).
--     Dưới mức đó nhưng đủ câu tính được → +1. Thưởng +1 (đúng ngay ≥ 80%) giữ nguyên.
--  2. Cùng một dạng trong một ngày: 2 bộ đầu đủ sao, từ bộ thứ 3 tối đa +1. "Từ vựng mỗi ngày": bộ đầu đủ sao, từ bộ 2 tối đa +1.
--  3. Trần ngày (thạo + bộ đề) hạ từ từ: 15 → 14 (14/12) → 13 (17/12) → 12 (20/12). Nhớ lâu không tính trần như cũ.
-- Mọi con số nằm trong app_settings (set_rules, daily_cap_schedule): chị đổi bằng một lệnh update, không cần sửa code server.
-- Web em chấm lại giống server để giải thích ngay (economy.js setEval, SET_RULES): đổi set_rules thì sửa cả SET_RULES.

insert into app_settings(key, value) values
  ('set_rules', '{"counted_min":0.7,"half_min":0.3,"acc_min":0.6,"bonus_first":0.8,"repeat_full":2,"repeat_full_by_skill":{"TUVUNG":1},"repeat_max":1}'),
  ('daily_cap_schedule', '[{"from":"2026-12-14","cap":14},{"from":"2026-12-17","cap":13},{"from":"2026-12-20","cap":12}]')
on conflict (app, key) do update set value = excluded.value;

-- trần ngày của một ngày (giờ VN): mức cuối cùng trong lịch có "from" ≤ ngày đó; chưa tới mốc nào thì theo daily_cap
create or replace function anh__cap(p_day date) returns int
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare c int := coalesce((anh__setting('daily_cap'))::int, 15); s jsonb := anh__setting('daily_cap_schedule'); e jsonb; best date;
begin
  if s is not null and jsonb_typeof(s) = 'array' then
    for e in select * from jsonb_array_elements(s) loop
      if (e->>'from')::date <= p_day and (best is null or (e->>'from')::date >= best) then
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
        a_min numeric := coalesce((sr->>'acc_min')::numeric, 0);
        b_min numeric := coalesce((sr->>'bonus_first')::numeric, 0.8);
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
         where p.student_code = p_code and p.kind = 'answer' and p.payload->>'id' = a.item and p.id < a.id
           and p.payload->>'set_cid' is distinct from p_set_cid
           and p.received_at >= t0 - make_interval(days => days)) as fresh,
      a.ms is not null and a.ms < lim as rushed
    from a
  )
  select count(*)::int, count(*) filter (where fresh)::int, count(*) filter (where rushed)::int,
         count(*) filter (where fresh and not rushed)::int, count(*) filter (where first)::int
    into n, fr, ru, q, f from x;
  -- sao theo luật 180: đủ câu tính được + đúng ngay đủ nhiều mới +2; bộ thứ (full_n+1) trở đi của cùng dạng trong ngày tối đa rep_max
  bonus := n > 0 and q >= ceil(c_min * n) and f >= ceil(b_min * n);
  st := case when n = 0 then 0
             when q >= ceil(c_min * n) and f >= ceil(a_min * n) then 2 + case when bonus then 1 else 0 end
             when q >= ceil(h_min * n) then 1 else 0 end;
  d := (p_now at time zone 'Asia/Ho_Chi_Minh')::date;
  select count(*)::int into k from events
   where student_code = p_code and kind = 'set_finish' and payload->>'skill' = p_skill
     and coalesce(payload->>'set_cid', '') <> p_set_cid and coalesce(payload->>'legacy', 'false') <> 'true'
     and (received_at at time zone 'Asia/Ho_Chi_Minh')::date = d and (p_ev_id is null or id < p_ev_id);
  if k >= full_n and st > rep_max then st := rep_max; bonus := false; end if;
  return jsonb_build_object('n', n, 'fresh', fr, 'rushed', ru, 'counted', q, 'first', f, 'fresh_days', days, 'rush_ms', lim,
    'stars', st, 'bonus', bonus, 'acc_low', n > 0 and q >= ceil(c_min * n) and f < ceil(a_min * n),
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
      if cyc <> anh__cycle(p_code, kp) then raise exception 'bad_cycle' using errcode = 'P0001'; end if;
      base := anh__review_base(p_code, kp, cyc, stage::int);
      -- chỉ thưởng khi thật sự đến hạn, đo bằng giờ server
      if base is null or p_now < base + anh__due_after(stage::int) then raise exception 'not_due' using errcode = 'P0001'; end if;
      why := 'Nhớ lâu: ' || nm || ' (ôn đúng sau ' || greatest(1, floor(extract(epoch from p_now - base) / 86400))::int || ' ngày)';
    end if;
  elsif p_kind = 'exam_set' then
    if legacy then
      n := (ev.payload->>'n')::int; first := (ev.payload->>'first')::int;
      if n is null or first is null or n < 1 or n > 50 or first < 0 or first > n then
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
          || case when (se->>'fresh')::int < (se->>'n')::int
                  then ', ' || ((se->>'n')::int - (se->>'fresh')::int) || ' câu đã làm trong ' || (se->>'fresh_days') || ' ngày qua' else '' end
          || case when (se->>'rushed')::int > 0 then ', ' || (se->>'rushed') || ' câu làm vội' else '' end
          || ')'
          || case when coalesce((se->>'repeat_capped')::boolean, false) then ' · bộ thứ ' || (se->>'nth_today') || ' dạng này hôm nay' else '' end;
      end if;
    end if;
  elsif p_kind = 'diag' then
    why := 'Làm xong bài dò kiến thức';
  elsif p_kind = 'clc' then
    if not (select clc from students where code = p_code) then raise exception 'not_clc' using errcode = 'P0001'; end if;
    why := 'Làm xong bộ nâng cao CLC';
  end if;

  req := amt; d := amt;
  if r.daily_capped or (legacy and p_kind in ('kp_mastered', 'exam_set')) then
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
    if d < amt then why := why || ' (đủ trần ' || cap || ' sao/ngày)'; end if;
  end if;

  insert into star_ledger(student_code, delta, requested, kind, reason, reason_key, cap_day, evidence_cid, created_by, created_at)
  values (p_code, d, req, p_kind, why, p_reason_key,
          case when r.daily_capped or (legacy and p_kind in ('kp_mastered', 'exam_set')) then day end,
          p_evidence_cid, p_by, p_now);

  return anh__balance(p_code) || jsonb_build_object('delta', d, 'requested', req, 'duplicate', false, 'reason', why);
end $$;

revoke execute on function anh__cap(date), anh__set_eval2(text, text, text, bigint, timestamptz),
  anh__claim(text, text, text, text, text, timestamptz) from public, anon, authenticated;
