-- Anh 6 · kinh tế sao gắn với hiệu quả học thật (chị chốt 07/12 tối: được đổi luật sao).
-- Vấn đề (dữ liệu thật 07/12): thạo = 3 câu đúng liền trong 1 phiên → +2 ngay; bộ đề làm lại câu cũ,
-- ~4 giây/câu đọc hiểu (nhớ đáp án) vẫn +2/+3 → chạm trần 20 sao sau ~30 phút mà chưa chắc nhớ được gì.
--
-- Luật mới (chi tiết + lý do: anh6/PLAN.md "Ghi chú triển khai", mục kinh tế sao):
--  * Thạo mục trong phiên ("thạo tạm"): +1 (trần ngày).
--  * Nhớ lâu: ôn đúng khi THẬT SỰ đến hạn (server đo bằng giờ server: ≥2 ngày sau khi thạo, ≥5 ngày sau lần ôn 1): +2, KHÔNG tính trần.
--  * Quên: ôn đến hạn mà sai → −2, do SERVER TỰ GHI (trigger trên events), mục quay lại phần luyện.
--    Luyện lại thạo → vòng mới (key có hậu tố :<vòng>), lại được +1, +2, +2.
--  * Bộ đề: server tự chấm từ các câu trả lời của bộ: câu "mới" (em chưa làm trong 3 ngày) và không làm vội.
--    ≥70% câu tính được → +2 (+1 nếu đúng ngay ≥80%); ≥30% → +1; còn lại 0. Lý do ghi vào lịch sử sao.
--  * Trần ngày 20 → 15 (chỉ thạo + bộ đề). Dò/CLC/nhớ lâu/phạt không tính trần.
--  * Mục tiêu chung cả lớp: đi ăn lẩu cuối tháng 12 (app_settings.team_goal), hàm anh_team_goal + trong anh_boot.
-- Dữ liệu chuyển từ bản cũ (payload.legacy, trước legacy_cutoff) giữ luật cũ (legacy_amounts).

-- ===== luật =====
update reward_rules set amount = 1, key_pattern = '^mas:[A-Z0-9_]{1,12}(:[0-9]{1,3})?$'
 where app = 'anh6-hk1' and kind = 'kp_mastered';
update reward_rules set amount = 2, daily_capped = false, key_pattern = '^rev:[A-Z0-9_]{1,12}:[0-9]{1,2}(:[0-9]{1,3})?$'
 where app = 'anh6-hk1' and kind = 'review';
insert into reward_rules(kind, amount, daily_capped, evidence_kind, key_pattern) values
  ('lapse', -2, false, null, '^lapse:[A-Z0-9_]{1,12}:[0-9]{1,3}$')     -- chỉ server ghi, em không xin được
on conflict (app, kind) do update set amount = excluded.amount, daily_capped = excluded.daily_capped,
  evidence_kind = excluded.evidence_kind, key_pattern = excluded.key_pattern;

insert into app_settings(key, value) values
  ('legacy_amounts', '{"kp_mastered":2,"review":1,"exam_set":2,"exam_set_bonus":1}'),
  ('review_days', '[2,5]'),                 -- ôn lần 1 sau 2 ngày kể từ lúc thạo, lần 2 sau 5 ngày kể từ lần 1 (đúng lịch của engine)
  ('review_slack_hours', '6'),              -- dung sai: em thạo lúc offline, server nhận muộn vài giờ
  ('set_fresh_days', '3'),                  -- câu em đã làm trong 3 ngày trước bộ → "câu cũ"
  ('rush_ms', '{"default":3000,"R_COMP":8000,"R_CLOZE":6000,"W_CUE":5000,"W_RW":5000,"W_ORDER":4000}'),  -- dưới mức này = làm vội
  ('team_goal', '{"title":"Đi ăn lẩu cả lớp","emoji":"🍲","month":"2026-12","deadline":"2026-12-31",
                  "stars_target":300,"score_min":8.0,"score_need":3,
                  "members":["A6-01","A6-02","A6-03","A6-04"]}')
on conflict (app, key) do update set value = excluded.value;
update app_settings set value = '15' where app = 'anh6-hk1' and key = 'daily_cap';

-- ===== tiện ích =====
create function anh__sfx(p_cycle int) returns text
language sql immutable security definer set search_path = public, pg_temp as $$
  select case when p_cycle > 1 then ':' || p_cycle else '' end;
