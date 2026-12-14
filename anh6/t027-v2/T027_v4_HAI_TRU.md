# T-027 · Bản 4: web theo 2 trụ (yêu cầu cho đội kỹ thuật)

14/12/2026, 18:30 · chị Nam đã chốt. Viết dựa trên `PRODUCT_SPEC.md` của đội (bản đang chạy, migration 100 → 185).
**File này thay:** phần sao của `T027_v3_SAO_VA_MUC_TIEU.md`, và cấu trúc trang chủ, nhiệm vụ, luyện tự do, bộ đề trong `PRODUCT_SPEC.md`.
**Giữ nguyên:** bài dò, engine chấm, bài giấy và mức thạo 0–4, trang chị (trừ chỗ ghi ở đây), thẻ bài giảng (`T027_v3b`), tỉ giá 1 sao = 2.000đ.

Hạn: **M1 Thứ 4 16/12, 22:00** · **M2 Thứ 7 19/12, 22:00**. Từng mục ghi M1 hoặc M2.

---

## 0. Mô hình

Web có 2 trụ và một phần phụ. Tỉ lệ dưới đây là phần sao mỗi nhóm nên chiếm trong một tuần em học đều:

| Nhóm | Tỉ trọng sao | Vai trò |
| --- | --- | --- |
| **Nhiệm vụ hôm nay** | ~70% | Luyện đúng chỗ hổng cho tới khi chắc thật. Mọi nguồn dữ liệu đều đổ về đây |
| **Đề thi thử có giờ** | ~20–30% | Đo trong điều kiện thi thật; nguồn dữ liệu liên tục để phát hiện "tưởng chắc mà không chắc" |
| **Bộ đề theo dạng** | ~10% | Làm thêm; câu sai vẫn đổ dữ liệu về nhiệm vụ |

Vòng nối: **sai trong đề thi thử hoặc bộ đề → mục kiến thức của câu đó vào hàng luyện của nhiệm vụ**. Muốn vậy, mỗi câu đề phải ghi nó kiểm tra mục nào (mục 4).

## 1. Nhiệm vụ hôm nay (M1)

### 1.1. Có nhiệm vụ mỗi ngày, không cần chờ chị duyệt
- Hiện tại không có bài giao được duyệt thì không có nhiệm vụ. **Bỏ điều kiện này.** Mỗi ngày (cả T7, CN) mỗi em tự có nhiệm vụ, sinh từ **hàng luyện** (1.3).
- Việc chị duyệt (`plan_items`, `assignments`) vẫn giữ. Mục chị giao được **ưu tiên cao nhất** trong hàng luyện và được dùng các thông số chị đặt (số phút, số câu).
- T7 và CN là nhiệm vụ nhẹ: chỉ phần ① và ③, khoảng 7 phút.

### 1.2. Bốn phần, làm theo thứ tự, mỗi phần xong là có sao ngay

| Phần | Nội dung | Khoảng | Sao |
| --- | --- | --- | --- |
| ① Kiểm và ôn | Mỗi mục đang luyện 1 câu kiểm (`web_check`, câu chưa gặp, không gợi ý, không lý thuyết, không làm lại) + câu ôn đến hạn (tối đa 5) | 3 phút | 1 |
| ② Luyện chỗ hổng | Theo hàng luyện (1.3) và luật đếm (1.4). Câu chưa gặp, không lặp, câu khó trước. Sai câu kiểm → thẻ bài giảng (`T027_v3b`) trước khi luyện mục đó | 7 phút hoặc 8 câu | 1 |
| ③ Từ vựng | 5 câu: tối đa 2 câu ôn từ đã lưu (hỏi nghĩa hoặc dạng khác trong họ từ) + 2 câu họ từ tự gõ + 1 câu từ mới trong bài đọc. Lấy từ phần "Từ vựng mỗi ngày" hiện có | 3–4 phút | 1 |
| ④ Bài viết | Nhắc lượt viết giấy tuần này (2 lượt/tuần, nộp T4 và T6), chỉ hiện ở ngày có lượt | — | (sao khi chị bấm nhận bài, xem bảng sao) |

- **Xong cả ①②③ trong ngày → "Rương hôm nay" +2 sao**, có hiệu ứng mở rương.
- Em làm từng phần ở các lúc khác nhau trong ngày cũng được; mỗi phần lưu riêng.
- Trang chủ: thẻ nhiệm vụ là **thanh 3 ô** ①②③ sáng dần, dòng "Xong cả 3 ô: mở rương +2 ⭐", và chuỗi ngày.

