"""Bản build (anh6/web/index.html) phải cho kết quả giống hệt golden.json sinh từ legacy."""
import json, subprocess, sys
import pytest
from common import ANH6, HERE, run_probe

GOLDEN = json.loads((HERE / "golden.json").read_text(encoding="utf-8"))


@pytest.fixture(scope="module")
def built():
    subprocess.run([sys.executable, str(ANH6 / "build.py")], check=True, capture_output=True)
    return run_probe(ANH6 / "web" / "index.html")


@pytest.mark.parametrize("section", sorted(GOLDEN))
def test_section(built, section):
    assert section in built
    if section == "grade":
        diff = [i for i in GOLDEN["grade"] if GOLDEN["grade"][i] != built["grade"].get(i)]
        assert not diff, f"{len(diff)} item chấm khác golden, ví dụ: {diff[:10]}"
        assert set(built["grade"]) == set(GOLDEN["grade"])
    else:
        assert built[section] == GOLDEN[section]
