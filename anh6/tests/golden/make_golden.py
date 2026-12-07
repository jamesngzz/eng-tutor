"""Sinh golden.json từ bản legacy (anh6/legacy/anh6-on-hk1.html). Chỉ chạy lại khi chị duyệt đổi hành vi."""
import json, sys
from common import ANH6, HERE, run_probe

res = run_probe(ANH6 / "legacy" / "anh6-on-hk1.html")
(HERE / "golden.json").write_text(json.dumps(res, ensure_ascii=False, sort_keys=True, indent=1), encoding="utf-8")
n = sum(len(v) for v in res["grade"].values())
print(f"golden.json: {res['counts']}, {n} phép chấm, {len(res['norm'])} norm, {len(res['states'])} state")
