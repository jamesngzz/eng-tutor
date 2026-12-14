-- 187 · M2 đề thi thử có giờ. Hợp đồng: anh6/t027-v2/M2_CONTRACT.md §1–5; spec T027_v4_HAI_TRU.md §2.
--  * reward_rules mock = 5 sao/đề (key mock:<ms>), tối đa mock_daily = 2 đề có sao mỗi ngày (đếm cả sao chờ), không tính vào trần bộ đề.
--  * Điều kiện: trả lời ≥ mock_min_answered (0,8) số câu VÀ giờ server lúc nộp − lúc bắt đầu ≥ mock_min_time (0,5) × số phút. Không thưởng theo điểm.
--  * Chưa có rương hôm nay → sao chờ; anh__chest (tạo lại từ 186) cộng cả sao chờ đề thi thử khi rương mở.
--  * anh_mock_start (server ghi giờ bắt đầu), anh_mocks (đọc), v_anh_mocks_chi (trang chị).
--  * anh__claim tạo lại từ 186: thêm nhánh 'mock' + khối trần/sao chờ của đề thi thử; mọi nhánh khác giữ nguyên.
-- Dòng sao đề thi thử: cap_day = null (để trần bộ đề, today_cap của anh_boot, today_practice, trang chị không tính nhầm);
-- ngày của dòng = ngày giờ VN của created_at (= lúc xin sao).
-- Event mock_start do server ghi có ts = received_at (event em tự gửi qua anh_log_events thì ts lấy từ máy em, không bằng):
-- dùng để nhận ra đề do server bắt đầu.

-- ===================================================================== luật, thiết lập
insert into reward_rules (app, kind, amount, daily_capped, evidence_kind, key_pattern) values
  ('anh6-hk1', 'mock', 5, false, null, '^mock:[0-9]{10,16}$')
on conflict (app, kind) do update set amount = excluded.amount, daily_capped = excluded.daily_capped,
  evidence_kind = excluded.evidence_kind, key_pattern = excluded.key_pattern;

insert into app_settings(key, value) values
  -- giả thuyết theo đề lgh (M2_CONTRACT §1): 60 phút, 40 câu × 0,25 điểm
  ('exam_structure', '{"minutes":60,"hypothesis":true,"sections":[
 {"key":"phon","name":"Ngữ âm","pts":1.0,"slots":[["PRON",2],["STRESS",2]]},
 {"key":"lexgr","name":"Từ vựng – Ngữ pháp","pts":3.5,"slots":[["VOC",4],["G_COMP",2],["G_PS",1],["G_PC",1],["G_MOD",1],["G_QTY",1],["G_PREP|G_THERE|G_WILL",1],["WF",3]]},
 {"key":"comm","name":"Giao tiếp – Biển báo","pts":1.0,"slots":[["COMM",2],["SIGN",2]]},
 {"key":"read","name":"Đọc hiểu","pts":2.5,"slots":[["R_CLOZE",5,"passage"],["R_COMP",5,"passage"]]},
 {"key":"err","name":"Tìm lỗi","pts":0.5,"slots":[["ERR",2]]},
 {"key":"write","name":"Viết","pts":1.5,"slots":[["W_RW",3],["W_CUE",2],["W_ORDER",1]]}]}'),
  ('mock_pool', '["tvhl-bo10-de04","vj-hat-mon-2526","vj-duc-giang-2526"]'),   -- ghi lại cho trang chị; web dùng hằng MOCK_SRCS
  ('mock_daily', '2'),
  ('mock_min_answered', '0.8'),
  ('mock_min_time', '0.5')
on conflict (app, key) do update set value = excluded.value;

-- ===================================================================== bắt đầu đề (em)
-- p_mock = {mock_id:'mock:<ms>', items:[id…], sections:[{key,name,pts,ids}], minutes}. Gọi lại cùng mock_id → trả bản cũ (giờ không đặt lại).
-- Số phút lấy từ app_settings.exam_structure (web gửi minutes chỉ để ghi lại), để em không tự rút ngắn ngưỡng thời gian.
create or replace function anh_mock_start(p_token text, p_mock jsonb) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare c text := anh__student(p_token); mid text := p_mock->>'mock_id'; ev events; items jsonb := p_mock->'items';
        secs jsonb := coalesce(p_mock->'sections', '[]'::jsonb); mins int; t timestamptz := now();
