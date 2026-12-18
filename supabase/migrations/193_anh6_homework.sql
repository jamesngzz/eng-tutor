-- 193 (18/12) · Bài về nhà bắt buộc (HUONG_DAN_TECH_w52.md §5–6, cấu hình mẫu anh6/t027-v2/w52/hw_2026-12-20.json).
--  * Bảng homework (một dòng / hw_id + em): chị nạp bằng anh_hw_set(p_json) (định dạng file hw_*.json). RLS bật, chỉ chị SELECT.
--  * Tiến độ KHÔNG lưu riêng: anh__hw_eval tính lại từ events / star_ledger mỗi lần (anh__hw_progress, anh_hw_status, anh_hw_report).
--  * Luật chống làm vội (§5.3): câu có payload.rush = true (web đánh dấu) là vội; ngoài ra một câu trả lời chỉ được tính khi active_ms ≥ 4000 (câu tự gõ: item_t txt/ord) / 2000 (trắc nghiệm),
--    và câu txt có độ dài câu em gõ (resps[0]) ≥ 40% độ dài đáp án (payload.key). Câu còn lại là RUSH (đếm, không tính).
--  * Sao: phần tự chọn (bộ đề, đề thi thử không thuộc bài về nhà) thành sao chờ tới khi xong bài về nhà (trigger trên star_ledger +
--    bảng homework_holds); xong hết trước hạn → +bonus_stars một lần (kind hw_bonus, reason_key hw:<hw_id>), server tự kiểm.
-- Không sửa anh__claim / anh__chest (186/187); chỉ tạo lại anh_claim_stars (120) để báo đúng "sao chờ bài về nhà".
-- hw_report.py (anh6/tools) chép khối anh__hw_eval bên dưới vào pg_temp để chạy được cả trên database chưa có 193.

-- ===================================================================== bảng
create table if not exists homework(
  id          text not null check (id ~ '^[A-Za-z0-9_.:-]{1,60}$'),
  student     text not null references students(code),
  title       text not null check (char_length(title) between 1 and 200),
  open_at     timestamptz not null,
  due_at      timestamptz not null,
  blocks      jsonb not null check (jsonb_typeof(blocks) = 'array'),
  bonus_stars int not null default 0 check (bonus_stars between 0 and 100),
  active      boolean not null default true,
  released_at timestamptz,              -- lúc server ghi nhận em xong hết (thưởng + mở sao chờ); không phải tiến độ
  created_by  text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  primary key (id, student),
  check (due_at > open_at)
);
alter table homework enable row level security;
revoke all on homework from public, anon, authenticated;
grant select on homework to authenticated;
drop policy if exists teacher_read on homework;
create policy teacher_read on homework for select to authenticated using (anh_is_teacher());

-- sao tự chọn bị giữ vì bài về nhà chưa xong
create table if not exists homework_holds(
  student_code text not null references students(code),
  reason_key   text not null,
  hw_id        text not null,
  also_chest   boolean not null default false,   -- dòng sao vốn đã là sao chờ rương (chưa mở rương hôm đó)
  created_at   timestamptz not null default now(),
  primary key (student_code, reason_key)
);
alter table homework_holds enable row level security;
revoke all on homework_holds from public, anon, authenticated;
grant select on homework_holds to authenticated;
drop policy if exists teacher_read on homework_holds;
create policy teacher_read on homework_holds for select to authenticated using (anh_is_teacher());

insert into app_settings(key, value) values
  ('hw_rules', '{"typed_ms":4000,"mcq_ms":2000,"min_len":0.4,"hold_days":3,"max_answer_ms":300000}')
on conflict (app, key) do update set value = excluded.value;

