"""w52 (HUONG_DAN_TECH_w52 §1–3): chạy anh6/tests/check_w52.js (node) — mục ART, 103 câu mới qua validator thật + file chờ nhập,
chấm câu "Câu có 1 lỗi", câu gõ rác / quá ngắn (rush + cờ RUSH), bộ câu xác nhận + chấm lại A6-01 / mở lại A6-03."""
import pathlib, shutil, subprocess
import pytest

HERE = pathlib.Path(__file__).resolve().parent


@pytest.mark.skipif(shutil.which("node") is None, reason="cần node")
@pytest.mark.parametrize("script", ["check_w52.js", "check_knowledge.js"])
def test_node_checks(script):
    r = subprocess.run(["node", str(HERE / script)], capture_output=True, text=True)
    assert r.returncode == 0, r.stdout + r.stderr
