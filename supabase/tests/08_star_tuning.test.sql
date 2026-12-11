-- Chỉnh sao chống lạm phát (migration 180): +2 cần đúng ngay ≥ 60%; từ bộ thứ 3 cùng dạng trong ngày tối đa +1
-- (Từ vựng mỗi ngày: từ bộ 2); trần ngày hạ dần theo daily_cap_schedule. Giờ giả: anh__claim(..., p_now).
begin;
select plan(14);

delete from star_ledger where student_code in ('A6-02','A6-03') and kind <> 'class_start';
delete from events where student_code in ('A6-02','A6-03');

-- tạo một bộ 10 câu mới, không vội: k câu đúng ngay; set_finish ở cuối
create function pg_temp.mkset(p_code text, p_cid text, p_skill text, p_first int, p_at timestamptz) returns text
language plpgsql as $$
declare k text := 'set:' || (extract(epoch from p_at) * 1000)::bigint;
begin
  insert into events(student_code, cid, ts, kind, payload, received_at)
  select p_code, p_cid || '-' || i, p_at, 'answer',
    jsonb_build_object('mode','exam','skill',p_skill,'set_cid',p_cid,'id',p_cid || '-Q' || i,'first', i <= p_first,'wall_ms',20000),
    p_at + i * interval '20 seconds'
  from generate_series(1, 10) i;
  insert into events(student_code, cid, ts, kind, payload, received_at) values
   (p_code, 'ev:' || p_cid, p_at + interval '5 minutes', 'set_finish',
    jsonb_build_object('key',k,'set_cid',p_cid,'skill',p_skill,'skill_name',p_skill,'n',10,'first',p_first), p_at + interval '5 minutes');
  return k;
end $$;
create function pg_temp.claimset(p_code text, p_cid text, p_skill text, p_first int, p_at timestamptz) returns jsonb
language plpgsql as $$ declare k text := pg_temp.mkset(p_code, p_cid, p_skill, p_first, p_at);
begin return anh__claim(p_code, 'exam_set', k, 'ev:' || p_cid, 'student', p_at + interval '5 minutes'); end $$;

-- ===== độ đúng (12/12 giờ VN) =====
select is((pg_temp.claimset('A6-03','A1','VOC',5,'2026-12-12T02:00:00Z')->>'delta')::int, 1, 'câu mới, không vội nhưng đúng ngay 5/10: +1');
select is((pg_temp.claimset('A6-03','A2','R_CLOZE',6,'2026-12-12T02:10:00Z')->>'delta')::int, 2, 'đúng ngay 6/10: +2');
select is((pg_temp.claimset('A6-03','A3','SIGN',9,'2026-12-12T02:20:00Z')->>'delta')::int, 3, 'đúng ngay 9/10: +2 và +1 thưởng (như cũ)');

-- ===== cùng dạng nhiều bộ trong ngày =====
select is((pg_temp.claimset('A6-03','B1','ERR',9,'2026-12-12T03:00:00Z')->>'delta')::int, 3, 'Tìm lỗi bộ 1: đủ sao');
select is((pg_temp.claimset('A6-03','B2','ERR',9,'2026-12-12T03:10:00Z')->>'delta')::int, 3, 'Tìm lỗi bộ 2: đủ sao');
select is((pg_temp.claimset('A6-03','B3','ERR',9,'2026-12-12T03:20:00Z')->>'delta')::int, 1, 'Tìm lỗi bộ 3 trong ngày: tối đa +1');
select ok((select reason from star_ledger where student_code = 'A6-03' and reason_key like 'set:%' order by created_at desc limit 1)
  like '%bộ thứ 3 dạng này hôm nay', 'lý do ghi "bộ thứ 3 dạng này hôm nay"');
select is((pg_temp.claimset('A6-03','B4','ERR',9,'2026-12-13T03:00:00Z')->>'delta')::int, 3, 'sang ngày mới: Tìm lỗi lại đủ sao');
select is((pg_temp.claimset('A6-02','V1','TUVUNG',9,'2026-12-12T04:00:00Z')->>'delta')::int, 3, 'Từ vựng mỗi ngày bộ 1: đủ sao');
select is((pg_temp.claimset('A6-02','V2','TUVUNG',9,'2026-12-12T05:00:00Z')->>'delta')::int, 1, 'Từ vựng mỗi ngày bộ 2 cùng ngày: tối đa +1');

-- ===== trần ngày hạ dần =====
select is(array[anh__cap('2026-12-13'), anh__cap('2026-12-14'), anh__cap('2026-12-17'), anh__cap('2026-12-25')], array[15,14,13,12],
  'trần theo lịch: 15 → 14 (14/12) → 13 (17/12) → 12 (20/12)');
-- 20/12: 5 bộ khác dạng, mỗi bộ +3 → bộ thứ 5 chỉ còn 12 − 12 = 0
select pg_temp.claimset('A6-02','C' || i, s, 9, '2026-12-20T02:00:00Z'::timestamptz + i * interval '10 minutes')
  from unnest(array['VOC','R_CLOZE','SIGN','ERR']) with ordinality as t(s, i);
select is((pg_temp.claimset('A6-02','C5','COMM',9,'2026-12-20T03:00:00Z')->>'delta')::int, 0, '20/12: đủ trần 12 sao thì bộ tiếp 0 sao');
select is((select sum(delta)::int from star_ledger where student_code = 'A6-02' and cap_day = '2026-12-20'), 12, 'cả ngày 20/12 đúng 12 sao');
select is((select value::int from app_settings where app = 'anh6-hk1' and key = 'daily_cap'), 12, 'app_settings.daily_cap theo mức hôm nay (web em, trang chị đọc)');

select * from finish();
rollback;
