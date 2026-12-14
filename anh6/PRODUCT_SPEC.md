# Web ôn HK1 Tiếng Anh 6: đặc tả sản phẩm đang chạy

Cập nhật 14/12/2026 · viết theo **code đang deploy** (nhánh `main`, database đã chạy migration 100 → 185), không theo các bản plan.
Chỗ nào code khác plan/spec của chị thì ghi rõ. Số sao, trần, tỉ giá… là giá trị hiện tại trong database; chị sửa được ở trang chị › "⭐ Sao & mục tiêu".

---

## 0. Một trang tóm tắt

- **Ai dùng:** 4 em (A6-01 … A6-04; A6-01, A6-02, A6-03 là CLC) + tài khoản thử A6-99. Chị dùng trang riêng `chi.html` (chỉ vào bằng URL).
- **Em vào web làm gì, theo thứ tự chị muốn:**
  1. **Bài dò** (một lần, ~20 phút): web biết em vững/ẩu/hổng mục nào.
  2. **Nhiệm vụ hôm nay** (mỗi ngày, ~10 phút, chỉ có khi chị đã duyệt bài giao): câu kiểm không gợi ý → luyện đúng mục yếu bằng câu chưa gặp → viết 3 câu ra giấy, chụp gửi Zalo.
  3. **Bộ đề** (20 dạng đề thi, mỗi bộ 10 câu): có sao sau khi xong nhiệm vụ; 2 dạng "gợi ý hôm nay" được nhiều sao hơn.
  4. Phần thêm, không sao: luyện kiến thức tự do, kiểm tra bài cũ, Từ vựng mỗi ngày (có sao như bộ đề), từ điển + Sổ từ mới.
- **Sao trả cho việc nhớ được thật**, không theo số câu: nhiệm vụ, bộ đề câu mới, ôn đúng hạn, và nhất là **kết quả trên giấy** (chị xác nhận). 1 sao = 2.000đ, đổi quà.
- **Mức thạo thật (0–4) đo bằng giấy:** web chỉ cho "nghi thạo" (mức 1); lên mức 2 trở lên phải làm đúng trên giấy không có lý thuyết. Một lần sai không hỗ trợ (giấy hoặc câu kiểm web) xoá thành tích trước đó.
- **Vòng tuần:** T2–T6 em làm nhiệm vụ → T6 chị copy dữ liệu tuần cho Claude → Claude trả file kế hoạch → chị nhập, duyệt → CN buổi lớp, chụp bài → Claude trả file bài giấy → chị nhập, xem dòng đánh dấu, xác nhận → sao giấy + mức thạo cập nhật.
- **Mục tiêu:** tuần (4 ngày nhiệm vụ, 4 bài viết, 2 mục lên mức 2) và lớp "đi ăn lẩu" (mỗi em ≥ 6 mục mức ≥ 2 và cả lớp ≥ 8 mục mức 3, hạn CN 27/12).

---

## 1. Kho câu hỏi

Tổng **2.161 câu**, đang hiện **2.006** (155 câu ẩn vì trùng, xem `dedup.js`), **72 đoạn văn**, 90 họ từ.
Nguồn: bản gốc 878 · handout Unit 4 (ho) 294 · đề trường Hà Nội (lgh 262, vj 228, tvhl 204) · tuần 51 (w51, Claude soạn theo bài giấy) 140.
Theo unit (câu đang hiện): U1 71 · U2 57 · U3 58 · **U4 452** · U5 126 · U6 90 · không rõ unit 1.152 (phần lớn phát âm, trọng âm, từ vựng chung).

### 1.1. Mục kiến thức (dùng cho bài dò, luyện kiến thức, nhiệm vụ)
Mỗi mục có **6–18 câu riêng** (đếm dưới đây). Luyện tự do còn mượn thêm câu dạng đề liên quan (`KP_EXTRA`, ví dụ So sánh hơn có thêm 44 câu); **nhiệm vụ chỉ dùng câu riêng của mục**.

