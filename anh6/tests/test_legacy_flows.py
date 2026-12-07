"""Kiểm tra số 1 (PLAN 7.1): kịch bản t2/t3/t4 cũ cho kết quả giống hệt trên bản build và bản legacy, không lỗi JS."""
import re, subprocess, sys
import pytest
from legacy_runner import ANH6, run

LEGACY = ANH6 / "legacy" / "anh6-on-hk1.html"
WEB = ANH6 / "build" / "legacy.html"  # ghép cơ học từ src (bản em kiểm bằng e2e)


@pytest.fixture(scope="module", autouse=True)
def build():
    subprocess.run([sys.executable, str(ANH6 / "build.py")], check=True, capture_output=True)


@pytest.mark.parametrize("name", ["t2", "t3", "t4"])
def test_flow_matches_legacy(name):
    ts = lambda s: re.sub(r"\b1[78]\d{11}\b", "<ts>", s)  # mốc Date.now() khác nhau giữa 2 lần chạy
    a, b = ts(run(name, LEGACY)), ts(run(name, WEB))
    assert a == b
    # mọi dòng báo lỗi JS phải rỗng
    for line in b.splitlines():
        if re.match(r"(JS errors|errors2?)\b", line):
            assert line.rstrip().endswith("[]"), line
