-- 191 (16/12): một sự kiện hỏng không được làm kẹt cả hàng chờ của máy em.
-- Trước: anh__log báo 'bad_batch' cho CẢ lô nếu một sự kiện quá 16 KB / cid rỗng hoặc > 64 ký tự → web thử lại mãi lô đó,
-- mọi bài làm sau nó trên máy ấy không bao giờ lên server. Nay: bỏ riêng sự kiện hỏng (ghi một sự kiện 'log_rejected' để chị thấy),
-- vẫn ghi các sự kiện còn lại. Lô không phải mảng hoặc > 500 sự kiện vẫn báo 'bad_batch' (web không bao giờ gửi như vậy).
create or replace function anh__log(c text, p_events jsonb) returns integer
language plpgsql security definer set search_path = public, pg_temp as $$
declare n int; bad int;
begin
  if jsonb_typeof(p_events) <> 'array' or jsonb_array_length(p_events) > 500 then
    raise exception 'bad_batch' using errcode = 'P0001';
  end if;
  insert into events(student_code, cid, sid, ts, kind, payload)
  select c, e->>'cid', left(e->>'sid', 64),
         to_timestamp(coalesce((e->>'t')::double precision, extract(epoch from now())*1000) / 1000),
         coalesce(e->>'k','log'), e
  from jsonb_array_elements(p_events) e
  where jsonb_typeof(e) = 'object' and coalesce(e->>'cid','') <> '' and length(e->>'cid') <= 64
    and length(coalesce(e->>'k','log')) <= 40 and octet_length(e::text) <= 16384
    and coalesce(e->>'t', '0') ~ '^[0-9]+(\.[0-9]+)?$'
  on conflict (student_code, cid) do nothing;
  get diagnostics n = row_count;
  select count(*) into bad from jsonb_array_elements(p_events) e
   where not (jsonb_typeof(e) = 'object' and coalesce(e->>'cid','') <> '' and length(e->>'cid') <= 64
              and length(coalesce(e->>'k','log')) <= 40 and octet_length(e::text) <= 16384
              and coalesce(e->>'t', '0') ~ '^[0-9]+(\.[0-9]+)?$');
  if bad > 0 then
    insert into events(student_code, cid, ts, kind, payload)
    values (c, 'rej:' || gen_random_uuid(), now(), 'log_rejected',
            jsonb_build_object('k', 'log_rejected', 'n', bad,
              'sample', (select left(e::text, 300) from jsonb_array_elements(p_events) e
                          where not (jsonb_typeof(e) = 'object' and coalesce(e->>'cid','') <> '' and length(e->>'cid') <= 64
                                     and length(coalesce(e->>'k','log')) <= 40 and octet_length(e::text) <= 16384
                                     and coalesce(e->>'t', '0') ~ '^[0-9]+(\.[0-9]+)?$') limit 1)));
  end if;
  return n;
end $$;
