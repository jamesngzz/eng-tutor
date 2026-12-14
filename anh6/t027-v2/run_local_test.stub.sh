#!/bin/sh
# Chạy toàn bộ test trên Postgres cục bộ: ./run_local_test.sh <psql-conn> <events.csv xuất từ database>
set -e
P="psql $1 -v ON_ERROR_STOP=1 -q"
$P -c "drop schema public cascade; create schema public;"
$P -f supabase/tests/000_stub_existing.sql
python3 - "$2" <<'PY'
import sys, pandas as pd
e = pd.read_csv(sys.argv[1]); e = e[e.student_code.isin(['A6-01','A6-02','A6-03','A6-04'])]
e[['student_code','cid','sid','ts','kind','payload']].to_csv('/tmp/ev.csv', index=False)
PY
$P -c "\copy events(student_code,cid,sid,ts,kind,payload) from '/tmp/ev.csv' csv header"
$P -f supabase/migrations/130_anh6_loop.sql 2>&1 | grep -v NOTICE || true
$P -f supabase/migrations/131_anh6_catalog_seed.sql
$P -f supabase/migrations/132_anh6_loop_v2.sql 2>&1 | grep -v NOTICE || true
for f in paper_2026-12-13:anh_import_paper plan_2026-w51:anh_import_plan; do
  file=${f%%:*}; fn=${f##*:}
  printf "set test.is_teacher='true';\nselect %s(\$J\$%s\$J\$::jsonb);\n" "$fn" "$(cat seed/$file.json)" | $P >/dev/null
done
$P -c "set test.is_teacher='true'; select anh_confirm_paper('anh6-2026-12-13');"
$P -f supabase/tests/130_anh6_loop_test.sql
