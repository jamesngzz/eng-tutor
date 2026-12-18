# Hướng dẫn cho team tech · Anh 6 · tuần 52 (Claude soạn 18/12, 21:00)

File này thay cho `GHI_CHU_CHO_TECH_w52.md`. Dữ liệu dùng: bản export 18/12 (sheet 1–8).

**Hạn:**
- Việc 1–4: xong trước **08:00 thứ Bảy 19/12**, vì các em bắt đầu làm bài về nhà từ sáng thứ Bảy.
- Việc 5: bản tối thiểu trước 08:00 thứ Bảy. Không kịp thì làm theo mục 5.6, rồi hoàn thiện trước thứ Hai 21/12.

Kèm theo file này:
- `items_w52_all.json`: 103 câu (91 câu dùng được ngay + 12 câu ART).
- `hw_2026-12-20.json`: cấu hình bài về nhà bắt buộc cho từng em.

---

## 1. Thêm mục ART rồi nhập câu

### 1.1. Thêm mục kiến thức ART
| Trường | Giá trị |
|---|---|
| Mã | `ART` |
| Tên | Mạo từ: a / an / the / không dùng |
| Lý thuyết | the + city / countryside / suburbs / city centre (luôn có the) · the với thứ đã nhắc hoặc đã xác định (the new market, the students in my class) · a / an khi nhắc lần đầu · không dùng mạo từ khi nói chung chung (I like music) |

Thêm `ART` vào `SKILLS` và danh sách mục. Nếu không, 12 câu ART sẽ bị báo "skill lạ".

### 1.2. Nhập `items_w52_all.json` bằng nút "Nhập câu mới"
| Nhóm | Mã câu | Số câu | Vào kho nào |
|---|---|---|---|
| Biến đổi câu so sánh | RWC-31 … 42 | 12 | kho mục RWC |
| Từ nối | CONJ-31 … 40 | 10 | kho mục CONJ (đề ghi rõ "viết CẢ CÂU") |
| Be hay do | BE-31 … 40 | 10 | kho mục BE |
| much / far + so sánh hơn | INT-31 … 37 | 7 | kho mục INT |
| So sánh kép | DBL-31 … 36 | 6 | kho mục DBL |
| Phrasal verbs | PHV-31 … 38 | 8 | kho mục PHV |
| Trạng từ tần suất | ADV-31 … 36 | 6 | kho mục ADV |
| Trọng âm | STRESS-w52-01 … 12 | 12 | dạng STRESS, kps `STR` → vào ô ② của mục STR |
| Phát âm | PRON-w52-01 … 10 | 10 | dạng PRON, kps `PODD` |
| Viết câu | W_CUE-w52-01 … 10, W_RW-w52-04 | 10 | dạng W_CUE / W_RW, kps SVA / THERE / ADV / INT / LESS / PCF |
| Mạo từ | ART-01 … 12 | 12 | kho mục ART (sau bước 1.1) |

**Claude đã kiểm:**
- mã không trùng kho (sheet 6_KhoCau) và không lặp trong file;
- skill và kps đều có sẵn (trừ ART);
- đáp án mcq nằm trong lựa chọn;
- câu viết lại có phần cho sẵn (pre) khớp với mọi đáp án;
- không câu nào gần trùng câu trong kho hoặc trong bộ 120 câu xác nhận.

**Sau khi nhập:** chạy `test_new_items.py` và báo lại số câu mới / cập nhật / bỏ qua.

---

## 2. Sửa chấm đang làm sai lệch "hổng"

1. **Câu "Câu có 1 lỗi, viết lại phần / từ đúng":** em gõ đúng phần sửa nhưng bị chấm sai, vì đáp án đòi đúng khúc chữ.
   - Ví dụ:
     - A6-04 ADV: gõ "usually crowded" (đáp án "is usually"); gõ "go" (đáp án "doesn't usually go").
     - A6-01 và A6-04 INT: gõ "far more peaceful" (đáp án "far").
     - A6-04 SUP: gõ "cheapest" (đáp án "the cheapest").
   - **Sửa:** câu trả lời có chứa đúng phần sửa và không còn chữ sai thì chấm đúng. Hoặc đổi lời đề thành "chỉ viết từ thay cho chữ sai".
   - **Chấm lại** các lượt trên rồi tính lại chuỗi.
