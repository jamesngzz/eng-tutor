"""Đổi quà song song không vượt số dư (PLAN 9.2). Cần `supabase start` (bỏ qua nếu không chạy)."""
import json, os, urllib.request, urllib.error
from concurrent.futures import ThreadPoolExecutor
import pytest

API = os.environ.get("ANH6_SUPABASE_URL", "http://127.0.0.1:54321")
KEY = os.environ.get("ANH6_ANON_KEY", "sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH")  # khoá anon local mặc định


def call(path, body, jwt=None):
    h = {"apikey": KEY, "Content-Type": "application/json"}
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


def rpc(fn, **kw):
    return call("/rest/v1/rpc/" + fn, kw)


def test_parallel_redeem_never_overspends():
    import random, string
    _, auth = call("/auth/v1/token?grant_type=password", {"email": "chi@test.local", "password": "matkhau-test"})
    jwt = auth["access_token"]
    code = "PAR-" + "".join(random.choices(string.ascii_uppercase, k=6))  # em mới mỗi lần: không vướng giới hạn 60 lần/phút
    _, tok = call("/rest/v1/rpc/anh_create_student", {"p_code": code}, jwt)
    st, boot = rpc("anh_boot", p_token=tok)
    assert st == 200, boot
    st, b = call("/rest/v1/rpc/anh_adjust_stars", {"p_code": code, "p_delta": 10, "p_reason": "test song song"}, jwt)
    assert st == 200, b
    bal = b["balance"]
    gift = next(g for g in boot["gifts"] if g["legacy_id"] == "sticker")  # 3 sao
    with ThreadPoolExecutor(12) as ex:
        res = list(ex.map(lambda _: rpc("anh_request_redeem", p_token=tok, p_gift_id=gift["id"]), range(12)))
    ok = [r for s, r in res if s == 200]
    bad = [r for s, r in res if s != 200]
    assert len(ok) == bal // 3
    assert all(r["message"] == "insufficient_stars" for r in bad)
    _, after = rpc("anh_boot", p_token=tok)
    assert after["stars"]["balance"] == bal - 3 * len(ok) >= 0
