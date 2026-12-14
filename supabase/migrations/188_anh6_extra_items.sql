-- M2 §6 (M2_CONTRACT.md): "Nhập câu mới" — câu chị nhập từ trang chị (file items_*.json đã chuyển sang dạng web),
-- em nạp lúc mở web (anh_items) và thêm vào ITEMS/BYID/PASSAGES/ITEM_KPS; câu trùng mã câu trong bản dựng bị bỏ qua ở web.
-- Bảng mới bật RLS, chỉ chị SELECT; ghi chỉ qua hàm. anon không có quyền gì (01_permissions).

create table if not exists extra_items(
  id         text primary key check (id ~ '^[A-Za-z0-9_.:-]{1,64}$'),
  item       jsonb not null check (jsonb_typeof(item) = 'object'),
  passage_id text,
  passage    text,
  src        text,
  added_at   timestamptz not null default now(),
  added_by   text,
  active     boolean not null default true
);
alter table extra_items enable row level security;
revoke all on extra_items from public, anon, authenticated;
grant select on extra_items to authenticated;
drop policy if exists t_extra_items on extra_items;
create policy t_extra_items on extra_items for select to authenticated using (anh_is_teacher());

-- chị nhập: p_items = mảng câu dạng web {id, s, t, q, ans, ex, …, kps?, pas?, pas_text?}; upsert theo id.
-- pas_text (nội dung đoạn văn) tách ra cột passage, không nằm trong item. Câu cập nhật được bật lại (active = true).
create or replace function anh_import_items(p_items jsonb) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare n_ins int := 0; n_upd int := 0; e jsonb; ex boolean; it jsonb;
begin
  perform anh__need_teacher();
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0
     or jsonb_array_length(p_items) > 1000 then
    raise exception 'bad_items' using errcode = 'P0001';
  end if;
  if exists(select 1 from jsonb_array_elements(p_items) x
             where jsonb_typeof(x) <> 'object'
                or coalesce(x->>'id','') !~ '^[A-Za-z0-9_.:-]{1,64}$'
                or coalesce(x->>'s','') = ''
                or coalesce(x->>'t','') not in ('mcq','txt','ord','err')
                or octet_length(x::text) > 32768) then
    raise exception 'bad_items' using errcode = 'P0001';
  end if;
  if (select count(distinct x->>'id') from jsonb_array_elements(p_items) x) <> jsonb_array_length(p_items) then
    raise exception 'dup_ids' using errcode = 'P0001';
  end if;
  for e in select x from jsonb_array_elements(p_items) x loop
    it := e - 'pas_text';
    ex := exists(select 1 from extra_items where id = e->>'id');
    insert into extra_items(id, item, passage_id, passage, src, added_by, active)
    values (e->>'id', it, nullif(it->>'pas',''), nullif(e->>'pas_text',''), nullif(it->>'src',''),
            lower(coalesce(auth.jwt()->>'email','')), true)
    on conflict (id) do update set item = excluded.item, passage_id = excluded.passage_id, passage = excluded.passage,
      src = excluded.src, added_by = excluded.added_by, added_at = now(), active = true;
    if ex then n_upd := n_upd + 1; else n_ins := n_ins + 1; end if;
  end loop;
  return jsonb_build_object('inserted', n_ins, 'updated', n_upd);
end $$;

create or replace function anh_set_item_active(p_id text, p_active boolean) returns boolean
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform anh__need_teacher();
  update extra_items set active = coalesce(p_active, false) where id = p_id;
  if not found then raise exception 'not_found' using errcode = 'P0001'; end if;
  return coalesce(p_active, false);
end $$;

-- em: mọi câu đang bật, dạng web (+ pas_text khi có đoạn văn), theo thứ tự nhập
create or replace function anh_items(p_token text) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare c text;
begin
  c := anh__student(p_token);
  return coalesce((select jsonb_agg(x.item || case when x.passage is null then '{}'::jsonb
                                                   else jsonb_build_object('pas_text', x.passage) end
                                    order by x.added_at, x.id)
                     from extra_items x where x.active), '[]'::jsonb);
end $$;

revoke all on function anh_import_items(jsonb), anh_set_item_active(text, boolean), anh_items(text) from public, anon;
grant execute on function anh_import_items(jsonb), anh_set_item_active(text, boolean), anh_items(text) to authenticated;
