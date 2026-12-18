-- 192 · w52 (18/12). Chị duyệt trong anh6/t027-v2/w52/HUONG_DAN_TECH_w52.md §1.1 và §2.2.
--  * ART ("Mạo từ: a / an / the / không dùng") thành mục kiến thức trên web: anh__kp_state đếm chuỗi cho ART, anh__queue
--    đưa ART vào hàng luyện khi chị giao (assignments) / em đứt chuỗi. Hàng dự phòng (không có lý do nào) vẫn KHÔNG lấy ART
--    (chỉ 3 câu tự gõ; tránh mọi em tự dưng phải làm mục mới khi chưa được giao).
--  * Câu trả lời web gắn payload.rush = true (câu tự gõ rác / quá ngắn: dưới 40% độ dài đáp án, xem mission.js junkResp):
--    anh__kp_state bỏ qua khi đếm chuỗi (không +1, không làm đứt chuỗi); câu vẫn tính là "đã gặp".
--    Trước 192 chưa web nào gửi payload.rush (vội theo giờ vẫn tính bằng wall_ms như cũ) nên lịch sử cũ không đổi.
-- Hai hàm chép nguyên văn từ 186 (bản mới nhất, 187–191 không tạo lại), chỉ đổi các dòng ghi "192".

update kps set name = 'Mạo từ: a / an / the / không dùng' where app = 'anh6-hk1' and code = 'ART';

-- ===================================================================== trạng thái từng mục (luật đếm)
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
  webkp text[] := coalesce((select array_agg(code) from kps where app = 'anh6-hk1' and code not in ('WFX', 'VOCR')), '{}');   -- 192: ART là mục web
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
    if coalesce((e.p->>'rush')::boolean, false) then continue; end if;   -- 192: câu gõ rác / quá ngắn (web gắn rush): không đếm, không làm đứt chuỗi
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

-- ===================================================================== hàng luyện
create or replace function anh__queue(p_code text, p_day date, p_state jsonb) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare clc boolean := (select clc from students where code = p_code); res jsonb;
begin
  with act as (    -- mục web của em (bỏ mục chỉ dùng cho giấy / từ vựng; CLC chỉ khi em CLC)
    select code, sort from kps where app = 'anh6-hk1' and code not in ('WFX', 'VOCR') and (scope <> 'clc' or clc)   -- 192: + ART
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

revoke all on function anh__kp_state(text, timestamptz), anh__queue(text, date, jsonb) from public, anon, authenticated;
