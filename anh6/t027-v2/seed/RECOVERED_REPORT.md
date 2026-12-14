# Câu khôi phục từ đợt nhập 09/12 (14/12)

File nhập: `items_recovered.json`, **48 câu**, định dạng `items_w51.json` cộng các trường tuỳ chọn (`kps`, `alternatives`, `tiles`). Chưa nhập vào web, chưa commit.

## Nguồn và cách làm
- Tải lại nguồn vào `/tmp/anh6-recover/raw/` (ngoài repo):
  - loigiaihay đề 1–10 (HTML);
  - thuvienhoclieu: file Word Bộ đề và Đề cương (curl tải được; đáp án là chữ tô màu, hình biển báo nằm trong file Word);
  - VietJack 8 đề (ảnh, đọc bằng OCR rồi xem lại từng ảnh);
  - 2 handout Word trong `anh6/`.
- Danh sách câu bị bỏ lấy từ nhật ký phiên 09/12: `select.py`, `excluded.json`, DECISIONS.
- Mã câu nối tiếp mã lớn nhất trong BYID (bản dựng hiện tại, đã gồm w51).
- **Kiểm đáp án 2 lần độc lập:**
  - Lần 1: em tự giải từ đề gốc rồi so với đáp án nguồn nếu nguồn có. Có đáp án nguồn: chữ tô màu trong Word tvhl, lời giải lgh, ảnh đáp án Hát Môn và Ngô Gia Tự.
  - Lần 2: một agent khác giải "mù" (không thấy đáp án, lựa chọn đã xáo).
  - Kết quả: 48/48 khớp.
- **Kiểm bằng engine thật** (Playwright, `index.html`):
  - mã chưa có trong BYID;
  - đáp án và mọi `alternatives` được `grade` chấm đúng;
  - lựa chọn nhiễu bị chấm sai;
  - trắc nghiệm có ≤ 4 lựa chọn và không có lựa chọn trùng;
  - câu sắp xếp ghép được đúng bằng các thẻ.
- **Kiểm trùng** với mọi câu trong BYID (cả câu đang ẩn): lọc bằng Jaccard rồi đọc tay. Không có câu nào lặp.
- Không có tên học sinh thật. Các tên trong câu đều lấy từ đề gốc (Mai, Lan, Linda…).

## Lưu ý cho bước nhập (trang chị)
- `doan_van` = mã đoạn văn **mới**. Có 14 mã: `ho-u2-p3`, `fa-*`, `ord-*`.
- Nội dung đoạn văn nằm ở trường thêm `doan_van_text`, vì định dạng §6 chưa có chỗ cho chữ của đoạn văn. Cần ghi trường này vào `extra_items.passage`.
- Câu SIGN có trường thêm `sign` (chữ/emoji của biển, giống các câu SIGN đang có).
- Câu `ord`: thẻ nằm ở `tiles`, và cũng có trong `lua_chon` (nối bằng " | ").
- Câu `txt`: đáp án chính ở `dap_an`, các cách viết khác ở `alternatives`.
- `kps` để `[]` ở các câu sắp xếp câu thành đoạn, vì không có mục kiến thức nào hợp.

## Số câu theo dạng
| Dạng | Số câu | Mã |
|---|---|---|
| R_COMP | 22 (13 trả lời ngắn + 9 chọn câu kết) | R_COMP-125…146 |
| W_ORDER | 10 (8 sắp xếp câu thành đoạn + 2 bộ thẻ sửa) | W_ORDER-53…62 |
| R_CLOZE | 7 | R_CLOZE-200…206 |
| SIGN | 5 | SIGN-22…26 |
| PRON | 2 | PRON-95, 96 |
| G_COMP | 1 | G_COMP-137 |
| G_PC | 1 | G_PC-29 |

## Theo lý do bị bỏ ngày 09/12
| Lý do (số câu) | Nhập | Bỏ | Vì sao bỏ |
|---|---|---|---|
| Đọc hiểu trả lời tự do (28) | 13 | 15 | Xem chi tiết dưới bảng |
| Sắp xếp câu a–c thành đoạn (11) | 8 | 3 | tvhl đề 2 có 2 thứ tự đều hợp (chờ chị chốt); Đức Giang trùng nguyên tvhl đề 4; Nguyễn Bỉnh Khiêm là đoạn Northville, trùng nội dung đoạn đang hiện `de-tvhl03-p2` |
| Chọn câu kết đoạn (11) | 9 | 2 | Đức Giang (trùng tvhl đề 4), Nguyễn Bỉnh Khiêm (Northville) |
| Handout u2 Task 3 (7) | 7 | 0 | — |
| 17 câu mơ hồ + 2 câu chờ chị chốt (19) | 2 | 17 | Danh sách ở mục "Cần chị chốt" |
| uncertain (6) | 2 | 4 | Xem chi tiết dưới bảng |
| Agent bỏ qua / cần ảnh (6) | 4 | 2 | Xem chi tiết dưới bảng |
| Sắp xếp có bộ thẻ lỗi (2) | 2 | 0 | — |
| Biển báo 3 biểu tượng (1) | 1 | 0 | — |
| **Tổng (91)** | **48** | **43** | |

