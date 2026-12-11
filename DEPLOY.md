# Deploy web ôn HK1 Tiếng Anh 6 (P0.5)

## Kiến trúc: không có server riêng
- **Vercel** chỉ phục vụ file tĩnh trong `anh6/web/` (`index.html`, `vercel.json`, `robots.txt`). Không build, không server.
- **Supabase** (project `bjgxvifobtxvvsecmgva`) là toàn bộ backend: bảng + hàm `anh_*` (RPC) trong database. Trình duyệt em đăng nhập Supabase Auth rồi gọi thẳng các hàm bằng phiên đăng nhập + khoá **publishable** (được phép công khai). Khoá service/mật khẩu database **không bao giờ** nằm trong repo hay web.

## 1. Vercel (làm một lần, ~5 phút)
1. vercel.com → **Add New… → Project** → Import Git Repository → chọn `jamesngzz/eng-tutor`.
2. Ở màn cấu hình:
   - **Framework Preset:** `Other`
   - **Root Directory:** bấm Edit → chọn `anh6/web`
   - **Build Command:** để trống (tắt Override nếu có) · **Output Directory:** để trống · **Install Command:** để trống
   - **Environment Variables:** không cần.
3. Bấm **Deploy**. Xong sẽ có địa chỉ dạng `https://eng-tutor-xxxx.vercel.app`.
4. (Nên làm) Settings → **Deployment Protection**: tắt "Vercel Authentication" cho Production, nếu không em mở link sẽ bị bắt đăng nhập Vercel.
5. Từ giờ mỗi lần push lên nhánh `main`, Vercel tự deploy lại.

## 2. Tài khoản của các em (Supabase Auth)
Em vào web bằng **mã + mật khẩu** (không còn link riêng). Mỗi em là một user trong Supabase → Authentication → Users,
email giả `<mã thường>@anh6.example.com` (ví dụ `a6-01@anh6.example.com`; không dùng email thật của em, không gửi email nào).
Em chỉ gõ mã ngắn: `01` (hoặc `1`, `A6-01`) + mật khẩu. Đăng nhập một lần, máy nhớ; nút "Đăng xuất" ở cuối trang chủ.
- Mật khẩu ban đầu: file `passwords.local.txt` trên máy (không commit). Gửi **riêng** từng em qua Zalo.
- Em quên mật khẩu / lộ mật khẩu: Authentication → Users → chọn user → **Reset password** (đặt mật khẩu mới) → gửi lại em.
- Thêm em mới: tạo user `a6-0x@anh6.example.com` (tick Auto Confirm) → SQL Editor: `insert into students(code, user_id) select 'A6-0x', id from auth.users where email = 'a6-0x@anh6.example.com';`
  (hoặc chạy `python3 anh6/tools/create_student_users.py` sau khi thêm dòng `students`).
- **Nên tắt đăng ký công khai:** Authentication → Sign In / Providers → tắt "Allow new users to sign up". (Người lạ tự đăng ký cũng không vào được dữ liệu vì không gắn với em nào, nhưng tắt cho sạch.)

## 3. Kiểm tra sau deploy (bằng em test A6-99)
1. Mở web trên điện thoại (Chrome Android) → đăng nhập mã `99` + mật khẩu A6-99 → góc dưới hiện "Đã lưu".
2. Làm 3 câu bài dò.
3. SQL Editor: `select * from v_anh_activity;` không hiện A6-99 (view lọc em test); xem thô: `select kind, count(*) from events where student_code='A6-99' group by 1;` thấy `answer` = 3.

## 4. Sửa code rồi deploy lại
```
python3 anh6/build.py          # sinh anh6/web/index.html (cấu hình prod lấy từ anh6/config.prod.json)
python3 -m pytest anh6/tests   # cần `supabase start` cho phần e2e/db
supabase test db
git commit … && git push       # Vercel tự deploy
```
**Luôn chạy `build.py` trước khi commit**: Vercel phục vụ đúng file `anh6/web/index.html` đã commit.