| Mục | Tên | Câu | | Mục | Tên | Câu |
|---|---|---|---|---|---|---|
| AAS | a/an/some | 6 | | MODV | sau must/should/will | 7 |
| ADJ | tính từ hay trạng từ | 16 | | MUST | must/mustn't | 6 |
| ADV | trạng từ tần suất | 16 | | PCF | hiện tại tiếp diễn | 6 |
| ASAS (CLC) | as … as | 6 | | PHV (CLC) | phrasal verbs U4 | 18 |
| BE | be hay do | 16 | | PLUR1/PLUR2 | số nhiều | 7/6 |
| COMP1/COMP2 | so sánh hơn | 11/10 | | PODD | phát âm gạch chân | 18 (trắc nghiệm) |
| CONJ (CLC) | although/because/so/however | 18 | | PREP1/PREP2 | giới từ | 16/8 |
| DBL (CLC) | so sánh kép | 16 | | PRS | đuôi -s/-es | 7 (trắc nghiệm) |
| DIR1/DIR2 | hỏi/chỉ đường | 9/19 | | PSPC | đơn hay tiếp diễn | 6 |
| DO | do/does | 17 | | RWC (CLC) | biến đổi câu so sánh | 16 |
| FREQ | how often | 6 | | SHOULD, SOME, THERE, WILL | | 6 mỗi mục |
| HOW | how many/much | 6 | | STR | trọng âm | 8 (trắc nghiệm) |
| ING | chính tả V-ing | 8 | | SUP | so sánh nhất | 17 |
| INT | much/far + so sánh | 17 | | SVA, V3 | chia động từ | 7/7 |
| LESS | so sánh kém | 16 | | WF4 | từ loại U4 | 8 |

14 mục có 10 câu w51 mới (PHV, DBL, RWC, INT, LESS, PREP1, BE, DO, DIR2, ADV, CONJ, ADJ, SUP, PODD). Hai mục chỉ dùng cho Từ vựng mỗi ngày: **VOCR** (từ mới trong bài đọc, 258 câu trắc nghiệm) và **WFX** (họ từ, 146 câu tự gõ).

### 1.2. Dạng đề (20 dạng, 6 phần như đề thi)

| Phần | Dạng | Câu hiện |
|---|---|---|
| Ngữ âm | PRON phát âm · STRESS trọng âm | 90 · 41 |
| Từ vựng – Ngữ pháp | VOC 213 · G_COMP so sánh 95 · G_PS hiện tại đơn 36 · G_MOD must/should 32 · G_QTY đếm được 32 · G_PC tiếp diễn 26 · G_PREP giới từ 11 · G_THERE 8 · G_WILL 6 · WF từ loại 34 | |
| Giao tiếp – Biển báo | COMM 32 · SIGN 19 | |
| Đọc hiểu | R_CLOZE điền đoạn 169 · R_COMP đọc hiểu 119 | |
| Tìm lỗi | ERR 42 | |
| Viết | W_RW viết lại 91 · W_CUE từ gợi ý 55 · W_ORDER sắp xếp 46 | |

Loại câu: trắc nghiệm (mcq), tự gõ (txt), tìm lỗi A–D (err), xếp thẻ (ord).

### 1.3. Chấm câu (engine, không đổi từ bản gốc, chỉ thêm đường đúng)
Không phân biệt hoa thường; viết tắt = viết đủ (don't = do not, 's = is…); bỏ dấu câu. Câu gõ còn chấp nhận: chép thêm chữ quanh chỗ trống (≤ 3 từ), viết cả câu, chính tả Mỹ (15 cặp), số bằng chữ số, đáp án tương đương trong phạm vi ngữ pháp HK1. Sai thì máy đoán nguyên nhân (theo mẫu lỗi của từng câu). Lệch đúng 1 chữ = vẫn sai, ghi "nghi gõ nhầm".

---

## 2. Web học sinh: từng màn

### 2.1. Đăng nhập, màn chào
- Em nhập mã (01 → A6-01) và mật khẩu. Bắt buộc đăng nhập; mọi bài làm lưu lên server.
- Lần đầu: hỏi biệt danh → danh sách cách kiếm sao → "Một luật duy nhất: em tự làm".
- **Màn luật mới (bản 3):** hiện một lần cho em đã từng học trên web; 3 trang (Vì sao chị đổi · Từ hôm nay · Sao của em được nhân đôi, kèm số cũ → mới). Bấm "Em hiểu rồi" ghi `rules_ack`. Xem lại ở Quà › "Cách kiếm sao".