2. **Câu trả lời rác hoặc quá ngắn** (ví dụ A6-01 gõ "df" ở RWC ngày 18/12):
   - Không tính vào chuỗi.
   - Hiện nhắc "Em viết đủ câu nhé".
   - Ghi cờ `RUSH` cho chị.

---

## 3. Bộ 120 câu xác nhận (KC-20261217-*, `knowledge_check_items.js`)

- **Bộ này đã chạy một phần.** Ngày 17/12 các em đã làm 30 câu: PHV và BE với A6-01, CONJ với A6-03.
- **Giữ làm kho câu KIỂM (ô ①).** Không nhập vào kho luyện, không gộp với `items_w52`. Câu đã luyện thì không còn dùng để xác nhận được.
- **Sửa trước khi chạy tiếp:**
  1. **BE-04** "Where ____ the school bus stop in the morning?": "is" cũng đúng ngữ pháp. Nhận "is", hoặc đổi thành "Where ____ the school bus usually stop?". Chấm lại lượt "is" của A6-01 thành đúng. Như vậy BE của A6-01 thành 9/10, đạt.
  2. **Câu "Điền một từ" ở chỗ trợ động từ** (BE-06, BE-08, DO-1, DO-3, DO-8): can, did, must, will đều điền được. Thêm "(is / are / do / does)" vào đề.
  3. **CONJ-05, 06, 09, 10:** đổi lời đề thành "Viết lại CẢ CÂU, nối bằng …". Mở lại 4 câu này cho A6-03. Không tính 4 lượt sai ngày 17/12, vì em hiểu nhầm yêu cầu.
- **Kết quả xác nhận ghi nhận được:**
  - A6-01 PHV 10/10: **đạt**.
  - A6-01 BE 9/10 (sau khi chấm lại): **đạt**.
  - A6-03 CONJ: 6/6 câu chọn từ nối; còn chờ 4 câu viết cả câu.

---

## 4. Giao mục tuần 21–27/12

| Em | Giao | Chuyển sang ôn tự động |
|---|---|---|
| A6-01 | RWC, COMP2, STR, LESS, ART | PHV, INT, DBL, BE |
| A6-02 | BE, DO, DIR2 | PREP1 |
| A6-03 | CONJ, BE, PHV, ADJ (làm cho xong ngày thứ hai) | ADV |
| A6-04 | LESS, INT, SUP, ART | BE, PODD |

**Không bật** đề bài viết giấy 3 câu ở phụ lục báo cáo 18/12. Đã thay bằng phiếu giấy 12 câu.

---

## 5. Tính năng mới: Bài về nhà bắt buộc

### 5.1. Vì sao cần
- Hiện các em coi bài trên web là thích thì làm.
- A6-02 và A6-04 nhiều ngày chỉ làm ô ① rồi dừng.
- A6-01 làm đề thi thử khoảng 10 phút một đề.

Chị cần một phần **bắt buộc, có hạn, có đo thời gian thật**, tách khỏi phần tự chọn.

### 5.2. Dữ liệu
- Bảng `homework(id, student, title, open_at, due_at, blocks jsonb, bonus_stars, created_by)`. Chị tạo, hoặc nạp từ file JSON.
- Hàm:
  - `anh_hw_set(p_json)` (chị): upsert theo `hw_id` + `student`.
  - `anh_hw_status(p_token)` (em) và `anh_hw_report()` (chị): tính tiến độ từ bảng events, **không lưu tiến độ riêng**.
- **Mỗi block** có các trường `day, kind, label, est_min` và các tham số sau:

| kind | Tham số | Tính là xong khi |
|---|---|---|
| `mission` | không có | đủ 3 ô nhiệm vụ của ngày `day` |
| `items` | `ids[]` | đã trả lời đủ mọi mã trong `ids`, lần đầu; không cần đúng |
| `kp` | `kp`, `n` | đã trả lời `n` câu chưa gặp của mục, lấy từ kho mục + KP_EXTRA |
| `dang` | `dang`, `n` | đã trả lời `n` câu chưa gặp của dạng, **không lấy từ kho đề thi thử** |
| `mock` | `n`, `min_minutes`, `min_answered`, `fallback[]` | nộp `n` đề, mỗi đề ≥ `min_minutes` phút và trả lời ≥ `min_answered` số câu. Nếu kho đề thi thử của em còn dưới 35 câu mới thì dùng `fallback` |
| `verify` | `kp` | làm xong bộ 10 câu xác nhận của mục (chỉ mở khi mục đã chắc trên web) |

