"""Engine chấm, luật dò, luật sao phải giống hệt golden.json (sinh từ legacy) trên:
- legacy/anh6-on-hk1.html (bản gốc, kiểm golden.json còn đúng);
- web/index.html (bản cho em). Khác đã duyệt:
  * bản em không chứa STARS_START (sao trên lớp lấy từ server);
  * luật sao mới (migration 160, chị chốt 07/12 tối: được đổi luật sao): trần 15/ngày, thạo +1, nhớ lâu +2 …
    nên với bản em bỏ qua các trường SAO (ledger, plan9.acts[].stars). predict, plan9 (việc, điểm lợi, reach),
    grade/norm/stripCtx/classify/needSecond vẫn phải khớp 100%."""
import copy, json, subprocess, sys
import pytest
from common import ANH6, HERE, run_probe

GOLDEN = json.loads((HERE / "golden.json").read_text(encoding="utf-8"))


@pytest.fixture(scope="module")
def results():
    subprocess.run([sys.executable, str(ANH6 / "build.py")], check=True, capture_output=True)
    return {"legacy": run_probe(ANH6 / "legacy" / "anh6-on-hk1.html"), "web": run_probe(ANH6 / "web" / "index.html")}


def strip_stars(states):
    s = copy.deepcopy(states)
    for x in s:
        x.pop("ledger", None)
        p9 = x.get("plan9")
        if isinstance(p9, dict):
            for a in p9.get("acts", []):
                a.pop("stars", None)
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
        assert strip_stars(built["states"]) == strip_stars(GOLDEN["states"])
        assert [x["predict"] for x in built["states"]] == [x["predict"] for x in GOLDEN["states"]]
    else:
        assert built[section] == GOLDEN[section]