begin
  perform anh__rate(c);
  if mid is null or mid !~ '^mock:[0-9]{10,16}$' then raise exception 'bad_mock' using errcode = 'P0001'; end if;
  select * into ev from events where student_code = c and cid = mid;
  if ev.id is null then
    if jsonb_typeof(items) is distinct from 'array' or jsonb_array_length(items) not between 1 and 80
       or exists(select 1 from jsonb_array_elements(items) x where jsonb_typeof(x) <> 'string' or length(x#>>'{}') > 40)
       or (select count(distinct x) from jsonb_array_elements_text(items) x) <> jsonb_array_length(items)
       or jsonb_typeof(secs) <> 'array' or jsonb_array_length(secs) > 12 or octet_length(secs::text) > 8000 then
      raise exception 'bad_mock' using errcode = 'P0001';
    end if;
    mins := greatest(1, least(240, coalesce((anh__setting('exam_structure')->>'minutes')::int, 60)));
    insert into events(student_code, cid, sid, ts, received_at, kind, payload)
    values (c, mid, null, t, t, 'mock_start', jsonb_build_object('k', 'mock_start', 'app', 'anh6-hk1', 'by', 'server', 'mock_id', mid,
              'items', items, 'sections', secs, 'minutes', mins, 'client_minutes', p_mock->'minutes',
              'started_at', t, 'deadline', t + make_interval(mins => mins)))
    on conflict (student_code, cid) do nothing;
    select * into ev from events where student_code = c and cid = mid;
  end if;
  if ev.kind <> 'mock_start' or ev.ts <> ev.received_at then raise exception 'bad_mock' using errcode = 'P0001'; end if;
  return jsonb_build_object('ok', true, 'mock_id', mid, 'started_at', ev.received_at,
    'deadline', ev.received_at + make_interval(mins => coalesce((ev.payload->>'minutes')::int, 60)),
    'minutes', coalesce((ev.payload->>'minutes')::int, 60), 'items', ev.payload->'items', 'sections', ev.payload->'sections',
    'again', ev.received_at < t, 'server_time', now());
end $$;

-- ===================================================================== rương + chuỗi tuần + cộng sao chờ (tạo lại từ 186; thêm sao chờ đề thi thử)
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
              where student_code = p_code and app = 'anh6-hk1' and pending
                and (cap_day = p_day
                     -- 187: sao chờ đề thi thử (không có cap_day vì không tính vào trần bộ đề): theo ngày ghi dòng
                     or (kind = 'mock' and cap_day is null and (created_at at time zone 'Asia/Ho_Chi_Minh')::date = p_day))
              returning requested)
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

-- ===================================================================== nhận sao (tạo lại từ 186; thêm nhánh mock)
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
  ms events; mins numeric; spent interval;   -- 187: đề thi thử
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
  elsif p_kind = 'mock' then
    -- 187 · đề thi thử (M2_CONTRACT §4). Bằng chứng: mock_start (cid = mock_id, server ghi) + mock_submit (cid ev:<mock_id>).
    -- Số câu lấy từ đề server đã ghi lúc bắt đầu; số câu đã trả lời đếm từ event answer (mode mock, cùng mock_id, không bỏ trống).
    -- Thời gian = giờ server lúc nộp (lúc nhận mock_submit, hoặc lúc xin sao nếu sớm hơn) − giờ server lúc bắt đầu.
    select * into ev from events where student_code = p_code and cid = 'ev:' || p_reason_key and kind = 'mock_submit'
       and payload->>'mock_id' = p_reason_key;
    select * into ms from events where student_code = p_code and cid = p_reason_key and kind = 'mock_start' and ts = received_at;
    if ev.id is null or ms.id is null or p_evidence_cid is distinct from 'ev:' || p_reason_key then
      raise exception 'no_evidence' using errcode = 'P0001';
    end if;
    n := coalesce(jsonb_array_length(ms.payload->'items'), 0);
    select count(distinct a.payload->>'id') into first from events a
     where a.student_code = p_code and a.kind = 'answer' and a.payload->>'mode' = 'mock' and a.payload->>'mock_id' = p_reason_key
       and not coalesce((a.payload->>'blank')::boolean, false) and (ms.payload->'items') ? (a.payload->>'id');
    if n = 0 or first < coalesce((anh__setting('mock_min_answered')#>>'{}')::numeric, 0.8) * n then
      raise exception 'no_evidence' using errcode = 'P0001', hint = 'few';
    end if;
    mins := coalesce((ms.payload->>'minutes')::numeric, (anh__setting('exam_structure')->>'minutes')::numeric, 60);
    spent := least(p_now, ev.received_at) - ms.received_at;
    if spent < make_interval(secs => coalesce((anh__setting('mock_min_time')#>>'{}')::numeric, 0.5) * mins * 60) then
      raise exception 'no_evidence' using errcode = 'P0001', hint = 'rush';
    end if;
    day := (p_now at time zone 'Asia/Ho_Chi_Minh')::date;
    why := 'Đề thi thử (' || to_char(day, 'DD/MM') || ', ' || first || '/' || n || ' câu)';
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
  -- 187: đề thi thử — trần riêng mock_daily đề có sao mỗi ngày (đếm cả dòng chờ; không tính vào trần bộ đề),
  -- chưa có rương hôm nay → sao chờ (anh__chest cộng khi rương mở trong ngày)
  if p_kind = 'mock' and d > 0 then
    select count(*) into used from star_ledger
     where student_code = p_code and app = 'anh6-hk1' and kind = 'mock' and (delta > 0 or pending)
       and (created_at at time zone 'Asia/Ho_Chi_Minh')::date = day;
    cap := coalesce((anh__setting('mock_daily')#>>'{}')::int, 2);
    if used >= cap then
      d := 0; why_code := 'cap'; why := why || ' (đủ ' || cap || ' đề có sao hôm nay)';
    elsif not exists(select 1 from star_ledger where student_code = p_code and app = 'anh6-hk1' and reason_key = 'chest:' || day) then
      pend := true; why := why || ' (chờ: xong nhiệm vụ hôm nay để nhận)';
    end if;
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

-- ===================================================================== đọc (em)
create or replace function anh_mocks(p_token text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare c text := anh__student(p_token); d date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
        st jsonb := anh__setting('exam_structure');
begin
  perform anh__rate(c);
  return jsonb_build_object(
    'daily', coalesce((anh__setting('mock_daily')#>>'{}')::int, 2),
    'minutes', coalesce((st->>'minutes')::int, 60),
    'stars', (select amount from reward_rules where app = 'anh6-hk1' and kind = 'mock'),
    'min_answered', coalesce((anh__setting('mock_min_answered')#>>'{}')::numeric, 0.8),
    'min_time', coalesce((anh__setting('mock_min_time')#>>'{}')::numeric, 0.5),
    'today_count', (select count(*) from star_ledger where student_code = c and app = 'anh6-hk1' and kind = 'mock' and (delta > 0 or pending)
                      and (created_at at time zone 'Asia/Ho_Chi_Minh')::date = d),
    'mocks', coalesce((select jsonb_agg(m order by (m->>'started_at')::timestamptz desc) from (
        select jsonb_build_object(
          'mock_id', s.cid,
          'day', (s.received_at at time zone 'Asia/Ho_Chi_Minh')::date,
          'started_at', s.received_at,
          'deadline', s.received_at + make_interval(mins => coalesce((s.payload->>'minutes')::int, 60)),
          'submitted_at', f.received_at,
          'score', f.payload->'score', 'sections', f.payload->'sections', 'n', coalesce(f.payload->'n', to_jsonb(jsonb_array_length(s.payload->'items'))),
          'answered', f.payload->'answered', 'used_ms', f.payload->'used_ms', 'tab_leaves', f.payload->'tab_leaves',
          'careless', f.payload->'careless', 'blanks', f.payload->'blanks', 'wrong', f.payload->'wrong',
          'slow', f.payload->'slow', 'fast', f.payload->'fast',
          'stars', l.delta, 'requested', l.requested, 'pending', coalesce(l.pending, false), 'reason', l.reason,
          'star_day', (l.created_at at time zone 'Asia/Ho_Chi_Minh')::date) m   -- ngày của sao (chờ) = ngày xin sao, có thể khác ngày bắt đầu
          from events s
          left join events f on f.student_code = s.student_code and f.cid = 'ev:' || s.cid and f.kind = 'mock_submit'
          left join star_ledger l on l.student_code = s.student_code and l.app = 'anh6-hk1' and l.reason_key = s.cid
         where s.student_code = c and s.kind = 'mock_start' and s.ts = s.received_at
         order by s.received_at desc limit 20) q), '[]'::jsonb),
    'structure', st,
    'server_time', now());
end $$;

-- ===================================================================== trang chị
create or replace view v_anh_mocks_chi with (security_invoker = true) as
select s.student_code, s.cid as mock_id, (s.received_at at time zone 'Asia/Ho_Chi_Minh')::date as day,
  (f.payload->>'score')::numeric as score, f.payload->'sections' as sections,
  coalesce((f.payload->>'n')::int, jsonb_array_length(s.payload->'items')) as n,
  (f.payload->>'answered')::int as answered, (f.payload->>'used_ms')::bigint as used_ms,
  (f.payload->>'tab_leaves')::int as tab_leaves,
  l.delta as stars, coalesce(l.pending, false) as pending,
  s.received_at as started_at, f.received_at as submitted_at,
  (l.created_at at time zone 'Asia/Ho_Chi_Minh')::date as star_day
from events s
join students st on st.code = s.student_code and st.class = 'anh6-hk1'
left join events f on f.student_code = s.student_code and f.cid = 'ev:' || s.cid and f.kind = 'mock_submit'
left join star_ledger l on l.student_code = s.student_code and l.app = 'anh6-hk1' and l.reason_key = s.cid
where s.kind = 'mock_start' and s.ts = s.received_at;

-- ===================================================================== quyền
revoke all on function anh_mock_start(text, jsonb), anh_mocks(text) from public, anon;
grant execute on function anh_mock_start(text, jsonb), anh_mocks(text) to authenticated;
revoke all on function anh__claim(text, text, text, text, text, timestamptz), anh__chest(text, date, timestamptz) from public, anon, authenticated;
revoke all on v_anh_mocks_chi from anon, public;
grant select on v_anh_mocks_chi to authenticated;
