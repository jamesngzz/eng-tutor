#!/bin/sh
# T-027 bản 2 · chạy test vòng học lớp trên Supabase LOCAL với schema thật (migration 100–182), không dùng stub.
#   anh6/t027-v2/run_local_test.sh [events_raw.csv]
# Cần ở gốc repo: `supabase start` + `supabase db reset` (đã chạy 180, 181, 182 = 130, 131, 132 của gói, và seed.local.sql).
# events_raw.csv: dữ liệu web thật đã xuất (mặc định reports/export-2026-12-13/events_raw.csv, không đưa lên git).
# Bản gốc chạy trên stub: run_local_test.stub.sh (chỉ để đối chiếu).
set -e
cd "$(dirname "$0")"
DB=${DB:-postgresql://postgres:postgres@127.0.0.1:54322/postgres}
CSV=${1:-../../reports/export-2026-12-13/events_raw.csv}
P="psql $DB -v ON_ERROR_STOP=1 -q"
TEACH="select set_config('request.jwt.claims', '{\"email\":\"chi@test.local\",\"role\":\"authenticated\"}', false);"
python3 - "$CSV" <<'PY'
import csv, sys
r = csv.DictReader(open(sys.argv[1], encoding='utf-8-sig'))
w = csv.writer(open('/tmp/anh6_t027_ev.csv', 'w', newline=''))
w.writerow(['student_code','cid','sid','ts','kind','payload'])
for x in r:
    if x['student_code'] in ('A6-01','A6-02','A6-03','A6-04'):
        w.writerow([x['student_code'], x['cid'], x['sid'], x['ts'], x['kind'], x['payload']])
PY
# Thay dữ liệu seed của 4 em bằng dữ liệu web thật; tắt trigger quên khi nạp để không sinh sao phạt giả.
$P <<SQL
delete from star_ledger where student_code in ('A6-01','A6-02','A6-03','A6-04') and kind <> 'class_start';
delete from paper_staging; delete from paper_items; delete from class_sessions;
delete from assignments; delete from plan_items; delete from observations;
delete from events where student_code in ('A6-01','A6-02','A6-03','A6-04');
alter table events disable trigger events_lapse;
\copy events(student_code,cid,sid,ts,kind,payload) from '/tmp/anh6_t027_ev.csv' csv header
alter table events enable trigger events_lapse;
SQL
for f in paper_2026-12-13:anh_import_paper plan_2026-w51:anh_import_plan; do
  file=${f%%:*}; fn=${f##*:}
  printf "%s\nselect %s(\$J\$%s\$J\$::jsonb);\n" "$TEACH" "$fn" "$(cat seed/$file.json)" | $P >/dev/null
done
$P -c "$TEACH" -c "select anh_confirm_paper('anh6-2026-12-13');"
$P -f supabase/tests/loop_test_real.sql