-- ===================================================================== tính tiến độ (thuần đọc)
-- @@HW_EVAL_BEGIN (hw_report.py chép nguyên khối này, đổi tên hàm sang pg_temp.anh__hw_eval)
-- p_blocks: mảng block của MỘT em (định dạng hw_*.json). Trả {blocks:[…], pct, complete, on_time, completed_at, minutes, first_pct, rush, last_seen}.
-- Mỗi câu trả lời (events.kind='answer', ts ≥ p_open, mode ≠ mock) gom theo mã câu:
--   fresh  = mã câu chưa có câu trả lời nào trước p_open và câu trả lời đầu tiên trong cửa sổ có seen_before ≠ true ("câu chưa gặp");
--   t_ok   = lúc của câu trả lời KHÔNG vội đầu tiên (null = chưa có) — câu vội làm lại sau vẫn được tính;
--   tags   = mục (kp, kps[], skill), dtags = dạng (skill, dang, xs).
-- Thứ tự gán (một câu chỉ tính cho một block): mọi block items → kp → dang (kể cả fallback của mock), theo thứ tự trong file.
-- items: đủ mọi mã trong ids có t_ok (không cần đúng, không cần chưa gặp). kp/dang: n mã fresh có t_ok, khớp mục/dạng.
-- mission: các ô trong plan:<day> (mặc định 1,2,3) đã có sao p<ô>:<day>, hoặc đã mở rương chest:<day>.
-- mock: n đề bắt đầu sau p_open (server ghi), đã nộp, giờ server nộp − bắt đầu ≥ min_minutes phút, trả lời ≥ min_answered × số câu.
--   fallback: chỉ dùng khi web báo kho đề thi thử của em còn dưới 35 câu mới (event hw_mock_fallback {hw_id, block}; web tự tính,
--   server không có danh sách câu kho) → xong khi mọi block fallback xong. Báo cáo luôn hiện tiến độ fallback.
-- verify: có knowledge_check_finish của mục kp sau p_open.
-- Tiến độ đếm cả câu làm sau hạn (bài trễ vẫn phải làm); on_time = xong hết và lúc xong (completed_at) ≤ p_due.
create or replace function anh__hw_eval(p_code text, p_open timestamptz, p_due timestamptz, p_blocks jsonb, p_hw_id text)
returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  cfg jsonb := coalesce((select value from app_settings where app = 'anh6-hk1' and key = 'hw_rules'), '{}'::jsonb);
  t_typed int := coalesce((cfg->>'typed_ms')::int, 4000);
  t_mcq int := coalesce((cfg->>'mcq_ms')::int, 2000);
  minlen numeric := coalesce((cfg->>'min_len')::numeric, 0.4);
  maxms bigint := coalesce((cfg->>'max_answer_ms')::bigint, 300000);
  ids jsonb; b jsonb; nb int; i int; stage int; used text[] := '{}';
  res jsonb[]; r jsonb; k text; n int; d int; tot int; rsh int; tdone timestamptz; lst jsonb;
  pl jsonb; v_min numeric; v_ans numeric; fb jsonb; fbr jsonb; fbx jsonb; m_sum numeric; mock_counted boolean := false; fb_on boolean; fbd int; fbt int; fbc boolean; att jsonb; mok int;
  est_t numeric := 0; est_d numeric := 0; all_ok boolean := true; t_all timestamptz; missing jsonb := '[]';
  out jsonb := '[]'; m_min numeric := 0; a_ms bigint := 0; n_fresh int := 0; n_first int := 0; n_rush int := 0;
