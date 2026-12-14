"use strict";
/* ============ Tầng B: các dạng của đề HK1 Tiếng Anh 6 (Global Success U1–6) ============
   w = trọng số ước tính (điểm/10) — GIẢ THUYẾT, chỉnh khi có cấu trúc đề thật của trường */
const PARTS=["Ngữ âm","Từ vựng – Ngữ pháp","Giao tiếp – Biển báo","Đọc hiểu","Tìm lỗi sai","Viết","Kiến thức ngữ pháp","Nghe"];  // 14/12: thêm phần Nghe (chỉ số 7; 6 vẫn là mục kiến thức)
const SKILLS={
 PRON:{n:"Phát âm (gạch chân)",p:0,w:0.5,hint:"Đọc to từng từ, chỉ nghe phần gạch chân. Đuôi -s/-es: /s/ sau âm vô thanh p,t,k,f; /ɪz/ sau s,x,sh,ch,ce,ge; còn lại /z/."},
 STRESS:{n:"Trọng âm 2 âm tiết",p:0,w:0.5,hint:"Phần lớn danh từ, tính từ 2 âm tiết nhấn âm 1 (PENcil, HAPpy). Phần lớn động từ 2 âm tiết nhấn âm 2 (enJOY, beGIN, exPLORE)."},
 VOC:{n:"Từ vựng theo Unit 1–6",p:1,w:1,hint:"Đọc cả câu, tìm từ khoá quyết định nghĩa (ví dụ: 'hot sun' → sun cream; 'helps people' → kind)."},
 G_PS:{n:"Hiện tại đơn, be/do, trạng từ tần suất",p:1,w:0.5,hint:"He/She/It + V-s/es; phủ định doesn't + V nguyên mẫu. Trạng từ tần suất đứng SAU 'be', TRƯỚC động từ thường. Chủ ngữ là V-ing (Reading books) → động từ số ít."},
 G_PC:{n:"Hiện tại tiếp diễn",p:1,w:0.5,hint:"am/is/are + V-ing. Dấu hiệu: now, right now, at the moment, Look!, Listen!, Be quiet!. Chính tả: sleep→sleeping, run→running, make→making. Đừng quên am/is/are."},
 G_THERE:{n:"There is / There are",p:1,w:0.25,hint:"There is + a/an + danh từ số ít / danh từ không đếm được. There are + danh từ số nhiều. Phủ định: isn't/aren't + any."},
 G_PREP:{n:"Giới từ chỉ vị trí",p:1,w:0.25,hint:"on: trên bề mặt (on the wall, on the table). in: bên trong (in the box, in the room). under, behind, next to, between A and B, in front of, opposite."},
 G_COMP:{n:"So sánh hơn",p:1,w:0.5,hint:"Tính từ ngắn: adj-er + than (big→bigger, busy→busier). Tính từ dài: more + adj + than. Bất quy tắc: good→better, bad→worse, far→farther/further."},
 G_QTY:{n:"Đếm được/không đếm được, How many/much, some/any",p:1,w:0.5,hint:"How many + danh từ số nhiều; How much + danh từ không đếm được (water, milk, rice). some: câu khẳng định, lời mời; any: câu phủ định, câu hỏi."},
 G_MOD:{n:"must/mustn't, should/shouldn't",p:1,w:0.5,hint:"must = bắt buộc; mustn't = cấm; should = nên; shouldn't = không nên. Sau must/should là V nguyên mẫu (không 'to', không -s)."},
 G_WILL:{n:"will / won't",p:1,w:0.25,hint:"will + V nguyên mẫu: kế hoạch tương lai, dự đoán (I think it will rain). Phủ định won't. Câu hỏi: Will + S + V?"},
 WF:{n:"Từ loại (tính từ, trạng từ, danh từ)",p:1,w:0.25,hint:"Trước danh từ cần TÍNH từ (beautiful scenery). Sau động từ thường cần TRẠNG từ (speak well, carefully). Sau look/smell/taste/feel/be cần TÍNH từ (smells delicious)."},
 COMM:{n:"Giao tiếp",p:2,w:0.5,hint:"Đọc câu của người kia rồi hỏi: câu trả lời có khớp loại câu không? Lời rủ → Good idea!/That sounds great!; Cảm ơn → You're welcome; Hỏi đường → chỉ đường."},
 SIGN:{n:"Biển báo",p:2,w:0.5,hint:"NO + V-ing / DO NOT = mustn't (cấm). PLEASE … = should. Chọn câu nói đúng ý biển, không thêm ý mới."},
 R_CLOZE:{n:"Đọc điền từ",p:3,w:1,hint:"Đọc cả câu chứa chỗ trống và câu trước/sau. Xác định chỗ trống cần loại từ gì (động từ, tính từ, danh từ) rồi mới chọn nghĩa."},
 R_COMP:{n:"Đọc hiểu",p:3,w:1.5,hint:"Gạch từ khoá trong câu hỏi, tìm đúng câu đó trong bài. Câu NOT TRUE: kiểm tra từng phương án, phương án trái với bài là đáp án."},
 ERR:{n:"Tìm lỗi sai (A, B, C, D)",p:4,w:0.5,hint:"Kiểm tra lần lượt 4 phần gạch chân: chủ ngữ – động từ có hợp nhau không, dấu hiệu thì, much/many, some/any, giới từ, tính từ/trạng từ."},
 W_CUE:{n:"Viết câu từ gợi ý",p:5,w:0.75,hint:"Chia động từ theo chủ ngữ và dấu hiệu thì; thêm be, a/the, to khi cần. Kiểm tra lại: đủ chủ ngữ + động từ chưa?"},
 W_ORDER:{n:"Sắp xếp từ thành câu",p:5,w:0.75,hint:"Tìm chủ ngữ trước, rồi động từ, rồi phần còn lại. Câu hỏi: từ để hỏi + trợ động từ/be + chủ ngữ."},
 W_RW:{n:"Viết lại câu giữ nguyên nghĩa",p:5,w:0.5,hint:"'It is a bad idea to…' → You shouldn't…; 'It is against the rules…' → You mustn't…; đổi chủ ngữ trong so sánh thì đổi tính từ ngược nghĩa (taller ↔ shorter)."},
 LISTEN:{n:"Nghe",p:7,w:0.5,hint:"Đọc trước câu hỏi, gạch từ khoá (tên, số, nơi chốn) rồi mới bấm nghe. Câu Đúng/Sai: chỉ cần một chi tiết khác bài nghe (con số, hướng, một hay nhiều) là Sai. Chưa chắc thì bấm Nghe lại rồi mới chọn."}  // 14/12: trọng số 0,5 (thấp, ghi ở PLAN)
};
const SK_ORDER=Object.keys(SKILLS);

const EXAM_SK=Object.keys(SKILLS);
/* Bài giấy 07/12: mục kiến thức HK1 em đã sai (mức "nghi") → khi dò luôn hỏi đủ 2 câu.
   DO: cả lớp sai câu "Does your father work…?" */