**Đọc hiểu trả lời tự do:**
- Nhập 13 câu, đáp án ngắn và chấm được, có nhiều cách viết trong `alternatives`:
  - Hát Môn câu 23, 25, 26;
  - lgh đề 6 câu 24–28;
  - lgh đề 7 câu 23–26;
  - handout tx2 bài 20 câu 1.
- Bỏ 15 câu:
  - lgh đề 5 câu 26–30: đoạn Đà Nẵng trùng nguyên đoạn đang có `de-vj-ltk24-p4`;
  - tvhl de06a câu 26–30: bản chép lại của lgh đề 5;
  - Hát Môn câu 24 và lgh đề 7 câu 22: câu trả lời dài, có nhiều ý;
  - tx2 bài 20 câu 2–4: câu trả lời là danh sách nhiều ý, gõ khác nhau dễ bị chấm sai.

**uncertain:**
- Nhập 2 câu: đề cương ĐC2-I câu 4 và câu 10. Đề thiếu gạch chân; em gạch lại `b[i]cycle`, `l[i]sten`, `[ch]icken`, và đáp án chỉ có một.
- Bỏ 4 câu trùng câu đang có:
  - tvhl đề 5 câu 1 và câu 5 = PRON-35 và PRON-39 (lgh đề 4);
  - de06a câu 34 và câu 35 = ERR-40 và ERR-41.

**Agent bỏ qua / cần ảnh:**
- Hình biển báo có trong file Word tvhl. Nhập 4 câu: cấm hút thuốc, City Zoo, STAFF PARKING ONLY, FREE CHIPS.
- Bỏ 2 câu vì cùng biển với câu đang có:
  - biển cấm rẽ trái (đề 3) = SIGN-09;
  - biển cấm xả rác (đề 4) = SIGN-11.

**Những chỗ em đã sửa đề** (không đổi đáp án):
- tx2 bài 13 câu 5: thêm chỗ trống bị thiếu → "Whose English is ____, mine or his?".
- lgh đề 7 câu 11: bỏ lựa chọn "Both A and B". Lựa chọn này phụ thuộc chữ cái, mà web lại xáo lựa chọn; đáp án What are you doing vẫn là đáp án duy nhất.
- tx2 bài 21 câu 8: thẻ "1" → "I".
- lgh đề 7 câu 29:
  - bỏ thẻ "the" thừa;
  - sửa "Winsor castle" → "Windsor Castle";
  - chuyển dấu chấm sang thẻ "world.".
- tx2 bài 20 câu 1: hỏi lại thành "In what country is Santa Fe de Bogota?". Đề gốc thừa "belong to". Chấp nhận cả Columbia (cách viết của đề) và Colombia.
- Ngọc Lâm câu 11: tả biển bằng 3 biểu tượng theo thứ tự trái → phải (cà phê – nhà hàng – bar).
- Task 3: mỗi chỗ trống chỉ đưa 4 cụm trong hộp mà không cụm nhiễu nào điền được. Ví dụ (5) có less crowded nhưng không có more peaceful, (6) thì ngược lại, nên hai chỗ (5)/(6) không còn đổi chỗ được. Cụm thừa của bài là noisy streets.