$$;

-- vòng học của một mục = 1 + số lần ôn lại sai (mỗi lần quên → vòng mới). p_before: chỉ đếm event có id nhỏ hơn.
-- Client đếm cùng cách từ S.attempts (mode review, first=false) để đặt key.
create function anh__cycle(p_code text, p_sk text, p_before bigint default null) returns int
language sql stable security definer set search_path = public, pg_temp as $$
  select 1 + count(*)::int from events
   where student_code = p_code and kind = 'answer' and payload->>'mode' = 'review' and payload->>'skill' = p_sk
     and (payload->>'first')::boolean is false and (p_before is null or id < p_before);
$$;

-- mốc tính hạn ôn (giờ SERVER, không tin ts của máy em):
--  ôn lần 1 (stage 2): lúc server ghi "thạo" của vòng này (dòng ledger mas:…; không có thì event kp_mastered server nhận sau lần quên gần nhất)
--  ôn lần 2 (stage 3): lúc server ghi "nhớ lâu" lần 1 của vòng này (rev:…:2)
create function anh__review_base(p_code text, p_sk text, p_cycle int, p_stage int, p_before bigint default null) returns timestamptz
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare b timestamptz; lastfail bigint;
begin
  if p_stage = 2 then
    select created_at into b from star_ledger
     where student_code = p_code and app = 'anh6-hk1' and reason_key = 'mas:' || p_sk || anh__sfx(p_cycle);
    if b is null then
      select max(id) into lastfail from events
       where student_code = p_code and kind = 'answer' and payload->>'mode' = 'review' and payload->>'skill' = p_sk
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

create function anh__due_after(p_stage int) returns interval
language sql stable security definer set search_path = public, pg_temp as $$
  select make_interval(days => coalesce((anh__setting('review_days')->>(case when p_stage = 3 then 1 else 0 end))::int,
                                        case when p_stage = 3 then 5 else 2 end))
       - make_interval(hours => coalesce((anh__setting('review_slack_hours'))::int, 6));
$$;

create function anh__kp_name(p_code text, p_sk text) returns text
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce((select payload->>'kp_name' from events
                    where student_code = p_code and kind in ('kp_mastered','review_done') and payload->>'kp' = p_sk
                      and payload->>'kp_name' is not null order by id desc limit 1), p_sk);
$$;

-- ===== chấm bộ đề trên server, từ chính các câu trả lời của bộ =====
create function anh__set_eval(p_code text, p_set_cid text, p_skill text) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare days int := coalesce((anh__setting('set_fresh_days'))::int, 3);
        rush jsonb := coalesce(anh__setting('rush_ms'), '{}'::jsonb);
        lim int; t0 timestamptz; n int; fr int; ru int; q int; f int;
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
  return jsonb_build_object('n', n, 'fresh', fr, 'rushed', ru, 'counted', q, 'first', f, 'fresh_days', days, 'rush_ms', lim,
    'stars', case when n = 0 then 0
                  when q >= ceil(0.7 * n) then 2 + case when f >= ceil(0.8 * n) then 1 else 0 end
                  when q >= ceil(0.3 * n) then 1 else 0 end,
    'bonus', n > 0 and q >= ceil(0.7 * n) and f >= ceil(0.8 * n));
end $$;

-- ===== nhận sao (thay bản 110) =====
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
      se := anh__set_eval(p_code, ev.payload->>'set_cid', ev.payload->>'skill');
      amt := (se->>'stars')::int;
      why := 'Xong bộ ' || coalesce(ev.payload->>'skill_name', ev.payload->>'skill', '');
      if (se->>'n')::int = 0 then
        why := why || ' (chị chưa nhận được câu trả lời của bộ này)';
      else
        why := why || ' (đúng ngay ' || (se->>'first') || '/' || (se->>'n')
          || case when (se->>'fresh')::int < (se->>'n')::int
                  then ', ' || ((se->>'n')::int - (se->>'fresh')::int) || ' câu đã làm trong ' || (se->>'fresh_days') || ' ngày qua' else '' end
          || case when (se->>'rushed')::int > 0 then ', ' || (se->>'rushed') || ' câu làm vội' else '' end
          || ')';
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
      cap := coalesce((anh__setting('daily_cap'))::int, 15);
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