### 2.2. Trang chủ (từ trên xuống)
1. **📌 Nhiệm vụ hôm nay**: chỉ khi chị đã duyệt bài giao web phủ hôm nay. Ghi mục, số phút, "Xong được 3 sao"; xong thì "✓ Đã xong hôm nay".
2. **🗓 Mục tiêu tuần**: 3 thanh (nhiệm vụ x/4 ngày, bài viết x/4, mục lên mức 2 x/2), số ngày còn lại; đủ cả 3 có huy hiệu.
3. **🍲 Mục tiêu lớp: đi ăn lẩu**: thanh cả lớp (mục mức 3 / 8), thanh của em (mục mức ≥ 2 / 6), dòng "Cả lớp: x/4 bạn đã đủ 6 mục". Không hiện số của từng bạn.
4. **💡 Gợi ý hôm nay**: 2 dạng đề (+3 ⭐ mỗi bộ). Mờ, ghi "Xong nhiệm vụ để mở sao bộ đề" khi chưa xong nhiệm vụ.
5. Lời chào, hộp sao + nút Đổi quà, **điểm học kỳ dự đoán** (thước, mục tiêu 9).
6. **📚 Từ vựng mỗi ngày**.
7. **🎯 "Để lên 9 điểm, em làm những việc này"** (tối đa 4 việc tăng điểm dự đoán nhiều nhất).
8. **🔁 Kiểm tra bài cũ** (khi có mục cần kiểm).
9. **🗺️ Lộ trình của em**: Dò (+5) → (CLC) Bộ nâng cao (+5) → Luyện chỗ hổng (không sao) → Luyện theo dạng đề (+1–3 ⭐ mỗi bộ, sau khi xong nhiệm vụ).
- Cột phụ: quà gợi ý, "Kiến thức em hay sai", Sổ từ mới, chọn "ở nhà / ở lớp", Lịch sử sao, Đăng xuất.

**Khoá khi hôm nay có nhiệm vụ mà chưa xong:** luyện kiến thức tự do, "Để máy chọn dạng", luyện một mục, kiểm tra bài cũ → màn "Em làm nhiệm vụ hôm nay trước nhé". Bộ đề và Từ vựng mỗi ngày **không khoá**: hộp nhắc "Bộ này chưa có sao vì em chưa xong nhiệm vụ hôm nay" [Làm nhiệm vụ trước] / [Vẫn làm bộ này]. Không có nhiệm vụ → không khoá gì.

### 2.3. Bài dò
- Mỗi mục 1 câu ngẫu nhiên (câu riêng của mục); 33 mục chính, em CLC thêm 5 mục (ASAS, DBL, RWC, PHV, CONJ). Mục trắc nghiệm (PRS, PODD, STR) luôn 2 câu; mục gõ thêm câu thứ 2 khi câu 1 sai-rồi-sửa, đúng-mà-chưa-chắc, hoặc nghi gõ nhầm. Khoảng 36 câu (CLC ~41).
- Không gợi ý, không tra từ. Câu gõ sai: "Câu này chưa đúng. Em đọc lại thật chậm" → [Nộp lại] / [Em giữ nguyên], không lộ đáp án.
- **Kết luận mỗi mục:** VUNG (hiện "Làm tốt trên web, chị sẽ kiểm tra trên lớp") · AU "Biết, nhưng ẩu" · CHUA "Cần chị/AI đọc thêm" · HONG "Hổng". Mục chưa VUNG vào "Kiến thức em hay sai".
- +5 sao khi mỗi mục chính có ít nhất 1 câu.

