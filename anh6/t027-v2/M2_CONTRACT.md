# M2 · hợp đồng database ↔ web (14/12, hạn 19/12 22:00)

Spec: `T027_v4_HAI_TRU.md` mục 2 (đề thi thử), 1.5 (nút "Nhập câu mới"). Nền: `V4_CONTRACT.md` (bản 4 đã chạy trên prod, migration 186).
Quyết định của chị (ghi đè spec khi khác):
- **Đề ghép theo cấu trúc**, không cần đủ 40 câu như đề thật nhưng **phủ hết các dạng**. Đề cũ trong kho đều thiếu (17–48 câu, không đề nào đủ phần), nên **bỏ bước "đề cũ em gặp ≤ 10%"**: mọi đề thi thử đều ghép.
- A5 chưa trả lời → theo spec: **5 sao/đề, tối đa 2 đề/ngày**, có sao chờ. Để trong `reward_rules`/`app_settings`, chị sửa được.

## 1. Cấu trúc đề (`app_settings.exam_structure`, giả thuyết theo đề lgh — ghi rõ là giả thuyết; **bản 189 có phần Nghe**)
60 phút, 40 câu × 0,25 điểm (migration 189 thay giá trị của 187):
| # | Phần | Dạng (số câu) | Điểm |
|---|---|---|---|
| 1 | Nghe | LISTEN 4 (một bài nghe) | 1,0 |
| 2 | Ngữ âm | PRON 2, STRESS 2 | 1,0 |
| 3 | Từ vựng – Ngữ pháp | VOC 3, G_COMP 2, G_PS 1, G_PC 1, (G_MOD \| G_QTY) 1, (G_PREP \| G_THERE \| G_WILL) 1, WF 1 | 2,5 |
| 4 | Giao tiếp – Biển báo | COMM 2, SIGN 2 | 1,0 |
| 5 | Đọc hiểu | R_CLOZE 5 (một đoạn), R_COMP 5 (một đoạn) | 2,5 |
| 6 | Tìm lỗi | ERR 2 | 0,5 |
| 7 | Viết | W_RW 3, W_CUE 2, W_ORDER 1 | 1,5 |
```json
{"minutes":60,"hypothesis":true,"sections":[
 {"key":"listen","name":"Nghe","pts":1.0,"slots":[["LISTEN",4,"passage"]]},
 {"key":"phon","name":"Ngữ âm","pts":1.0,"slots":[["PRON",2],["STRESS",2]]},
 {"key":"lexgr","name":"Từ vựng – Ngữ pháp","pts":2.5,"slots":[["VOC",3],["G_COMP",2],["G_PS",1],["G_PC",1],["G_MOD|G_QTY",1],["G_PREP|G_THERE|G_WILL",1],["WF",1]]},
 {"key":"comm","name":"Giao tiếp – Biển báo","pts":1.0,"slots":[["COMM",2],["SIGN",2]]},
 {"key":"read","name":"Đọc hiểu","pts":2.5,"slots":[["R_CLOZE",5,"passage"],["R_COMP",5,"passage"]]},
 {"key":"err","name":"Tìm lỗi","pts":0.5,"slots":[["ERR",2]]},
 {"key":"write","name":"Viết","pts":1.5,"slots":[["W_RW",3],["W_CUE",2],["W_ORDER",1]]}]}
```
- **Nghe:** một bài (`pas`) có ≥ 4 câu chưa gặp → 4 câu đầu theo thứ tự đề; không có thì bài nhiều câu chưa gặp nhất; **không bao giờ ghép hai bài**. Trình phát `audioPlayer` (listen.js), tối đa **2 lượt mỗi bài** (khoá `mock:<mock_id>:<pas>`, giữ qua tải lại trong bài làm), rời câu/phần là tắt tiếng; không lời bài nghe, không đáp án khi đang làm. `mock_submit` thêm `plays:{<pas>: n}`. Em không còn câu nghe chưa gặp → bỏ phần Nghe, điểm quy về thang 10.
- Ghép (web làm): mỗi ô lấy câu **em chưa từng gặp** (`seen_items` của `anh_today` ∪ lịch sử máy), ưu tiên câu trong kho đề thi thử rồi tới kho chung. Ô đọc hiểu: chọn **một đoạn** có đủ câu chưa gặp (thiếu thì lấy đoạn có nhiều câu nhất, rồi đoạn thứ hai). Dạng hết câu → ô đó lấy dạng khác cùng phần; phần vẫn thiếu thì đề ngắn lại, **điểm phần giữ nguyên** (mỗi câu = điểm phần / số câu của phần). Không có câu ẩn (`HIDDEN_IDS`).