### 5.3. Luật chống làm vội
Một câu **không được tính** vào tiến độ nếu:
- trả lời dưới 4 giây với câu tự gõ, hoặc dưới 2 giây với trắc nghiệm;
- hoặc câu tự gõ mà độ dài dưới 40% độ dài đáp án.

Câu đó hiện lại ở cuối block. Ghi cờ `RUSH`.

### 5.4. Màn hình của em
- **Thẻ trên cùng trang chủ, không ẩn được:**
  - Tiêu đề: "Bài về nhà bắt buộc · hạn [ngày giờ]".
  - Đồng hồ đếm ngược.
  - Thanh tiến độ tổng (theo phút ước tính).
- **Danh sách block chia theo ngày:** mỗi block có tên, số phút ước tính, tiến độ (ví dụ 6/10), và nút "Làm".
- **Phần tự chọn** (bộ đề tự chọn, đề thi thử thêm) vẫn mở. Nhưng sao của phần này là **sao chờ**, chỉ nhận khi xong bài về nhà. Dùng lại cơ chế sao chờ đang có.
- **Xong hết trước hạn:** +`bonus_stars` sao, hiện màn hình chúc mừng. Trễ hạn: không có thưởng, thẻ chuyển đỏ "Trễ hạn", và vẫn phải làm.

### 5.5. Màn hình của chị
- **Bảng từng em:**
  - % xong, số phút làm thật, tỉ lệ đúng ngay;
  - block chưa xong;
  - số cờ RUSH;
  - lần vào web gần nhất.
- **Nút "Copy tin nhắc":** sinh tin Zalo cho em hoặc phụ huynh, ví dụ "Em còn 2 phần: Viết câu (4/10), Đọc hiểu (0/5). Hạn 12:00 Chủ nhật."
- **Nút "Nạp bài về nhà":** dán hoặc chọn file JSON theo mẫu `hw_2026-12-20.json`.

### 5.6. Nếu không kịp trước 08:00 thứ Bảy
- Nạp các câu ở mục 1 là đủ để các em làm qua nhiệm vụ và bộ đề.
- Gửi chị **báo cáo tiến độ chạy tay** lúc 21:00 thứ Bảy và 10:00 Chủ nhật: mỗi em, mỗi block trong `hw_2026-12-20.json`, đã làm bao nhiêu câu. Tính từ events.
- Chị nhắn Zalo cho các em theo danh sách block.

---

## 6. Bài về nhà 19–20/12 (đã có trong `hw_2026-12-20.json`)

Khoảng 40 phút mỗi ngày, tổng khoảng 80 phút mỗi em. Hạn: **12:00 Chủ nhật 20/12** (chị chỉnh theo giờ học).

Phút ước tính:
- câu tự gõ của mục: khoảng 30 giây;
- trắc nghiệm: khoảng 20 giây;
- viết cả câu: 70–80 giây;
- đề thi thử: ít nhất 30 phút.

| Em | Thứ Bảy 19/12 | Chủ nhật 20/12 (trước giờ học) |
|---|---|---|
| A6-01 | Nhiệm vụ · 1 đề thi thử ≥ 30 phút, dò phần Viết (≈45') | Nhiệm vụ · Viết lại câu 15 câu · Trọng âm và phát âm 22 câu · RWC-31…42 (≈44') |
| A6-02 | Nhiệm vụ · BE-31…40 · DO 10 câu · Viết câu từ gợi ý 10 câu · Đọc hiểu 5 câu (≈39') | Nhiệm vụ · 10 câu Viết w52 · Chỉ đường 10 câu · Trọng âm và phát âm 22 câu · Hiện tại đơn 10 câu (≈39') |
| A6-03 | Nhiệm vụ · CONJ-31…40 · PHV-31…38 · Viết câu từ gợi ý 10 câu · Họ từ 10 câu (≈39') | Nhiệm vụ · 1 đề thi thử ≥ 30 phút (≈42') |
| A6-04 | Nhiệm vụ · INT-31…37 · LESS 7 câu · SUP 9 câu · 10 câu Viết w52 · Trọng âm và phát âm 22 câu (≈42') | Nhiệm vụ · 1 đề thi thử ≥ 30 phút (≈42') |