### 2.4. Luyện kiến thức (tự do)
- **Chọn mục:** bỏ mục đã thạo, đang tạm dừng, VUNG; ưu tiên HONG > CHUA > AU rồi mục em đúng ít. Vừa sai → câu sau cùng mục.
- **Chọn câu (không lặp):** câu chưa làm bao giờ → câu làm lần cuối ≥ 3 ngày (câu từng sai trước) → câu sai cách ≥ 1 ngày. **Câu làm trong 24 giờ không bao giờ ra lại.** Hết câu → "Hôm nay em đã làm hết câu mới của các mục cần luyện".
- **Một câu:** nút Kiểm tra khoá ~1,5–1,8 giây (đọc hết câu đã); sai lần 1 → gợi ý theo lỗi; sai lần 2 → lời giải + "Lỗi em vừa mắc"; "Em không hiểu" khi chưa thử → tính như một lần sai, cho gợi ý + bài học, bắt thử lại.
- **Độ chắc (thay "đúng 3 câu liền"):** mỗi mục có % độ chắc, xuất phát theo bài dò (VUNG 85%, AU 50%, CHUA 35%, HONG 15%). Đúng ngay câu mới, không vội: tăng (câu gõ +45% phần còn thiếu, trắc nghiệm +30%). Đúng mà vội: không đổi. Sai: nhân 0,65 (sửa được 0,85, xem lời giải 0,6, vội tối đa 0,5). **Câu đã gặp làm đúng: không tăng** (sai vẫn trừ). **Thạo = độ chắc ≥ 90%** → hẹn ôn sau 2 ngày.
- **Em đang rối:** 3 câu liền sai, hoặc ≥ 4/5 câu làm vội → màn đọc lại (khoá 10 giây). Lần 2 vẫn rối → tạm dừng mục 1 ngày + cờ "cần chị giảng" (vội thì chỉ cờ "cần chị nhắc").
- **Thẻ bài học** trước câu đầu của mục (có cho STR, PRS, INT, COMP1, PODD, LESS, DBL, BE, ADV, PHV).

### 2.5. Luyện dạng đề
- Menu 6 phần, 20 dạng; ô ghi số câu mới còn lại và sao (+3 ⭐ gợi ý / +1 ⭐).
- **Bộ 10 câu** gồm câu chưa làm hoặc làm cách ≥ 3 ngày; còn < 10 thì bộ ngắn lại; < 5 thì không mở ("Dạng này em đã làm hết câu mới… có lại câu mới từ ngày …"). Tối đa 3 câu Unit 4 mỗi bộ (trừ So sánh).
- "Để máy chọn dạng em cần nhất": luyện liên tục, không sao, ưu tiên dạng nặng điểm mà em yếu.
- Xong bộ: số câu đúng ngay + giải thích sao (sao thật do server báo bằng thông báo).

### 2.6. Nhiệm vụ hôm nay
- **Phần 1 · Câu kiểm:** mỗi mục được giao 1 câu tự gõ chưa gặp (mục phát âm: trắc nghiệm) + **tối đa 5 câu ôn đến hạn**. Không gợi ý, không lý thuyết, không làm lại, không báo đúng/sai tới hết phần 1; xong hiện bảng đúng/sai kèm đáp án.
- **Phần 2 · Luyện:** chỉ mục câu kiểm sai, mục mức giấy < 2, hoặc mục vừa ôn sai (không có thì luyện mọi mục được giao). Câu chưa gặp, không lặp trong nhiệm vụ; câu đã gặp chỉ dùng lại sau ≥ 2 ngày (không tính thạo). **Câu khó trước:** viết lại cả câu → sửa lỗi → điền → trắc nghiệm. Xen kẽ các mục. Vòng sửa lỗi như luyện thường. Thẻ bài học và màn "rối" không chen vào.
- **Dừng:** khi đủ max(số câu chị giao, số câu kiểm + 8) câu, hoặc đủ số phút chị giao và phần luyện đã ≥ 8 câu / 8 phút. Hết câu chưa gặp → kết thúc sớm, báo chị.
- **Kết thúc:** "Hôm nay em làm N câu mới, k phần tiến bộ", "Tuần này: d/4 ngày", lời nhắc viết 3 câu ra giấy + "Chụp gửi chị qua Zalo trước 21:00", nút "Làm bộ đề gợi ý (+3 ⭐)".
- Server không cho sao (ít câu / làm vội) → màn nói rõ thiếu gì, mở thêm 5 câu.

