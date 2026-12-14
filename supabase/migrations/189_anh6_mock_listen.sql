-- 189 · M2 đề thi thử: thêm phần Nghe (đầu đề, như đề thật). Chỉ đổi app_settings.exam_structure (187 giữ nguyên); chạy lại nhiều lần được.
-- Vẫn là GIẢ THUYẾT: 40 câu × 0,25 = 10 điểm, 60 phút.
--   Nghe 1,0: một bài nghe, 4 câu đầu chưa gặp theo thứ tự đề (không ghép hai bài), mỗi bài nghe tối đa 2 lượt (web).
--   Từ vựng – Ngữ pháp giảm còn 2,5 (10 câu): VOC 3, G_COMP 2, G_PS 1, G_PC 1, G_MOD|G_QTY 1, G_PREP|G_THERE|G_WILL 1, WF 1.
--   Ngữ âm, Giao tiếp – Biển báo, Đọc hiểu, Tìm lỗi, Viết giữ nguyên.
insert into app_settings(app, key, value) values ('anh6-hk1', 'exam_structure', '{"minutes":60,"hypothesis":true,"sections":[
 {"key":"listen","name":"Nghe","pts":1.0,"slots":[["LISTEN",4,"passage"]]},
 {"key":"phon","name":"Ngữ âm","pts":1.0,"slots":[["PRON",2],["STRESS",2]]},
 {"key":"lexgr","name":"Từ vựng – Ngữ pháp","pts":2.5,"slots":[["VOC",3],["G_COMP",2],["G_PS",1],["G_PC",1],["G_MOD|G_QTY",1],["G_PREP|G_THERE|G_WILL",1],["WF",1]]},
 {"key":"comm","name":"Giao tiếp – Biển báo","pts":1.0,"slots":[["COMM",2],["SIGN",2]]},
 {"key":"read","name":"Đọc hiểu","pts":2.5,"slots":[["R_CLOZE",5,"passage"],["R_COMP",5,"passage"]]},
 {"key":"err","name":"Tìm lỗi","pts":0.5,"slots":[["ERR",2]]},
 {"key":"write","name":"Viết","pts":1.5,"slots":[["W_RW",3],["W_CUE",2],["W_ORDER",1]]}]}')
on conflict (app, key) do update set value = excluded.value;
