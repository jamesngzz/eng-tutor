# T-027 · Bản 3: luật sao, mục tiêu và màn thông báo (yêu cầu cho đội kỹ thuật)

14/12/2026 · chị Nam đã chốt. File này **thay toàn bộ phần sao** trong `T027_PLAN.md` (mục 3.8) và `CHANGES.md` (bảng `reward_rules`) của bản 2. Các phần khác của bản 2 giữ nguyên: nhiệm vụ riêng, câu kiểm, thuật toán chọn câu, bài giấy, mức thạo, trang chị.

Đặt file vào `anh6/t027-v2/`. Đội tự viết code và migration (đánh số tiếp, ví dụ `133_…`).

**Hạn:** cùng M1, **Thứ 4 16/12, 22:00**. Luật mới bắt đầu tính từ lúc deploy, gọi là *ngày đổi luật*.

---

## 1. Vì sao đổi (để đội hiểu và để viết chữ trên màn hình)

- Tuần 07–13/12 các em làm rất nhiều trên web. Nhưng khi làm câu mới trên giấy, không có lý thuyết bên cạnh, các em chỉ đúng 2–3 câu trong số các mục web đã báo "thạo".
- Nguyên nhân là luật sao cũ thưởng theo số lượng:
  - em tự chọn bộ đề dễ, đạt ≥ 80% được thưởng thêm;
  - câu đã gặp được tính lại sau 3 ngày;
  - ôn chỉ 1 câu, phần lớn là trắc nghiệm;
  - "thạo" chỉ cần 3 câu đúng liền.
- Các em làm theo sao. Vì vậy **không bỏ sao**, mà **đổi chỗ trả sao**. Sao vẫn có cho bộ đề, nhưng kéo em về:
  1. nhiệm vụ chị giao trước;
  2. câu chưa từng gặp;
  3. dạng em yếu và nặng điểm trong đề thi;
  4. việc nhớ được thật, đo trên giấy.

## 2. Luật sao (nguồn đúng duy nhất)

Mọi số nằm trong `reward_rules` và `app_settings`, đổi được không cần sửa code. Server quyết định số sao như hiện nay: web chỉ "xin sao" theo mã lý do, có sự kiện làm bằng chứng, mỗi mã lý do cộng một lần.

### 2.1. Bảng

| kind | Sao | Khi nào được | Giới hạn | Tính vào trần ngày? |
| --- | --- | --- | --- | --- |
| `diag` | 5 | Làm xong bài dò | Một lần | Không |
| `clc` | 5 | Làm xong bộ nâng cao CLC | Một lần | Không |
| `mission` | **3** | Xong nhiệm vụ hôm nay (điều kiện 2.2) | 1 lần/ngày | Không |
| `mission_week` | **5** | Xong nhiệm vụ ở ≥ 4 ngày khác nhau trong tuần (T2–CN, giờ VN) | 1 lần/tuần, cộng ngay khi đủ ngày thứ 4 | Không |
| `exam_set_rec` | **3** | Xong một **bộ đề gợi ý** (2.3) | Theo trần ngày | **Có** |
| `exam_set_free` | **1** | Xong một bộ đề em tự chọn (2.3) | Theo trần ngày | **Có** |
| `review` | **1** | Làm câu ôn đúng hạn (2.4), đúng hay sai đều được | Theo trần ngày | **Có** |
| `paper_home` | **2** | Chị bấm "Đã nhận bài viết" | 1 lần/ngày | Không |
| `paper_exit` | **4** | Phiếu cuối buổi đúng ≥ 2/3 số câu | 1 lần/buổi | Không |
| `paper_level2` | **3** | Một mục lần đầu lên mức 2 | 1 lần/mục, mãi mãi | Không |
| `paper_level3` | **5** | Một mục lần đầu lên mức 3 | 1 lần/mục, mãi mãi | Không |
| `paper_mock` | **5** | Chị bấm "Đã làm đủ đề thi thử" | 1 lần/buổi thi thử | Không |
| `rate_change` | (tính) | Nhân đôi số dư cũ khi đổi tỉ giá (2.6) | Một lần | Không |
| `class_start`, `class_adjust` | tay | Chị nhập, bắt buộc ghi lý do | | Không |
| `kp_mastered` | **0** | Vẫn ghi sự kiện, không cho sao | | |
| `exam_set_bonus` | **bỏ** | Không còn thưởng đúng ≥ 80% | | |
| `lapse` | **0** | **Không trừ sao khi quên.** Mục chỉ quay lại phần luyện và mất mức thạo | | |