**Kho còn đủ câu chưa gặp cho mọi block,** theo sheet 7_DemKho cộng 103 câu mới. Chỗ dễ thiếu: đề thi thử của A6-01, vì em đã làm 9 đề. Block này có `fallback` là W_CUE 10 câu + R_CLOZE 10 câu (A6-01 đã hết câu đọc hiểu R_COMP).

---

## 7. Tech tự sinh câu mới: làm thế nào

### 7.1. Khi nào sinh
Mỗi tối Chủ nhật, chạy đếm: với mỗi em × mỗi mục đang giao (và mỗi dạng có trong bài về nhà), nếu **số câu em chưa gặp < 15** thì sinh thêm cho đủ 20.

Hiện tại cần sinh:
- **A6-01:** PHV, DBL, INT, RWC, SOME, STR, WF4 (0 câu chưa gặp); COMP2 (1). Dạng: PRON, STRESS, VOC, COMM, R_COMP, SIGN, WF, G_PREP, G_THERE (0).
- **A6-03:** ADV (0), WILL (0).
- **A6-04:** dạng COMM, G_PC (0), G_PS (1).
- **Cả 4 em:** dạng G_THERE (0).

### 7.2. Luật soạn câu (bắt buộc)
1. **Một đáp án duy nhất.**
   - Không dùng "Điền một từ" ở chỗ mà can / did / must / will cũng điền được. Ghi lựa chọn trong ngoặc: "(is / are / do / does)".
   - Câu viết lại phải liệt kê mọi đáp án tương đương trong `dap_an` (cách nhau bằng " | "): dạng rút gọn, the old one / the old market, than this / than this one…
2. **Đề nói rõ phải gõ gì:** "Viết lại CẢ CÂU", "chỉ viết từ thay cho chữ sai", "điền 2 từ".
3. **Từ vựng trong Unit 1–6 Global Success lớp 6.** Bối cảnh: nhà, trường, khu phố, Tết, thành phố / nông thôn, du lịch Việt Nam.
4. **Không chép câu từ đề nằm trong kho đề thi thử.** Kiểm gần trùng (độ giống ≥ 0,85) với toàn bộ kho và bộ KC. Trùng thì soạn lại.
5. **Câu ngữ âm:** chỉ dùng từ có phiên âm chuẩn. Ghi phiên âm trong `giai_thich` (ví dụ "ca-THE-dral nhấn âm 2"). Chọn đúng nhóm hay sai:
   - nguyên âm o: /ʌ/ /ɒ/ /əʊ/;
   - c, s, sh đọc /ʃ/;
   - đuôi -s / -es;
   - trọng âm 3 âm tiết.
6. **Mỗi mục:** khoảng 60% câu tự gõ ngắn, 40% viết cả câu.
7. **Mã câu:** `<MỤC>-<số tiếp theo>` cho câu mục, `<DẠNG>-w<tuần>-<số>` cho câu dạng đề. `nguon` = `w<tuần>`.

### 7.3. Mẫu yêu cầu dùng với model sinh câu
> Soạn N câu tiếng Anh lớp 6 (Global Success Unit 1–6) cho mục <MÃ> – <tên mục>, theo đúng định dạng JSON của `items_MAU.json`. Mỗi câu chỉ có một đáp án đúng. Liệt kê mọi đáp án tương đương trong `dap_an`, cách nhau bằng " | ". Đề phải nói rõ em gõ gì. Không dùng câu nào trong danh sách sau: <dán đề các câu đang có của mục>. Viết `giai_thich` bằng tiếng Việt, một dòng. 60% câu điền ngắn, 40% viết cả câu.

### 7.4. Kiểm trước khi nhập
1. Chạy `test_new_items.py` (mọi đáp án chấm đúng, lựa chọn sai chấm sai).
2. Chạy kiểm gần trùng.
3. **Gửi file cho chị hoặc Claude duyệt.** Không nhập thẳng câu chưa có người đọc. Đặc biệt câu ngữ âm và câu có nhiều đáp án.
