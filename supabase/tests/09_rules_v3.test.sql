-- Bản 3 luật sao (migration 184): nhiệm vụ 2.2, đủ tuần, bộ đề (nhiệm vụ trước, câu chưa từng gặp, gợi ý/tự chọn), trần 9,
-- ôn đúng hay sai đều 1 sao, quên 0, mục tiêu, gợi ý, luật chị sửa, thi thử. Giờ giả qua anh__claim(..., p_now).
begin;
select plan(24);
-- 186 (bản 4) đổi số và bỏ sao ôn/nhiệm vụ cũ; file này kiểm LOGIC bản 3 với số bản 3.
update reward_rules set amount = 3 where app = 'anh6-hk1' and kind = 'mission';
update reward_rules set amount = 5 where app = 'anh6-hk1' and kind = 'mission_week';
update reward_rules set amount = 1, daily_capped = true where app = 'anh6-hk1' and kind = 'review';
update app_settings set value = '9' where app = 'anh6-hk1' and key = 'daily_cap';

delete from star_ledger where student_code in ('A6-03','A6-04') and kind <> 'class_start';
delete from events where student_code in ('A6-03','A6-04');
insert into assignments(id, student_code, channel, kps, spec, start_on, end_on, status) values
 ('dddddddd-0000-4000-8000-000000000001', 'A6-04', 'web', '{ADJ,SUP}', '{"minutes":10,"max_items":12}', '2026-12-01', '2026-12-31', 'active');

-- một ngày nhiệm vụ của A6-04: 2 câu kiểm + n câu luyện (wall ms mỗi câu) + mission_finish
create function pg_temp.day(d date, n int, ms int, checks text[] default '{ADJ,SUP}') returns text language plpgsql as $$
declare t timestamptz := (d + time '20:00') at time zone 'Asia/Ho_Chi_Minh'; aid text := 'dddddddd-0000-4000-8000-000000000001'; k text; i int;
begin
  foreach k in array checks loop
    insert into events(student_code, cid, ts, kind, payload) values ('A6-04', 'c-' || d || k, t, 'answer',
      jsonb_build_object('mode','web_check','id',k || '-9' || extract(day from d),'skill',k,'kp',k,'first',true,'mission_id',aid,'wall_ms',9000));
  end loop;
  for i in 1..n loop
    insert into events(student_code, cid, ts, kind, payload) values ('A6-04', 'p-' || d || i, t + make_interval(mins => i), 'answer',
      jsonb_build_object('mode','kp','id','ADJ-x' || d || i,'skill','ADJ','kp','ADJ','first',true,'mission_id',aid,'wall_ms',ms,'active_ms',ms));
  end loop;
  insert into events(student_code, cid, ts, kind, payload) values ('A6-04', 'ev:mission:' || d, t + interval '30 minutes', 'mission_finish',
    jsonb_build_object('key','mission:' || d,'assignment_id',aid,'done',true,'day',d));
  return 'mission:' || d;
end $$;
create function pg_temp.claim(d date) returns jsonb language sql as $$
  select anh__claim('A6-04','mission','mission:' || d,'ev:mission:' || d,'student',((d + time '21:00') at time zone 'Asia/Ho_Chi_Minh'));
$$;

-- ===== nhiệm vụ =====
select pg_temp.day('2026-12-14', 8, 9000);
select is((pg_temp.claim('2026-12-14')->>'delta')::int, 3, 'đủ câu kiểm + 8 câu luyện kỹ → +3');
select is((pg_temp.claim('2026-12-14')->>'duplicate')::boolean, true, 'xin lại cùng ngày không cộng');
select pg_temp.day('2026-12-15', 8, 9000, '{ADJ}');
select throws_ok($$select pg_temp.claim('2026-12-15')$$, 'P0001', 'no_evidence', 'thiếu câu kiểm của một mục → 0');
delete from events where cid like '%2026-12-15%';
select pg_temp.day('2026-12-15', 5, 9000);
select throws_ok($$select pg_temp.claim('2026-12-15')$$, 'P0001', 'no_evidence', 'dưới 8 câu và dưới 8 phút → 0');
delete from events where cid like '%2026-12-15%';
select pg_temp.day('2026-12-15', 5, 100000);
select is((pg_temp.claim('2026-12-15')->>'delta')::int, 3, '5 câu nhưng ≥ 8 phút thao tác → +3');
select pg_temp.day('2026-12-16', 10, 1000);
select throws_ok($$select pg_temp.claim('2026-12-16')$$, 'P0001', 'no_evidence', '≥ 20% câu làm vội → 0');
delete from events where cid like '%2026-12-16%';
select pg_temp.day('2026-12-16', 8, 9000);
select is((pg_temp.claim('2026-12-16')->>'week_bonus')::int, 0, 'ngày thứ 3 trong tuần: chưa thưởng tuần');
select pg_temp.day('2026-12-17', 8, 9000);
select is((pg_temp.claim('2026-12-17')->>'week_bonus')::int, 5, 'ngày thứ 4 trong tuần → +5');
select pg_temp.day('2026-12-18', 8, 9000);
select is((pg_temp.claim('2026-12-18')->>'week_bonus')::int, 0, 'ngày thứ 5: không thưởng tuần lần nữa');
select is((select count(*)::int from star_ledger where student_code = 'A6-04' and kind = 'mission_week'), 1, 'một lần mỗi tuần');
select pg_temp.day('2026-12-21', 8, 9000);
select is((pg_temp.claim('2026-12-21')->>'week_bonus')::int, 0, 'tuần mới đếm lại từ đầu');

