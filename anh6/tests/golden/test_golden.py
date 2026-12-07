"""Engine chấm, luật dò, luật sao phải giống hệt golden.json (sinh từ legacy) trên:
- legacy/anh6-on-hk1.html (bản gốc, kiểm golden.json còn đúng);
- web/index.html (bản cho em). Khác duy nhất đã duyệt: bản em không chứa STARS_START (sao trên lớp lấy từ server),
  nên ledger().start/total khi chạy không có link bỏ qua phần start."""
import copy, json, subprocess, sys
import pytest
from common import ANH6, HERE, run_probe

GOLDEN = json.loads((HERE / "golden.json").read_text(encoding="utf-8"))


@pytest.fixture(scope="module")
def results():
    subprocess.run([sys.executable, str(ANH6 / "build.py")], check=True, capture_output=True)
    return {"legacy": run_probe(ANH6 / "legacy" / "anh6-on-hk1.html"), "web": run_probe(ANH6 / "web" / "index.html")}


def strip_start(states):
    s = copy.deepcopy(states)
    for x in s:
        L = x["ledger"]
        L["total"] -= L["start"]
        L["start"] = None
    return s


@pytest.mark.parametrize("bundle", ["legacy", "web"])
@pytest.mark.parametrize("section", sorted(GOLDEN))
def test_section(results, bundle, section):
    built = results[bundle]
    assert section in built
    if section == "grade":
        diff = [i for i in GOLDEN["grade"] if GOLDEN["grade"][i] != built["grade"].get(i)]
        assert not diff, f"{len(diff)} item chấm khác golden, ví dụ: {diff[:10]}"
        assert set(built["grade"]) == set(GOLDEN["grade"])
    elif section == "states" and bundle == "web":
        assert strip_start(built["states"]) == strip_start(GOLDEN["states"])
    else:
        assert built[section] == GOLDEN[section]
