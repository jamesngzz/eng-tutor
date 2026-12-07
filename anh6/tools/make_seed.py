"""Sinh supabase/seed.local.sql và supabase/seed.prod.sql từ dữ liệu trong bản legacy
(GIFTS, STARS_START, PAPER, STUDENTS) để không gõ tay sai. Chạy: python3 anh6/tools/make_seed.py

seed.prod.sql: chị chạy MỘT lần trên project thật (sau migration). Token do database tự sinh;
link lấy trên chi.html. Email chị điền qua biến psql hoặc sửa dòng TEACHER_EMAIL.
"""
import json, pathlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
LEGACY = ROOT / "anh6" / "legacy" / "anh6-on-hk1.html"
CODES = ["A6-01", "A6-02", "A6-03", "A6-04"]

with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(); pg.goto(LEGACY.as_uri())
    D = pg.evaluate("({GIFTS,STARS_START,PAPER,STUDENTS})"); b.close()


def q(s):
    return "null" if s is None else "'" + str(s).replace("'", "''") + "'"


def common(tokens, clc):
    out = []
    for c in CODES + ["A6-99"]:
        out.append(f"insert into students(code, token, clc) values ({q(c)}, {tokens(c)}, {str(c in clc).lower()}) on conflict (code) do nothing;")
    for c in CODES:
        n = D["STARS_START"].get(c)
        if n:
            out.append(f"insert into star_ledger(student_code, delta, requested, kind, reason, reason_key, created_by) values "
                       f"({q(c)}, {n}, {n}, 'class_start', 'Sao trên lớp', 'start', 'system') on conflict do nothing;")
    for i, g in enumerate(D["GIFTS"]):
        out.append("insert into gifts(owner_code, legacy_id, name, note, url, emoji, stars, sort) values "
                   f"(null, {q(g['id'])}, {q(g['name'])}, {q(g.get('note'))}, {q(g.get('link'))}, {q(g.get('emoji'))}, "
                   f"{'null' if g.get('stars') is None else g['stars']}, {i}) on conflict do nothing;")
    for c in CODES:
        kps = D["STUDENTS"].get(c, [])
        arr = "array[" + ",".join(q(k) for k in kps) + "]::text[]" if kps else "'{}'::text[]"
        paper = json.dumps(D["PAPER"].get(c, {}), ensure_ascii=False)
        out.append(f"insert into student_priors(student_code, suspect_kps, paper) values ({q(c)}, {arr}, {q(paper)}::jsonb) "
                   "on conflict (student_code) do update set suspect_kps = excluded.suspect_kps, paper = excluded.paper;")
    return out


head = "-- SINH TỰ ĐỘNG bởi anh6/tools/make_seed.py từ legacy. Không sửa tay.\n"
local = [head, "-- Local/test: token cố định để test gọi được; chị test = chi@test.local / matkhau-test",
         "insert into teachers(email, name) values ('chi@test.local', 'Chị (test)') on conflict do nothing;"]
local += common(lambda c: q("tok-" + c.lower()), clc={"A6-03"})
# tài khoản Supabase Auth cho chị test (chỉ local)
local.append("""insert into auth.users(instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', 'chi@test.local',
  crypt('matkhau-test', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '')
on conflict do nothing;
insert into auth.identities(id, user_id, provider_id, identity_data, provider, created_at, updated_at)
select gen_random_uuid(), id, id::text, jsonb_build_object('sub', id::text, 'email', email), 'email', now(), now()
from auth.users where email = 'chi@test.local' on conflict do nothing;""")
# tài khoản Auth của các em (local): uuid cố định để pgTAP giả lập em đăng nhập; mật khẩu 'hs-<mã thường>'
for i, c in enumerate(CODES + ["A6-99"]):
    uid = "00000000-0000-4000-8000-%012d" % (601 + i if c != "A6-99" else 699)
    em = c.lower() + "@anh6.example.com"
    local.append(f"""insert into auth.users(instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', '{uid}', 'authenticated', 'authenticated', '{em}',
  crypt('hs-{c.lower()}', gen_salt('bf')), now(), '{{"provider":"email","providers":["email"]}}', '{{}}', now(), now(), '', '', '', '')
on conflict do nothing;
insert into auth.identities(id, user_id, provider_id, identity_data, provider, created_at, updated_at)
values (gen_random_uuid(), '{uid}', '{uid}', jsonb_build_object('sub', '{uid}', 'email', '{em}'), 'email', now(), now()) on conflict do nothing;
update students set user_id = '{uid}' where code = '{c}';""")
(ROOT / "supabase" / "seed.local.sql").write_text("\n".join(local) + "\n", encoding="utf-8")

prod = [head, "-- Chạy MỘT lần trên project thật, SAU migration. Sửa chỗ đánh dấu SỬA trước khi chạy.",
        "begin;",
        "-- SỬA: email chị dùng đăng nhập chi.html (tạo user này trong Authentication → Users trước)",
        "insert into teachers(email, name) values ('EMAIL_CUA_CHI@example.com', 'Chị') on conflict do nothing;",
        "-- Em CLC: A6-01, A6-02, A6-03"]
prod += common(lambda c: "replace(gen_random_uuid()::text, '-', '')", clc={"A6-01", "A6-02", "A6-03"})  # em CLC (chị chốt 07/12; A6-01 thêm 07/12 tối)
prod.append("commit;")
(ROOT / "supabase" / "seed.prod.sql").write_text("\n".join(prod) + "\n", encoding="utf-8")
print("ok", len(D["GIFTS"]), "gifts", D["STARS_START"])
