# Deploy web ôn HK1 Tiếng Anh 6 (P0.5)

## Kiến trúc: không có server riêng
- **Vercel** chỉ phục vụ file tĩnh trong `anh6/web/` (`index.html`, `vercel.json`, `robots.txt`). Không build, không server.
- **Supabase** (project `bjgxvifobtxvvsecmgva`) là toàn bộ backend: bảng + hàm `anh_*` (RPC) trong database. Trình duyệt em gọi thẳng Supabase bằng khoá **publishable** (được phép công khai). Khoá service/mật khẩu database **không bao giờ** nằm trong repo hay web.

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

## 2. Link cho từng em
Link có dạng `https://<địa-chỉ-vercel>/?t=<token>` (em CLC thêm `&clc=1`). Token nằm trong bảng `students` (chỉ chị đọc được).
Cách lấy (trước khi có trang chị): Supabase → **SQL Editor** → chạy:
```sql
select code, 'https://<địa-chỉ-vercel>/?t=' || token || case when clc then '&clc=1' else '' end as link
from students where active order by code;
```
Gửi riêng từng link qua Zalo. Dặn em mở trên **đúng máy đã làm bản cũ** để bài tự chuyển lên.
Lộ link: chạy `select anh_rotate_token('A6-0x');` khi đăng nhập là chị — hoặc tạm thời trong SQL Editor:
`update students set token = replace(gen_random_uuid()::text,'-','') where code = 'A6-0x';` rồi gửi link mới.

## 3. Kiểm tra sau deploy (bằng em test A6-99)
1. Mở link của A6-99 trên điện thoại (Chrome Android) → thanh địa chỉ không còn `?t=` → góc dưới hiện "Đã lưu".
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
- Đã chạy trên project thật: `100`–`140` và `seed.prod.sql` (07/12/2026).

## 6. Việc còn lại
- `chi.html` (trang chị: đăng nhập, ma trận, sao/quà, tạo link, copy dữ liệu gộp, nhập JSON Zalo) — để sau theo chị dặn.
- Backup hằng đêm (`.github/workflows/backup.yml`) + CI.
- Đổi mật khẩu database (đã dán vào chat): Supabase → Project Settings → Database → Reset database password, rồi cập nhật `.env.local`.
