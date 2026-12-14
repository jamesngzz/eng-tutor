-- Bản 4 (migration 186): nhiệm vụ mỗi ngày từ hàng luyện, 3 phần + rương + chuỗi, sao chờ của bộ đề, trần 6,
-- luật đếm "hoài nghi" (2 ngày, đứt chuỗi 3 bậc, mở lại từ đề), bài viết 0 sao, quyền.
begin;
select plan(43);

delete from star_ledger where student_code in ('A6-03','A6-04') and kind <> 'class_start';
delete from events where student_code in ('A6-03','A6-04');
delete from assignments where student_code in ('A6-03','A6-04');

-- giờ VN của một ngày
create function pg_temp.at(d date, hh int default 20) returns timestamptz language sql as $$
  select (d + make_time(hh, 0, 0)) at time zone 'Asia/Ho_Chi_Minh' $$;
-- một câu trả lời của A6-04
create function pg_temp.ans(cid text, d date, kp text, item text, ok boolean, mode text default 'kp', extra jsonb default '{}', ms int default 9000, hh int default 20)
returns void language sql as $$
  insert into events(student_code, cid, ts, kind, payload) values ('A6-04', cid, pg_temp.at(d, hh), 'answer',
    jsonb_build_object('mode', mode, 'id', item, 'skill', kp, 'kp', kp, 'item_t', 'txt', 'first', ok, 'wall_ms', ms, 'active_ms', ms, 'day', d) || extra) $$;
create function pg_temp.part(n int, d date) returns jsonb language plpgsql as $$
begin
  insert into events(student_code, cid, ts, kind, payload) values ('A6-04', 'ev:p' || n || ':' || d, pg_temp.at(d, 21), 'mission_part',
    jsonb_build_object('key', 'p' || n || ':' || d, 'part', n, 'day', d)) on conflict do nothing;
  return anh__claim('A6-04', 'mis_p' || n, 'p' || n || ':' || d, 'ev:p' || n || ':' || d, 'student', pg_temp.at(d, 21));
end $$;

-- ===== luật đếm =====
-- LESS: bài dò hổng
insert into events(student_code, cid, ts, kind, payload) values ('A6-04','dg-less', pg_temp.at('2026-12-07'), 'diag_kp_result', '{"kp":"LESS","status":"HONG"}');
select pg_temp.ans('l1', '2026-12-08', 'LESS', 'LESS-a1', true);
select pg_temp.ans('l2', '2026-12-08', 'LESS', 'LESS-a2', true, 'kp', '{}', 9000, 21);
select pg_temp.ans('l3', '2026-12-08', 'LESS', 'LESS-a3', true, 'kp', '{}', 9000, 22);
select is((anh__kp_state('A6-04', pg_temp.at('2026-12-08', 23))->'LESS'->>'solid')::boolean, false, 'đúng 3 câu mới cùng một ngày → chưa chắc (cần 2 ngày)');
select pg_temp.ans('l4', '2026-12-09', 'LESS', 'LESS-a4', true);
select is((anh__kp_state('A6-04', pg_temp.at('2026-12-09', 23))->'LESS'->>'solid')::boolean, true, 'thêm 1 câu ngày khác → chắc');
select pg_temp.ans('l5', '2026-12-09', 'LESS', 'LESS-a1', false, 'kp', '{}', 9000, 22);
select is((anh__kp_state('A6-04', pg_temp.at('2026-12-09', 23))->'LESS'->>'solid')::boolean, true, 'sai câu đã gặp: không tính gì');
-- vội không đếm
select pg_temp.ans('r1', '2026-12-08', 'SUP', 'SUP-r1', true, 'kp', '{}', 1000);
select is((anh__kp_state('A6-04', pg_temp.at('2026-12-08', 23))->'SUP'->>'chain')::int, 0, 'đúng mà vội: không đếm');