-- (bản 4) bộ đề kiểm ở 10_v4.test.sql (sao chờ thay cho 0 sao khi chưa xong nhiệm vụ)

-- ===== ôn: đúng hay sai đều 1 sao, quên không trừ =====
insert into events(student_code, cid, ts, kind, payload, received_at) values
 ('A6-03','ev:mas:DO','2026-12-10T03:00:00Z','kp_mastered','{"key":"mas:DO","kp":"DO","kp_name":"do/does"}','2026-12-10T03:00:00Z');
select is((anh__claim('A6-03','kp_mastered','mas:DO','ev:mas:DO','student','2026-12-10T03:00:00Z')->>'delta')::int, 0, 'thạo trên web: 0 sao');
insert into events(student_code, cid, ts, kind, payload, received_at) values
 ('A6-03','a-do-r','2026-12-12T04:00:00Z','answer','{"mode":"web_check","review":true,"kp":"DO","skill":"DO","id":"DO-99","first":false}','2026-12-12T04:00:00Z'),
 ('A6-03','ev:rev:DO:2','2026-12-12T04:00:01Z','review_done','{"key":"rev:DO:2","kp":"DO","stage":"2","ok":false,"kp_name":"do/does"}','2026-12-12T04:00:01Z');
select is((select delta from star_ledger where student_code='A6-03' and reason_key='lapse:DO:1'), 0, 'câu ôn (trong phần kiểm) sai → ghi lại nhưng 0 sao');
select is((anh__claim('A6-03','review','rev:DO:2','ev:rev:DO:2','student','2026-12-12T04:01:00Z')->>'delta')::int, 1, 'làm câu ôn đúng hạn, sai vẫn +1');

-- ===== mục tiêu, gợi ý (em gọi) =====
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000604","role":"authenticated"}', true);
select ok(anh_goals(null)->'klass' ? 'my_l2' and not (anh_goals(null)->'klass' ? 'students'), 'mục tiêu lớp: số của em + số chung, không có danh sách bạn');
select is(jsonb_array_length(anh_recommend(null)->'skills'), 2, 'gợi ý 2 dạng');
select is(anh_recommend(null)->'skills', anh_recommend(null)->'skills', 'gọi lại trả đúng danh sách đã ghi');
select is(anh__goals_ro('A6-03', now()), null, 'em không xem được mục tiêu của bạn');
select throws_ok($$select anh_set_rule('mission', 10)$$, 'P0001', 'not_teacher', 'em không sửa luật');
-- ===== chị =====
select set_config('request.jwt.claims', '{"email":"chi@test.local","role":"authenticated"}', true);
select is((anh_set_rule('mission', 4)->>'to')::int, 4, 'chị sửa số sao');
select is((select to_value from rules_edits order by id desc limit 1), '4'::jsonb, 'ghi nhật ký sửa luật');
select is(anh_grant_mock('A6-03', 'thi-thu-1'), 5, 'thi thử +5');
select is(anh_grant_mock('A6-03', 'thi-thu-1'), 0, 'bấm lại cùng buổi → 0');
select ok((select count(*) from v_anh_goals_chi) >= 4, 'chị xem tiến độ mục tiêu mọi em');
reset role;

select * from finish();
rollback;
