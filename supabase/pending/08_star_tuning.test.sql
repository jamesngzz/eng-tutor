-- Chỉnh sao chống lạm phát (migration 180): bậc đúng ngay (≥90% +3, ≥70% +2, ≥50% +1, dưới 0), cứ 3 câu làm vội −1
-- (bộ âm tối thiểu −2, không tính trần), Từ vựng mỗi ngày từ bộ 2 tối đa +1, trần ngày 15 giữ nguyên. Giờ giả: anh__claim(..., p_now).
begin;
select plan(13);

delete from star_ledger where student_code in ('A6-02','A6-03') and kind <> 'class_start';
delete from events where student_code in ('A6-02','A6-03');

-- tạo một bộ 10 câu mới, không vội: k câu đúng ngay; set_finish ở cuối
create function pg_temp.mkset(p_code text, p_cid text, p_skill text, p_first int, p_at timestamptz, p_rush int default 0) returns text
language plpgsql as $$
declare k text := 'set:' || (extract(epoch from p_at) * 1000)::bigint;
begin
  insert into events(student_code, cid, ts, kind, payload, received_at)
  select p_code, p_cid || '-' || i, p_at, 'answer',
    jsonb_build_object('mode','exam','skill',p_skill,'set_cid',p_cid,'id',p_cid || '-Q' || i,'first', i <= p_first,'wall_ms', case when i > 10 - p_rush then 1000 else 20000 end),
    p_at + i * interval '20 seconds'
  from generate_series(1, 10) i;
  insert into events(student_code, cid, ts, kind, payload, received_at) values
   (p_code, 'ev:' || p_cid, p_at + interval '5 minutes', 'set_finish',
    jsonb_build_object('key',k,'set_cid',p_cid,'skill',p_skill,'skill_name',p_skill,'n',10,'first',p_first), p_at + interval '5 minutes');
  return k;
end $$;
create function pg_temp.claimset(p_code text, p_cid text, p_skill text, p_first int, p_at timestamptz, p_rush int default 0) returns jsonb
language plpgsql as $$ declare k text := pg_temp.mkset(p_code, p_cid, p_skill, p_first, p_at, p_rush);
begin return anh__claim(p_code, 'exam_set', k, 'ev:' || p_cid, 'student', p_at + interval '5 minutes'); end $$;

-- ===== bậc đúng ngay (12/12 giờ VN), 10 câu mới không vội =====
select is((pg_temp.claimset('A6-03','A1','VOC',4,'2026-12-12T02:00:00Z')->>'delta')::int, 0, 'đúng ngay 4/10: 0 sao');
select is((pg_temp.claimset('A6-03','A2','R_CLOZE',5,'2026-12-12T02:10:00Z')->>'delta')::int, 1, 'đúng ngay 5/10: +1');
select is((pg_temp.claimset('A6-03','A3','SIGN',8,'2026-12-12T02:20:00Z')->>'delta')::int, 2, 'đúng ngay 8/10: +2 (cũ +3)');
select is((pg_temp.claimset('A6-03','A4','ERR',9,'2026-12-12T02:30:00Z')->>'delta')::int, 3, 'đúng ngay 9/10: +3');
select is((pg_temp.claimset('A6-03','A5','ERR',9,'2026-12-12T02:40:00Z')->>'delta')::int, 3, 'cùng dạng bộ 2, 3… vẫn đủ sao (luyện nhiều được nhiều)');
select is((pg_temp.claimset('A6-03','A6','ERR',9,'2026-12-12T02:50:00Z')->>'delta')::int, 3, 'bộ 3 cùng dạng: đủ sao');

-- ===== phạt làm vội (7 câu kỹ đủ 70% câu tính được) =====
select is((pg_temp.claimset('A6-03','R1','COMM',9,'2026-12-12T03:00:00Z',3)->>'delta')::int, 2,
  '3 câu vội (vẫn đủ 7/10 câu tính được), đúng ngay 9/10: +3 − 1 = +2');
select is((select reason from star_ledger where student_code = 'A6-03' and reason_key like 'set:%' order by created_at desc limit 1) like '%−1 vì làm vội%', true,
  'lý do ghi "−1 vì làm vội"');
select is((pg_temp.claimset('A6-03','R2','W_CUE',2,'2026-12-12T03:10:00Z',9)->>'delta')::int, -2, 'gần như cả bộ làm vội: −2 (thấp nhất)');
select is((select cap_day from star_ledger where student_code = 'A6-03' and delta < 0 limit 1), null::date, 'sao âm không tính trần');

-- ===== Từ vựng mỗi ngày =====
select is((pg_temp.claimset('A6-02','V1','TUVUNG',9,'2026-12-12T04:00:00Z')->>'delta')::int, 3, 'Từ vựng mỗi ngày bộ 1: đủ sao');
select is((pg_temp.claimset('A6-02','V2','TUVUNG',9,'2026-12-12T05:00:00Z')->>'delta')::int, 1, 'Từ vựng mỗi ngày bộ 2 cùng ngày: tối đa +1');

-- ===== trần giữ 15 =====
select is(anh__cap('2026-12-25'), 15, 'trần ngày giữ 15');

select * from finish();
rollback;