**Trần ngày:** `daily_cap = 9` sao, tính theo ngày giờ VN, chỉ cho `exam_set_rec`, `exam_set_free`, `review`. Vượt trần thì vẫn ghi vào lịch sử với 0 sao và chữ "(đủ 9 sao luyện đề hôm nay)".

### 2.2. "Xong nhiệm vụ hôm nay" (server kiểm, đủ cả 4 điều kiện)
1. Đã trả lời hết các câu kiểm đầu nhiệm vụ (`web_check`) của ngày.
2. Làm ≥ 8 câu luyện của nhiệm vụ, **hoặc** ≥ 8 phút thao tác thật (`active_ms`).
3. Dưới 20% số câu bị đánh dấu làm vội (dùng ngưỡng làm vội đang có).
4. Chỉ đếm câu có `mission_id` của nhiệm vụ đang `active` hôm đó. Câu ở bộ đề không tính.

Nếu hết câu chưa gặp (có `mission_pool_empty`), điều kiện 2 hạ xuống theo số câu còn lại, tối thiểu 3 câu.

### 2.3. Bộ đề
- **Chỉ có sao khi em đã xong nhiệm vụ hôm nay.** Chưa xong thì vẫn cho làm, ghi đủ dữ liệu, nhưng 0 sao và hiện lời nhắc (màn 4.4).
- **Câu tính được** là câu em **chưa từng gặp ở bất kỳ chế độ nào** (không dùng mốc "3 ngày" nữa) và không làm vội. Bộ được sao khi ≥ 70% số câu là câu tính được. Dưới 70% thì 0 sao. Bỏ mức "≥ 30% được 1 sao".
- **Không thưởng theo điểm đúng.** Bộ đề trả sao cho việc làm đủ câu mới, không cho việc đúng nhiều. Đúng sai đã được tính qua mức thạo.
- **Bộ đề gợi ý:** mỗi ngày máy gợi ý 2 dạng đề, chọn theo:

  `ưu tiên = trọng số dạng trong đề thi × (1 − tỉ lệ đúng ngay của em ở 20 câu mới gần nhất của dạng đó)`

  - Dạng em chưa làm câu nào thì lấy tỉ lệ đúng ngay = 0,5.
  - Không gợi ý dạng mà em đã làm ≥ 2 bộ trong 2 ngày gần nhất.
  - Server ghi danh sách gợi ý của ngày, ví dụ `recommend_shown {skills, ngày}`. Khi em xin sao `exam_set_rec`, server kiểm tra dạng của bộ có nằm trong danh sách gợi ý hôm đó không; không có thì chỉ tính `exam_set_free`.
  - Trọng số để trong `app_settings('anh6-hk1','exam_weights')`. Mặc định (giả thuyết, chị sửa được): `VOC 3, G_PS 3, G_COMP 3, R_CLOZE 3, R_COMP 3, W_CUE 3, W_RW 3, G_QTY 2, G_MOD 2, G_PC 2, G_PREP 2, PRON 2, STRESS 2, COMM 2, ERR 2, WF 2, W_ORDER 2, G_THERE 1, G_WILL 1, SIGN 1`.
- Bộ đề **không còn tính "thạo"**. Dạng đề không phải mục kiến thức, nên không đưa vào `v_anh_kp_level`.

### 2.4. Ôn
- Lịch ôn giữ nguyên: 2 ngày, rồi 5 ngày, dung sai 6 giờ.
- Câu ôn phải là **câu tự gõ, em chưa từng gặp, của đúng mục đó**. Không dùng trắc nghiệm, trừ mục ngữ âm.
- Câu ôn đến hạn được **đưa vào phần câu kiểm của nhiệm vụ hôm đó** (`mode = 'web_check'`, `review = true`), không tách thành màn riêng.
- Sao `review` (1 sao) trả cho việc làm câu ôn đúng hạn, đúng hay sai đều được. Sai thì mục quay lại phần luyện và mất mức thạo, **không trừ sao**.

