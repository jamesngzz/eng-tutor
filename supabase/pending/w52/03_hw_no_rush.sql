-- 19/12 (chị): bỏ luật chống làm vội của bài về nhà. Luật thời gian dùng active_ms (chỉ đếm lúc bấm/gõ) nên câu đọc điền từ
-- (đọc đoạn văn trước rồi chọn nhanh) bị tính vội oan, câu quay lại nhiều lần. Đặt ngưỡng 0, và gỡ cờ rush do hw.js đặt
-- (giữ cờ của câu gõ rác 192: có rush_why). Có thể đảo lại: rush_hw_old = true.
begin;
update app_settings set value = value || '{"typed_ms":0,"mcq_ms":0,"min_len":0}'::jsonb where key = 'hw_rules';
update events set payload = payload || '{"rush":false,"rush_hw_old":true}'::jsonb
 where kind = 'answer' and payload->>'mode' = 'hw' and coalesce((payload->>'rush')::boolean, false) and not payload ? 'rush_why';
select key, value from app_settings where key = 'hw_rules';
select student_code, count(*) filter (where (payload->>'rush')::boolean) rush_con_lai, count(*) filter (where (payload->>'rush_hw_old')::boolean) da_go from events where kind='answer' and payload->>'mode'='hw' group by 1;
commit;