-- ===== phạt khi quên: server TỰ ghi khi nhận câu ôn lại sai (client bị sửa không gửi xin cũng vẫn bị ghi) =====
create function anh__lapse(p_ev events) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare sk text := p_ev.payload->>'skill'; c int; st int; base timestamptz; amt int;
begin
  if p_ev.kind <> 'answer' or p_ev.payload->>'mode' is distinct from 'review'
     or (p_ev.payload->>'first')::boolean is not false
     or coalesce((p_ev.payload->>'legacy')::boolean, false) then return; end if;
  if sk is null or sk !~ '^[A-Z0-9_]{1,12}$' then return; end if;
  perform 1 from students where code = p_ev.student_code for update;
  c := anh__cycle(p_ev.student_code, sk, p_ev.id);       -- vòng mà lần sai này kết thúc
  if exists(select 1 from star_ledger where student_code = p_ev.student_code and app = 'anh6-hk1'
             and reason_key = 'rev:' || sk || ':3' || anh__sfx(c)) then return; end if;   -- đã nhớ lâu đủ 2 lần: hết lịch ôn
  st := case when exists(select 1 from star_ledger where student_code = p_ev.student_code and app = 'anh6-hk1'
                          and reason_key = 'rev:' || sk || ':2' || anh__sfx(c)) then 3 else 2 end;
  base := anh__review_base(p_ev.student_code, sk, c, st, p_ev.id);
  -- server chưa ghi nhận thạo, hoặc chưa thật sự đến hạn (đồng hồ máy em chạy nhanh) → không phạt
  if base is null or p_ev.received_at < base + anh__due_after(st) then return; end if;
  amt := coalesce((select amount from reward_rules where app = 'anh6-hk1' and kind = 'lapse'), -2);
  insert into star_ledger(student_code, delta, requested, kind, reason, reason_key, evidence_cid, created_by, created_at)
  values (p_ev.student_code, amt, amt, 'lapse',
          'Quên mục ' || anh__kp_name(p_ev.student_code, sk) || ' khi ôn lại (luyện lại để lấy lại sao)',
          'lapse:' || sk || ':' || c, p_ev.cid, 'system', p_ev.received_at)
  on conflict (student_code, app, reason_key) do nothing;
end $$;

create function anh__events_after() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.kind = 'answer' and new.payload->>'mode' = 'review' then perform anh__lapse(new); end if;
  return null;
end $$;
create trigger events_lapse after insert on events for each row execute function anh__events_after();

-- ===== mục tiêu chung cả lớp =====
-- sao tháng = tổng delta kiếm trên web trong tháng (gồm cả trừ phạt); không tính sao trên lớp (class_start),
-- chị chỉnh tay (class_adjust), không trừ khi đổi quà. Điểm = event predict mới nhất của mỗi em.
-- Không trả dữ liệu từng bạn: chỉ tổng lớp, phần của em, số bạn đạt điểm.
create function anh__team(p_code text, p_now timestamptz) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare g jsonb := anh__setting('team_goal'); m0 timestamptz; m1 timestamptz; mem text[];
        tot int; mine int; nreach int; myscore numeric; smin numeric; dl date; today date; left_days int; tgt int;