### 2.7. Ôn cách quãng
- Thạo → 2 ngày sau ôn lần 1 → đúng thì 5 ngày sau ôn lần 2 → xong.
- **Ôn chỉ nằm trong câu kiểm của nhiệm vụ.** Ngày không có nhiệm vụ thì không ôn. Chỉ ôn mục kiến thức (dạng đề không ôn).
- Ôn đúng hay sai đều +1 sao. Sai: mất thạo, độ chắc tối đa 60%, mục vào phần luyện; hiện "Phần này mình luyện lại nhé", **không trừ sao**.

### 2.8. Phần thêm
- **Kiểm tra bài cũ:** mục đã thạo (từng không VUNG ở bài dò) còn ≥ 3 câu chưa làm → 3 câu; đúng ngay ≥ 2/3 thì giữ thạo, không thì luyện lại. Không sao.
- **Từ vựng mỗi ngày:** bộ 10 câu = tối đa 4 câu ôn từ đã lưu (hỏi nghĩa / dạng khác trong họ) + 3 câu họ từ (tự gõ) + 3 câu từ mới trong bài đọc. Lịch ôn từ: 10 phút, 1, 3, 7, 14, 30 ngày. Tính sao như một bộ đề.
- **Từ điển "📖 Em gặp từ mới":** bật/tắt; có ở luyện và bộ đề, không có ở bài dò và câu kiểm; không cho tra từ là đáp án. Nghĩa theo ngữ cảnh câu/đoạn, hiện cả họ từ, lưu vào Sổ từ mới.
- **Điểm dự đoán:** 1,0 phát âm + 2,5 ngữ pháp + 1,0 từ vựng + 1,0 giao tiếp/biển báo + 2,5 đọc + 0,5 tìm lỗi + 1,5 viết. Phần ngữ pháp theo **kết quả bài dò** (không tăng khi em luyện thạo); dạng đề theo tỉ lệ đúng ngay.

---

## 3. Sao

### 3.1. Bảng luật (giá trị hiện tại)

| Loại | Sao | Khi nào | Giới hạn | Trần 9/ngày |
|---|---|---|---|---|
| Bài dò | 5 | làm xong | 1 lần | không |
| Bộ nâng cao CLC | 5 | làm xong (em CLC) | 1 lần | không |
| **Nhiệm vụ** | 3 | xong nhiệm vụ (điều kiện 3.2) | 1 lần/ngày | không |
| **Đủ tuần** | 5 | nhiệm vụ ≥ 4 ngày trong tuần T2–CN | 1 lần/tuần, tự cộng | không |
| **Bộ đề gợi ý** | 3 | bộ của dạng gợi ý hôm nay, ≥ 70% câu mới làm kỹ | | **có** |
| **Bộ đề tự chọn** | 1 | dạng khác (kể cả Từ vựng mỗi ngày), cùng điều kiện | | **có** |
| **Ôn** | 1 | làm câu ôn đúng hạn, đúng hay sai | | **có** |
| Bài viết ở nhà | 2 | chị bấm "Đã nhận bài viết" | 1 lần/ngày | không |
| Phiếu cuối buổi | 4 | đúng ≥ 2/3 số câu phiếu cuối | 1 lần/buổi | không |
| Mục lên mức 2 | 3 | lần đầu một mục lên mức 2 | 1 lần/mục, mãi mãi | không |
| Mục lên mức 3 | 5 | lần đầu một mục lên mức 3 | 1 lần/mục, mãi mãi | không |
| Thi thử | 5 | chị bấm "Đã làm đủ đề thi thử" | 1 lần/buổi | không |
| Thạo trên web | 0 | (vẫn ghi) | | |
| Quên khi ôn | 0 | không trừ sao | | |
| Sao trên lớp, chị chỉnh | tay | | | không |

Vượt trần: vẫn ghi lịch sử với 0 sao, "(đủ 9 sao luyện đề hôm nay)". Server quyết định số sao; web chỉ xin theo mã lý do, có bằng chứng, mỗi mã một lần.

