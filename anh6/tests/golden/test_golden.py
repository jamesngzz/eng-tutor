"""Engine chấm, luật dò, luật sao phải giống hệt golden.json (sinh từ legacy) trên:
- legacy/anh6-on-hk1.html (bản gốc, kiểm golden.json còn đúng);
- web/index.html (bản cho em). Khác đã duyệt:
  * bản em không chứa STARS_START (sao trên lớp lấy từ server);
  * luật sao mới (migration 160, chị chốt 07/12 tối: được đổi luật sao): trần 15/ngày, thạo +1, nhớ lâu +2 …
    nên với bản em bỏ qua các trường SAO (ledger, plan9.acts[].stars). predict, plan9 (việc, điểm lợi, reach),
    grade/norm/stripCtx/classify/needSecond vẫn phải khớp 100%.
  * từ 09/12 chị cho sửa chấm + thêm đáp án/câu: với bản em, mỗi phép chấm cũ chỉ được giữ nguyên hoặc đổi SAI → ĐÚNG
    (không bao giờ đúng → sai); câu cũ không mất; norm/classify/needSecond/predict khớp 100%.
    Danh sách thay đổi ghi ra changes_vs_legacy.txt để chị/AI soát."""
import copy, json, subprocess, sys
import pytest
from common import ANH6, HERE, run_probe

GOLDEN = json.loads((HERE / "golden.json").read_text(encoding="utf-8"))
# Mục kiến thức thêm sau legacy, chị duyệt: ART (w52, HUONG_DAN_TECH_w52 §1.1) — vào KPS nhưng không vào KP_ORDER / KP_CLC
# (bài dò, mainDone, điểm dự đoán giữ nguyên), nên chỉ thêm một khoá ở classifyAll / needSecond / counts.kps của bản em.
NEW_KPS = {"ART"}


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
    if section == "grade" and bundle == "web":
        worse, better = [], []
        for i, old in GOLDEN["grade"].items():
            new = built["grade"].get(i)
            assert new is not None, f"mất câu {i}"
            for k, v in old.items():
                if k == "answerText" or k not in new:
                    continue
                if v != new[k]:
                    (better if (k != "answerText" and v[0] is False and new[k][0] is True) else worse).append((i, k, v, new[k]))
        (HERE / "changes_vs_legacy.txt").write_text(
            "\n".join(f"{i}\t{k}\t{v}\t→ {n}" for i, k, v, n in better), encoding="utf-8")
        assert not worse, f"{len(worse)} phép chấm đổi theo chiều xấu (đúng → sai hoặc đổi nguyên nhân), ví dụ: {worse[:5]}"
    elif section == "grade":
        diff = [i for i in GOLDEN["grade"] if GOLDEN["grade"][i] != built["grade"].get(i)]
        assert not diff, f"{len(diff)} item chấm khác golden, ví dụ: {diff[:10]}"
        assert set(built["grade"]) == set(GOLDEN["grade"])
    elif section == "states" and bundle == "web":
        assert strip_stars(built["states"]) == strip_stars(GOLDEN["states"])
        assert [x["predict"] for x in built["states"]] == [x["predict"] for x in GOLDEN["states"]]
    elif bundle == "web" and section == "stripCtx":
        assert all(x in built[section] for x in GOLDEN[section])  # đáp án mới chỉ thêm dòng
    elif bundle == "web" and section == "counts":
        assert built["counts"]["items"] >= GOLDEN["counts"]["items"] and built["counts"]["kps"] == GOLDEN["counts"]["kps"] + len(NEW_KPS)
    elif bundle == "web" and section in ("classifyAll", "needSecond"):
        # mục mới chị duyệt (NEW_KPS) chỉ thêm khoá; mọi mục cũ khớp 100%
        assert set(built[section]) == set(GOLDEN[section]) | NEW_KPS
        assert {k: v for k, v in built[section].items() if k not in NEW_KPS} == GOLDEN[section]
    else:
        assert built[section] == GOLDEN[section]