begin
  if p_blocks is null or jsonb_typeof(p_blocks) <> 'array' then p_blocks := '[]'::jsonb; end if;
  nb := jsonb_array_length(p_blocks);
  res := array_fill(null::jsonb, array[greatest(nb, 1)]);

  -- câu trả lời trong cửa sổ, gom theo mã câu
  with s0 as (
    select distinct e.payload->>'id' id from events e
     where e.student_code = p_code and e.kind = 'answer' and e.ts < p_open and coalesce(e.payload->>'id', '') <> ''),
  a as (
    select e.payload p, e.ts, e.id eid, coalesce(e.payload->>'item_t', '') t,
           least(maxms, greatest(0, coalesce((e.payload->>'active_ms')::bigint, (e.payload->>'wall_ms')::bigint, 0))) ms
      from events e
     where e.student_code = p_code and e.kind = 'answer' and e.ts >= p_open
       and coalesce(e.payload->>'mode', '') <> 'mock' and coalesce(e.payload->>'id', '') <> ''),
  r0 as (
    select a.*, a.p->>'id' id,
      (coalesce((a.p->>'rush')::boolean, false)   -- web đã đánh dấu vội (192: câu gõ rác; hw.js)
       or a.ms < case when a.t in ('txt', 'ord') then t_typed else t_mcq end
       or (a.t = 'txt' and char_length(btrim(coalesce(a.p->'resps'->>0, a.p->>'ans', '')))
                           < minlen * char_length(btrim(coalesce(a.p->>'key', ''))))) rush,
      row_number() over (partition by a.p->>'id' order by a.ts, a.eid) rn
      from a),
  g as (
    select r0.id,
      bool_or(r0.rn = 1 and coalesce((r0.p->>'seen_before')::boolean, false) is not true) and not exists(select 1 from s0 where s0.id = r0.id) fresh,
      min(r0.ts) filter (where not r0.rush) t_ok,
      count(*) filter (where r0.rush) n_rush,
      bool_or(r0.rn = 1 and coalesce((r0.p->>'first')::boolean, (r0.p->>'ok')::boolean, false)) first_ok,
      sum(r0.ms) ms,
      (select coalesce(jsonb_agg(distinct x), '[]'::jsonb) from (
         select r1.p->>'kp' x from r0 r1 where r1.id = r0.id and r1.p ? 'kp'
         union select r1.p->>'skill' from r0 r1 where r1.id = r0.id
         union select jsonb_array_elements_text(case when jsonb_typeof(r1.p->'kps') = 'array' then r1.p->'kps' else '[]'::jsonb end)
                 from r0 r1 where r1.id = r0.id) q where x is not null) tags,
      (select coalesce(jsonb_agg(distinct x), '[]'::jsonb) from (
         select r1.p->>'skill' x from r0 r1 where r1.id = r0.id
         union select r1.p->>'dang' from r0 r1 where r1.id = r0.id
         union select r1.p->>'xs' from r0 r1 where r1.id = r0.id) q where x is not null) dtags
      from r0 group by r0.id)
  select coalesce(jsonb_agg(to_jsonb(g)), '[]'::jsonb) into ids from g;

  select coalesce(sum((x->>'ms')::bigint), 0), count(*) filter (where (x->>'fresh')::boolean),
         count(*) filter (where (x->>'fresh')::boolean and (x->>'first_ok')::boolean), coalesce(sum((x->>'n_rush')::int), 0)
    into a_ms, n_fresh, n_first, n_rush from jsonb_array_elements(ids) x;

  for stage in 1..4 loop
    for i in 0 .. nb - 1 loop
      b := p_blocks->i; k := b->>'kind';
      continue when not ((stage = 1 and k = 'items') or (stage = 2 and k = 'kp') or (stage = 3 and k in ('dang', 'mock'))
                         or (stage = 4 and k not in ('items', 'kp', 'dang', 'mock')));
      r := jsonb_build_object('i', i, 'day', b->>'day', 'kind', k, 'label', coalesce(b->>'label', k),
                              'est_min', coalesce((b->>'est_min')::numeric, 0));
      if k = 'items' then
        select count(*) filter (where x.t_ok is not null), max(x.t_ok), coalesce(sum(x.n_rush), 0),
               coalesce(jsonb_agg(w.id) filter (where x.t_ok is not null), '[]'::jsonb)
          into d, tdone, rsh, lst
          from jsonb_array_elements_text(coalesce(b->'ids', '[]'::jsonb)) w(id)
          left join jsonb_to_recordset(ids) x(id text, t_ok timestamptz, n_rush int) on x.id = w.id;
        tot := jsonb_array_length(coalesce(b->'ids', '[]'::jsonb));
        used := used || array(select jsonb_array_elements_text(coalesce(b->'ids', '[]'::jsonb)));
        r := r || jsonb_build_object('done', d, 'total', tot, 'rush', rsh, 'done_ids', lst, 'ids', coalesce(b->'ids', '[]'::jsonb),
                                     'completed_at', case when d >= tot then tdone end);
      elsif k in ('kp', 'dang') then
        r := r || (select jsonb_build_object('done', least(q.d, q.n), 'total', q.n, 'rush', q.rsh, 'done_ids', q.lst,
                                             'completed_at', case when q.d >= q.n then q.tdone end)
                     from (select coalesce((b->>'n')::int, 10) n, count(*)::int d, max(t_ok) tdone,
                                  coalesce(jsonb_agg(id order by t_ok), '[]'::jsonb) lst,
                                  (select coalesce(sum(x.n_rush), 0)::int from jsonb_to_recordset(ids) x(id text, fresh boolean, n_rush int, tags jsonb, dtags jsonb)
                                    where x.fresh and not (x.id = any(used))
                                      and case when k = 'kp' then x.tags ? (b->>'kp') else x.dtags ? (b->>'dang') end) rsh
                             from (select x.id, x.t_ok from jsonb_to_recordset(ids) x(id text, fresh boolean, t_ok timestamptz, tags jsonb, dtags jsonb)
                                    where x.fresh and x.t_ok is not null and not (x.id = any(used))
                                      and case when k = 'kp' then x.tags ? (b->>'kp') else x.dtags ? (b->>'dang') end
                                    order by x.t_ok limit coalesce((b->>'n')::int, 10)) y) q);
        used := used || array(select jsonb_array_elements_text(r->'done_ids'));
        r := r || jsonb_build_object(k, b->>k);
      elsif k = 'mock' then
        n := greatest(1, coalesce((b->>'n')::int, 1));
        v_min := coalesce((b->>'min_minutes')::numeric, 30); v_ans := coalesce((b->>'min_answered')::numeric, 0.8);
        select coalesce(jsonb_agg(jsonb_build_object('mock_id', m.cid, 'minutes', round(m.mins, 1), 'answered', m.answered, 'n', m.n_items,
                                                     'ok', m.mins >= v_min and m.answered >= v_ans * m.n_items, 'submitted_at', m.sub_at)
                                  order by m.sub_at), '[]'::jsonb),
               count(*) filter (where m.mins >= v_min and m.answered >= v_ans * m.n_items),
               coalesce(sum(least(m.mins, coalesce((m.minutes)::numeric, 60))), 0)
          into att, mok, m_sum
          from (select s.cid, f.received_at sub_at, extract(epoch from f.received_at - s.received_at) / 60 mins,
                       s.payload->>'minutes' minutes,
                       coalesce(jsonb_array_length(s.payload->'items'), 0) n_items,
                       (select count(distinct a.payload->>'id') from events a
                         where a.student_code = p_code and a.kind = 'answer' and a.payload->>'mode' = 'mock'
                           and a.payload->>'mock_id' = s.cid and not coalesce((a.payload->>'blank')::boolean, false)
                           and (s.payload->'items') ? (a.payload->>'id')) answered
                  from events s
                  join events f on f.student_code = s.student_code and f.cid = 'ev:' || s.cid and f.kind = 'mock_submit'
                 where s.student_code = p_code and s.kind = 'mock_start' and s.ts = s.received_at and s.received_at >= p_open) m;
        if not mock_counted then m_min := m_min + m_sum; mock_counted := true; end if;   -- phút làm đề: tính một lần dù có nhiều block mock
        select max((x->>'submitted_at')::timestamptz) into tdone
          from (select x from jsonb_array_elements(att) x where (x->>'ok')::boolean order by (x->>'submitted_at')::timestamptz limit n) q;
        r := r || jsonb_build_object('attempts', att, 'mock_ok', mok, 'min_minutes', v_min, 'min_answered', v_ans);
        fb_on := false; fbr := '[]'::jsonb; fbd := 0; fbt := 0; fbc := true; t_all := null;
        if jsonb_typeof(b->'fallback') = 'array' and jsonb_array_length(b->'fallback') > 0 then
          fb_on := exists(select 1 from events e where e.student_code = p_code and e.kind = 'hw_mock_fallback'
                            and e.payload->>'hw_id' = p_hw_id and (e.payload->>'block') = i::text);
          for fb in select * from jsonb_array_elements(b->'fallback') loop
            select jsonb_build_object('kind', 'dang', 'dang', fb->>'dang', 'done', least(q.d, q.n), 'total', q.n, 'done_ids', q.lst,
                                      'completed_at', case when q.d >= q.n then q.tdone end)
              into fbx
              from (select coalesce((fb->>'n')::int, 10) n, count(*)::int d, max(t_ok) tdone, coalesce(jsonb_agg(id order by t_ok), '[]'::jsonb) lst
                      from (select x.id, x.t_ok from jsonb_to_recordset(ids) x(id text, fresh boolean, t_ok timestamptz, dtags jsonb)
                             where x.fresh and x.t_ok is not null and not (x.id = any(used)) and x.dtags ? (fb->>'dang')
                             order by x.t_ok limit coalesce((fb->>'n')::int, 10)) y) q;
            used := used || array(select jsonb_array_elements_text(fbx->'done_ids'));
            fbr := fbr || jsonb_build_array(fbx);
            fbd := fbd + (fbx->>'done')::int; fbt := fbt + (fbx->>'total')::int;
            fbc := fbc and (fbx->>'done')::int >= (fbx->>'total')::int;
            t_all := greatest(t_all, (fbx->>'completed_at')::timestamptz);
          end loop;
          r := r || jsonb_build_object('fallback', fbr, 'fallback_on', fb_on);
        end if;
        if mok < n and fb_on then
          r := r || jsonb_build_object('done', case when fbc then fbt else least(fbd, fbt - 1) end, 'total', fbt,
                                       'completed_at', case when fbc then t_all end, 'rush', 0, 'via', 'fallback');
        else
          r := r || jsonb_build_object('done', least(mok, n), 'total', n, 'completed_at', case when mok >= n then tdone end, 'rush', 0);
        end if;
      elsif k = 'mission' then
        select payload into pl from events where student_code = p_code and cid = 'plan:' || (b->>'day');
        select count(*)::int, max(l.created_at),
               jsonb_array_length(coalesce(pl->'parts', '[1,2,3]'::jsonb))
          into d, tdone, tot
          from jsonb_array_elements_text(coalesce(pl->'parts', '[1,2,3]'::jsonb)) pt
          join star_ledger l on l.student_code = p_code and l.app = 'anh6-hk1' and l.reason_key = 'p' || pt || ':' || (b->>'day');
        select l.created_at into t_all from star_ledger l
         where l.student_code = p_code and l.app = 'anh6-hk1' and l.reason_key = 'chest:' || (b->>'day');
        if t_all is not null then d := tot; tdone := coalesce(tdone, t_all); end if;
        r := r || jsonb_build_object('done', d, 'total', tot, 'rush', 0, 'completed_at', case when d >= tot then tdone end);
      elsif k = 'verify' then
        select min(e.ts) into tdone from events e
         where e.student_code = p_code and e.kind = 'knowledge_check_finish' and e.payload->>'kp' = b->>'kp' and e.ts >= p_open;
        r := r || jsonb_build_object('kp', b->>'kp', 'done', case when tdone is null then 0 else 1 end, 'total', 1, 'rush', 0,
                                     'completed_at', tdone);
      else
        r := r || jsonb_build_object('done', 0, 'total', 1, 'rush', 0, 'completed_at', null, 'unknown', true);
      end if;
      res[i + 1] := r;
    end loop;
  end loop;

  t_all := null;
  for i in 0 .. nb - 1 loop
    r := res[i + 1];
    tot := greatest(1, (r->>'total')::int);
    est_t := est_t + (r->>'est_min')::numeric;
    est_d := est_d + (r->>'est_min')::numeric * least(1, (r->>'done')::numeric / tot);
    if (r->>'done')::int >= tot then
      r := r || '{"complete":true}'; t_all := greatest(t_all, (r->>'completed_at')::timestamptz);
    else
      r := r || '{"complete":false}'; all_ok := false;
      missing := missing || jsonb_build_object('label', r->>'label', 'done', (r->>'done')::int, 'total', tot, 'day', r->>'day');
    end if;
    out := out || jsonb_build_array(r);
  end loop;

  return jsonb_build_object(
    'blocks', out,
    'est_total', est_t, 'est_done', round(est_d, 1),
    'pct', case when est_t > 0 then round(100 * est_d / est_t) else 0 end,
    'complete', all_ok and nb > 0,
    'completed_at', case when all_ok and nb > 0 then t_all end,
    'on_time', all_ok and nb > 0 and (t_all is null or t_all <= p_due),
    'missing', missing,
    'minutes', round((a_ms / 60000.0) + m_min),
    'first_n', n_fresh, 'first_ok', n_first,
    'first_pct', case when n_fresh > 0 then round(100.0 * n_first / n_fresh) end,
    'rush', n_rush,
    'last_seen', (select max(received_at) from events where student_code = p_code));
