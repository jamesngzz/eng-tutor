"""Tạo tài khoản Supabase Auth cho các em CHƯA có tài khoản trên project thật và gắn vào students.user_id.
Mật khẩu sinh ngẫu nhiên (3 chữ + 3 số, bỏ ký tự dễ nhầm), ghi vào passwords.local.txt (không commit).
Chạy: python3 anh6/tools/create_student_users.py   (cần .env.local có SUPABASE_DB_URL = chuỗi Session pooler)"""
import pathlib, secrets, subprocess

ROOT = pathlib.Path(__file__).resolve().parents[2]
env = dict(l.split("=", 1) for l in (ROOT / ".env.local").read_text().split() if "=" in l)
DB = env["SUPABASE_DB_URL"]


def psql(sql):
    r = subprocess.run(["docker", "run", "--rm", "-i", "postgres:17-alpine", "psql", DB, "-At", "-v", "ON_ERROR_STOP=1"],
                       input=sql, capture_output=True, text=True)
    if r.returncode:
        raise SystemExit(r.stderr)
    return r.stdout.strip()


codes = psql("select code from students where user_id is null and active order by code;").split()
out = []
for c in codes:
    pw = "".join(secrets.choice("abcdefghjkmnpqrstuvwxyz") for _ in range(3)) + "".join(secrets.choice("23456789") for _ in range(3))
    em = c.lower() + "@anh6.example.com"
    psql(f"""begin;
with u as (
  insert into auth.users(instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
  values ('00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated', '{em}',
    extensions.crypt('{pw}', extensions.gen_salt('bf')), now(), '{{"provider":"email","providers":["email"]}}', '{{}}', now(), now(), '', '', '', '')
  returning id)
, i as (insert into auth.identities(id, user_id, provider_id, identity_data, provider, created_at, updated_at)
  select gen_random_uuid(), id, id::text, jsonb_build_object('sub', id::text, 'email', '{em}'), 'email', now(), now() from u)
update students set user_id = (select id from u) where code = '{c}';
commit;""")
    out.append(f"{c}: mã {c.replace('A6-', '')} · mật khẩu {pw}")
if out:
    f = ROOT / "passwords.local.txt"
    old = f.read_text() if f.exists() else "# Mật khẩu đăng nhập của các em — KHÔNG commit. Em gõ mã (ví dụ 01) + mật khẩu.\n"
    f.write_text(old + "\n".join(out) + "\n")
    f.chmod(0o600)
print("\n".join(out) or "Không có em nào cần tạo tài khoản.")