## 2. Kho đề thi thử (`mock_pool`)
- 3 đề: `tvhl-bo10-de04`, `vj-hat-mon-2526`, `vj-duc-giang-2526` (theo `src` của câu; 61 câu). Hằng `MOCK_SRCS` trong web + `app_settings.mock_pool` (ghi lại cho trang chị).
- Web: ngay sau `dedup.js`, câu kho bị **rút khỏi `ITEMS`** sang `MOCK_ITEMS` (BYID giữ). Vì mọi chỗ chọn câu (nhiệm vụ, bộ đề, luyện, `KP_EXTRA`, bài dò, từ vựng) đọc `ITEMS` nên câu kho không bao giờ ra ở đó. Đoạn văn của câu kho cũng chỉ dùng trong đề thi thử.

## 3. Luồng đề thi thử (web)
- Bắt đầu: `anh_mock_start(p_token, p_mock jsonb)` với `{mock_id:'mock:<ms>', items:[id…], sections:[{key,name,pts,ids:[…]}], minutes}` → server ghi event `mock_start` (cid = mock_id) kèm giờ server; trả `{ok, started_at, deadline}` (deadline = giờ server + minutes). Gọi lại với cùng mock_id → trả bản cũ (không đặt lại giờ).
- Làm: đồng hồ đếm ngược tới `deadline`; nhảy câu, đánh dấu câu; **không báo đúng sai, không gợi ý, không tra từ, không lý thuyết, không thẻ bài học**. Bài làm giữ ở localStorage; thoát ra đồng hồ vẫn chạy; mở lại sau deadline → tự nộp. Ghi ms từng câu, từng phần, số lần rời tab (`visibilitychange`).
- Nộp: mỗi câu một event `answer` `{mode:'mock', mock_id, id, s, item_t, kp, kps, seen_before:false, ok, blank, ms, ans}` (câu bỏ trống: ok=false, blank=true); rồi event `mock_submit` (cid `ev:<mock_id>`) `{mock_id, n, answered, score, sections:[{key,name,pts,got,n,correct,blank,ms}], used_ms, tab_leaves, careless:[id…], blanks:[id…], slow:[key…], fast:[key…]}`; rồi `anh_claim_stars(p_token,'mock','<mock_id>','ev:<mock_id>')`.
- Sau nộp: điểm /10, điểm từng phần, thời gian từng phần; **Lỗi ẩu** = câu sai có `kp` mà mục đó đang `solid` trong `kp_state`; **Lỗi thời gian** = câu bỏ trống, phần quá vội (< 15 giây/câu trung bình) hoặc quá chậm (> 2 lần thời gian chia đều theo số câu); xem lại từng câu có đáp án + giải thích. Câu sai có gắn mục tự vào hàng luyện (server: luật mở lại đã tính `mode:'mock'` là câu đề).

## 4. Sao đề thi thử (server, `anh__claim` nhánh `mock`)
- `reward_rules`: `mock` = 5, key `mock:<ms>`, cap riêng (không tính vào trần 6 của bộ đề).
- Bằng chứng: event `mock_submit` cid `ev:<mock_id>` + event `mock_start` cid `<mock_id>`. Điều kiện: `answered ≥ 0.8 × n` **và** giờ server lúc nộp − giờ server lúc bắt đầu ≥ `0.5 × minutes` (settings `mock_min_answered` 0.8, `mock_min_time` 0.5). Không thưởng theo điểm.
- Tối đa `mock_daily` (= 2) đề có sao mỗi ngày (đếm cả dòng chờ); đề thứ 3 → 0 sao, hint `cap`. Thiếu điều kiện → `no_evidence` hint `few` (thiếu câu) / `rush` (thiếu thời gian).
- Chưa có rương hôm nay → dòng chờ (`pending = true`), cộng khi mở rương như bộ đề.