### 1.3. Hàng luyện của mỗi em (mục nào vào phần ②)
Mỗi mục kiến thức có trạng thái **hổng / đang luyện / chắc trên web**. Mục vào hàng luyện khi gặp một trong các trường hợp:
1. Sai ở bài dò (HONG, CHUA, AU).
2. **Sai ≥ 2 câu chưa gặp của mục đó trong 7 ngày, ở đề thi thử hoặc bộ đề** (cần câu đề gắn mục, mục 4). Áp dụng cả với mục đúng ngay từ bài dò. Đây là luật **mở lại mục**.
3. Sai câu kiểm hoặc câu ôn.
4. Sai trên giấy khi không có lý thuyết (bài giấy chị xác nhận).
5. Chị giao trong kế hoạch tuần.

Thứ tự ưu tiên: chị giao → mới mở lại từ đề thi thử → còn lại xếp theo `trọng số phần đề × số lần sai gần đây`. Mỗi ngày phần ② lấy tối đa 3 mục, xen kẽ.

**Mục em đã chắc (đúng ở bài dò, hoặc đã "chắc trên web") không hiện trong phần ②**, trừ khi bị mở lại theo trường hợp 2, 3 hoặc 4.

### 1.4. Luật đếm "hoài nghi" (thay "độ chắc ≥ 90%")
- Một mục lên **"chắc trên web"** khi có **3 câu chưa gặp đúng ngay liên tiếp**, tự gõ (mục ngữ âm: trắc nghiệm), không vội, **rải ở ít nhất 2 ngày khác nhau**.
- **Sai 1 câu** (luyện, câu kiểm, câu ôn, hoặc câu của mục đó trong đề): chuỗi về 0, lại cần 3 câu.
- **Sai lần 2 trong 7 ngày:** cần **4** câu, và gắn cờ "cần chị giảng" trên trang chị.
- Câu đã gặp không bao giờ được đếm.
- Trên màn hình em thấy: "Còn 2 câu đúng nữa (ở ngày khác) là chắc phần này". **Bỏ con số phần trăm.**
- "Chắc trên web" vẫn chỉ là mức 1 (nghi thạo) trong thang 0–4. Không thay đổi phần mức thạo giấy.
- Mục lên "chắc trên web" thì vào lịch ôn: sau 2 ngày, rồi 5 ngày. Câu ôn nằm trong phần ①.

### 1.5. Hết câu
- Mục hết câu chưa gặp: web gửi `mission_pool_empty {kp}`; server không đòi câu kiểm của mục đó nữa và hạ yêu cầu phần ② theo số câu còn lại. Phần ② được mượn câu tự gõ của dạng đề liên quan (`KP_EXTRA`), **trừ câu trong kho đề thi thử**. Hết hẳn thì phần ② tính là xong.
- **Không bao giờ** mở thêm câu khi kho đã rỗng (lỗi 2 trong spec).
- Trang chị có nút **"Nhập câu mới"** (file `items_*.json`, cùng định dạng `items_w51.json`). Mỗi thứ Sáu Claude gửi câu mới theo số câu còn lại. (M2)

### 1.6. Sao chờ: kéo em làm nhiệm vụ trước mà không chặn
- Đề thi thử và bộ đề **luôn làm được**. Nếu hôm đó em **chưa xong cả 3 ô**, sao của đề thi thử và bộ đề được ghi là **"sao chờ"**: hiện màu xám, kèm chữ "Xong nhiệm vụ hôm nay để nhận".
- Em xong 3 ô trong cùng ngày (giờ VN) thì mọi sao chờ của ngày đó được cộng. Qua 24:00 mà chưa xong thì sao chờ mất.
- Thay cho cách hiện tại: chưa xong thì bộ đề 0 sao.
- Server là nguồn đúng duy nhất cho trạng thái "xong" (lỗi 4 trong spec).

## 2. Đề thi thử có giờ (M2)

### 2.1. Đề lấy từ đâu
- **Kho đề thi thử** (`mock_pool`). Câu trong kho **không bao giờ** xuất hiện ở nhiệm vụ, bộ đề hay luyện.
- **Ngay hôm nay:** khoá 3 đề tvhl-bo10-de04, vj-hat-mon-2526, vj-duc-giang-2526 vào kho.
- **Thứ tự chọn đề cho mỗi em:**
  1. Đề cũ của trường mà em đã gặp ≤ 10% số câu.
  2. Nếu không còn đề như vậy: **tự ghép một đề** theo cấu trúc đề HK1 (`app_settings.exam_structure`), từ câu em chưa gặp, không dùng câu trong kho đề thi thử đang dành cho em khác.

  A6-02, A6-03, A6-04 gần như chưa gặp câu nào trong 23 đề cũ; A6-01 chỉ còn 3 đề sạch, sẽ sớm cần đề ghép.
