-- SINH TỰ ĐỘNG bởi anh6/tools/make_seed.py từ legacy. Không sửa tay.

-- Local/test: token cố định để test gọi được; chị test = chi@test.local / matkhau-test
insert into teachers(email, name) values ('chi@test.local', 'Chị (test)') on conflict do nothing;
insert into students(code, token, clc) values ('A6-01', 'tok-a6-01', false) on conflict (code) do nothing;
insert into students(code, token, clc) values ('A6-02', 'tok-a6-02', false) on conflict (code) do nothing;
insert into students(code, token, clc) values ('A6-03', 'tok-a6-03', true) on conflict (code) do nothing;
insert into students(code, token, clc) values ('A6-04', 'tok-a6-04', false) on conflict (code) do nothing;
insert into students(code, token, clc) values ('A6-99', 'tok-a6-99', false) on conflict (code) do nothing;
insert into star_ledger(student_code, delta, requested, kind, reason, reason_key, created_by) values ('A6-01', 51, 51, 'class_start', 'Sao trên lớp', 'start', 'system') on conflict do nothing;
insert into star_ledger(student_code, delta, requested, kind, reason, reason_key, created_by) values ('A6-02', 39, 39, 'class_start', 'Sao trên lớp', 'start', 'system') on conflict do nothing;
insert into star_ledger(student_code, delta, requested, kind, reason, reason_key, created_by) values ('A6-03', 24, 24, 'class_start', 'Sao trên lớp', 'start', 'system') on conflict do nothing;
insert into star_ledger(student_code, delta, requested, kind, reason, reason_key, created_by) values ('A6-04', 40, 40, 'class_start', 'Sao trên lớp', 'start', 'system') on conflict do nothing;
insert into gifts(owner_code, legacy_id, name, note, url, emoji, stars, sort) values (null, 'sticker', 'Sticker', null, null, '✨', 3, 0) on conflict do nothing;
insert into gifts(owner_code, legacy_id, name, note, url, emoji, stars, sort) values (null, 'truyen', 'Truyện tranh', null, null, '📖', 5, 1) on conflict do nothing;
insert into gifts(owner_code, legacy_id, name, note, url, emoji, stars, sort) values (null, 'mk-nho', 'Móc khoá nhỏ (dưới 20.000đ)', null, null, '🔑', 5, 2) on conflict do nothing;
insert into gifts(owner_code, legacy_id, name, note, url, emoji, stars, sort) values (null, 'so-be', 'Sổ tay cute A5/B5 160 trang', 'Sổ bé, giá 40.000–50.000đ', 'https://shopee.vn/product/286792753/29591451375', '📒', 10, 3) on conflict do nothing;
insert into gifts(owner_code, legacy_id, name, note, url, emoji, stars, sort) values (null, 'so-to', 'Sổ còng A5/B5 120 trang, thay giấy được', 'Sổ to, giá 80.000–100.000đ', 'https://shopee.vn/product/1280376721/41363232456', '📔', 20, 4) on conflict do nothing;
insert into gifts(owner_code, legacy_id, name, note, url, emoji, stars, sort) values (null, 'mk-lon', 'Móc khoá lớn (80.000–100.000đ)', null, null, '🗝️', 20, 5) on conflict do nothing;
insert into gifts(owner_code, legacy_id, name, note, url, emoji, stars, sort) values (null, 'kuromi', 'Gấu bông Kuromi 25cm', 'Chị đang định giá', 'https://shopee.vn/product/138765551/40622251609', '🧸', null, 6) on conflict do nothing;
insert into student_priors(student_code, suspect_kps, paper) values ('A6-01', array['PREP2','DO']::text[], '{"note": "Phần HK1 gần như đúng hết. Ẩu chép/chính tả: ''have live'', ''made me me to'', ''smale''.", "wrong": ["A6② were going → went (quá khứ đơn, ngoài HK1)", "A8① has cry → had been crying (ngoài HK1)", "A10② will be finishing → will have finished (ngoài HK1)", "A11① has raining → has been raining (ngoài HK1)", "A12① will be have working → will have been working (ngoài HK1)", "[HK1·DO] A12② Will your father work → Does (cả lớp sai câu này)", "B5 Lan''s English not good as my English → My English is not as good as Lan''s (as…as đảo nghĩa, thiếu is)", "B9 am used to get up → getting (ngoài HK1)", "C8 sửa ''that→so'' (đúng: a few→few; chọn sai chỗ lỗi)", "[HK1·PREP2] C13 chuyển ''is'' ra sau thay vì sửa in → on (có thể chỉ chọn sai chỗ lỗi)"]}'::jsonb) on conflict (student_code) do update set suspect_kps = excluded.suspect_kps, paper = excluded.paper;
insert into student_priors(student_code, suspect_kps, paper) values ('A6-02', array['SVA','ING','DO']::text[], '{"note": "Phần HK1 gần như đúng hết. Ẩu: B5 thiếu ''is'' (C1 thêm is đúng), ''start'' thiếu -ed, A4 đang đúng tự đổi thành sai. Cần founder xem lại: C10 ''used to smoke'' bị gạch sai; A11① ''rains'' được tick.", "wrong": ["[HK1·ING] A1② is slepping → is sleeping (swimming, having lại đúng → nghi ẩu)", "A4② đổi saw → seen (ngoài HK1; thiếu tự tin)", "A7① had already start → started", "A8① cried → had been crying (ngoài HK1)", "[HK1·SVA] A9① viết is rồi tự đổi thành are (chủ ngữ V-ing; C15 chủ ngữ ở xa lại đúng)", "A10① will having → will be having; A10② will finished → will have finished (ngoài HK1)", "A12① will have working → will have been working (ngoài HK1)", "[HK1·DO] A12② Have your father → Does … work", "B1 ''used to play marbles everyday'' bị X (chưa rõ lý do)", "B2 getting used to moving … last month → living (ngoài HK1)", "B5 Lan''s English as good as my English → is not as good as (as…as)", "B9 I''m used to get up → getting (ngoài HK1)"]}'::jsonb) on conflict (student_code) do update set suspect_kps = excluded.suspect_kps, paper = excluded.paper;
insert into student_priors(student_code, suspect_kps, paper) values ('A6-03', array['HOW','PREP2','PCF','DO']::text[], '{"note": "Ẩu có hệ thống: tự viết câu thì bỏ ''be'' trước V-ing (A6, B2), câu có gợi ý thì đúng (A1, A2). Chép thiếu chữ: ''My make me''.", "wrong": ["[HK1·PCF] A6② going → went (dùng V-ing không có be)", "A7① was already starting → had already started (ngoài HK1)", "A8① cried → had been crying; A8② wasn''t wanted → didn''t want (lẫn be/do; ở hiện tại A3 lại đúng)", "A10 ''ll having / ''ll finished (ngoài HK1)", "A11① rained → has been raining (ngoài HK1)", "A12① will working (ngoài HK1)", "[HK1·DO] A12② Ha… your father worked → Does … work", "[HK1·PCF] B2 Minh getting used to … → Minh is getting used to living (thiếu is)", "B3 My make me tidy … → My mum made me tidy (chép thiếu chữ, sai thì)", "B5 Lan''s English is as good as my English (đảo nghĩa)", "B9 I''m used to got up → getting (ngoài HK1)", "[HK1·HOW] C6 để nguyên much (không thấy lỗi How many)", "C8 sửa thành so (chọn sai chỗ lỗi)", "[HK1·PREP2] C13 sửa thành ''is above the wall'' (biết in sai nhưng không dùng on)"]}'::jsonb) on conflict (student_code) do update set suspect_kps = excluded.suspect_kps, paper = excluded.paper;
insert into student_priors(student_code, suspect_kps, paper) values ('A6-04', array['WILL','ADJ','DO']::text[], '{"note": "Biết dạng will (dùng nhiều chỗ) nhưng chưa dùng để dự đoán. C3 lệch dòng. B8 đúng ngữ pháp, sai ý (kỹ năng hiểu nghĩa).", "wrong": ["A4① Did you ever seen → Have you ever seen (ngoài HK1)", "A7① was already starting → had already started (ngoài HK1)", "A8① cried → had been crying (ngoài HK1)", "A10① am having → will be having (thực ra chấp nhận được); A10② will finished → will have finished", "A11① had rained → has been raining (ngoài HK1)", "[HK1·WILL] A11② is stopping → will stop", "A12① will working (ngoài HK1)", "[HK1·DO] A12② will your father work → Does", "B2 getting used to moving … last month (ngoài HK1)", "B3 made me to tidy (ngoài HK1)", "[HK1·SHOULD] B8 because your teeth are bad (đúng ngữ pháp, sai ý)", "B9 I''m used to get up → getting (ngoài HK1)", "[HK1·ADJ] C3 viết ''good'' (lệch dòng sang câu 2 → nghi ẩu)", "C8 bored (chọn sai chỗ lỗi; a few → few)"]}'::jsonb) on conflict (student_code) do update set suspect_kps = excluded.suspect_kps, paper = excluded.paper;
insert into auth.users(instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'chi@test.local',
  crypt('matkhau-test', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '')
on conflict do nothing;
insert into auth.identities(id, user_id, provider_id, identity_data, provider, created_at, updated_at)
select gen_random_uuid(), id, id::text, jsonb_build_object('sub', id::text, 'email', email), 'email', now(), now()
from auth.users where email = 'chi@test.local' on conflict do nothing;
insert into auth.users(instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-8000-000000000601', 'authenticated', 'authenticated', 'a6-01@anh6.example.com',
  crypt('hs-a6-01', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '')
on conflict do nothing;
insert into auth.identities(id, user_id, provider_id, identity_data, provider, created_at, updated_at)
values (gen_random_uuid(), '00000000-0000-4000-8000-000000000601', '00000000-0000-4000-8000-000000000601', jsonb_build_object('sub', '00000000-0000-4000-8000-000000000601', 'email', 'a6-01@anh6.example.com'), 'email', now(), now()) on conflict do nothing;
update students set user_id = '00000000-0000-4000-8000-000000000601' where code = 'A6-01';
insert into auth.users(instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-8000-000000000602', 'authenticated', 'authenticated', 'a6-02@anh6.example.com',
  crypt('hs-a6-02', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '')
on conflict do nothing;
insert into auth.identities(id, user_id, provider_id, identity_data, provider, created_at, updated_at)
values (gen_random_uuid(), '00000000-0000-4000-8000-000000000602', '00000000-0000-4000-8000-000000000602', jsonb_build_object('sub', '00000000-0000-4000-8000-000000000602', 'email', 'a6-02@anh6.example.com'), 'email', now(), now()) on conflict do nothing;
update students set user_id = '00000000-0000-4000-8000-000000000602' where code = 'A6-02';
insert into auth.users(instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-8000-000000000603', 'authenticated', 'authenticated', 'a6-03@anh6.example.com',
  crypt('hs-a6-03', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '')
on conflict do nothing;
insert into auth.identities(id, user_id, provider_id, identity_data, provider, created_at, updated_at)
values (gen_random_uuid(), '00000000-0000-4000-8000-000000000603', '00000000-0000-4000-8000-000000000603', jsonb_build_object('sub', '00000000-0000-4000-8000-000000000603', 'email', 'a6-03@anh6.example.com'), 'email', now(), now()) on conflict do nothing;
update students set user_id = '00000000-0000-4000-8000-000000000603' where code = 'A6-03';
insert into auth.users(instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-8000-000000000604', 'authenticated', 'authenticated', 'a6-04@anh6.example.com',
  crypt('hs-a6-04', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '')
on conflict do nothing;
insert into auth.identities(id, user_id, provider_id, identity_data, provider, created_at, updated_at)
values (gen_random_uuid(), '00000000-0000-4000-8000-000000000604', '00000000-0000-4000-8000-000000000604', jsonb_build_object('sub', '00000000-0000-4000-8000-000000000604', 'email', 'a6-04@anh6.example.com'), 'email', now(), now()) on conflict do nothing;
update students set user_id = '00000000-0000-4000-8000-000000000604' where code = 'A6-04';
insert into auth.users(instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', '00000000-0000-4000-8000-000000000699', 'authenticated', 'authenticated', 'a6-99@anh6.example.com',
  crypt('hs-a6-99', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '')
on conflict do nothing;
insert into auth.identities(id, user_id, provider_id, identity_data, provider, created_at, updated_at)
values (gen_random_uuid(), '00000000-0000-4000-8000-000000000699', '00000000-0000-4000-8000-000000000699', jsonb_build_object('sub', '00000000-0000-4000-8000-000000000699', 'email', 'a6-99@anh6.example.com'), 'email', now(), now()) on conflict do nothing;
update students set user_id = '00000000-0000-4000-8000-000000000699' where code = 'A6-99';
