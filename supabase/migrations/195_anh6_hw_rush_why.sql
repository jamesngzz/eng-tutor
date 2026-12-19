-- 195 (19/12): bài về nhà bỏ hẳn luật chống làm vội. Máy em còn mở bản web cũ vẫn gửi rush:true (theo thời gian) —
-- server chỉ coi là vội khi có rush_why (câu gõ rác, 192). Tạo lại anh__hw_eval từ bản 193, chỉ đổi dòng đó.
CREATE OR REPLACE FUNCTION public.anh__hw_eval(p_code text, p_open timestamp with time zone, p_due timestamp with time zone, p_blocks jsonb, p_hw_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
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
      (coalesce((a.p->>'rush')::boolean, false) and a.p ? 'rush_why'   -- 195: chỉ cờ câu gõ rác (192, có rush_why); bỏ cờ vội của hw.js cũ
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
end $function$;
