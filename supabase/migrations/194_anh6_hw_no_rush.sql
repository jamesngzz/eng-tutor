-- 194 (19/12, chị): bỏ luật chống làm vội của bài về nhà (ngưỡng 0). active_ms chỉ đếm lúc em bấm/gõ, nên câu đọc điền từ
-- (đọc đoạn văn rồi chọn nhanh) bị tính vội oan và phải làm lại nhiều lần. Cờ rush của câu gõ rác (192, có rush_why) vẫn giữ.
-- Dữ liệu cũ đã gỡ cờ bằng supabase/pending/w52/03_hw_no_rush.sql. Chạy lại không sao.
update app_settings set value = value || '{"typed_ms":0,"mcq_ms":0,"min_len":0}'::jsonb where key = 'hw_rules';
