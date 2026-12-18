-- w52 · giao mục tuần 21–27/12 (HUONG_DAN_TECH_w52 §4). Chạy SAU migration 192 (ART thành mục web).
-- Mục "chuyển sang ôn tự động" không cần giao: lịch ôn tự chạy khi mục đã chắc trên web.
-- Đề bài viết giấy 3 câu tuần 51 KHÔNG bật (chị thay bằng phiếu giấy 12 câu) → huỷ 4 bài giao paper còn nháp.
begin;
insert into assignments(id, app, student_code, plan_item_id, channel, kps, spec, start_on, end_on, status)
select gen_random_uuid(), 'anh6-hk1', c, null, 'web', k, '{"input":"typed","new_only":true,"source":"w52"}'::jsonb, '2026-12-21', '2026-12-27', 'active'
from (values ('A6-01', array['RWC','COMP2','STR','LESS','ART']),
             ('A6-02', array['BE','DO','DIR2']),
             ('A6-03', array['CONJ','BE','PHV','ADJ']),
             ('A6-04', array['LESS','INT','SUP','ART'])) v(c, k)
where not exists (select 1 from assignments a where a.student_code = v.c and a.channel = 'web' and a.start_on = '2026-12-21');
update assignments set status = 'cancelled' where channel = 'paper' and status = 'draft' and start_on = '2026-12-15';
select student_code, channel, kps, start_on, end_on, status from assignments where start_on >= '2026-12-15' order by start_on, student_code, channel;
commit;