-- INT: đứt chuỗi 3 bậc (đứt có tính = sai câu kiểm khi chuỗi ≥ 1)
select pg_temp.ans('i1', '2026-12-10', 'INT', 'INT-a1', true);
select pg_temp.ans('i2', '2026-12-10', 'INT', 'INT-a2', false, 'kp', '{}', 9000, 21);
select is((anh__kp_state('A6-04', pg_temp.at('2026-12-10', 23))->'INT'->>'breaks7')::int, 0, 'sai lúc luyện: chuỗi về 0 nhưng không tính là đứt');
select pg_temp.ans('i3', '2026-12-11', 'INT', 'INT-a3', true);
select pg_temp.ans('i4', '2026-12-11', 'INT', 'INT-a4', false, 'web_check', '{}', 9000, 21);
select pg_temp.ans('i5', '2026-12-12', 'INT', 'INT-a5', true);
select pg_temp.ans('i6', '2026-12-12', 'INT', 'INT-a6', false, 'web_check', '{}', 9000, 21);
select is((anh__kp_state('A6-04', pg_temp.at('2026-12-12', 23))->'INT'->>'need')::int, 4, 'đứt lần 2 trong 7 ngày → cần 4 câu');
select is((anh__kp_state('A6-04', pg_temp.at('2026-12-12', 23))->'INT'->>'lesson')::boolean, true, 'đứt lần 2 → bắt ôn lý thuyết');
select is((anh__kp_state('A6-04', pg_temp.at('2026-12-12', 23))->'INT'->>'flag')::boolean, false, 'chưa có cờ chị giảng');
insert into events(student_code, cid, ts, kind, payload) values ('A6-04','lv-int', pg_temp.at('2026-12-12', 22), 'lesson_view', '{"kp":"INT"}');
select is((anh__kp_state('A6-04', pg_temp.at('2026-12-12', 23))->'INT'->>'lesson')::boolean, false, 'đã ôn lý thuyết → hết bắt buộc');
select pg_temp.ans('i7', '2026-12-13', 'INT', 'INT-a7', true);
select pg_temp.ans('i8', '2026-12-13', 'INT', 'INT-a8', false, 'web_check', '{}', 9000, 21);
select is((anh__kp_state('A6-04', pg_temp.at('2026-12-13', 23))->'INT'->>'flag')::boolean, true, 'đứt lần 3 sau khi ôn lý thuyết → cờ cần chị giảng');

-- SUP: mở lại từ đề (≥ 2 câu đề chưa gặp sai trong 7 ngày), kể cả mục chưa từng hổng
select pg_temp.ans('e1', '2026-12-10', 'SUP', 'G_COMP-x1', false, 'exam', '{"item_t":"mcq"}');
select is((select count(*)::int from jsonb_array_elements(anh__queue('A6-04', '2026-12-11', anh__kp_state('A6-04', pg_temp.at('2026-12-10', 23)))) x where x->>'kp' = 'SUP' and x->'reasons' ? 'exam'), 0,
  'sai 1 câu đề: chưa mở lại');
select pg_temp.ans('e2', '2026-12-10', 'SUP', 'G_COMP-x2', false, 'exam', '{"item_t":"mcq"}', 9000, 21);
select ok(anh__queue('A6-04', '2026-12-11', anh__kp_state('A6-04', pg_temp.at('2026-12-10', 23))) @> '[{"kp":"SUP","reasons":["exam"]}]',
  'sai 2 câu đề chưa gặp trong 7 ngày → mục vào hàng luyện (lý do exam)');

-- ===== kế hoạch ngày + 3 phần + rương =====
insert into assignments(id, student_code, channel, kps, spec, start_on, end_on, status) values
 ('eeeeeeee-0000-4000-8000-000000000001', 'A6-04', 'web', '{BE}', '{"minutes":10,"max_items":12}', '2026-12-01', '2026-12-31', 'active');
create temp table pl as select anh__plan('A6-04', '2026-12-14', pg_temp.at('2026-12-14', 8)) p;
select is((select p->'practice'->>0 from pl), 'BE', 'mục chị giao đứng đầu phần ②');
select ok((select jsonb_array_length(p->'practice') from pl) <= 3, 'phần ② tối đa 3 mục');
select is((select p->'parts' from pl), '[1,2,3]'::jsonb, 'ngày thường: 3 phần');
select is((select anh__plan('A6-04', '2026-12-14', pg_temp.at('2026-12-14', 20))->'checks' from pl), (select p->'checks' from pl), 'gọi lại trong ngày: kế hoạch không đổi');
select is(anh__plan('A6-04', '2026-12-19', pg_temp.at('2026-12-19', 8))->'parts', '[1,3]'::jsonb, 'thứ 7: chỉ phần ① và ③');