- Claude gửi `exam_structure` (số câu, điểm từng phần, số phút) trước 17/12. Chưa có thì dùng cấu trúc đề lgh và ghi là giả thuyết.

### 2.2. Khi làm
- Đồng hồ đếm ngược theo thời gian thi thật.
- Các phần theo thứ tự đề. Em được nhảy qua lại và đánh dấu câu như làm trên giấy.
- **Không báo đúng sai, không gợi ý, không từ điển, không lý thuyết** cho tới khi nộp.
- Hết giờ thì tự nộp. Thoát ra thì bài được giữ và đồng hồ vẫn chạy.
- Ghi thời gian từng câu, từng phần, và số lần rời tab.

### 2.3. Sau khi nộp
- Điểm /10 theo trọng số đề, điểm từng phần, thời gian từng phần.
- **Lỗi ẩu:** câu sai trong đề nhưng em đã chắc mục đó trên web.
- **Lỗi thời gian:** câu bỏ trống, phần làm quá vội hoặc quá chậm.
- Em xem lại từng câu, có đáp án và giải thích.
- **Mỗi câu sai có gắn mục kiến thức được đổ vào hàng luyện** (1.3, trường hợp 2).

### 2.4. Sao và giới hạn
- **5 sao mỗi đề, tối đa 2 đề mỗi ngày.**
- Điều kiện có sao: trả lời ≥ 80% số câu **và** dùng ≥ 50% thời gian thi.
- **Không thưởng theo điểm.**
- Áp luật sao chờ (1.6).

### 2.5. Điểm dự đoán (thay cách tính hiện tại)
- **Điểm dự đoán = trung bình 2 đề thi thử gần nhất.** Có 1 đề thì lấy đề đó. Chưa có đề nào thì hiện "Làm đề thi thử đầu tiên để biết điểm".
- Hiện kèm điểm từng phần và "dựa trên N đề, đề gần nhất ngày …".
- **Bỏ** cách tính từ bài dò và tỉ lệ đúng của bộ đề.
- Thẻ "Để lên 9 điểm" đổi thành **"Phần em mất nhiều điểm nhất"**, lấy từ 2 đề gần nhất, kèm nút đi thẳng tới phần ② với các mục của phần đó.

## 3. Bộ đề theo dạng (M1)
- **Bộ gợi ý hôm nay: 2 sao · bộ tự chọn: 1 sao.** Bỏ thưởng đúng ≥ 80%.
- Trần **6 sao/ngày** cho bộ đề. Ôn không còn sao riêng, vì đã nằm trong sao phần ①.
- Giữ điều kiện ≥ 70% câu chưa gặp và không vội.
- Áp luật sao chờ (1.6).
- Câu sai có gắn mục thì đổ vào hàng luyện (1.3, trường hợp 2).
- Bỏ "thạo" cho dạng đề. "Để máy chọn dạng" chọn theo `trọng số × tỉ lệ sai ở câu mới gần đây`.

## 4. Gắn mục kiến thức cho câu đề (Claude làm, đội nhập)
- Hiện **0% câu bộ đề ngữ pháp có gắn mục** (chỉ VOCR và WFX có). Thiếu phần này thì vòng nối không chạy.
- Claude gửi `item_kp_tags.json` trước **Thứ 4 16/12, 18:00**, dạng `{item_id: [kp, …]}`, cho các dạng G_*, ERR, W_RW, W_CUE, W_ORDER, WF, và câu trong 3 đề thi thử. Đọc hiểu, phát âm, giao tiếp không gắn.
- Đội: thêm cột `kps` vào câu, và ghi `kp` vào payload `answer` khi câu có gắn mục.

## 5. Bỏ khỏi trang em (M1)
- "Kiểm tra bài cũ": trùng với câu kiểm.
- "Từ vựng mỗi ngày" đứng riêng: đã chuyển thành phần ③. Có thể giữ nút "Luyện thêm từ vựng", không có sao.
- "Lộ trình của em".
- Con số % độ chắc, chữ "thạo" trên web: đổi thành "chắc trên web" hoặc "nghi thạo".
- "Luyện kiến thức tự do" như một chỗ riêng: gộp thành nút **"Luyện thêm chỗ hổng"** sau khi xong nhiệm vụ. Cùng thuật toán phần ②, không có sao.

## 6. Bảng sao cuối cùng

