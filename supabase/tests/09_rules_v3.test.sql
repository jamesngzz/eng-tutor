-- Bản 3 luật sao (migration 184): nhiệm vụ 2.2, đủ tuần, bộ đề (nhiệm vụ trước, câu chưa từng gặp, gợi ý/tự chọn), trần 9,
-- ôn đúng hay sai đều 1 sao, quên 0, mục tiêu, gợi ý, luật chị sửa, thi thử. Giờ giả qua anh__claim(..., p_now).
begin;
select plan(36);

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

-- ===== bộ đề =====
create function pg_temp.set(code text, sk text, ts timestamptz, ids text[], ms int) returns text language plpgsql as $$
declare c text := (extract(epoch from ts) * 1000)::bigint::text; i int := 0; x text;
begin
  foreach x in array ids loop
    i := i + 1;
    insert into events(student_code, cid, ts, kind, payload) values (code, 's-' || c || i, ts + make_interval(secs => i), 'answer',
      jsonb_build_object('mode','exam','id',x,'skill',sk,'set_cid',c,'first',true,'wall_ms',ms));
  end loop;
  insert into events(student_code, cid, ts, kind, payload) values (code, 'ev:set:' || c, ts + interval '5 minutes', 'set_finish',
    jsonb_build_object('key','set:' || c,'set_cid',c,'skill',sk,'skill_name',sk));
  return c;
end $$;
-- A6-04 hôm 14/12 đã xong nhiệm vụ; A6-03 không có nhiệm vụ nào → bộ đề có sao như bình thường
insert into events(student_code, cid, ts, kind, payload) values
 ('A6-04', 'rec:2026-12-14', '2026-12-14T12:00:00Z', 'recommend_shown', '{"skills":["VOC","G_PS"],"day":"2026-12-14"}');
create function pg_temp.cs(c text, at timestamptz) returns jsonb language sql as $$
  select anh__claim('A6-04','exam_set','set:' || c,'ev:set:' || c,'student', at);
$$;
create temp table k(n text primary key, c text);
insert into k select 's1', pg_temp.set('A6-04','VOC','2026-12-14T14:00:00Z', array(select 'VOC-n' || g from generate_series(1,10) g), 9000);
select is((pg_temp.cs((select c from k where n='s1'), '2026-12-14T14:10:00Z')->>'kind'), 'exam_set_rec', 'bộ gợi ý, toàn câu mới → exam_set_rec');
select is((select delta from star_ledger where student_code='A6-04' and reason_key='set:' || (select c from k where n='s1')), 3, '+3');
insert into k select 's2', pg_temp.set('A6-04','SIGN','2026-12-14T14:20:00Z', array(select 'SIGN-n' || g from generate_series(1,10) g), 9000);
select is((pg_temp.cs((select c from k where n='s2'), '2026-12-14T14:30:00Z')->>'delta')::int, 1, 'bộ tự chọn, câu mới → +1');
insert into k select 's3', pg_temp.set('A6-04','VOC','2026-12-14T14:40:00Z', array(select 'VOC-n' || g from generate_series(1,10) g), 9000);
select is((pg_temp.cs((select c from k where n='s3'), '2026-12-14T14:50:00Z')->>'why'), 'few_new', 'bộ gợi ý mà toàn câu đã gặp (dù đã hơn 0 ngày) → 0, few_new');
insert into k select 's4', pg_temp.set('A6-04','VOC','2026-12-14T15:00:00Z', array(select 'VOC-m' || g from generate_series(1,10) g), 1000);
select is((pg_temp.cs((select c from k where n='s4'), '2026-12-14T15:10:00Z')->>'delta')::int, 0, 'câu mới nhưng làm vội cả bộ → 0');
select ok(not exists(select 1 from star_ledger where student_code='A6-04' and kind like 'exam_set%' and reason like '%đúng ngay%'), 'không còn thưởng theo % đúng');
insert into k select 's5', pg_temp.set('A6-04','G_PS','2026-12-14T15:20:00Z', array(select 'GPS-n' || g from generate_series(1,10) g), 9000);
select is((pg_temp.cs((select c from k where n='s5'), '2026-12-14T15:30:00Z')->>'delta')::int, 3, 'bộ gợi ý thứ hai → +3 (đã 7/9)');
insert into k select 's6', pg_temp.set('A6-04','G_PS','2026-12-14T15:40:00Z', array(select 'GPS-m' || g from generate_series(1,10) g), 9000);
select is((pg_temp.cs((select c from k where n='s6'), '2026-12-14T15:50:00Z')->>'delta')::int, 2, 'chạm trần 9 → chỉ +2');
insert into k select 's7', pg_temp.set('A6-04','SIGN','2026-12-14T16:00:00Z', array(select 'SIGN-m' || g from generate_series(1,10) g), 9000);
select is((pg_temp.cs((select c from k where n='s7'), '2026-12-14T16:05:00Z')->>'why'), 'cap', 'quá trần → 0, có ghi lịch sử');
select ok((select reason from star_ledger where student_code='A6-04' and reason_key='set:' || (select c from k where n='s7')) like '%đủ 9 sao luyện đề hôm nay%', 'lý do ghi đủ trần');
-- 19/12: có nhiệm vụ đang chạy nhưng chưa xong → bộ đề 0
insert into k select 's8', pg_temp.set('A6-04','SIGN','2026-12-19T12:00:00Z', array(select 'SIGN-k' || g from generate_series(1,10) g), 9000);
select is((pg_temp.cs((select c from k where n='s8'), '2026-12-19T12:10:00Z')->>'why'), 'no_mission', 'chưa xong nhiệm vụ hôm nay → 0, no_mission');
select throws_ok($$select anh__claim('A6-04','exam_set_rec','set:1','x','student',now())$$, 'P0001', 'bad_kind', 'em không xin thẳng exam_set_rec');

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