-- bộ đề trước khi mở rương → sao chờ
create function pg_temp.set(c text, sk text, ts timestamptz, pre text) returns jsonb language plpgsql as $$
declare i int;
begin
  for i in 1..10 loop
    insert into events(student_code, cid, ts, kind, payload) values ('A6-04', 's' || c || i, ts + make_interval(secs => i), 'answer',
      jsonb_build_object('mode','exam','id', pre || i,'skill',sk,'set_cid',c,'first',true,'wall_ms',9000));
  end loop;
  insert into events(student_code, cid, ts, kind, payload) values ('A6-04', 'f' || c, ts + interval '5 minutes', 'set_finish',
    jsonb_build_object('key','set:' || c,'set_cid',c,'skill',sk));
  return anh__claim('A6-04','exam_set','set:' || c,'f' || c,'student', ts + interval '6 minutes');
end $$;
insert into events(student_code, cid, ts, kind, payload) values ('A6-04','rec:2026-12-14', pg_temp.at('2026-12-14', 8), 'recommend_shown', '{"skills":["VOC","G_PS"]}');
select is((pg_temp.set('1765700000001', 'VOC', pg_temp.at('2026-12-14', 9), 'VOC-p')->>'pending')::boolean, true, 'bộ gợi ý trước khi xong nhiệm vụ → sao chờ');
select is((select requested from star_ledger where student_code = 'A6-04' and reason_key = 'set:1765700000001'), 2, 'bộ gợi ý: 2 sao (đang chờ)');
select is((select delta from star_ledger where student_code = 'A6-04' and reason_key = 'set:1765700000001'), 0, 'sao chờ chưa vào số dư');
select is((pg_temp.set('1765700000002', 'SIGN', pg_temp.at('2026-12-14', 10), 'SIGN-p')->>'kind'), 'exam_set_free', 'bộ tự chọn');
select pg_temp.set('1765700000003', 'G_PS', pg_temp.at('2026-12-14', 11), 'GPS-p');
select pg_temp.set('1765700000004', 'SIGN', pg_temp.at('2026-12-14', 12), 'SIGN-q');
select is((select requested from star_ledger where student_code='A6-04' and reason_key='set:1765700000004'), 1,
  'trần 6 tính cả sao chờ: 2+1+2 rồi bộ thứ 4 chỉ còn 1');

-- phần ①: thiếu câu kiểm → không sao
select throws_ok($$select pg_temp.part(1, '2026-12-14')$$, 'P0001', 'no_evidence', 'phần ①: chưa làm câu kiểm → không sao');
select pg_temp.ans('c-' || (x->>'kp'), '2026-12-14', x->>'kp', 'CHK-' || (x->>'kp'), true, 'web_check', '{"part":1}')
  from pl, jsonb_array_elements(p->'checks') x;
select pg_temp.ans('rv-' || (x->>'kp'), '2026-12-14', x->>'kp', 'RV-' || (x->>'kp'), true, 'web_check', '{"part":1,"review":true}')
  from pl, jsonb_array_elements(p->'reviews') x;
select is((pg_temp.part(1, '2026-12-14')->>'delta')::int, 1, 'phần ① xong → +1');
-- phần ②: 5 câu, chưa hết kho → thiếu; câu vội nhiều → không
select pg_temp.ans('p2-' || g, '2026-12-14', 'BE', 'BE-p' || g, true, 'kp', '{"part":2}') from generate_series(1, 5) g;
select throws_ok($$select pg_temp.part(2, '2026-12-14')$$, 'P0001', 'no_evidence', 'phần ②: 5 câu, < 7 phút → chưa đủ');
select pg_temp.ans('p2-' || g, '2026-12-14', 'BE', 'BE-p' || g, true, 'kp', '{"part":2}') from generate_series(6, 8) g;
select is((pg_temp.part(2, '2026-12-14')->>'delta')::int, 1, 'phần ② đủ 8 câu → +1');
select is((pg_temp.part(2, '2026-12-14')->>'duplicate')::boolean, true, 'xin lại không cộng');
-- phần ③ → +1, rương +2, cộng sao chờ
select pg_temp.ans('p3-' || g, '2026-12-14', null, 'WQ-' || g, true, 'vocab', '{"part":3}') from generate_series(1, 5) g;
create temp table r3 as select pg_temp.part(3, '2026-12-14') r;
select is((select (r->>'delta')::int from r3), 1, 'phần ③ → +1');
select is((select (r->>'chest')::int from r3), 2, 'đủ 3 phần → rương +2');
select is((select (r->>'converted')::int from r3), 6, 'rương mở → sao chờ hôm nay được cộng (2+1+2+1)');
select is((select count(*)::int from star_ledger where student_code = 'A6-04' and pending), 0, 'không còn sao chờ');
-- bộ đề sau khi có rương: cộng ngay (nhưng đã chạm trần)
select is((pg_temp.set('1765700000005', 'VOC', pg_temp.at('2026-12-14', 22), 'VOC-z')->>'why'), 'cap', 'sau rương, đã đủ trần 6 → 0');

