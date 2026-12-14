-- Test cho 130_anh6_loop.sql. Chạy sau khi đã nạp: schema thật (hoặc 000_stub_existing.sql),
-- dữ liệu web, migration 130 + 131, rồi nhập seed/paper_2026-12-13.json và seed/plan_2026-w51.json.
-- Bản cho schema thật (Supabase local): chị = JWT email chi@test.local (anh_is_teacher), em = JWT sub.
-- Khác bản stub: anon không chạy được anh_missions (chặn bằng quyền, không phải invalid_token);
-- người đăng nhập không phải chị nhận lỗi 'not_teacher' (anh__need_teacher) thay vì insufficient_privilege.
select set_config('request.jwt.claims', '{"email":"chi@test.local","role":"authenticated"}', false);

-- 1. Nhập 148 câu, xác nhận, chạy lại không trùng
do $$ declare n int; begin
  select count(*) into n from paper_staging; assert n = 148, 'staging ' || n;
  select count(*) into n from v_anh_answers_all where source = 'paper'; assert n = 148, 'paper answers ' || n;
  select count(*) into n from events where kind = 'answer' and payload->>'source' = 'paper'; assert n = 148, 'events ' || n;
end $$;
do $$ declare r jsonb; begin
  r := anh_confirm_paper('anh6-2026-12-13');
  assert (r->>'events')::int = 0 and (r->>'stars')::int = 0, 'confirm không idempotent: ' || r;
end $$;

-- 2. Mức thạo theo D-024 (với dữ liệu web xuất ngày 13/12)
do $$ declare v int; begin
  select level into v from v_anh_kp_level where student_code = 'A6-01' and kp = 'PHV';   assert v = 2, 'A6-01 PHV ' || v;  -- sai đầu buổi, đúng phiếu cuối
  select level into v from v_anh_kp_level where student_code = 'A6-01' and kp = 'INT';   assert v = 0, 'A6-01 INT ' || v;  -- sai trên giấy, web cũ không cứu
  select level into v from v_anh_kp_level where student_code = 'A6-01' and kp = 'RWC';   assert v = 1, 'A6-01 RWC ' || v;  -- đúng khi có lý thuyết
  select level into v from v_anh_kp_level where student_code = 'A6-03' and kp = 'CONJ';  assert v = 0, 'A6-03 CONJ ' || v;
  select level into v from v_anh_kp_level where student_code = 'A6-03' and kp = 'ADJ';   assert v = 2, 'A6-03 ADJ ' || v;
end $$;

-- 3. Sao: phiếu cuối đạt (01, 02), không đạt (03); mỗi mục lên mức 2 được một lần
do $$ declare n int; begin
  select count(*) into n from star_ledger where kind = 'paper_exit';   assert n = 2, 'paper_exit ' || n;
  select count(*) into n from star_ledger where kind = 'paper_exit' and student_code = 'A6-03'; assert n = 0;
  select count(*) into n from star_ledger where kind = 'paper_level2' and student_code = 'A6-01'; assert n = 3, 'lvl2 01 ' || n;
end $$;

-- 4. Sửa sau xác nhận ghi answer_amend, view dùng bản mới, event gốc giữ nguyên
do $$ declare v text; n int; begin
  perform anh_amend_paper(id, '{"verdict":"R","error_codes":["SPELL"]}') from paper_staging where item_id = 'p2612-02-P503';
  select verdict into v from v_anh_answers_all where item_id = 'p2612-02-P503'; assert v = 'R';
  select count(*) into n from events where kind = 'answer' and payload->>'id' = 'p2612-02-P503' and payload->>'verdict' = 'P'; assert n = 1;
end $$;

-- 5. Kế hoạch: nhập 20 việc, duyệt thì bài giao gắn kèm mới chạy
do $$ declare n int; begin
  select count(*) into n from plan_items; assert n = 20, 'plan ' || n;
  select count(*) into n from assignments where status = 'draft'; assert n = 8, 'asg ' || n;
end $$;

-- 6. Quyền
select set_config('request.jwt.claims', '', false);
set role anon;
do $$ begin perform 1 from plan_items; raise exception 'anon đọc được bảng'; exception when insufficient_privilege then null; end $$;
do $$ begin perform anh_import_plan('{}'); raise exception 'anon gọi được hàm giáo viên'; exception when insufficient_privilege then null; end $$;
do $$ begin perform anh_missions('sai'); raise exception 'anon gọi được anh_missions'; exception when insufficient_privilege then null; end $$;
reset role;
set role authenticated;
select set_config('request.jwt.claims', '{"email":"la@nguoi.khac","role":"authenticated"}', false);
do $$ begin perform anh_confirm_paper('x'); raise exception 'không phải giáo viên vẫn xác nhận được'; exception when others then if sqlerrm <> 'not_teacher' then raise; end if; end $$;
do $$ begin perform 1 from plan_items limit 1; if found then raise exception 'không phải chị vẫn đọc được plan_items'; end if; end $$;
reset role;

-- 7. Sao bài viết ở nhà: một lần mỗi ngày
select set_config('request.jwt.claims', '{"email":"chi@test.local","role":"authenticated"}', false);
do $$ declare a int; b int; begin
  a := anh_grant_home('A6-03', date '2026-12-15'); b := anh_grant_home('A6-03', date '2026-12-15');
  assert a = 1 and b = 0, format('home %s %s', a, b);
  assert (select paper_done from v_anh_mission_days where student_code = 'A6-03' and ngay = date '2026-12-15');
end $$;

-- 8. Câu kiểm trên web: sai thì mất mức giấy trước đó; đúng sau đó chỉ về mức 1
do $$ declare v int; begin
  insert into events (student_code, cid, ts, kind, payload) values ('A6-01', 'test-wc-1', timestamptz '2026-12-16 20:00+07', 'answer',
    '{"source":"web","mode":"web_check","id":"PHV-21","kp":"PHV","out":"W","first":false}');
  select level into v from v_anh_kp_level where student_code = 'A6-01' and kp = 'PHV'; assert v = 0, 'sau câu kiểm sai ' || v;
  insert into events (student_code, cid, ts, kind, payload) values ('A6-01', 'test-wc-2', timestamptz '2026-12-17 20:00+07', 'answer',
    '{"source":"web","mode":"web_check","id":"PHV-22","kp":"PHV","out":"R","first":true}');
  select level into v from v_anh_kp_level where student_code = 'A6-01' and kp = 'PHV'; assert v = 1, 'sau câu kiểm đúng ' || v;
  delete from events where cid in ('test-wc-1', 'test-wc-2');
end $$;
select 'ALL TESTS PASSED';