### 3.2. Điều kiện từng loại (server kiểm)
- **Nhiệm vụ:** bài giao web đang chạy hôm đó; mỗi mục được giao có câu kiểm (trừ mục đã báo hết câu); phần luyện ≥ 8 câu **hoặc** ≥ 8 phút làm thật (hết câu thì ≥ 3); dưới 20% số câu làm vội.
- **Bộ đề:** (1) hôm nay em có nhiệm vụ mà chưa xong → 0 ("chưa xong nhiệm vụ"); (2) **câu tính được** = câu em **chưa từng trả lời ở bất kỳ chế độ nào** trước bộ này và không làm vội; < 70% → 0 ("nhiều câu em làm rồi"); (3) dạng nằm trong gợi ý hôm nay → 3, không thì 1. **Không thưởng theo số câu đúng.** Ngưỡng làm vội: 3 giây (đọc hiểu 8, điền đoạn 6, viết câu 5, viết lại 5, sắp xếp 4).
- **Gợi ý 2 dạng mỗi ngày:** ưu tiên = trọng số dạng trong đề × (1 − tỉ lệ đúng ngay ở 20 câu mới gần nhất của dạng; chưa làm = 0,5). Trọng số 3: VOC, G_PS, G_COMP, R_CLOZE, R_COMP, W_CUE, W_RW; 1: G_THERE, G_WILL, SIGN; còn lại 2. Bỏ dạng em đã làm ≥ 2 bộ trong hôm qua + hôm nay. Chốt một lần mỗi ngày.

### 3.3. Tiền và quà
- **1 sao = 2.000đ** (từ 14/12; số dư cũ đã nhân đôi một lần: A6-01 212 → 424, A6-02 49 → 98, A6-03 79 → 158, A6-04 93 → 186).
- Số dư = sao đã kiếm − sao đang giữ cho yêu cầu đổi quà − sao quà đã trao.
- Quà em tự thêm: link https (Shopee/TikTok/Lazada được đánh dấu tin cậy), giá → sao = giá ÷ 2.000 làm tròn lên; tối đa 20 quà. Quà của chị: số sao chị đặt (sticker 6, truyện tranh 10, sổ tay 20–40…).
- Đổi quà: em bấm → sao bị giữ ngay, chờ chị trao; em tự huỷ được.

---

## 4. Mức thạo, mục tiêu

### 4.1. Mức thạo 0–4 (đo mỗi em × mỗi mục, gồm cả web và giấy)
"Không hỗ trợ" = câu giấy làm khi trang không có lý thuyết, **hoặc** câu kiểm đầu nhiệm vụ trên web.
**Lần sai không hỗ trợ gần nhất xoá mọi thành công trước nó.**

| Mức | Điều kiện (tính từ sau lần sai không hỗ trợ gần nhất) |
|---|---|
| 0 | chưa có bằng chứng |
| 1 · Nghi thạo | đúng ngay trên web ở câu chưa gặp, câu kiểm đúng, hoặc đúng trên giấy khi có lý thuyết |
| 2 · Thạo lần đầu | ≥ 1 câu **giấy** không hỗ trợ đúng |
| 3 · Thạo | đạt 2, các câu đúng không hỗ trợ (giấy hoặc câu kiểm) trải ≥ 7 ngày |
| 4 · Dùng được | đạt 3 và có câu tự đặt (bài viết) đúng |

Mức này khác "thạo" trên web (độ chắc ≥ 90%). Mục tiêu lớp, sao giấy, việc chọn mục luyện trong nhiệm vụ đều dùng **mức 0–4**.

### 4.2. Mục tiêu
- **Tuần (T2–CN):** nhiệm vụ 4 ngày · bài viết 4 · 2 mục lên mức 2 (đếm lần đầu một mục lên mức 2 trong tuần). Đủ cả 3 → huy hiệu (không thêm sao; sao tuần đã có ở "Đủ tuần").
- **Lớp "đi ăn lẩu", hạn CN 27/12:** mỗi em (A6-01…A6-04) ≥ 6 mục mức ≥ 2 **và** cả lớp ≥ 8 mục mức 3. Em chỉ thấy số của mình + số chung.
- Mục tiêu 300★ cũ đã bỏ khỏi web.