### 2.5. Sao giấy
- Tự cộng khi chị bấm "Xác nhận cả buổi", **và cả khi chị sửa một câu sau khi đã xác nhận**. Gom việc cộng sao mức 2, mức 3 và phiếu cuối buổi vào một hàm chung, gọi ở cả hai chỗ.
- Mỗi mã lý do chỉ cộng một lần:
  - `lvl2:<mục>`, `lvl3:<mục>`: một lần mỗi mục;
  - `paper:<buổi>`: một lần mỗi buổi;
  - `home:<ngày>`: một lần mỗi ngày;
  - `mock:<buổi>`: một lần mỗi buổi thi thử.
- Nếu chị sửa làm mục tụt mức, sao đã cộng **giữ nguyên**, không trừ.

### 2.6. Đổi tỉ giá: 1 sao = 2.000đ (trước là 4.000đ)
Làm cùng lúc lúc deploy, trong một transaction:
1. `app_settings.star_vnd = 2000`.
2. Mỗi em: ghi một dòng `rate_change`, cộng đúng bằng số dư hiện tại, lý do "Đổi cách tính: sao cũ được nhân đôi". Giá trị quà em đang có không đổi.
3. Yêu cầu đổi quà đang chờ: nhân đôi số sao đang giữ.
4. Tính lại số sao của mọi món quà: `ceil(giá ÷ 2000)`.
5. Ghi một event `rules_changed {version: 3, star_vnd: 2000}` cho mỗi em.

Chạy lại không được nhân đôi lần nữa: khoá mã lý do `rate:2026-12`.

## 3. Mục tiêu

### 3.1. Mục tiêu tuần của từng em (mới, hiện trên trang chủ)
Tuần tính từ T2 đến CN theo giờ VN. Mỗi mục tiêu có thanh tiến độ:

| Mục tiêu | Mặc định | Nguồn đếm |
| --- | --- | --- |
| Xong nhiệm vụ | 4/5 ngày | `mission` trong tuần |
| Nộp bài viết giấy | 4 bài | `paper_home` trong tuần |
| Mục tiến bộ trên giấy | 2 mục lên mức ≥ 2 | `v_anh_kp_level`, mục đổi mức trong tuần |

Đủ cả 3 mục tiêu thì hiện huy hiệu tuần. Huy hiệu không có sao vì sao đã có ở `mission_week`, nhưng phải ghi event `week_goal_done`. Chị đổi các mốc trong `app_settings('anh6-hk1','week_goals')`.

### 3.2. Mục tiêu lớp: đi ăn lẩu (thay mục tiêu cũ)
- **Bỏ** mục tiêu cũ "300★ trong tháng 12 và ≥ 3/4 em có điểm dự đoán ≥ 8,0". Lý do: lớp đã có 262★ nên sẽ tự đạt, và điểm dự đoán tính từ web, đúng chỗ đang có thạo giả.
- **Mục tiêu mới, hạn buổi học Chủ nhật 27/12:**
  - mỗi em có **≥ 6 mục đạt mức ≥ 2**;
  - **và** cả lớp có **≥ 8 mục đạt mức 3** (cộng của 4 em).
- Hiện trạng ngày 14/12 (mức ≥ 2): A6-01 3, A6-02 4, A6-03 2, A6-04 0. Mức 3: 0.
- Trang chủ của em hiện:
  - thanh của lớp (số mục mức 3 / 8);
  - thanh của chính em (số mục mức ≥ 2 / 6);
  - dòng "Cả lớp: 3/4 bạn đã đủ 6 mục".

  **Không hiện số của từng bạn khác, không xếp hạng.**
- Số trong `app_settings('anh6-hk1','class_goal')`: `{per_student_l2: 6, class_l3: 8, deadline: '2026-12-27'}`.

## 4. Màn hình học sinh

Dùng đúng chữ dưới đây, xưng "chị", gọi "em". Mọi con số sao lấy từ `reward_rules` và `app_settings`, không viết cứng.

