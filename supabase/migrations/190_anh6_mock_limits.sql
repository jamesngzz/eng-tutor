-- 190 (16/12, chị duyệt sau dữ liệu 15/12: A6-01 làm 5 đề liền, mỗi đề ~10 phút, 8–9,5 điểm, cả 5 đề 0 sao vì "vội"):
--  * mock_min_time 0,5 → 0,25 (60 phút → làm từ 15 phút mới có sao);
--  * tối đa mock_daily (2) đề thi thử MỖI NGÀY, kể cả đề không có sao: anh_mock_start báo 'mock_limit' khi đã bắt đầu đủ 2 đề hôm nay.
update app_settings set value = '0.25' where key = 'mock_min_time';

create or replace function anh_mock_start(p_token text, p_mock jsonb) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare c text := anh__student(p_token); mid text := p_mock->>'mock_id'; ev events; items jsonb := p_mock->'items';
        secs jsonb := coalesce(p_mock->'sections', '[]'::jsonb); mins int; t timestamptz := now();
begin
  perform anh__rate(c);
  if mid is null or mid !~ '^mock:[0-9]{10,16}$' then raise exception 'bad_mock' using errcode = 'P0001'; end if;
  select * into ev from events where student_code = c and cid = mid;
  if ev.id is null then
    -- 190: tối đa mock_daily đề mỗi ngày (kể cả đề không có sao), tính theo ngày giờ VN lúc bắt đầu
    if (select count(*) from events where student_code = c and kind = 'mock_start' and ts = received_at
          and (received_at at time zone 'Asia/Ho_Chi_Minh')::date = (t at time zone 'Asia/Ho_Chi_Minh')::date)
       >= coalesce((anh__setting('mock_daily')#>>'{}')::int, 2) then
      raise exception 'mock_limit' using errcode = 'P0001';
    end if;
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

revoke all on function anh_mock_start(text, jsonb) from public, anon;
grant execute on function anh_mock_start(text, jsonb) to authenticated;