| Loại | Sao | Khi nào | Giới hạn |
| --- | --- | --- | --- |
| Bài dò | 5 | Làm xong | 1 lần |
| Bộ nâng cao CLC | 5 | Làm xong (em CLC) | 1 lần |
| Phần ① Kiểm và ôn | 1 | Xong phần | 1/ngày |
| Phần ② Luyện chỗ hổng | 1 | Xong phần | 1/ngày |
| Phần ③ Từ vựng | 1 | Xong phần | 1/ngày |
| Rương hôm nay | 2 | Xong cả ①②③ | 1/ngày |
| **Chuỗi 3 ngày** | **5** | Có rương ở 3 ngày khác nhau trong tuần (T2–CN) | 1/tuần |
| **Chuỗi 5 ngày** | **+5** (tổng 10) | Có rương ở 5 ngày khác nhau trong tuần | 1/tuần |
| Bài viết giấy | 3 | Chị bấm "Đã nhận bài viết" | 1/lượt, 2 lượt/tuần |
| Đề thi thử | 5 | Mục 2.4 | 2/ngày; sao chờ |
| Bộ đề gợi ý / tự chọn | 2 / 1 | Mục 3 | Trần 6/ngày; sao chờ |
| Phiếu cuối buổi | 4 | Đúng ≥ 2/3 | 1/buổi |
| Mục lên mức 2 / mức 3 | 3 / 5 | Lần đầu | 1/mục; cộng mỗi đêm 02:00 và khi chị xác nhận bài giấy |
| Thi thử giấy | 5 | Chị bấm | 1/buổi |
| Quên khi ôn, thạo trên web | 0 | | Không trừ sao |

**Ước lượng một tuần em làm đều 5 ngày + 3 đề thi thử + 2 bộ/ngày:**

| Nhóm | Tính | Sao |
| --- | --- | --- |
| Nhiệm vụ | 5 sao × 5 ngày + chuỗi 10 + bài viết 6 + mức 2–3 khoảng 6 | ~47 |
| Đề thi thử | 3 × 5 | 15 |
| Bộ đề | 2 bộ × 1,5 sao × 5 ngày | ~15 |
| **Tổng** | | **~77 sao ≈ 154.000đ** |

Tỉ trọng nhiệm vụ khoảng 60%. Em nào làm nhiều đề thi thử hơn thì tỉ trọng đề tăng; vẫn chấp nhận được vì đó là dữ liệu chị cần. Chị chỉnh số trong trang chị (bảng luật).

## 7. Lỗi trong spec phải sửa cùng M1
- **Lỗi 1, 2:** hết câu → mục 1.5.
- **Lỗi 4:** server là nguồn đúng cho "xong" → mục 1.6.
- **Lỗi 5:** server xét "đến hạn ôn" theo giờ server.
- **Lỗi 6:** chữ ở màn xong từ vựng.
- **Lỗi 13:** câu kiểm không tính vào tỉ lệ vội.
- **Trang chị:** nút Trao/Huỷ quà, Cộng/trừ sao tay. A6-01 đang chờ quà 32 sao từ 10/12.

## 8. Điều kiện xong (test chính)
1. Không có bài giao được duyệt → mỗi em vẫn có nhiệm vụ, sinh từ hàng luyện.
2. Xong ①, ②, ③ → +1 mỗi phần, +2 rương; làm lại cùng ngày không cộng thêm.
3. Đủ 3 ngày có rương trong tuần → +5. Đủ 5 ngày → thêm +5. Sang tuần mới đếm lại.
4. **Luật đếm:**
   - đúng 3 câu mới liên tiếp trong cùng một ngày → chưa "chắc" (cần 2 ngày);
   - sai 1 câu → về 0;
   - sai lần 2 trong 7 ngày → cần 4 câu, có cờ trên trang chị.
5. **Mở lại mục:** mục đúng từ bài dò, nhưng em sai 2 câu chưa gặp của mục đó trong bộ đề → hôm sau mục vào phần ②.
6. **Sao chờ:**
   - làm đề thi thử trước nhiệm vụ → sao hiện xám;
   - xong nhiệm vụ cùng ngày → sao được cộng;
   - qua ngày mà chưa xong → sao chờ mất.
7. **Đề thi thử:**
   - câu trong kho không xuất hiện ở chỗ khác;
   - không hiện đúng sai trước khi nộp;
   - hết giờ thì tự nộp;
   - đủ ≥ 80% số câu và ≥ 50% thời gian → +5;
   - đề thứ 3 trong ngày → 0 sao.
8. Điểm dự đoán = trung bình 2 đề gần nhất; chưa có đề thì hiện đúng câu chữ ở 2.5.
9. Hết câu: không kẹt vòng; nhiệm vụ vẫn hoàn thành được.
