# Câu mở đầu dán vào Claude Code

Chuẩn bị:
1. Tạo repo GitHub private trống tên `lop-chi-nam` (repo chung với web Toán; nếu đã có thì dùng repo đó). Giải nén gói này vào **gốc** repo: ra `CLAUDE.md`, `KICKOFF.md` và thư mục `anh6/`. Nếu gốc đã có `CLAUDE.md` của Toán thì dán nội dung `CLAUDE.md` này vào cuối file đó.
2. Để thêm `toan7-web.zip` **bản 2** (gói web Toán gửi lúc 22:00 ngày 07/12, có `chi.html`) vào cùng thư mục.
3. Nên có thêm `p1-technical-plan.md` (tải từ project) để Claude Code biết P1 sẽ dùng lại gì.

Dán nguyên đoạn dưới vào Claude Code:

```
Đọc CLAUDE.md và anh6/PLAN.md, đọc hết rồi mới làm.
Việc: đưa web ôn HK1 Tiếng Anh 6 (legacy/anh6-on-hk1.html) lên bản P0.5 production theo PLAN.md: dùng chung database Supabase với web Toán (giải nén toan7-web.zip, đọc supabase/schema.sql, web/chi.html, src/sync.js trước khi viết migration; không sửa bảng/hàm của Toán), thêm bảng và hàm cho sao, quà, đổi quà; log mọi hành động theo danh mục sự kiện; trang chi.html cho tôi đăng nhập; deploy Vercel; test đầy đủ (golden, pgTAP, e2e).
Làm theo mốc M1 → M4 (PLAN mục 11), hạn cuối thứ Năm 10/12, 22:00.
Bắt đầu bằng: (1) tạo golden test từ bản legacy; (2) báo tôi danh sách tôi cần đưa (GitHub, Vercel, Supabase) và hỏi tôi chọn cách (a) đưa access token để bạn chạy migration, hay (b) bạn xuất một file SQL để tôi tự dán.
Hết mỗi mốc thì chạy toàn bộ test, commit, báo tôi ngắn gọn bằng tiếng Việt.
```