### 4.1. Màn thông báo luật mới (hiện một lần, lần đầu em mở web sau ngày đổi luật)
Toàn màn, 3 trang vuốt ngang, nút cuối "Em hiểu rồi". Ghi `rules_ack {version: 3}`. Xem lại được ở trang Quà › "Cách kiếm sao".

**Trang 1 · Vì sao chị đổi**
> Tuần qua các em làm rất nhiều bài trên web, chị rất vui.
> Nhưng hôm Chủ nhật, khi làm câu mới trên giấy, nhiều phần web báo "thạo" thì các em vẫn chưa nhớ. Làm lại câu cũ, hay chọn bộ dễ, thì web tưởng là em đã biết.
> Nên từ hôm nay, sao sẽ đi theo việc **nhớ được thật**, không theo số câu.

**Trang 2 · Từ hôm nay**
> ⭐ Mỗi ngày có **nhiệm vụ riêng** chị chọn cho em, khoảng 10 phút. Xong là được {mission} sao. Đủ 4 ngày trong tuần thêm {mission_week} sao.
> ⭐ **Bộ đề vẫn có sao**, nhưng chỉ sau khi em xong nhiệm vụ hôm nay. Bộ đề chị gợi ý: {exam_set_rec} sao. Bộ em tự chọn: {exam_set_free} sao. Chỉ tính câu em chưa làm bao giờ.
> ⭐ Trên lớp: làm đúng trên giấy không cần lý thuyết thì được {paper_level2} sao mỗi phần. Tuần sau vẫn đúng thì thêm {paper_level3} sao.
> 💛 **Quên thì không bị trừ sao nữa.** Quên là bình thường, mình học lại.

**Trang 3 · Sao của em được nhân đôi**
> Chị đổi cách tính: 1 sao bây giờ = {star_vnd}đ.
> Để quà của em không bị thiệt, **sao cũ của em được nhân đôi**: {số dư cũ} → **{số dư mới} sao**.
> Giá quà cũng được tính lại theo cách mới.
> [Em hiểu rồi]

### 4.2. Trang "Cách kiếm sao" (luôn xem được, trong trang Quà)
Bảng chia ba nhóm, lấy số từ `reward_rules`:
- **Mỗi ngày:**
  - nhiệm vụ (đã xong hôm nay chưa);
  - bộ đề gợi ý, bộ đề tự chọn, ôn, kèm "Hôm nay: x/9 sao luyện đề";
  - nộp bài viết.
- **Mỗi tuần:** đủ 4 ngày nhiệm vụ.
- **Trên lớp:** phiếu cuối buổi, mức 2, mức 3, thi thử.

Dưới bảng ghi hai dòng:
- "Quên không bị trừ sao."
- "Bộ đề chỉ có sao sau khi xong nhiệm vụ."

### 4.3. Thẻ trên trang chủ, thứ tự từ trên xuống
1. **Nhiệm vụ hôm nay.** Đã có ở bản 2. Thêm dòng "Xong được {mission} sao".
2. **Mục tiêu tuần** (3.1): 3 thanh, ghi còn mấy ngày trong tuần.
3. **Mục tiêu lớp: đi ăn lẩu** (3.2): 2 thanh, hạn 27/12, còn mấy ngày.
4. **Gợi ý hôm nay:** 2 bộ đề gợi ý. Nếu chưa xong nhiệm vụ, thẻ mờ đi và ghi "Xong nhiệm vụ để mở sao bộ đề".

### 4.4. Thông báo nhỏ (toast), ghi `star_toast {kind, delta, reason}`
- Được sao: "+{n} ⭐ {lý do}". Ví dụ: "+3 ⭐ Xong nhiệm vụ hôm nay".
- Chạm trần: "Hôm nay em đủ 9 sao luyện đề rồi. Làm tiếp vẫn được, mai lại có sao nhé."
- Bắt đầu bộ đề khi chưa xong nhiệm vụ: hộp nhắc trước khi vào bài, "Bộ này chưa có sao vì em chưa xong nhiệm vụ hôm nay", hai nút [Làm nhiệm vụ trước] / [Vẫn làm bộ này].
- Bộ không đủ 70% câu mới: "Bộ này nhiều câu em làm rồi nên chưa có sao. Thử bộ gợi ý nhé."
- Đủ 4 ngày trong tuần: "+{mission_week} ⭐ Em làm đủ 4 ngày tuần này!"
- Câu kiểm sai: **không hiện thông báo trừ sao**. Chỉ hiện "Phần này mình luyện lại nhé".

