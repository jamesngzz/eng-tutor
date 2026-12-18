-- w52 (migration 192): ART là mục web (đếm chuỗi, vào hàng luyện khi chị giao, không vào hàng dự phòng);
-- câu trả lời gắn rush (gõ rác / quá ngắn) không đếm và không làm đứt chuỗi; câu "answer_void" (bỏ lượt) không tính gì.
begin;
select plan(10);

delete from events where student_code = 'A6-03';
delete from assignments where student_code = 'A6-03';

create function pg_temp.at(d date, hh int default 20) returns timestamptz language sql as $$
  select (d + make_time(hh, 0, 0)) at time zone 'Asia/Ho_Chi_Minh' $$;
create function pg_temp.ans(cid text, d date, kp text, item text, ok boolean, extra jsonb default '{}', hh int default 20, kind text default 'answer')
returns void language sql as $$
  insert into events(student_code, cid, ts, kind, payload) values ('A6-03', cid, pg_temp.at(d, hh), kind,
    jsonb_build_object('mode', 'kp', 'id', item, 'skill', kp, 'kp', kp, 'item_t', 'txt', 'first', ok, 'wall_ms', 9000, 'active_ms', 9000) || extra) $$;

select is((select name from kps where app = 'anh6-hk1' and code = 'ART'), 'Mạo từ: a / an / the / không dùng', 'tên mục ART mới');

-- ART đếm chuỗi như mục web
select pg_temp.ans('a1', '2026-12-19', 'ART', 'ART-09', true);
select pg_temp.ans('a2', '2026-12-19', 'ART', 'ART-10', true, '{}', 21);
select pg_temp.ans('a3', '2026-12-20', 'ART', 'ART-11', true);
select is((anh__kp_state('A6-03', pg_temp.at('2026-12-20', 23))->'ART'->>'chain')::int, 3, 'ART: 3 câu mới đúng ngay → chuỗi 3');
select is((anh__kp_state('A6-03', pg_temp.at('2026-12-20', 23))->'ART'->>'solid')::boolean, true, 'ART: đủ 3 câu rải 2 ngày → chắc');

-- ART không vào hàng dự phòng khi chưa giao; vào hàng khi chị giao
select ok(not (anh__queue('A6-03', '2026-12-21', '{}'::jsonb) @> '[{"kp":"ART"}]'), 'ART chưa giao: không vào hàng luyện dự phòng');
insert into assignments(id, student_code, channel, kps, spec, start_on, end_on, status) values
 ('eeeeeeee-0000-4000-8000-000000000192', 'A6-03', 'web', '{ART}', '{}', '2026-12-21', '2026-12-27', 'active');
select ok(anh__queue('A6-03', '2026-12-21', '{}'::jsonb) @> '[{"kp":"ART","reasons":["assigned"]}]', 'chị giao ART → ART vào hàng luyện (lý do assigned)');

-- rush: không +1, không đứt chuỗi
select pg_temp.ans('r1', '2026-12-19', 'RWC', 'RWC-31', true);
select pg_temp.ans('r2', '2026-12-19', 'RWC', 'RWC-32', false, '{"rush":true,"rush_why":"short","resps":["df"]}', 21);
select is((anh__kp_state('A6-03', pg_temp.at('2026-12-19', 23))->'RWC'->>'chain')::int, 1, 'câu gõ rác (rush) sai: không làm đứt chuỗi');
select pg_temp.ans('r3', '2026-12-19', 'RWC', 'RWC-33', true, '{"rush":true}', 22);
select is((anh__kp_state('A6-03', pg_temp.at('2026-12-19', 23))->'RWC'->>'chain')::int, 1, 'câu rush đúng: không +1');
select pg_temp.ans('r4', '2026-12-20', 'RWC', 'RWC-32', true);
select is((anh__kp_state('A6-03', pg_temp.at('2026-12-20', 23))->'RWC'->>'chain')::int, 1, 'câu rush vẫn tính là đã gặp: làm lại đúng không +1');
select is((anh__kp_state('A6-03', pg_temp.at('2026-12-20', 23))->'RWC'->>'last_wrong'), null, 'câu rush sai không ghi là lần sai');

-- answer_void (regrade.sql đổi kind 4 lượt CONJ 17/12): không tính, không "đã gặp"
select pg_temp.ans('v1', '2026-12-19', 'CONJ', 'KC-20261217-CONJ-05', false, '{"mode":"web_check","void":"w52"}', 20, 'answer_void');
select pg_temp.ans('v2', '2026-12-20', 'CONJ', 'KC-20261217-CONJ-05', true, '{"mode":"web_check"}');
select is((anh__kp_state('A6-03', pg_temp.at('2026-12-20', 23))->'CONJ'->>'chain')::int, 1, 'lượt bị bỏ (answer_void) không tính; làm lại câu đó được đếm');

select * from finish();
rollback;