end $$;
-- @@HW_EVAL_END

-- ===================================================================== tiến độ một bài của một em
create or replace function anh__hw_progress(p_code text, p_hw_id text) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare h homework; pr jsonb;
begin
  select * into h from homework where id = p_hw_id and student = p_code;
  if h.id is null then return null; end if;
  pr := anh__hw_eval(p_code, h.open_at, h.due_at, h.blocks, h.id);
  return pr || jsonb_build_object('hw_id', h.id, 'student', h.student, 'title', h.title, 'open_at', h.open_at, 'due_at', h.due_at,
    'bonus_stars', h.bonus_stars, 'released_at', h.released_at, 'active', h.active,
    'bonus_given', exists(select 1 from star_ledger where student_code = p_code and app = 'anh6-hk1' and reason_key = 'hw:' || h.id),
    'late', now() > h.due_at and not (pr->>'complete')::boolean,
    'held', coalesce((select sum(l.requested) from homework_holds o join star_ledger l on l.student_code = o.student_code and l.app = 'anh6-hk1'
                                                and l.reason_key = o.reason_key and l.pending
                       where o.student_code = p_code and o.hw_id = h.id), 0));
end $$;

-- ===================================================================== xong hết: thưởng (nếu trước hạn) + mở sao chờ bài về nhà
-- Gọi từ anh_hw_status khi tiến độ báo complete. Một lần cho mỗi (hw_id, em): released_at.
create or replace function anh__hw_release(p_code text, p_hw_id text, p_prog jsonb) returns int
language plpgsql security definer set search_path = public, pg_temp as $$
declare h homework; bonus int := 0;
begin
  if p_prog is null or not coalesce((p_prog->>'complete')::boolean, false) then return 0; end if;
  update homework set released_at = now() where id = p_hw_id and student = p_code and released_at is null returning * into h;
  if h.id is null then return 0; end if;
  if coalesce((p_prog->>'on_time')::boolean, false) and h.bonus_stars > 0 then
    insert into star_ledger(student_code, delta, requested, kind, reason, reason_key, created_by)
    values (p_code, h.bonus_stars, h.bonus_stars, 'hw_bonus', 'Xong bài về nhà bắt buộc trước hạn (' || h.title || ')',
            'hw:' || h.id, 'system')
    on conflict (student_code, app, reason_key) do nothing;
    if found then bonus := h.bonus_stars; end if;
  end if;
  -- sao chờ vì bài về nhà: cộng ngay; dòng vốn chờ rương thì chỉ cộng khi rương hôm đó đã mở (không thì để anh__chest cộng)
  update star_ledger l set delta = l.requested, pending = false
    from homework_holds o
   where o.student_code = p_code and o.hw_id = h.id and l.student_code = p_code and l.app = 'anh6-hk1'
     and l.reason_key = o.reason_key and l.pending
     and (not o.also_chest or exists(select 1 from star_ledger c where c.student_code = p_code and c.app = 'anh6-hk1'
                                       and c.reason_key = 'chest:' || coalesce(l.cap_day, (l.created_at at time zone 'Asia/Ho_Chi_Minh')::date)));
  return bonus;