### 4.5. Màn kết thúc nhiệm vụ (bổ sung cho bản 2)
- "Hôm nay em làm {n} câu mới, {k} phần tiến bộ."
- "Tuần này: {d}/4 ngày."
- Lời nhắc viết 3 câu ra giấy (đã có ở bản 2).
- Nút "Làm bộ đề gợi ý (+{exam_set_rec} ⭐)".

## 5. Trang chị (`chi.html`)
1. **Luật sao:** bảng đọc `reward_rules`, sửa được số sao, trần ngày, tỉ giá. Mỗi lần sửa ghi `rules_edit {kind, from, to}`. Sửa luật thì màn 4.1 **không** hiện lại; chỉ khi đội tăng `version` mới hiện.
2. **Nút sao giấy:** "Đã nhận bài viết" (theo em × ngày) và "Đã làm đủ đề thi thử" (theo buổi).
3. **Mục tiêu:** tiến độ mục tiêu tuần của từng em; mục tiêu lớp; sửa các mốc trong `week_goals`, `class_goal`.
4. **Sao trong tuần:** mỗi em × loại sao, để chị thấy sao đang chảy về đâu (nhiệm vụ, bộ đề, giấy).

## 6. Sự kiện mới cần ghi
`rules_changed`, `rules_ack`, `recommend_shown {skills}`, `set_start {recommended: bool}`, `star_toast`, `week_goal_done`, `goal_view {which}`, `rules_edit`.

## 7. Điều kiện xong (test)
1. **Nhiệm vụ:**
   - đủ 4 điều kiện → +3, làm lại cùng ngày không cộng;
   - thiếu câu kiểm, hoặc dưới 8 câu và dưới 8 phút, hoặc ≥ 20% làm vội → 0;
   - đủ ngày thứ 4 trong tuần → +5 một lần;
   - qua tuần mới thì đếm lại từ đầu.
2. **Bộ đề:**
   - chưa xong nhiệm vụ → 0 kèm lời nhắc;
   - đã xong nhiệm vụ, bộ gợi ý, ≥ 70% câu chưa từng gặp → +3;
   - cùng điều kiện nhưng bộ tự chọn → +1;
   - bộ gợi ý mà < 70% câu mới → 0;
   - cộng bộ đề và ôn quá 9 sao trong ngày → các lần sau được 0, có ghi lịch sử;
   - không còn sao cho đúng ≥ 80%.
3. **Ôn:** câu ôn là câu tự gõ chưa gặp và nằm trong phần câu kiểm; sai → không trừ sao, mục tụt mức.
4. **Giấy:** xác nhận → cộng mức 2, mức 3, phiếu cuối; sửa sau xác nhận làm một mục lên mức 2 → cộng ngay; chạy lại không cộng trùng.
5. **Đổi tỉ giá:**
   - số dư mỗi em nhân đôi đúng một lần;
   - yêu cầu đổi đang chờ nhân đôi;
   - giá quà tính lại;
   - chạy lại không đổi gì.
6. **Màn 4.1:** hiện một lần, có `rules_ack`, xem lại được trong trang Quà. Mọi con số lấy từ bảng luật: đổi một số trong `reward_rules` thì chữ trên màn đổi theo.
7. **Mục tiêu lớp:** em chỉ thấy số của mình và số chung của lớp, không thấy số của từng bạn khác.

## 8. Ước lượng để chị kiểm tra sau 1 tuần
- **Em làm đều mỗi ngày:** khoảng 60–75 sao một tuần, tức 120.000–150.000đ.
  - nhiệm vụ 15
  - đủ tuần 5
  - bộ đề và ôn 25–35
  - giấy 15–20
- **Em chỉ làm bộ tự chọn, không làm nhiệm vụ:** gần như 0 sao từ bộ đề.
- **Cần xem lại luật nếu sau tuần 16–22/12:**
  - sao bộ đề chiếm > 60% tổng sao web;
  - **hoặc** có em đạt trần 9 sao luyện đề mỗi ngày mà không có mục nào lên mức 2.