---

## 5. Vòng tuần và trang chị

### 5.1. File Claude ↔ chị
- **File bài giấy** `paper_*.json`: buổi học, các câu in trên phiếu (mỗi câu: chế độ check/practice/exit/free/home, có lý thuyết không, mục, đáp án), kết quả Claude đọc ảnh (R đúng / P một phần / W sai / B bỏ trống / X lạc đề, mã lỗi, dấu chị chấm, độ chắc khi đọc chữ H/M/L, lệch dấu chấm).
- **File kế hoạch** `plan_*.json`: việc dạy (dạy lại / luyện web / viết giấy / duy trì / thái độ, lý do, bằng chứng, ngày kiểm lại), bài giao (web: các mục, số phút, số câu, lời nhắc viết; giấy: số câu, đề bài), ghi chú về em.
- **File xuất tuần** (nút "Copy dữ liệu tuần cho Claude"): mức thạo, mọi câu trả lời 7 ngày (web + giấy), bảng kế hoạch, ngày làm nhiệm vụ, ghi chú, bài giao, số câu tự gõ còn chưa gặp mỗi em × mục.

### 5.2. Trang chị `chi.html` (3 tab)
1. **📊 Theo dõi lớp:** thẻ mục tiêu lớp; "Em đang rối"; "Cần chú ý" (không vào > 2 ngày, rời tab trong bài dò, làm vội nhiều, quá hạn ôn, lỗi web, mục tạm dừng, yêu cầu đổi quà chờ); thẻ từng em; trang chi tiết em (biểu đồ theo ngày, mọi câu trả lời, bản đồ kiến thức, câu sai nhiều nhất, lịch sử sao, đổi quà, CSV).
2. **🗓 Vòng học tuần:** nhập file (tự nhận bài giấy / kế hoạch); kế hoạch tuần (Duyệt / Bỏ việc dạy; Duyệt / Bỏ / Xong / Huỷ bài giao; chốt Tiến–Giữ–Lùi); lưới hằng ngày + "Đã nhận bài viết"; bài giấy (mặc định chỉ dòng cần xem, sửa kết quả/mã lỗi, Bỏ dòng, **Xác nhận cả buổi**, sửa sau xác nhận); ma trận mức thạo; ghi chú; copy dữ liệu tuần.
3. **⭐ Sao & mục tiêu:** mục tiêu tuần từng em + lớp; sao trong tuần em × loại (đỏ khi bộ đề > 60% sao web; vàng khi chạm trần mà không có mục lên mức 2); nút thi thử; **sửa luật sao, trần, tỉ giá, mốc mục tiêu, trọng số dạng đề**; lịch sử sửa luật.

**Trang chị chưa có:** trao/từ chối quà, cộng/trừ sao tay, sửa quà của chị, tạo/khoá em, bật CLC, nhập dữ liệu Zalo bản cũ, huỷ "Đã nhận bài viết", sửa ngưỡng nhiệm vụ (8 câu / 8 phút / 20% vội). Hàm server đã có cho phần lớn việc này.

---

## 6. Dữ liệu ghi lại
- Mỗi câu trả lời: em, câu, chế độ (dò / luyện / bộ đề / ôn / câu kiểm / giấy), mọi lần em trả lời, đúng ngay, đúng cuối, nguyên nhân sai, gõ nhầm, chưa chắc, gợi ý, xem lời giải, thời gian thao tác thật (trừ lúc ẩn tab, nghỉ > 60 giây), thời gian đồng hồ, số lần rời tab, ở nhà/lớp, câu đã gặp chưa, thuộc bộ/nhiệm vụ nào.
- Sự kiện khác: mở web, xem màn, bài dò, thạo, ôn, bộ đề, nhiệm vụ, kiểm tra bài cũ, rối, bài học, lời giải, tra từ, lưu từ, ôn từ, quà, mục tiêu, luật mới, thông báo sao, ẩn/hiện tab, lỗi.
- Mất mạng vẫn làm được; sự kiện xếp hàng trên máy và gửi khi có mạng (không mất, không trùng). Bài lưu (state) lưu cả khối 15 giây một lần; **hai máy cùng lúc thì bản lưu sau đè bản trước** (sự kiện trên server vẫn đủ).

