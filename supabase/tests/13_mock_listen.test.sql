-- 189 · cấu trúc đề thi thử có phần Nghe: 7 phần, Nghe đứng đầu, 40 câu, tổng 10 điểm (mỗi câu 0,25).
begin;
select plan(4);
select is((select value->'sections'->0->>'key' from app_settings where app = 'anh6-hk1' and key = 'exam_structure'), 'listen', 'phần đầu là Nghe');
select is((select jsonb_array_length(value->'sections') from app_settings where app = 'anh6-hk1' and key = 'exam_structure'), 7, '7 phần');
select is((select sum((sl->>1)::int)::int from app_settings a, jsonb_array_elements(a.value->'sections') s, jsonb_array_elements(s->'slots') sl
            where a.app = 'anh6-hk1' and a.key = 'exam_structure'), 40, '40 câu');
select is((select sum((s->>'pts')::numeric) from app_settings a, jsonb_array_elements(a.value->'sections') s
            where a.app = 'anh6-hk1' and a.key = 'exam_structure'), 10.0, 'tổng 10 điểm');
select * from finish();
rollback;