## 5. RPC đọc
- `anh_mocks(p_token)` → `{daily, minutes, today_count, mocks:[{mock_id, day, started_at, submitted_at, score, sections, n, answered, used_ms, stars, pending}] (mới nhất trước, ≤ 20), structure}`.
- Điểm dự đoán (web) = trung bình điểm 2 đề gần nhất (1 đề → đề đó; 0 đề → "Làm đề thi thử đầu tiên để biết điểm"), kèm điểm từng phần và "dựa trên N đề, đề gần nhất ngày …". **Bỏ** cách tính cũ (bài dò + tỉ lệ bộ đề).
- Thẻ **"Phần em mất nhiều điểm nhất"** (thay "Để lên 9 điểm"): phần mất nhiều điểm nhất (trung bình 2 đề gần nhất); nút: phần có mục kiến thức (câu sai có `kp`) → "Luyện thêm chỗ hổng" với các mục đó; không có → mở bộ đề dạng em sai nhiều nhất trong phần.
- Trang chị: view `v_anh_mocks_chi(student_code, mock_id, day, score, sections, n, answered, used_ms, tab_leaves, stars, pending)`; mục "Đề thi thử" ở Theo dõi lớp.

## Ghi chú triển khai §1–5 (agent M2, 14/12 — migration 187)
- Đề thứ 3 trong ngày: không ném lỗi; ghi dòng `delta 0, requested 5`, trả `why:'cap'`. Thiếu câu / vội: lỗi `no_evidence` hint `few` / `rush`.
- `answered` server tự đếm từ event `answer` (mode mock, không `blank`); `n` = số câu đề server ghi lúc bắt đầu; số phút theo `exam_structure` của server (web gửi `minutes` chỉ để ghi lại).
- Dòng sao đề thi thử không có `cap_day` (ngày = ngày VN của `created_at`); `anh__chest` tạo lại để cộng cả sao chờ đề thi thử.
- Payload `answer` thêm `first`/`correct` (= ok, `anh__kp_state` đọc `first`); `mock_submit` thêm `wrong:[id…]`, `auto`. `anh_mock_start` trả thêm `items`, `sections`, `again`, `server_time`.
- Câu khác cùng đoạn văn với câu kho (VOCR) cũng rút khỏi `ITEMS`. Phần kho cạn hẳn (0 câu): bỏ phần, điểm quy về thang 10.

## 6. Nhập câu mới (migration 188)
- Bảng `extra_items(id text pk, item jsonb, passage_id text, passage text, src text, added_at, added_by, active bool default true)`. RLS: chỉ teacher SELECT.
- `anh_import_items(p_items jsonb)` (teacher): mảng câu **dạng web** (đã chuyển); upsert theo id; trả `{inserted, updated}`. `anh_set_item_active(p_id, p_active)`.
- `anh_items(p_token)` (em): mọi câu `active`. Web em lúc vào (sau đăng nhập, trước khi dựng trang chủ) nạp vào `ITEMS`/`BYID`/`PASSAGES`/`ITEM_KPS` (nếu có `kps`), bỏ qua id đã có trong bản dựng.
- Trang chị › nút **"Nhập câu mới"**: chọn file `items_*.json` (định dạng `seed/items_w51.json`: id, skill, loai, type, unit, nguon, de, lua_chon, dap_an, doan_van, giai_thich; thêm tuỳ chọn `kps`, `alternatives`, `tiles`, `sent`, `fix`, `pre`), chuyển sang dạng web, **kiểm bằng engine** (đáp án chấm đúng, mcq ≤ 4 lựa chọn không trùng, err đủ A–D, ord ghép được từ thẻ, id chưa có trong bản dựng), hiện bảng xem trước (lỗi đỏ, không nhập dòng lỗi) → "Nhập N câu".
