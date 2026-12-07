"""Đổi quà song song không vượt số dư (PLAN 9.2). Cần `supabase start` (bỏ qua nếu không chạy)."""
import json, os, random, string, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor
import pytest

API = os.environ.get("ANH6_SUPABASE_URL", "http://127.0.0.1:54321")
KEY = os.environ.get("ANH6_ANON_KEY", "sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH")  # khoá anon local mặc định
# khoá service DEMO mặc định của `supabase start` (công khai, chỉ chạy trên máy local) — chỉ để tạo user test
LOCAL_SERVICE = ("eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0"
                 ".EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU")


def call(path, body, jwt=None, key=KEY):
    h = {"apikey": key, "Content-Type": "application/json"}
    if jwt:
        h["Authorization"] = "Bearer " + jwt
    req = urllib.request.Request(API + path, json.dumps(body).encode(), h, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            return r.status, json.loads(r.read() or "null")
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read() or "null")
    except urllib.error.URLError:
        pytest.skip("Supabase local chưa chạy")


def login(email, pw):
    st, a = call("/auth/v1/token?grant_type=password", {"email": email, "password": pw})
    assert st == 200, a
    return a["access_token"]


def test_parallel_redeem_never_overspends():
    chi = login("chi@test.local", "matkhau-test")
    code = "PAR-" + "".join(random.choices(string.ascii_uppercase, k=6))  # em mới mỗi lần: không vướng giới hạn 60 lần/phút
    email, pw = code.lower() + "@anh6.example.com", "pw-par-test"
    st, u = call("/auth/v1/admin/users", {"email": email, "password": pw, "email_confirm": True}, LOCAL_SERVICE, LOCAL_SERVICE)
    assert st == 200, u
    st, r = call("/rest/v1/rpc/anh_create_student", {"p_code": code}, chi)
    assert st in (200, 204), r
    em = login(email, pw)
    rpc = lambda fn, **kw: call("/rest/v1/rpc/" + fn, dict({"p_token": None}, **kw), em)
    st, boot = rpc("anh_boot")
    assert st == 200, boot
    st, b = call("/rest/v1/rpc/anh_adjust_stars", {"p_code": code, "p_delta": 10, "p_reason": "test song song"}, chi)
    assert st == 200, b
    bal = b["balance"]
    gift = next(g for g in boot["gifts"] if g["legacy_id"] == "sticker")  # 3 sao
    with ThreadPoolExecutor(12) as ex:
        res = list(ex.map(lambda _: rpc("anh_request_redeem", p_gift_id=gift["id"]), range(12)))
    ok = [r for s, r in res if s == 200]
    bad = [r for s, r in res if s != 200]
    assert len(ok) == bal // 3
    assert all(r["message"] == "insufficient_stars" for r in bad)
    _, after = rpc("anh_boot")
    assert after["stars"]["balance"] == bal - 3 * len(ok) >= 0