## Cần chị chốt (không nhập)
| Câu | Vấn đề | Em đề xuất |
|---|---|---|
| ho-u4-u2 bài 5 câu 7 "much more larger" | Sửa thành "much larger" là rõ | **Không nhập**: gần trùng nguyên câu INT-05 ("My new flat is much more larger…") |
| vj-hat-mon câu 12 "only ____ students" | Đáp án nguồn là some; tự nhiên hơn là "a few" | **Không nhập**: trùng nguyên câu G_QTY-13 (lgh đề 5, đáp án a few) |
| tx2 bài 1 câu 6 heal/tear/fear/ear | tear đọc /tɪə/ (nước mắt) hoặc /teə/ (xé) | Thay "tear" bằng "near" thì đáp án là heal /iː/; còn không thì bỏ |
| u2 bài 4 câu 1 "becoming ____ than it was ten years ago" | "more and more crowded than" sai ngữ pháp; không lựa chọn nào đúng | Bỏ "than it was ten years ago" (đáp án more and more crowded), hoặc bỏ câu |
| u2 bài 4 câu 5 "____ reliable than it used to be" | more và much more đều đúng | Bỏ lựa chọn "more", đáp án much more |
| Đề cương ĐC1 bài 7 câu 2 "Your T-shirt looks (fantastic) ____ with this skirt!" | Không có "than"; đáp án nguồn more fantastic nhưng giữ fantastic cũng hợp | Bỏ, hoặc chấp nhận cả hai |
| lgh đề 1 câu 27 "Where is York City?" | "Near the river Ouse" và "In the North of England" đều đúng theo bài | Đổi câu hỏi thành "In which part of England is York?" (B) |
| lgh đề 1 câu 29 "Why do people walk in the centre of York?" | Nguồn chọn "streets are very small"; bài nói "only for walking" nên "The city does not allow" cũng bảo vệ được | Bỏ |
| lgh đề 4 câu 30 "when should children begin…?" | "as early as possible" và "about six years old" đều có trong bài | Bỏ lựa chọn "about six years old" (đáp án A), hoặc bỏ câu |
| NGT mã 002 câu 34 "What does Phu Quoc have?" | Đây là câu **nghe**. Beaches đúng nhưng thiếu; Beaches and Forests đầy đủ | Nếu chị cho chuyển câu nghe sang đọc (xem mục Nghe): đáp án B, nên đổi lựa chọn A |
| lgh đề 3 câu 30 (others / one another) | Đoạn Northville `de-lgh03-p1` đang bị ẩn vì trùng | Không nhập dù chốt được (đáp án nguồn others) |
| tvhl đề 4 câu 23 "travels ____ bikes" | "on bikes" mới đúng với danh từ số nhiều; nhiều đáp án VN ghi by | Nếu nhập: đáp án on, bỏ lựa chọn by |
| Gia Quất câu 16 "Tourists love ____ the narrow streets" | walking in và walking along đều đúng | Bỏ một trong hai lựa chọn |
| tvhl đề 4 câu 26 "It's important to bring an umbrella." | must và need to đều đúng | Bỏ lựa chọn need to (đáp án must, theo nguồn) |
| lgh đề 3 câu 8 "Take the second ____ on the left" | turning (nguồn) và turn đều đúng | Bỏ lựa chọn turn |
| lgh đề 7 câu 10 "How do they want ____ to work?" | Đáp án "Both A and B" phụ thuộc chữ cái (web xáo lựa chọn) | Bỏ to travel và Both, giữ to go; hoặc bỏ câu |
| Tân Triều câu 18 "She doesn't do ____ exercises… very lazy" | any (nguồn) và many đều đúng ngữ pháp | Thay many bằng much, đáp án any |
| tvhl đề 2 câu 17 (Huế, sắp xếp a–c) | Nguồn chọn b-a-c, nhưng b-c-a cũng hợp lý | Bỏ (câu kết của đoạn này vẫn nhập: R_COMP-125) |

## Câu nghe (102): nguồn nào có gì
Câu nghe **không chuyển** trong đợt này:
- Web chưa có trình phát âm thanh, nên chỉ có file âm thanh thì vẫn chưa dùng được.
- Biến câu nghe thành câu đọc (dựa vào lời bài nghe) là đổi kỹ năng được luyện, cần chị đồng ý.
- Nhiều lời bài nghe lặp nhau giữa các đề.

| Nguồn | File âm thanh | Lời bài nghe |
|---|---|---|
| lgh đề 1 | có, 2 mp3 (`img.loigiaihay.com/picture/2022/1108/ps-1.mp3`, `ps2.mp3`) | có (trong lời giải, phần 16–20 và 21–25) |
| lgh đề 2 | có, 2 mp3 (`test-no21.mp3`, `test-no22.mp3`) | không |
| lgh đề 3 | có, 2 mp3 (`de-3-1.mp3`, `de-3-2.mp3`) | không |
| lgh đề 8 | có, 1 mp3 (`2022/1110/04-61-review-1.mp3`) | có ("Audio script") |
| lgh đề 9 | có, 1 mp3 (`2025/0103/hk1-ta6-global-de-9.mp3`) | có |
| lgh đề 10 | có, 1 mp3 (`2025/0103/hk1-ta6-friends-de-9.mp3`) | có (bài Phú Quốc) |
| VietJack Ngô Gia Tự | không | có, 2 bài: Unit 4 Skills 2 (Khang–Vy) và Unit 5 Skills 2 (Phú Quốc) |
| VietJack Đức Giang | không | có (Unit 4 Skills 2, Khang–Vy) |
| VietJack Hát Môn, Gia Quất, Lý Thường Kiệt, Ngọc Lâm, Nguyễn Bỉnh Khiêm, Tân Triều | không | không (Hát Môn chỉ có đáp án) |
| tvhl, handout | không có phần nghe | — |

Lời bài nghe lặp nhau:
- Bài Khang–Vy có ở cả Ngô Gia Tự, Đức Giang và Hát Môn (Task 1).
- Bài Phú Quốc có ở cả Ngô Gia Tự và lgh đề 10.

Nếu chị đồng ý chuyển sang dạng đọc, những câu dùng được là câu của lgh đề 1, 8, 9, 10 và của bài Khang–Vy, bài Phú Quốc (mỗi bài chỉ lấy một bản).