---

## 7. Lỗi và chỗ chưa khớp đã biết (chưa sửa)

**Ảnh hưởng sao / làm em kẹt — nên sửa trước 16/12:**
1. Mục được giao mà em đã làm hết câu chưa gặp → web bỏ câu kiểm của mục đó nhưng **không báo server** → server từ chối sao nhiệm vụ ("chưa đủ câu kiểm"), em không làm tiếp được. Dễ xảy ra vì mỗi mục chỉ 6–18 câu.
2. Nhiệm vụ hết câu khi phần luyện < 3 câu → server đòi thêm, web mở thêm 5 câu nhưng không còn câu → vòng lặp, em không hoàn thành được.
3. Nhiệm vụ chỉ dùng câu riêng của mục (không mượn câu dạng đề như luyện tự do) → cạn câu nhanh.
4. "Đã xong nhiệm vụ" ở web/trang chị dựa vào việc em bấm xong, còn server dựa vào sao đã ghi: khi server từ chối, web vẫn coi là xong (mở khoá, không xin lại), trang chị hiện "✓ Xong web", nhưng bộ đề vẫn 0 sao ("chưa xong nhiệm vụ").
5. Câu ôn bị server từ chối ("chưa đến hạn", do giờ máy em khác giờ server) thì không bao giờ xin lại.
6. Màn xong bộ Từ vựng mỗi ngày luôn ghi "nhiều câu em làm rồi nên chưa có sao" dù server có thể cho +1.

**Thiết kế cần chị quyết:**
7. Ngày không có nhiệm vụ (T7, CN, hoặc chị chưa duyệt) → không có ôn.
8. Từ vựng mỗi ngày gần như luôn 0 sao (ôn lại từ đã lưu ≠ câu chưa từng gặp).
9. Mục đã hết câu chưa gặp thì không thể lên thạo trên web nữa (câu đã gặp không cộng), nhưng web vẫn cho luyện mục đó.
10. Dạng đề vẫn có "thạo" trên web (0 sao); dạng đã thạo bị loại khỏi "Để máy chọn dạng".
11. Điểm dự đoán không tăng khi em luyện thạo mục (chỉ theo bài dò).
12. Mức 2/3 lên nhờ câu kiểm web chỉ được cộng sao ở lần chị xác nhận bài giấy kế tiếp.
13. Câu kiểm làm nhanh cũng bị server tính là vội (≥ 20% → không sao nhiệm vụ), nhưng web không nhắc vội ở câu kiểm.

**Chữ cũ / nhỏ:** màn chào ghi giá quà cũ (sticker 3 sao…); thẻ Từ vựng ghi "trắc nghiệm" (có câu tự gõ); "Còn N câu mới" ở menu tính cả câu đã làm ≥ 3 ngày; tab Theo dõi lớp còn "Bị trừ vì quên", "Thạo: 3 câu đúng liền", chế độ `web_check` hiện mã thô; số ngày còn lại trên trang chị lệch 1 so với trang em; trang chị sửa được số sao của loại vô nghĩa (exam_set, exam_set_bonus) và đặt lại trừ sao khi quên; nhập lại file bài giấy đã xác nhận có thể làm lệch dữ liệu câu.

---

## 8. Trạng thái ngày 14/12
- Database thật: migration 100 → 185. Web: deploy từ `main`.
- **Chờ chị:** xác nhận bài giấy 13/12 (148 câu, 12 dòng cần xem) và duyệt kế hoạch tuần 51 (20 việc dạy + 8 bài giao). Chưa duyệt bài giao thì **không em nào có nhiệm vụ**; khi đó bộ đề vẫn có sao bình thường, và không có ôn.
- Quà chờ trao: A6-01, 32 sao (từ 10/12) — trang chị chưa có nút trao.