begin
  if g is null then return null; end if;
  m0 := ((g->>'month') || '-01')::date::timestamp at time zone 'Asia/Ho_Chi_Minh';
  m1 := (((g->>'month') || '-01')::date + interval '1 month')::timestamp at time zone 'Asia/Ho_Chi_Minh';
  if g ? 'members' then
    select array_agg(s.code) into mem from students s
     where s.code in (select jsonb_array_elements_text(g->'members')) and s.active;
  else
    select array_agg(s.code) into mem from students s where s.active and s.class = 'anh6-hk1' and s.code <> 'A6-99';
  end if;
  mem := coalesce(mem, '{}');
  smin := coalesce((g->>'score_min')::numeric, 8);
  tgt := coalesce((g->>'stars_target')::int, 300);
  dl := coalesce((g->>'deadline')::date, ((g->>'month') || '-01')::date + interval '1 month' - interval '1 day');
  today := (p_now at time zone 'Asia/Ho_Chi_Minh')::date;
  left_days := greatest(0, dl - today + 1);   -- tính cả hôm nay

  select coalesce(sum(delta) filter (where student_code = any(mem)), 0)::int,
         coalesce(sum(delta) filter (where student_code = p_code), 0)::int
    into tot, mine
    from star_ledger
   where app = 'anh6-hk1' and created_at >= m0 and created_at < m1 and created_at <= p_now
     and kind in (select kind from reward_rules where app = 'anh6-hk1');

  with sc as (
    select distinct on (e.student_code) e.student_code, (e.payload->>'score')::numeric as score
      from events e
     where e.kind = 'predict' and jsonb_typeof(e.payload->'score') = 'number'
       and (e.student_code = any(mem) or e.student_code = p_code) and e.received_at <= p_now
     order by e.student_code, e.id desc)
  select count(*) filter (where student_code = any(mem) and score >= smin)::int,
         max(score) filter (where student_code = p_code)
    into nreach, myscore from sc;

  return jsonb_build_object(
    'title', coalesce(g->>'title', 'Mục tiêu chung cả lớp'), 'emoji', coalesce(g->>'emoji', '🎯'),
    'month', g->>'month', 'deadline', dl, 'days_left', left_days,
    'stars_target', tgt, 'stars_total', tot, 'my_stars', mine, 'in_team', p_code = any(mem),
    'members', cardinality(mem), 'score_min', smin,
    'score_need', least(cardinality(mem), coalesce((g->>'score_need')::int, cardinality(mem))),
    'n_reached', coalesce(nreach, 0), 'my_score', myscore, 'my_reached', coalesce(myscore >= smin, false),
    'stars_done', tot >= tgt,
    'score_done', coalesce(nreach, 0) >= least(cardinality(mem), coalesce((g->>'score_need')::int, cardinality(mem))),
    'per_day', case when tot >= tgt or left_days = 0 then 0 else ceil((tgt - tot)::numeric / left_days)::int end,
    'over', today > dl);
end $$;

create function anh_team_goal(p_token text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare c text;
begin
  c := anh__student(p_token);
  perform anh__rate(c);
  return anh__team(c, now());
end $$;

-- anh_boot: thêm mục tiêu chung + thiết lập luật mới cho client
create or replace function anh_boot(p_token text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare c text; s students;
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
                             'review_days','review_slack_hours','set_fresh_days','rush_ms')), '{}'::jsonb),
    'rules', coalesce((select jsonb_object_agg(kind, amount) from reward_rules where app = 'anh6-hk1'), '{}'::jsonb),
    'team', anh__team(c, now()),
    'state_updated_at', (select updated_at from snapshots where student_code = c),
    'server_time', now()
  );
end $$;

-- chị xem: sao tháng + điểm dự đoán mới nhất từng em (lọc em test)
create view v_anh_team_month with (security_invoker = true) as
select s.code as student_code,
  coalesce((select sum(l.delta) from star_ledger l
             where l.student_code = s.code and l.app = 'anh6-hk1'
               and l.kind in (select kind from reward_rules where app = 'anh6-hk1')
               and l.created_at >= date_trunc('month', now() at time zone 'Asia/Ho_Chi_Minh') at time zone 'Asia/Ho_Chi_Minh'), 0) as sao_thang,
  coalesce((select sum(l.delta) from star_ledger l where l.student_code = s.code and l.kind = 'lapse'), 0) as sao_bi_tru,
  (select (e.payload->>'score')::numeric from events e where e.student_code = s.code and e.kind = 'predict'
     and jsonb_typeof(e.payload->'score') = 'number' order by e.id desc limit 1) as diem_du_doan
from students s
where s.class = 'anh6-hk1' and s.code <> 'A6-99' and s.active;

-- ===== quyền =====
revoke execute on function anh__sfx(int), anh__cycle(text, text, bigint), anh__review_base(text, text, int, int, bigint),
  anh__due_after(int), anh__kp_name(text, text), anh__set_eval(text, text, text), anh__lapse(events),
  anh__events_after(), anh__team(text, timestamptz), anh_team_goal(text), anh__claim(text, text, text, text, text, timestamptz),
  anh_boot(text)
from public, anon, authenticated;
grant execute on function anh_team_goal(text), anh_boot(text) to authenticated;
revoke all on v_anh_team_month from anon, public;
grant select on v_anh_team_month to authenticated;