-- ngày sau: sao chờ không có rương thì giữ "chờ" (mất)
select pg_temp.set('1765790000001', 'SIGN', pg_temp.at('2026-12-15', 9), 'SIGN-r');
select is((select pending from star_ledger where student_code = 'A6-04' and reason_key = 'set:1765790000001'), true, 'ngày khác chưa có rương: sao vẫn chờ');

-- chuỗi tuần: tạo rương cho 15, 16 → 3 ngày (14, 15, 16) → +5; 17, 18 → 5 ngày → +5
create function pg_temp.full_day(d date) returns jsonb language plpgsql as $$
declare x jsonb; p jsonb; r jsonb;
begin
  p := anh__plan('A6-04', d, pg_temp.at(d, 8));
  for x in select * from jsonb_array_elements(p->'checks') loop
    perform pg_temp.ans('c' || d || (x->>'kp'), d, x->>'kp', 'C' || d || (x->>'kp'), true, 'web_check', '{"part":1}'); end loop;
  for x in select * from jsonb_array_elements(p->'reviews') loop
    perform pg_temp.ans('v' || d || (x->>'kp'), d, x->>'kp', 'V' || d || (x->>'kp'), true, 'web_check', '{"part":1,"review":true}'); end loop;
  perform pg_temp.part(1, d);
  if p->'parts' @> '2' then
    perform pg_temp.ans('q' || d || g, d, 'BE', 'Q' || d || g, true, 'kp', '{"part":2}') from generate_series(1, 8) g;
    perform pg_temp.part(2, d);
  end if;
  perform pg_temp.ans('w' || d || g, d, null, 'W' || d || g, true, 'vocab', '{"part":3}') from generate_series(1, 5) g;
  return pg_temp.part(3, d);
end $$;
select is((pg_temp.full_day('2026-12-15')->>'streak')::int, 0, '2 ngày có rương: chưa thưởng chuỗi');
select is((pg_temp.full_day('2026-12-16')->>'streak')::int, 5, '3 ngày có rương trong tuần → +5');
select is((select pending from star_ledger where student_code = 'A6-04' and reason_key = 'set:1765790000001'), false, 'rương ngày 15 cộng sao chờ của ngày 15');
select pg_temp.full_day('2026-12-17');
select is((pg_temp.full_day('2026-12-18')->>'streak')::int, 5, '5 ngày có rương → thêm +5');
select is((select count(*)::int from star_ledger where student_code = 'A6-04' and kind in ('streak3','streak5')), 2, 'mỗi mốc một lần/tuần');
select throws_ok($$select pg_temp.part(2, '2026-12-19')$$, 'P0001', 'no_evidence', 'thứ 7 không có phần ②');

-- ===== bài viết 0 sao, quyền =====
select is((select amount from reward_rules where app = 'anh6-hk1' and kind = 'paper_home'), 0, 'bài viết không có sao');
select throws_ok($$select anh__claim('A6-04','chest','chest:2026-12-20','x','student',now())$$, 'P0001', 'bad_kind', 'em không xin thẳng rương');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000604","role":"authenticated"}', true);
select is((select count(*)::int from v_anh_kp_state_chi), 0, 'em không xem được hàng luyện của lớp');
select ok(anh_today('') ? 'kp_state' and anh_today('') ? 'pending', 'anh_today trả kế hoạch + trạng thái');
reset role;

select * from finish();
rollback;