end $$;

-- ===================================================================== giữ sao phần tự chọn khi bài về nhà chưa xong
-- Dòng sao bộ đề (exam_set_rec/free) và đề thi thử (mock, khi bài về nhà của em không có block mock) em xin trong lúc
-- có bài về nhà đang mở (open_at ≤ lúc xin ≤ due_at + hold_days, chưa released) → sao chờ, ghi homework_holds.
-- anh__chest (mở rương) không được cộng dòng đang bị giữ: trigger BEFORE UPDATE giữ nguyên pending.
create or replace function anh__hw_hold_ins() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare h homework; hd int := coalesce((anh__setting('hw_rules')->>'hold_days')::int, 3); ch boolean;
begin
  if new.app <> 'anh6-hk1' or new.kind not in ('exam_set_rec', 'exam_set_free', 'mock') or new.created_by <> 'student'
     or not (coalesce(new.pending, false) or new.delta > 0) then
    return new;
  end if;
  select * into h from homework w
   where w.student = new.student_code and w.active and w.released_at is null
     and w.open_at <= new.created_at and new.created_at <= w.due_at + make_interval(days => hd)
     and jsonb_array_length(w.blocks) > 0
     and not (new.kind = 'mock' and exists(select 1 from jsonb_array_elements(w.blocks) x where x->>'kind' = 'mock'))
   order by w.due_at limit 1;
  if h.id is null then return new; end if;
  ch := coalesce(new.pending, false);
  if not ch then new.requested := new.delta; new.delta := 0; new.pending := true; end if;
  new.reason := new.reason || ' (chờ: xong bài về nhà bắt buộc để nhận)';
  insert into homework_holds(student_code, reason_key, hw_id, also_chest) values (new.student_code, new.reason_key, h.id, ch)
  on conflict (student_code, reason_key) do nothing;
  return new;