## 5. Database
- Migration nằm trong `supabase/migrations/`. Chạy lên project thật: `supabase db push --db-url "$SUPABASE_DB_URL"` (chuỗi **Session pooler** trong `.env.local`, không commit). Máy không có IPv6 nên phải dùng pooler.
- Đã chạy trên project thật: `100`–`150`, `seed.prod.sql`, tài khoản 5 em (07/12/2026).
- **Chưa chạy:** `170_anh6_chi_views.sql` (view cho trang chị, chỉ thêm view, không đổi dữ liệu; chạy sau 160). Kiểm: đăng nhập trang chị thấy 4 em; `select count(*) from v_anh_chi_overview;` bằng tài khoản em/anon phải ra 0 dòng / bị chặn.
- **Chưa chạy:** `160_anh6_economy.sql` (luật sao nhớ lâu/phạt, trần 15, mục tiêu lẩu). Chạy migration rồi deploy web mới ngay sau đó (web cũ gửi sai `set_cid` nên bộ đề làm trên web cũ sẽ được 0 sao). Kiểm: `select kind, amount, daily_capped from reward_rules;` (kp_mastered 1, review 2 không trần, lapse −2), `select key, value from app_settings where key in ('daily_cap','team_goal');`. Đổi chỉ tiêu lẩu: `update app_settings set value = jsonb_set(value, '{stars_target}', '250') where key = 'team_goal';`

## 6. Trang theo dõi của chị (`chi.html`)
- Địa chỉ: `https://<tên-web>.vercel.app/chi.html` (gõ thẳng; web của em không có nút/link nào tới trang này). Cần migration `170` đã chạy.
- Đăng nhập bằng **email + mật khẩu tài khoản chị** trong Supabase → Authentication → Users (tạo user với email thật của chị, tick Auto Confirm). Email đó phải có trong bảng `teachers`: `insert into teachers(email, name) values ('<email chị>', 'Chị Trúc');`. Tài khoản khác (kể cả của em) đăng nhập vào chỉ thấy "Không xem được".
- Máy nhớ phiên; nút "Đăng xuất" ở góc trên. Trang tự làm mới mỗi 60 giây; nút "Làm mới" để tải ngay.
- Có: mục tiêu lẩu, ô cảnh báo đỏ/vàng, thẻ từng em (sao, thời gian, câu, hành vi, kiến thức, điểm dự đoán), bấm vào em → biểu đồ theo ngày, câu trả lời gần nhất, bản đồ kiến thức, câu sai nhiều nhất, lịch sử sao, đổi quà; lọc ngày/chế độ; tải CSV (từng em hoặc cả lớp). Chỉ xem, không sửa được gì.

## 7. Việc còn lại
- Trang chị phần ghi: duyệt quà, cộng/trừ sao, tạo em, nhập JSON Zalo — để sau theo chị dặn.
- Backup hằng đêm (`.github/workflows/backup.yml`) + CI.
- Đổi mật khẩu database (đã dán vào chat): Supabase → Project Settings → Database → Reset database password, rồi cập nhật `.env.local`.

## 11/12 · Migration 180 (chỉnh sao)
- Chạy `supabase/migrations/180_anh6_star_tuning.sql` lên project thật (`supabase db push --db-url "$SUPABASE_DB_URL"`, hoặc dán nội dung file vào SQL Editor rồi Run) **trước** khi deploy web mới (web mới chấm bộ theo luật mới để giải thích cho em).
- Kiểm: `select anh__cap('2026-12-14'), anh__cap('2026-12-20');` → 14, 12. `select value from app_settings where key in ('set_rules','daily_cap_schedule');`
- Đổi lịch trần: `update app_settings set value = '[{"from":"2026-12-14","cap":14},{"from":"2026-12-17","cap":13},{"from":"2026-12-20","cap":12}]' where key = 'daily_cap_schedule';`
