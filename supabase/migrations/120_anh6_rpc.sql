-- Anh 6 · P0.5 · RPC cho em (anon + token) và cho chị (authenticated + anh_is_teacher)

-- ===== em =====
create function anh_boot(p_token text) returns jsonb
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
                           where app = 'anh6-hk1' and key in ('daily_cap','star_vnd','set_n','own_gift_limit','gift_hosts')), '{}'::jsonb),
    'state_updated_at', (select updated_at from snapshots where student_code = c),
    'server_time', now()
  );
end $$;

create function anh_claim_stars(p_token text, p_kind text, p_reason_key text, p_evidence_cid text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare c text;
begin
  c := anh__student(p_token);
  perform anh__rate(c);
  return anh__claim(c, p_kind, p_reason_key, p_evidence_cid, 'student', now());
end $$;

-- thêm quà em tự chọn; sao = ceil(giá / star_vnd) (luật legacy starsFor)
create function anh__add_gift(p_code text, p_name text, p_url text, p_price_vnd int, p_legacy_id text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare g gifts; host text; hosts jsonb; vnd int; nm text; u text;
begin
  if p_price_vnd is null or p_price_vnd <= 0 or p_price_vnd > 100000000 then
    raise exception 'bad_price' using errcode = 'P0001';
  end if;
  u := nullif(btrim(coalesce(p_url, '')), '');
  if u is not null and (u !~* '^https://' or length(u) > 1000) then raise exception 'bad_url' using errcode = 'P0001'; end if;
  if u is not null then u := regexp_replace(u, '^https://', 'https://', 'i'); end if;
  nm := left(coalesce(nullif(btrim(coalesce(p_name, '')), ''), 'Quà em chọn'), 80);

  perform 1 from students where code = p_code for update;
  if p_legacy_id is not null then
    select * into g from gifts where app = 'anh6-hk1' and owner_code = p_code and legacy_id = p_legacy_id;
    if g.id is not null then return anh__gift_json(g); end if;
  end if;
  if (select count(*) from gifts where app = 'anh6-hk1' and owner_code = p_code and active)
     >= coalesce((anh__setting('own_gift_limit'))::int, 20) then
    raise exception 'gift_limit' using errcode = 'P0001';
  end if;

  vnd := coalesce((anh__setting('star_vnd'))::int, 4000);
  hosts := coalesce(anh__setting('gift_hosts'), '[]'::jsonb);
  host := lower(substring(u from '^https://([^/:?#]+)'));
  insert into gifts(owner_code, legacy_id, name, url, emoji, price_vnd, stars, url_ok)
  values (p_code, p_legacy_id, nm, u, '🎁', p_price_vnd, ceil(p_price_vnd::numeric / vnd)::int,
          u is null or exists(select 1 from jsonb_array_elements_text(hosts) h where host = h or host like '%.' || h))
  returning * into g;
  return anh__gift_json(g);
end $$;

create function anh_add_gift(p_token text, p_name text, p_url text, p_price_vnd int, p_legacy_id text default null) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare c text;
begin
  c := anh__student(p_token);
  perform anh__rate(c);
  return anh__add_gift(c, p_name, p_url, p_price_vnd, p_legacy_id);
end $$;

create function anh_delete_gift(p_token text, p_gift_id uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare c text;
begin
  c := anh__student(p_token);
  perform anh__rate(c);
  if exists(select 1 from redemptions where gift_id = p_gift_id and status = 'pending') then
    raise exception 'has_pending' using errcode = 'P0001';
  end if;
  update gifts set active = false where id = p_gift_id and owner_code = c and active;
  if not found then raise exception 'gift_not_found' using errcode = 'P0001'; end if;
end $$;

create function anh__request_redeem(p_code text, p_gift_id uuid, p_legacy_key text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare g gifts; r redemptions; bal int;
begin
  -- khoá dòng em: hai yêu cầu song song không cùng tiêu một số dư
  perform 1 from students where code = p_code for update;
  if p_legacy_key is not null then
    select * into r from redemptions where student_code = p_code and legacy_key = p_legacy_key;
    if r.id is not null then return to_jsonb(r) || anh__balance(p_code); end if;
  end if;
  select * into g from gifts where id = p_gift_id and app = 'anh6-hk1' and active
     and (owner_code is null or owner_code = p_code);
  if g.id is null then raise exception 'gift_not_found' using errcode = 'P0001'; end if;
  if g.stars is null then raise exception 'gift_no_price' using errcode = 'P0001'; end if;
  bal := (anh__balance(p_code)->>'balance')::int;
  if bal < g.stars then raise exception 'insufficient_stars' using errcode = 'P0001'; end if;
  insert into redemptions(student_code, gift_id, gift_snapshot, stars, legacy_key)
  values (p_code, g.id, jsonb_build_object('name', g.name, 'url', g.url, 'stars', g.stars, 'emoji', g.emoji,
          'legacy_id', g.legacy_id, 'mine', g.owner_code is not null, 'price_vnd', g.price_vnd), g.stars, p_legacy_key)
  returning * into r;
  return to_jsonb(r) || anh__balance(p_code);
end $$;

create function anh_request_redeem(p_token text, p_gift_id uuid, p_legacy_key text default null) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare c text;
begin
  c := anh__student(p_token);
  perform anh__rate(c);
  return anh__request_redeem(c, p_gift_id, p_legacy_key);
end $$;

create function anh_cancel_redeem(p_token text, p_id uuid) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare c text;
begin
  c := anh__student(p_token);
  perform anh__rate(c);
  update redemptions set status = 'cancelled', decided_at = now(), note = 'em huỷ'
   where id = p_id and student_code = c and status = 'pending';
  if not found then raise exception 'not_pending' using errcode = 'P0001'; end if;
  return anh__balance(c);
end $$;

-- ===== chị =====
create function anh__need_teacher() returns void
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not anh_is_teacher() then raise exception 'not_teacher' using errcode = 'P0001'; end if;
end $$;

create function anh_adjust_stars(p_code text, p_delta int, p_reason text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform anh__need_teacher();
  if p_delta is null or p_delta = 0 or abs(p_delta) > 1000 then raise exception 'bad_delta' using errcode = 'P0001'; end if;
  if coalesce(btrim(p_reason), '') = '' then raise exception 'need_reason' using errcode = 'P0001'; end if;
  if not exists(select 1 from students where code = p_code) then raise exception 'not_found' using errcode = 'P0001'; end if;
  insert into star_ledger(student_code, delta, requested, kind, reason, reason_key, created_by)
  values (p_code, p_delta, p_delta, 'class_adjust', left(btrim(p_reason), 200), 'adj:' || gen_random_uuid(), 'teacher');
  return anh__balance(p_code);
end $$;

-- sao trên lớp tính đến lúc lên web (ghi một lần, key 'start')
create function anh_set_start_stars(p_code text, p_stars int) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform anh__need_teacher();
  if not exists(select 1 from students where code = p_code) then raise exception 'not_found' using errcode = 'P0001'; end if;
  insert into star_ledger(student_code, delta, requested, kind, reason, reason_key, created_by)
  values (p_code, p_stars, p_stars, 'class_start', 'Sao trên lớp', 'start', 'teacher')
  on conflict (student_code, app, reason_key) do nothing;
  return anh__balance(p_code);
end $$;

create function anh_decide_redemption(p_id uuid, p_status text, p_note text default null) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare r redemptions;
begin
  perform anh__need_teacher();
  if p_status not in ('given','cancelled') then raise exception 'bad_status' using errcode = 'P0001'; end if;
  update redemptions set status = p_status, decided_at = now(), note = p_note
   where id = p_id and status = 'pending' returning * into r;
  if r.id is null then raise exception 'not_pending' using errcode = 'P0001'; end if;
  return to_jsonb(r) || anh__balance(r.student_code);
end $$;

-- quà của chị: thêm (p_id null) hoặc sửa; ẩn bằng p_active = false
create function anh_upsert_gift(p_id uuid, p_name text, p_stars int, p_emoji text default null, p_note text default null,
                                p_url text default null, p_price_vnd int default null, p_sort int default 0,
                                p_active boolean default true, p_legacy_id text default null) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare g gifts;
begin
  perform anh__need_teacher();
  if p_id is null then
    insert into gifts(owner_code, legacy_id, name, note, url, emoji, price_vnd, stars, sort, active)
    values (null, p_legacy_id, p_name, p_note, nullif(p_url, ''), p_emoji, p_price_vnd, p_stars, coalesce(p_sort, 0), coalesce(p_active, true))
    returning * into g;
  else
    update gifts set name = p_name, note = p_note, url = nullif(p_url, ''), emoji = p_emoji, price_vnd = p_price_vnd,
           stars = p_stars, sort = coalesce(p_sort, 0), active = coalesce(p_active, true)
     where id = p_id and owner_code is null returning * into g;
    if g.id is null then raise exception 'gift_not_found' using errcode = 'P0001'; end if;
  end if;
  return anh__gift_json(g);
end $$;

-- chị kiểm quà em tự thêm (link lạ, giá sai): ẩn
create function anh_hide_student_gift(p_id uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform anh__need_teacher();
  update gifts set active = false where id = p_id and owner_code is not null;
  if not found then raise exception 'gift_not_found' using errcode = 'P0001'; end if;
end $$;

create function anh_set_priors(p_code text, p_suspect_kps text[], p_paper jsonb) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform anh__need_teacher();
  insert into student_priors(student_code, suspect_kps, paper)
  values (p_code, coalesce(p_suspect_kps, '{}'), coalesce(p_paper, '{}'))
  on conflict (student_code) do update set suspect_kps = excluded.suspect_kps, paper = excluded.paper;
end $$;

-- chị nhập dữ liệu bản cũ (JSON Zalo) thay em: cùng logic như em tự chuyển, ghi dưới tên em
create function anh_teacher_log_events(p_code text, p_events jsonb) returns int
language plpgsql security definer set search_path = public, pg_temp as $$
declare t text;
begin
  perform anh__need_teacher();
  select token into t from students where code = p_code;
  if t is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  return anh_log_events(t, p_events);
end $$;

create function anh_teacher_claim_stars(p_code text, p_kind text, p_reason_key text, p_evidence_cid text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform anh__need_teacher();
  if not exists(select 1 from students where code = p_code) then raise exception 'not_found' using errcode = 'P0001'; end if;
  return anh__claim(p_code, p_kind, p_reason_key, p_evidence_cid, 'teacher', now());
end $$;

create function anh_teacher_add_gift(p_code text, p_name text, p_url text, p_price_vnd int, p_legacy_id text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform anh__need_teacher();
  return anh__add_gift(p_code, p_name, p_url, p_price_vnd, p_legacy_id);
end $$;

create function anh_teacher_request_redeem(p_code text, p_gift_id uuid, p_legacy_key text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform anh__need_teacher();
  return anh__request_redeem(p_code, p_gift_id, p_legacy_key);
end $$;

create function anh_teacher_save_state(p_code text, p_state jsonb) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare t text;
begin
  perform anh__need_teacher();
  select token into t from students where code = p_code;
  if t is null then raise exception 'not_found' using errcode = 'P0001'; end if;
  perform anh_save_state(t, p_state);
end $$;

-- ===== quyền =====
-- Supabase mặc định cấp execute/select cho anon, authenticated: thu hết rồi cấp lại đúng chỗ.
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

-- em (anon): chỉ các hàm học sinh
grant execute on function
  anh_boot(text), anh_log_events(text, jsonb), anh_save_state(text, jsonb), anh_load_state(text),
  anh_claim_stars(text, text, text, text), anh_add_gift(text, text, text, int, text),
  anh_delete_gift(text, uuid), anh_request_redeem(text, uuid, text), anh_cancel_redeem(text, uuid)
to anon, authenticated;

-- chị (authenticated, kiểm anh_is_teacher() ở dòng đầu mỗi hàm)
grant execute on function
  anh_is_teacher(), anh_create_student(text, boolean), anh_rotate_token(text), anh_set_active(text, boolean),
  anh_set_flags(text, boolean), anh_adjust_stars(text, int, text), anh_set_start_stars(text, int),
  anh_decide_redemption(uuid, text, text),
  anh_upsert_gift(uuid, text, int, text, text, text, int, int, boolean, text), anh_hide_student_gift(uuid),
  anh_set_priors(text, text[], jsonb), anh_teacher_log_events(text, jsonb),
  anh_teacher_claim_stars(text, text, text, text), anh_teacher_add_gift(text, text, text, int, text),
  anh_teacher_request_redeem(text, uuid, text), anh_teacher_save_state(text, jsonb)
to authenticated;

-- chị đọc bảng qua RLS (không ghi thẳng; ghi đi qua hàm)
grant select on students, events, snapshots, teachers, app_settings, reward_rules,
  star_ledger, gifts, redemptions, student_priors to authenticated;
create policy t_students on students for select to authenticated using (anh_is_teacher());
create policy t_events on events for select to authenticated using (anh_is_teacher());
create policy t_snapshots on snapshots for select to authenticated using (anh_is_teacher());
create policy t_teachers on teachers for select to authenticated using (anh_is_teacher());
create policy t_settings on app_settings for select to authenticated using (anh_is_teacher());
create policy t_rules on reward_rules for select to authenticated using (anh_is_teacher());
create policy t_ledger on star_ledger for select to authenticated using (anh_is_teacher());
create policy t_gifts on gifts for select to authenticated using (anh_is_teacher());
create policy t_redemptions on redemptions for select to authenticated using (anh_is_teacher());
create policy t_priors on student_priors for select to authenticated using (anh_is_teacher());
