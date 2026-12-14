-- 185 · T-027 bản 3 §2.6: đổi tỉ giá 1 sao = 2.000đ (trước 4.000đ), giữ nguyên giá trị quà của em. KHÔNG ĐẢO NGƯỢC ĐƯỢC.
-- Chạy trong một transaction (migration). Chạy lại không đổi gì: chỉ làm khi star_vnd còn 4000; mỗi em khoá 'rate:2026-12'.
--  1. star_vnd = 2000.
--  2. Mỗi em: dòng rate_change = số dư + số sao đang giữ cho yêu cầu chờ trao.
--     (Spec ghi "cộng đúng bằng số dư"; nhưng bước 3 nhân đôi cả sao đang giữ, và số dư = đã kiếm − đang giữ − đã trao,
--      nên phải cộng thêm phần đang giữ thì số dư mới đúng bằng 2 × số dư cũ — "giá trị quà em đang có không đổi".)
--  3. Yêu cầu đổi quà đang chờ: nhân đôi số sao giữ.
--  4. Quà có giá: sao = ceil(giá / 2000). Quà chị tự định giá (không có giá tiền): nhân đôi số sao.
--  5. Event rules_changed {version 3, star_vnd 2000, rate {from, to}} cho mỗi em (màn thông báo trang 3 đọc số này).
do $$
declare r record; b jsonb; d int; n_from int;
begin
  if coalesce((select (value#>>'{}')::int from app_settings where app = 'anh6-hk1' and key = 'star_vnd'), 4000) <> 4000 then
    raise notice 'star_vnd đã khác 4000: bỏ qua đổi tỉ giá'; return;
  end if;
  for r in select code from students where class = 'anh6-hk1' order by code for update loop
    if exists(select 1 from star_ledger where student_code = r.code and app = 'anh6-hk1' and reason_key = 'rate:2026-12') then continue; end if;
    b := anh__balance(r.code);
    n_from := (b->>'balance')::int;
    d := greatest(0, n_from) + (b->>'held')::int;
    insert into star_ledger(student_code, app, delta, requested, kind, reason, reason_key, created_by)
    values (r.code, 'anh6-hk1', d, d, 'rate_change', 'Đổi cách tính: sao cũ được nhân đôi', 'rate:2026-12', 'system');
    update redemptions set stars = stars * 2 where student_code = r.code and app = 'anh6-hk1' and status = 'pending';
    insert into events(student_code, cid, sid, ts, kind, payload)
    values (r.code, 'rules:3', null, now(), 'rules_changed', jsonb_build_object('k', 'rules_changed', 'app', 'anh6-hk1',
      'version', 3, 'star_vnd', 2000, 'rate', jsonb_build_object('from', n_from, 'to', (anh__balance(r.code)->>'balance')::int, 'star_vnd', 2000)))
    on conflict (student_code, cid) do nothing;
  end loop;
  update gifts set stars = case when price_vnd is not null then ceil(price_vnd / 2000.0)::int else stars * 2 end
   where app = 'anh6-hk1' and stars is not null;
  insert into app_settings(app, key, value) values ('anh6-hk1', 'star_vnd', '2000')
  on conflict (app, key) do update set value = excluded.value;
end $$;