end $$;

create or replace function anh__hw_hold_upd() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if old.pending and not new.pending
     and exists(select 1 from homework_holds o join homework w on w.id = o.hw_id and w.student = o.student_code
                 where o.student_code = new.student_code and o.reason_key = new.reason_key and w.released_at is null) then
    new.pending := true; new.delta := 0;
  end if;
  return new;
end $$;

drop trigger if exists hw_hold_ins on star_ledger;
create trigger hw_hold_ins before insert on star_ledger for each row execute function anh__hw_hold_ins();
drop trigger if exists hw_hold_upd on star_ledger;
create trigger hw_hold_upd before update on star_ledger for each row execute function anh__hw_hold_upd();

-- anh_claim_stars (tạo lại từ 120): báo đúng khi sao vừa ghi bị giữ vì bài về nhà
create or replace function anh_claim_stars(p_token text, p_kind text, p_reason_key text, p_evidence_cid text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare c text; r jsonb; l star_ledger;
begin
  c := anh__student(p_token);
  perform anh__rate(c);
  r := anh__claim(c, p_kind, p_reason_key, p_evidence_cid, 'student', now());
  if exists(select 1 from homework_holds where student_code = c and reason_key = p_reason_key) then
    select * into l from star_ledger where student_code = c and app = 'anh6-hk1' and reason_key = p_reason_key;
    if l.pending then
      r := r || jsonb_build_object('delta', 0, 'pending', true, 'hw_hold', true, 'reason', l.reason, 'requested', l.requested);
    end if;
  end if;
  return r;
end $$;

-- ===================================================================== chị nạp bài về nhà
-- p_json = nội dung file hw_*.json: {hw_id, title, open, due, bonus_stars, students:{<mã em>:[block…]}}. Upsert theo (hw_id, em).
-- Em không có trong file: giữ nguyên dòng cũ. "active": false (tuỳ chọn) để tắt bài.
create or replace function anh_hw_set(p_json jsonb) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare hid text := p_json->>'hw_id'; t_open timestamptz; t_due timestamptz; st text; bl jsonb; b jsonb; n_st int := 0; n_bl int := 0;
        who text := coalesce(auth.jwt()->>'email', current_user); kinds text[] := array['mission','items','kp','dang','mock','verify'];
begin
  perform anh__need_teacher();
  if p_json is null or jsonb_typeof(p_json) <> 'object' or hid is null or hid !~ '^[A-Za-z0-9_.:-]{1,60}$' then
    raise exception 'bad_hw' using errcode = 'P0001', hint = 'hw_id';
  end if;
  begin
    t_open := (p_json->>'open')::timestamptz; t_due := (p_json->>'due')::timestamptz;
  exception when others then raise exception 'bad_hw' using errcode = 'P0001', hint = 'open/due';
  end;
  if t_open is null or t_due is null or t_due <= t_open then raise exception 'bad_hw' using errcode = 'P0001', hint = 'open/due'; end if;
  if jsonb_typeof(p_json->'students') <> 'object' then raise exception 'bad_hw' using errcode = 'P0001', hint = 'students'; end if;
  for st, bl in select * from jsonb_each(p_json->'students') loop
    if not exists(select 1 from students where code = st) then raise exception 'bad_hw' using errcode = 'P0001', hint = 'student ' || st; end if;
    if jsonb_typeof(bl) <> 'array' or jsonb_array_length(bl) > 60 then raise exception 'bad_hw' using errcode = 'P0001', hint = 'blocks ' || st; end if;
    for b in select * from jsonb_array_elements(bl) loop
      if jsonb_typeof(b) <> 'object' or not (b->>'kind' = any(kinds))
         or (b ? 'day' and (b->>'day') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$')
         or (b->>'kind' = 'items' and (jsonb_typeof(b->'ids') <> 'array' or jsonb_array_length(b->'ids') = 0))
         or (b->>'kind' in ('kp', 'verify') and coalesce(b->>'kp', '') = '')
         or (b->>'kind' = 'dang' and coalesce(b->>'dang', '') = '')
         or (b->>'kind' in ('kp', 'dang', 'mock') and b ? 'n' and coalesce((b->>'n')::int, 0) not between 1 and 200) then
        raise exception 'bad_hw' using errcode = 'P0001', hint = 'block ' || st || ': ' || left(b::text, 120);
      end if;
    end loop;
    insert into homework(id, student, title, open_at, due_at, blocks, bonus_stars, active, created_by)
    values (hid, st, coalesce(nullif(p_json->>'title', ''), hid), t_open, t_due, bl, coalesce((p_json->>'bonus_stars')::int, 0),
            coalesce((p_json->>'active')::boolean, true), who)
    on conflict (id, student) do update set title = excluded.title, open_at = excluded.open_at, due_at = excluded.due_at,
      blocks = excluded.blocks, bonus_stars = excluded.bonus_stars, active = excluded.active, updated_at = now();
    n_st := n_st + 1; n_bl := n_bl + jsonb_array_length(bl);
  end loop;
  return jsonb_build_object('ok', true, 'hw_id', hid, 'students', n_st, 'blocks', n_bl, 'open_at', t_open, 'due_at', t_due);
end $$;

-- ===================================================================== em xem (và server tự ghi nhận khi xong)
-- Bài đang mở (open_at ≤ bây giờ), còn hiệu lực tới 2 ngày sau hạn nếu đã xong / 7 ngày nếu chưa xong.
create or replace function anh_hw_status(p_token text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare c text := anh__student(p_token); h homework; pr jsonb; out jsonb := '[]'; bn int;
begin
  perform anh__rate(c);
  for h in select * from homework where student = c and active and open_at <= now()
              and now() <= due_at + case when released_at is null then interval '7 days' else interval '2 days' end
            order by due_at loop
    pr := anh__hw_progress(c, h.id);
    bn := 0;
    if (pr->>'complete')::boolean and h.released_at is null then
      bn := anh__hw_release(c, h.id, pr);
      pr := pr || jsonb_build_object('released_at', now(), 'bonus_new', bn, 'just_done', true,
                                     'bonus_given', exists(select 1 from star_ledger where student_code = c and app = 'anh6-hk1' and reason_key = 'hw:' || h.id));
    end if;
    out := out || jsonb_build_array(pr);
  end loop;
  return jsonb_build_object('homework', out, 'server_time', now()) || anh__balance(c);
end $$;

-- ===================================================================== chị xem cả lớp
create or replace function anh_hw_report() returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare h homework; out jsonb := '[]';
begin
  perform anh__need_teacher();
  for h in select w.* from homework w join students s on s.code = w.student and s.class = 'anh6-hk1'
            where w.active and now() <= w.due_at + interval '14 days' order by w.due_at desc, w.student loop
    out := out || jsonb_build_array(anh__hw_progress(h.student, h.id));
  end loop;
  return jsonb_build_object('homework', out, 'server_time', now());
end $$;

-- ===================================================================== quyền
revoke all on function anh__hw_eval(text, timestamptz, timestamptz, jsonb, text), anh__hw_progress(text, text),
  anh__hw_release(text, text, jsonb), anh__hw_hold_ins(), anh__hw_hold_upd() from public, anon, authenticated;
revoke all on function anh_hw_set(jsonb), anh_hw_status(text), anh_hw_report(), anh_claim_stars(text, text, text, text) from public, anon;
grant execute on function anh_hw_set(jsonb), anh_hw_status(text), anh_hw_report(), anh_claim_stars(text, text, text, text) to authenticated;
