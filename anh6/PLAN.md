# Web ôn HK1 Tiếng Anh 6 → P0.5 production: kế hoạch kỹ thuật cho Claude Code

## 17/12/2026 · Bài xác nhận không lý thuyết (đã chốt benchmark với người dùng)

- Sau buổi trên lớp làm tốt khi có lý thuyết: từng mục làm **10 câu mới, đúng ngay >=9/10** để đạt xác nhận ban đầu. Không lý thuyết, gợi ý, từ điển hay làm lại; chỉ xem đáp án sau khi nộp đủ 10 câu. Không gộp accuracy các mục.
- `src/knowledge_check.js`: thẻ trên trang chủ, chọn mục đã học trong danh sách giao/luyện/kiểm hiện tại và hàng luyện; lưu bài đang làm, kết quả riêng trong `S.knowledgeChecks` qua cơ chế snapshot sẵn có. Không thay kết luận `solid` của bản 4 hay mức thạo trên giấy.
- `src/knowledge_check_items.js`: 120 câu tự gõ dành riêng, 10/mục cho BE, DO, PREP1, ADV, CONJ, ADJ, HOW, SUP, DBL, RWC, WF4, PHV. PHV/WF4 bám danh sách Unit 4 trong KPS. Các câu chỉ vào BYID/KC_ITEMS, không vào ITEMS nên luyện thường không tiêu mất câu kiểm. Khi bộ riêng còn đủ 10 thì ưu tiên lấy bộ riêng.
- Câu kiểm chỉ lấy câu chưa gặp trong lịch sử trên máy và danh sách server; không lấy câu của kho thi thử. Không đủ 10: không mở bài, không xác nhận. Bộ dự phòng dùng cùng tiêu chí câu tự gõ/ngữ âm của nhiệm vụ.
- Retention: từ **3 và 7 ngày tính từ lần confirm đạt**; mỗi lần vẫn cần 10 câu mới và >=9 đúng. Nếu lần retention đầu làm muộn, lần hai cách lần đầu ít nhất 4 ngày, tránh làm cả hai trong một buổi. Trượt: quay về bước confirm, chỉ thử lại sau ít nhất 24 giờ để ôn lại. Hoàn tất 2 lần thì hiển thị đã đạt hai lần retention. **Kho riêng hiện chỉ đủ một lần confirm/mục**; retention dùng câu mới còn lại của kho cũ, thiếu thì cần bổ sung nội dung trước khi mở, không giảm số câu hay dùng lại câu đã gặp.
- Sự kiện: `knowledge_check_start`, `answer` (`mode:web_check`, `check_id`, `check_stage`, `theory_visible:false`, không có `part`/`mission_id`), `knowledge_check_finish` (right/n, pass, answer_cids). Không có claim sao. Trang giáo viên hiển thị các lần nộp riêng trong chi tiết từng em. Không migration database; giữ cách chấm phía trình duyệt hiện có của P0.5.
- Kiểm tra: `node anh6/tests/check_knowledge.js` (120 đáp án đúng/sai qua engine thật, 9/10 vs 8/10, câu mới, trì hoãn đáp án, tiếp tục bài, payload, giới hạn thử lại, thiếu kho, lịch 3/7 ngày, retention trượt/hoàn tất); `python3 anh6/build.py`; `git diff --check`. Chromium bị hệ điều hành sandbox chặn khởi chạy; mở trang smoke `file://` bị chính sách URL trình duyệt từ chối. Chưa chạy được kiểm thử giao diện/full golden và chưa deploy.

---

Bản 2 · 07/12/2026 · Người đọc: Claude Code (làm), chị Nam (duyệt)
Quyết định gốc: D-019 (P0.5 Toán), D-020 (sao, quà), D-021 (dùng chung database, chị đã đồng ý), D-022 (P1 sau thi).
Hạn: **thứ Năm 10/12/2026, 22:00** (T-024).

---

## 0. Tóm tắt

**Vị trí trong lộ trình:**
- **Trước thi HK1:** cả Toán và Anh chạy bản **P0.5**: web tĩnh trên Vercel + Supabase, học sinh gọi RPC có kiểm tra mã.
- **Sau thi:** cả hai chuyển sang **P1** theo D-022 (`p1-technical-plan.md`): Next.js, máy chủ chấm lại, monorepo.

Tài liệu này chỉ làm P0.5 cho Anh. Không viết lại kiến trúc bây giờ, vì tách lại kiến trúc trước thi rồi sau thi port lần nữa là làm hai lần.

**Đầu vào:** `legacy/anh6-on-hk1.html`, 1 file 176 KB, chạy tốt. Gồm:
- 38 mục kiến thức (33 thường + 5 CLC);
- 265 câu dò và 174 câu dạng đề (tổng 439 câu), 5 bài đọc;
- engine chấm, giao diện, gamification, "Chị xem".

Dữ liệu hiện chỉ nằm trong localStorage máy em.

**Đầu ra:**
1. **Database:** dùng **chính schema v2 của web Toán** (`students`, `events`, `snapshots`, `teachers`, 3 hàm `log_events` / `save_state` / `load_state`).
   - 4 em Anh là 4 dòng `students` với `class = 'anh6-hk1'`.
   - Chỉ thêm 4 bảng cho phần Toán chưa có: `star_ledger`, `gifts`, `redemptions`, `student_priors`.
2. **Backend:** Postgres functions (RPC, security definer, kiểm tra token). Khoá anon không chạm được bảng nào. Không có server riêng.
3. **Frontend:** vẫn là một trang tĩnh. Nguồn tách thành vài file trong `src/` rồi gộp bằng `build.py`, giống cách web Toán đang làm. Thêm:
   - module đồng bộ;
   - đưa phần "Chị xem" ra trang riêng `chi.html`, đăng nhập Supabase Auth (cùng tài khoản với `chi.html` của Toán);
   - rút ghi chú về từng em khỏi file gửi cho em.
4. **Log mọi hành động** theo danh mục sự kiện (mục 5), chống trùng bằng `cid`, có hàng chờ khi mất mạng.
5. **Sao và đổi quà do database quyết định**, client chỉ "xin".
6. **Kiểm thử:**
   - golden test chứng minh engine chấm không đổi;
   - pgTAP cho mọi hàm;
   - e2e Playwright trên Supabase local;
   - CI;
   - backup hằng đêm.

**Nguyên tắc số 1: không đổi hành vi học.** Engine chấm, luật dò (D-014), nội dung câu, luật sao (D-020), chữ trên giao diện giữ nguyên.

---

## 1. Các điểm chốt

| Câu hỏi | Chốt | Vì sao |
| --- | --- | --- |
| Hai môn có cần hai bộ bảng riêng không? | **Không.** Dùng chung bảng của Toán; mỗi em Anh là một dòng `students` (`class='anh6-hk1'`). `events` và `snapshots` vốn đã tách theo mã em, nên dữ liệu hai môn tự tách. Chỉ thêm bảng cho thứ Toán chưa có | Một chỗ đăng nhập, một chỗ xem; thêm môn không phải tạo bảng; P1 nhập lại một nguồn duy nhất |
| Sao và quà có đi qua `events` / `snapshots` như gợi ý của chat Toán không? | **Không**, dùng bảng riêng `star_ledger`, `gifts`, `redemptions` | Nếu để trong snapshot, client tự quyết số sao. Đổi quà cần trạng thái do chị duyệt và khoá chống vượt số dư. P1 cũng dùng ledger (`spin_ledger`), nên khái niệm khớp |
| Em vào bằng gì? | **Link riêng `?t=<token>`**, như Toán. Bộ chọn mã 01–04 chỉ còn ở chế độ không có link (máy riêng, như bản cũ). Mất link thì chị tạo lại link trên `chi.html` | Chỉ gõ "03" mà vào được database thì em 01 làm bài và tiêu sao của em 03. PIN để P1 (D-022 mục 12.5) |
| "Chị xem" | Ra `chi.html` riêng, cần đăng nhập. `PAPER` (ghi chú bài giấy) và `STUDENTS` (nghi vấn) chuyển vào database; `load` trả về cho mỗi em chỉ phần của em đó | Hiện file gửi cho em nào cũng chứa ghi chú về cả 4 em |
| Có viết lại bằng Vite / Next.js không? | **Không ở P0.5.** Next.js là việc của P1 (D-022) | Tránh refactor hai lần và tránh làm hỏng phần chấm 2 tuần trước thi |

---

## 2. Kiến trúc P0.5

```
Em (điện thoại/laptop)                         Chị (laptop)
 https://<anh6>.vercel.app/?t=TOKEN             https://<anh6>.vercel.app/chi.html
   │ index.html (1 file, gộp từ src/)              │ Supabase Auth (email của chị)
   ▼ POST /rest/v1/rpc/<fn>  (anon key + token)   ▼ JWT → RLS select + RPC giáo viên
 ┌───────────────── Supabase (project của web Toán, dùng chung) ──────────────────┐
 │ Bảng v2 của Toán: teachers · students · events · snapshots                      │
 │ Thêm (Anh, P0.5): star_ledger · gifts · redemptions · student_priors ·          │
 │                   reward_rules · app_settings                                   │
 │ RPC v2 của Toán (giữ nguyên): log_events · save_state · load_state ·            │
 │                   is_teacher · create_student                                   │
 │ RPC thêm (anon, token): anh_boot · anh_claim_stars · anh_add_gift ·             │
 │                   anh_delete_gift · anh_request_redeem · anh_cancel_redeem      │
 │ RPC thêm (giáo viên): anh_adjust_stars · anh_decide_redemption · anh_upsert_gift│
 │                   anh_set_flags · anh_set_priors                                │
 │ View thêm: v_anh_answers · v_anh_kp_status · v_anh_star_balance                 │
 └─────────────────────────────────────────────────────────────────────────────────┘
```

- **Hai web:** Toán và Anh là hai project Vercel riêng, dùng chung một Supabase.
- **Múi giờ:** mọi luật theo ngày tính theo `Asia/Ho_Chi_Minh`.
- **Không cần Render hay Railway.** Claude API (D-016) để Edge Function ở P1.

---

## 3. Repo

```
lop-chi-nam/                      # repo GitHub private CHUNG (đã thống nhất với chat Toán; P1 thêm apps/web vào đây)
  CLAUDE.md  DEPLOY.md
  anh6/PLAN.md                    # file này
  # Phần Anh P0.5 nằm trong anh6/; supabase/ ở gốc repo, dùng chung
  anh6/legacy/
    anh6-on-hk1.html              # bản gốc, KHÔNG sửa; dùng sinh golden
    tests/t2.py t3.py t4.py       # Playwright cũ: luồng dò, CLC, gamification
  anh6/src/                       # cắt từ legacy theo khối, giữ nguyên code
    shell.html                    # <head>, CSS, khung
    content.js                    # PARTS, SKILLS, PASSAGES, GLOSS, ITEMS, KPS, câu dò…
    engine.js                     # norm, stripCtx, grade, classify, needSecond, predict, plan9…
    app.js                        # màn hình học sinh (onboarding, home, dò, luyện, quà, sổ…)
    sync.js                       # MỚI: token, anh_boot, hàng chờ, log_events, save_state
    rewards.js                    # MỚI: thay ledger/giveStars/redeem/saveGift bằng RPC
    chi.js                        # MỚI: trang chị (từ teacher(), tCopyAll… của legacy)
  anh6/build.py                   # gộp src → web/index.html và web/chi.html, chèn CONFIG
  anh6/web/                       # thư mục Vercel deploy (sinh ra)
    index.html  chi.html  vercel.json
  supabase/
    migrations/
      000_toan_v2.sql             # chép nguyên schema.sql v2 của Toán (chỉ dùng cho local/test)
      100_anh6_rewards.sql
      110_anh6_rpc.sql
      120_anh6_views.sql
    seed.local.sql                # local: teacher test, 4 em giả + A6-99
    seed.prod.sql.example         # chị chạy 1 lần trên project thật
    tests/*.test.sql              # pgTAP
  anh6/tests/
    golden/make_golden.py golden.json test_golden.py
    e2e/*.py                      # Playwright Python (nối tiếp t2/t3/t4)
  .github/workflows/ci.yml backup.yml
```

---

## 4. Database

### 4.1. Việc bắt buộc trước khi viết migration
1. Lấy **`toan7-web.zip` bản 2** (gửi lúc 22:00 ngày 07/12) từ chị. Đọc `supabase/schema.sql`, `web/chi.html`, `src/sync.js`, `DEPLOY.md`.
2. Theo `p1-technical-plan.md` mục 1.3, schema v2 có:
   - `students(code, token, class, active)`;
   - `events(student_code, cid, sid, ts, kind, payload)`;
   - `snapshots`, `teachers`;
   - hàm `log_events`, `save_state`, `load_state`, `is_teacher`, `create_student`;
   - view `v_answers`, `v_activity`.

   **Đối chiếu với file thật.** Chỗ nào khác thì theo file thật và ghi vào `PLAN.md` mục "Ghi chú triển khai".
3. **Chỉ thêm, không sửa** bảng hay hàm của Toán:
   - Migration Anh không `alter` hay `drop` gì của Toán.
   - Nếu buộc phải sửa (ví dụ `token` lưu dạng thô mà mình muốn băm): **không sửa ở P0.5**, ghi lại cho P1.
   - pgTAP phải có test hồi quy cho 3 hàm của Toán.
4. **Project Supabase thật:**
   - Nếu chị đã chạy schema v2 (T-016): chỉ chạy migration `1xx`.
   - Nếu chưa: chạy `000` (chính là schema v2 của Toán) rồi `1xx`. Báo chat Toán là project đã có.

### 4.2. Bảng thêm (tham chiếu `students.code`, vì schema v2 dùng `code` làm khoá)

```sql
create table app_settings (app text, key text, value jsonb, primary key (app, key));
-- 'anh6-hk1': daily_cap=20, star_vnd=4000, set_n=10, own_gift_limit=20, gift_hosts=[...]

create table reward_rules (
  app text, kind text, amount int not null, daily_capped boolean not null,
  evidence_kind text,                 -- loại event bắt buộc đã có trong events
  primary key (app, kind)
);
-- 'anh6-hk1' theo D-020:
-- diag 5 (không trần, cần diag_finish) · clc 5 (không trần, cần clc_finish)
-- kp_mastered 2 (trần, cần kp_mastered) · exam_set 2 (trần, cần set_finish)
-- exam_set_bonus 1 (trần, cần set_finish có first_pct >= 0.8) · review 1 (trần, cần review_done ok)

create table star_ledger (             -- Toán dùng lại cho lượt quay với app='toan7-hk1' (D-022)
  id uuid primary key default gen_random_uuid(),
  student_code text not null references students(code),
  app text not null,                  -- 'anh6-hk1' | 'toan7-hk1'
  delta int not null, requested int,
  kind text not null,                 -- 'class_start' | 'class_adjust' | kind trong reward_rules | 'legacy'
  reason text not null,               -- chữ hiện trong "Lịch sử sao"
  reason_key text not null,           -- 'diag' 'clc' 'kp:SVA' 'set:<cid>' 'review:SVA:2' 'adj:<uuid>' 'start'
  created_by text not null check (created_by in ('student','teacher','system')),
  created_at timestamptz not null default now(),
  unique (student_code, app, reason_key)
);

create table gifts (
  id uuid primary key default gen_random_uuid(),
  app text not null,                  -- 'anh6-hk1'
  owner_code text references students(code),   -- null = quà của chị
  name text not null check (char_length(name) <= 80),
  url text, emoji text, price_vnd int, stars int not null check (stars > 0),
  url_ok boolean not null default true,
  active boolean not null default true, sort int not null default 0,
  created_at timestamptz not null default now()
);

create table redemptions (
  id uuid primary key default gen_random_uuid(),
  student_code text not null references students(code),
  app text not null,
  gift_id uuid not null references gifts(id),
  gift_snapshot jsonb not null,       -- tên, link, sao tại lúc xin
  stars int not null,
  status text not null default 'pending' check (status in ('pending','given','cancelled')),
  requested_at timestamptz not null default now(),
  decided_at timestamptz, note text
);

create table student_priors (           -- chỉ em đó (qua anh_boot) và chị đọc được
  student_code text primary key references students(code),
  suspect_kps text[] not null default '{}',    -- từ STUDENTS của legacy
  paper jsonb not null default '[]'             -- các dòng PAPER của em này
);
```

**Số dư sao** (theo từng `app`) = `sum(star_ledger.delta)` − `sum(redemptions.stars where status in ('pending','given'))`.

Bảng `star_ledger`, `gifts`, `redemptions` đặt tên chung (không có tiền tố `anh_`) và có cột `app`, vì Toán dùng lại ở P1. Hàm thì có tiền tố `anh_`.

**Sao trên lớp:**
- Sao đầu kỳ ghi một lần: `kind='class_start'`, `reason_key='start'`. A6-01 51, A6-02 39, A6-03 24, A6-04 40.
- Sau đó chị cộng/trừ bằng `anh_adjust_stars`, kèm lý do.

> **Quy tắc vận hành mới (in lên `chi.html`):** quà em đổi trên web đã tự trừ sao. Chị chỉ bấm "Đã trao", **không** trừ thêm sao trên lớp. Nút "Cộng/trừ sao" chỉ dùng cho sao kiếm hoặc tiêu ngoài web.

**Cờ CLC:**
- Nếu `students` có cột jsonb dùng được thì lưu ở đó.
- Nếu không, lưu `app_settings('anh6-hk1', 'clc_codes')` dạng mảng mã.
- `anh_boot` trả `clc: true/false`. Link của em CLC vẫn có `&clc=1` như cũ.

### 4.3. Quyền
- **RLS:** bật cho mọi bảng mới; không có policy cho `anon`.
- **Giáo viên:** `select` khi `is_teacher()` (dùng hàm của Toán).
- **Hàm:** mọi hàm mới đều `security definer`, `set search_path = public, pg_temp`, `revoke execute … from public`, rồi `grant` đúng vai trò. Hàm giáo viên kiểm tra `is_teacher()` ở dòng đầu.
- **View:** `with (security_invoker = true)`.
- **Supabase Auth:** tắt đăng ký công khai, chỉ tài khoản email của chị.
- **Khoá:** client chỉ có khoá anon/publishable; khoá service không nằm trong repo hay client.

---

## 5. Danh mục sự kiện

### 5.1. Envelope
Dùng đúng định dạng `log_events` của Toán bản 2: `cid` (uuid client sinh, chống trùng), `sid` (phiên), `ts`, `kind`, `payload`. Đối chiếu `src/sync.js` của Toán, chép cùng cách gom, gửi, `keepalive`.

Mọi `payload` có thêm:
- `app: 'anh6-hk1'`;
- `v` (git sha lúc build);
- `cv` (CONTENT_VERSION = hash của `content.js`).

### 5.2. Các kind

| kind | payload | Khi nào |
| --- | --- | --- |
| `open` / `close` / `vis` | ua, viewport, clc, where / reason / `s`, `away_ms` | mở, đóng, ẩn/hiện tab |
| `onboarding_step`, `nick_set`, `where_set` | step / nick / where | |
| `view` | screen (home, gifts, notes, words, history, menu, theory) | mỗi màn |
| `diag_start` | order [kp] | bắt đầu Bước 1 |
| **`answer`** | xem 5.3 | **mỗi lần nộp một câu**, mọi chế độ |
| `diag_kp_result` | kp, status (VUNG/AU/CHUA/HONG), probes [{id, out}] | chốt kết luận một mục |
| `diag_finish` | counts, active_ms | xong Bước 1 |
| `clc_unlock` / `clc_start` / `clc_finish` | source / — / counts | |
| `kp_mastered` | kp | đúng ngay 3 lần |
| `review_scheduled` / `review_done` | kp, stage, due / kp, stage, ok | |
| `flag` | kp, id, reason | |
| `set_start` / `set_finish` | set_cid, skill, n / set_cid, done, first, first_pct | bộ dạng đề |
| `theory_open`, `solution_view` | kp hoặc skill / id | |
| `word_lookup` | passage, word, gloss | "Em không biết nghĩa 1 từ" |
| `note_saved` | kp hoặc skill, example | Sổ kiến thức |
| `predict` | score, parts, plan9 | khi điểm dự đoán đổi |
| `plan9_click`, `nudge_shown`, `nudge_action` | action / kind, context / kind, choice | |
| `pause`, `resume` | context | "Tạm nghỉ" |
| `gift_view` | gift_id | |
| `export_zalo` | — | nút dự phòng |
| `legacy_import` | attempts, stars | chuyển dữ liệu bản cũ |
| `error` | msg, stack (≤ 2 KB), screen | `window.onerror` / `unhandledrejection` |

Việc thêm quà, đổi quà và nhận sao nằm ở bảng riêng, do RPC ghi. Client vẫn log `gift_view` / `view` để biết em xem gì.

### 5.3. `answer`
```json
{ "mode": "diag|kp|exam|review", "id": "<item id>", "kp": "SVA", "skill": "G_PS", "set_cid": null,
  "q": "<đề như em thấy>", "key": "<đáp án chuẩn>",
  "resps": ["he go", "he goes"], "out": "R|G|F|W|U",
  "first": false, "correct": true, "cause": "Quên -s/-es (he/she/it)", "typo": false, "unsure": false,
  "hints": 1, "sol": false, "self": "K|B|A|D|null",
  "active_ms": 18400, "wall_ms": 25100, "tabs": 1, "where": "nha" }
```
- Tên trường bám theo `S.attempts` của legacy, để `v_anh_answers` và `chi.html` dùng lại logic cũ.
- **Sửa lỗi đo thời gian:** legacy tính `ms = now() - t0`, gồm cả lúc ẩn tab. Bản mới đo `active_ms`, trừ thời gian tab ẩn và các khoảng không thao tác quá 60 giây; vẫn giữ `wall_ms`. Điểm số và luật dò không dùng thời gian, nên không ảnh hưởng golden.

### 5.4. View
- `v_anh_answers`: mỗi dòng một câu, đọc từ `events` với `kind='answer'` của các em `class='anh6-hk1'`.
- `v_anh_kp_status`: kết luận mới nhất mỗi em × mục, kèm thạo hay chưa.
- `v_anh_star_balance`: số dư, sao đang giữ cho yêu cầu đổi, sao luyện tập kiếm hôm nay.
- Dùng lại `v_activity` của Toán (lọc theo `class`).

---

## 6. RPC

### 6.1. Kiểm tra token
- Viết **cùng cách** hàm của Toán đang kiểm tra (tìm `students` theo token, `active = true`, đúng `class = 'anh6-hk1'` với hàm `anh_*`).
- Sai thì trả lỗi `invalid_token`, không nói lý do.
- Ghi `log_events`, `save_state`, `load_state`: **dùng thẳng hàm của Toán**.

### 6.2. Học sinh (`anon`)

| Hàm | Làm gì |
| --- | --- |
| `anh_boot(p_token)` | Trả `{ code, clc, priors (của em này), stars {balance, held, today_practice, recent[30]}, gifts (của chị + của em), redemptions, settings, server_time }`. State thì client gọi `load_state` của Toán |
| `anh_claim_stars(p_token, p_kind, p_reason_key, p_evidence_cid)` | Lấy `amount` từ `reward_rules`: **client không gửi số sao**. Nếu luật có `evidence_kind`: bắt buộc tồn tại event `p_evidence_cid` của em này, đúng kind (và khớp kp/set/first_pct nếu cần). Trần ngày theo giờ VN chỉ tính các kind `daily_capped`. `insert … on conflict (student_code, app, reason_key) do nothing`; trùng thì trả bản ghi cũ. Trả `{delta, requested, balance}` |
| `anh_add_gift(p_token, p_name, p_url, p_price_vnd)` | `stars = ceil(price / star_vnd)`. URL phải là `https`; `url_ok` = host thuộc `gift_hosts` (shopee.vn, s.shopee.vn, shp.ee, tiktok.com, vt.tiktok.com, lazada.vn). Tối đa 20 quà riêng |
| `anh_delete_gift(p_token, p_gift_id)` | Chỉ quà của em, không có yêu cầu `pending` |
| `anh_request_redeem(p_token, p_gift_id)` | Quà phải là của chị hoặc của em. Khoá `select … from students where code = … for update`, kiểm tra số dư ≥ sao, ghi `gift_snapshot` |
| `anh_cancel_redeem(p_token, p_id)` | Chỉ khi `pending` |

### 6.3. Giáo viên (`authenticated` + `is_teacher()`)
- `anh_adjust_stars(code, delta, reason)`: ghi `class_adjust`, `reason_key = 'adj:' || gen_random_uuid()`.
- `anh_decide_redemption(id, status, note)`: `given` hoặc `cancelled`.
- `anh_upsert_gift(...)` / ẩn quà: quà của chị.
- `anh_set_flags(code, clc boolean)`.
- `anh_set_priors(code, suspect_kps, paper)`: seed từ `STUDENTS` và `PAPER`.
- **Tạo em, tạo lại link:** dùng `create_student` và cách tạo link của Toán, không viết hàm mới.

### 6.4. Giới hạn
`log_events` theo giới hạn của Toán. Hàm `anh_*`: tối đa 30 lần mỗi phút mỗi em; đếm bằng một bảng nhỏ `rate_buckets`, hoặc bỏ qua nếu Toán đã có cơ chế chung.

---

## 7. Frontend

### 7.1. Tách nguồn (cơ học)
1. Cắt `legacy/anh6-on-hk1.html` thành `src/*` theo khối (mục 3). **Không đổi tên hàm, không dọn code, không đổi chữ.**
2. `build.py` gộp lại thành `web/index.html`.

   **Kiểm tra số 1:** chưa thêm gì mà bản gộp chạy `legacy/tests/t2.py`, `t3.py`, `t4.py` xanh, và golden khớp.

### 7.2. Sửa trong `app.js` / `rewards.js`
- **Bỏ khỏi bundle học sinh:** `teacher()`, `tCopyAll`, `tLoad`, `tDel`, `wipeAll`, `PAPER`, `STUDENTS`, `STARS_START`. `GIFTS` chỉ còn trong `seed.prod.sql`.
- **Sao:**
  - `ledger()` → số dư từ `anh_boot` / `anh_claim_stars`, cộng các claim đang chờ mạng (hiện "đang chờ").
  - `giveStars(n, why, key)` → `anh_claim_stars(kind, key, evidence_cid)`, đưa vào hàng chờ (idempotent theo `key`). `reason_key` dùng **đúng key cũ** để dữ liệu bản cũ không cộng trùng.
- **Quà:** `redeem`, `cancelRedeem`, `saveGift`, `delGift`, `allGifts` → RPC; **cần mạng**. Mất mạng thì hiện: "Cần có mạng để đổi quà. Bài làm của em vẫn được lưu."
- **Bộ chọn mã 01–04:** chỉ hiện khi không có token. Có thêm băng nhắc "Em mở bằng link chị gửi để bài được lưu cho chị xem nhé."
- **`exportData()` (gửi Zalo):** giữ làm dự phòng, chuyển vào cuối trang.
- **Điểm phát sự kiện:** gọi `emit(kind, payload)` tại đúng chỗ legacy đang thay đổi trạng thái: `kdRecord`, `record`, `kdFinish`, `clcStart`, `startSet`, `finishSet`, `lookWord`, `saveNote`, `onboarding`, `selfCode`, `showSolution`, `theory`, nudges.

### 7.3. `sync.js`
- **Vào bằng link:**
  1. Lấy `t` từ URL, lưu `localStorage['anh6_token']`.
  2. `history.replaceState` xoá token khỏi thanh địa chỉ. Link Zalo vẫn dùng lại được.
- **Mở web:**
  1. Gọi `anh_boot` và `load_state`.
  2. Server có state: dùng state server.
  3. Server chưa có state, nhưng máy còn `anh6hk1_v2` cùng `code`: hỏi em "Chị thấy bài em đã làm trên máy này. Đưa lên để không mất nhé?" rồi chạy chuyển dữ liệu (mục 8).
- **Mỗi thao tác:**
  1. Cập nhật `S`, lưu local ngay.
  2. Đưa sự kiện vào hàng chờ `anh6_q`.
  3. Gửi theo cùng nhịp như Toán bản 2 (2 giây sau thao tác, định kỳ 15 giây, `keepalive` khi `pagehide`).
  4. Thất bại thì lùi tối đa 60 giây.
- **`save_state`:** debounce 15 giây. Nếu hàm của Toán có cơ chế rev hoặc thời gian thì dùng theo. Nếu không: khi `load_state` thấy snapshot server mới hơn bản đang mở (so `updated_at`), báo "Em vừa làm trên máy khác, chị đã tải bài mới nhất". Sự kiện không bao giờ mất, vì nằm ở `events`.
- **Chỉ báo nhỏ ở góc:** "Đã lưu" / "Đang chờ mạng (n)". Không dùng hộp thoại.

### 7.4. `chi.html`
- **Đăng nhập** bằng Supabase Auth, cùng tài khoản với `chi.html` của Toán. Có link qua lại hai trang.
- **Lớp:** ma trận mục × em, port từ `teacher()` (● cho mục có nghi vấn, nhãn CLC). Bấm ô thì xem các câu dò và câu trả lời.
- **Từng em:** câu sai kèm nguyên nhân, từ đã tra, Sổ kiến thức, các bộ đề, điểm dự đoán (tính bằng chính `engine.js`), lần cuối gửi dữ liệu.
- **Sao & quà:**
  - Bảng số dư; "Cộng/trừ sao" (bắt buộc ghi lý do).
  - Yêu cầu đổi: Đã trao / Huỷ.
  - Quà của chị: thêm, sửa, ẩn.
  - Quà em tự thêm: link, giá, cờ host lạ, kèm nhắc "đối chiếu giá trước khi trao".
- **Link:** tạo em, tạo lại link (theo cách của Toán), copy link, tự thêm `&clc=1` cho em CLC.
- **Xuất:**
  - **"Copy dữ liệu gộp cho Claude"**: cùng định dạng `tCopyAll()` của legacy (`app: "anh6-hk1-class"`, `paper_07_12`, `kps`, `students[]` …), dựng từ `snapshots` + `events` + bảng sao. Skill `grammar-diagnostic-review` và task T-006 đang dựa vào định dạng này.
  - CSV câu trả lời.
- **Nhập dữ liệu cũ:** dán JSON Zalo của một em (mục 8).
- **Đầu trang:** em nào quá 2 ngày không gửi dữ liệu, hoặc có event `error` trong 24 giờ, thì tô đỏ.

### 7.5. `vercel.json`
- `Referrer-Policy: no-referrer`. **Bắt buộc**, vì link có token và em bấm link Shopee từ trang quà. Mọi link ngoài thêm `rel="noopener noreferrer"`.
- CSP:
  - `default-src 'self'`;
  - `connect-src https://<project>.supabase.co`;
  - Google Fonts cho Be Vietnam Pro;
  - `frame-ancestors 'none'`;
  - nếu còn handler inline thì cho `'unsafe-inline'`, ghi nợ cho P1.
- `X-Content-Type-Options: nosniff`; `X-Robots-Tag: noindex`; HTML `Cache-Control: no-cache`.

---

## 8. Chuyển dữ liệu bản cũ

Các em có thể làm trên file HTML từ tối 07/12 (T-018). Không được mất dữ liệu đó, và không được cộng sao trùng.

- **Tự động trên máy em:** đọc `anh6hk1_v2` (cùng `code`) rồi làm lần lượt:
  1. `save_state(S)`.
  2. **Sự kiện:**
     - mỗi `attempts[]` → event `answer`, `payload.legacy = true`, `ts` = `ts` cũ, `cid` = uuid v5 từ `(code, id, ts)` để chạy lại không trùng;
     - `kd.res` → `diag_kp_result`;
     - `words` → `word_lookup`;
     - `notes` → `note_saved`;
     - mốc làm xong → `diag_finish` / `clc_finish`.
  3. **Sao:**
     - mỗi `starLog` có `key` → `anh_claim_stars` với đúng `key` cũ;
     - mốc diag/CLC → `reason_key` `diag` / `clc`;
     - mục nào luật đòi bằng chứng thì dùng event vừa sinh ở bước 2.
  4. **Quà:** `myGifts` → `anh_add_gift`; `redeem` chưa huỷ → `anh_request_redeem`.
  5. Ghi cờ `legacy_imported` vào state và log `legacy_import`.
- **Chị nhập tay:** trên `chi.html`, dán JSON Zalo → chạy cùng logic ở client của chị, gọi RPC giáo viên (cần thêm `anh_import_legacy(code, json)` security definer nếu không mượn được token của em).
- **Fixture test:** state sinh ra từ `t2.py` / `t4.py`.

---

## 9. Kiểm thử (điều kiện để coi là xong)

1. **Golden:** `tests/golden/make_golden.py` mở `legacy/anh6-on-hk1.html` bằng Playwright, dump ra `golden.json`:
   - với **mọi** item: `grade(it, đáp án chuẩn)` và `grade(it, mỗi mẫu sai)`;
   - `norm` trên bộ chuỗi mẫu (viết tắt có và không có dấu nháy, hoa thường, khoảng trắng);
   - `classify` / `needSecond` cho mọi tổ hợp R/G/F/W/U × câu bấm nút / câu tự viết;
   - `predict` / `plan9` / `ledger` cho khoảng 10 state mẫu.

   `test_golden.py` chạy cùng đầu vào trên `web/index.html` sau khi build, kết quả **phải giống hệt**. Bộ golden này cũng là đầu vào parity cho P1.
2. **pgTAP** (`supabase test db`):
   - anon không select/insert được bảng nào;
   - token sai hoặc em `active = false` → `invalid_token`; token của em Toán không gọi được hàm `anh_*`;
   - `anh_claim_stars`:
     - thiếu bằng chứng → từ chối;
     - trùng `reason_key` → không cộng thêm;
     - client không chọn được số sao;
     - trần 20 sao/ngày đúng giờ VN (thử lúc 23:59 và 00:01);
     - diag/CLC không bị trần;
   - `anh_request_redeem`: không vượt số dư, kể cả hai yêu cầu song song; huỷ thì trả sao;
   - `anh_add_gift`: 85.000đ → 22 sao; URL `http://` bị từ chối; host lạ → `url_ok = false`;
   - **hồi quy Toán:** `log_events` (chống trùng `cid`), `save_state`, `load_state` chạy y như trước.
3. **e2e Playwright** (Supabase local + `web/`), nối tiếp `t2` / `t3` / `t4`:
   - link → giới thiệu → dò 33 mục với hồ sơ vững / ẩu / hổng → kết luận đúng;
   - CLC; mở CLC sau;
   - luyện chỗ hổng đến thạo → +2;
   - bộ đề 10 câu → +2 / +3;
   - tra từ, Sổ kiến thức;
   - thêm quà → xin đổi → chị trao trên `chi.html` → số dư đúng;
   - **mất mạng** (chặn route Supabase) → làm 10 câu → có mạng lại → đủ 10 event `answer`, không trùng;
   - **2 máy** cùng một em → không mất event;
   - nhập dữ liệu cũ → sao không cộng trùng;
   - bundle `index.html` **không chứa** chuỗi từ `PAPER` hay `STARS_START`;
   - không có lỗi console.
4. **CI** (`ci.yml`): build → golden → `supabase start` → pgTAP → e2e. Fail là chặn merge.

---

## 10. Triển khai và vận hành

### 10.1. Chị làm (khoảng 30 phút; Claude Code viết `DEPLOY.md` từng bước, kèm ảnh chụp chỗ cần bấm)
1. **Supabase:** dùng project của web Toán (T-016). Đưa cho Claude Code **một trong hai**:
   - (a) access token + project ref, để Claude Code chạy `supabase link` và `supabase db push`;
   - (b) không đưa gì: Claude Code xuất một file `anh6-migration.sql`, chị dán vào SQL Editor.
2. Chạy `seed.prod.sql`:
   - lớp `anh6-hk1`;
   - 4 em A6-01 … A6-04 (qua `create_student`);
   - 2 em CLC;
   - sao đầu kỳ;
   - 7 món quà;
   - priors;
   - em test A6-99.
3. **GitHub:** repo chung `lop-chi-nam`. **Vercel:** project mới cho Anh, import repo, thư mục gốc `anh6/web/`, điền URL và khoá anon (hoặc `build.py` chèn sẵn).
4. **Kiểm tra:** đăng nhập `chi.html` → lấy link A6-99 → mở trên điện thoại → làm 3 câu → thấy trong `v_anh_answers` → xin đổi một món → bấm "Đã trao" → số dư đúng.
5. **Gửi link** 4 em qua Zalo, dặn mở trên đúng máy đã làm bản cũ để bài tự chuyển lên.

### 10.2. Vận hành
- **Backup:** `backup.yml` chạy 02:00 giờ VN mỗi đêm, `pg_dump` bằng secret `SUPABASE_DB_URL`, lưu artifact 30 ngày. Gói Free có thể tạm dừng project khi lâu không dùng và không có backup tải về (Claude Code kiểm tra lại chính sách hiện tại); job này vừa backup, vừa giữ project hoạt động. P1 chuyển sang gói Pro theo D-022.
- **Lộ link:** tạo lại link trên `chi.html`.
- **Dữ liệu thử:** chỉ làm bằng A6-99. Mọi view Anh lọc bỏ A6-99.
- **Dữ liệu trẻ em:** chỉ mã và tên gọi em tự đặt; seed không chứa tên thật. Nên báo phụ huynh một câu là web lưu bài làm để chị theo dõi.

---

## 11. Mốc và định nghĩa xong

| Mốc | Hạn | Xong khi |
| --- | --- | --- |
| M0: chị chuẩn bị | T3 08/12, 12:00 | Đã đưa `toan7-web.zip` bản 2; chọn cách (a) hoặc (b) ở 10.1; có repo GitHub và Vercel |
| M1: tách nguồn + golden | T3 08/12, 18:00 | `build.py` ra `index.html` chạy `t2` / `t3` / `t4` xanh; golden khớp 100% |
| M2: database | T3 08/12, 23:00 | Migration `1xx` + pgTAP xanh trên local, gồm hồi quy 3 hàm của Toán |
| M3: đồng bộ + sao/quà server | T4 09/12, 23:00 | e2e mất mạng, 2 máy, nhập dữ liệu cũ, đổi quà xanh |
| M4: `chi.html` + deploy | T5 10/12, 22:00 | Chạy trên Vercel + Supabase thật; chị làm bước 10.1.4 thành công; 4 link sẵn sàng |

**Checklist (tất cả phải đúng):**
- [ ] Không sửa bảng hay hàm nào của Toán; hồi quy Toán xanh.
- [ ] Mọi bảng mới bật RLS; anon chỉ thực thi được hàm ở 6.2 và 3 hàm của Toán.
- [ ] Không có tên thật, khoá service hay ghi chú về em khác trong bundle học sinh.
- [ ] Golden khớp 100%; chữ trên giao diện giữ nguyên, vẫn xưng "chị".
- [ ] Mọi hành động ở 5.2 sinh đúng event; `v_anh_answers` đọc được ngay.
- [ ] Mất mạng không mất dữ liệu; gửi lại không trùng.
- [ ] Không cộng được sao bằng cách sửa client.
- [ ] "Copy dữ liệu gộp cho Claude" ra JSON cùng định dạng bản cũ.
- [ ] Backup chạy được ít nhất một lần; `DEPLOY.md` có cách khôi phục.
- [ ] Đã thử trên điện thoại Android thật (Chrome) và laptop.

## 12. Ngoài phạm vi (đừng làm) và cầu nối sang P1
- **Không làm:**
  - Next.js / React, máy chủ chấm lại, monorepo (P1, D-022);
  - đổi nội dung câu, luật dò, luật sao, giao diện;
  - PIN dự phòng (P1);
  - Edge Function gọi Claude API (D-016);
  - thông báo, bảng xếp hạng.
- **P1 sẽ dùng lại từ bản này:**
  - danh mục sự kiện mục 5 (nên giữ tên `kind` ổn định);
  - `star_ledger` (cùng mô hình `reason_key` idempotent với `spin_ledger`);
  - `gifts` / `redemptions`;
  - bộ golden làm parity;
  - script chuyển dữ liệu P0.5 → P1 của D-022 mục 8 cần thêm phần Anh.

## Ghi chú triển khai
(Claude Code ghi thêm vào đây khi làm: chỗ schema thật khác plan, nợ kỹ thuật, quyết định nhỏ.)

**M1 (07/12):**
- Tách `legacy` theo **khối dòng liền nhau**, không đổi thứ tự (các `const` cấp cao phụ thuộc thứ tự khai báo): `content.js` = dòng 155–788 (nội dung + `BYID`), `engine.js` = 789–1020 (tiện ích, `norm`/`grade`/`classify`/`needSecond`, chọn câu), `app.js` = 1021–1511 (gamification, `predict`/`plan9`, màn hình, phần chị, `home()`). `predict`/`plan9`/`ledger` tạm nằm trong `app.js` vì nằm giữa khối gamification; chuyển sang `engine.js`/`rewards.js` ở M3 khi `chi.js` cần dùng lại.
- `build.py --check-legacy`: bản gộp ở M1 giống **từng byte** file gốc.
- Golden (`tests/golden/probe.js`): 439 câu × (đáp án chuẩn + 10 biến thể gõ, mẫu sai + biến thể, mọi lựa chọn, A–D cho câu tìm lỗi, xếp theo thứ tự tile/đảo ngược, null) = 8.387 phép `grade`; `answerText`; 37 chuỗi `norm`; `stripCtx` cho mọi đáp án câu dò tự viết; `classify` trên 110 tổ hợp × (KP bấm nút, KP tự viết, null) và cho từng KP; `needSecond` mọi KP × R/G/F/W/U × typo; `predict`/`plan9`/`ledger` trên 12 state mẫu sinh bằng seed cố định. Chạy với giờ `Asia/Ho_Chi_Minh`.
- `legacy/tests/t2|t3|t4.py` không sửa; `tests/legacy_runner.py` chạy chúng trên file bất kỳ (thay URL, đường dẫn ảnh `/home/claude/...` của máy cũ, cố định `random` và `Math.random`). `test_legacy_flows.py` so kết quả in ra giữa legacy và build (che số epoch ms).
- Repo: chưa có `toan7-web.zip` bản 2 và `p1-technical-plan.md` trên máy → M2 (migration) chờ hai file này.

**Quyết định D-021b (chị Nam, 07/12) — thay D-021: Anh 6 dùng project Supabase RIÊNG, không dùng chung với Toán.**
- Lý do: Toán đang viết lại sang P1 (Next.js) và sẽ đổi bảng; dùng chung thì mỗi lần Toán đổi có thể phá web Anh trước thi.
- Hệ quả: mục 4.1 "đọc toan7-web.zip trước" và luật "không sửa bảng/hàm Toán", "hồi quy 3 hàm Toán" **không còn áp dụng**. Anh tự có đủ bảng trong schema `public` của project riêng, **chép đúng thiết kế schema v2 của Toán** (`legacy/toan7/supabase/schema.sql` bên repo Toán) để hai bên cùng kiểu: `students(code, token, class, active)`, `events(student_code, cid, sid, ts, kind, payload)` chống trùng `(student_code, cid)`, `snapshots`, `teachers(email)`, `is_teacher()`, `create_student()`. Ba hàm đồng bộ đặt tên `anh_log_events`, `anh_save_state`, `anh_load_state` (cùng chữ ký với hàm Toán) để mọi hàm anon đều có tiền tố `anh_`; pgTAP test cả ba.
- Không cần `000_toan_v2.sql`. Migration: `100_anh6_core.sql` (bảng v2-style + đồng bộ), `110_anh6_rewards.sql`, `120_anh6_rpc.sql`, `130_anh6_views.sql`.
- Giữ nguyên: RLS mọi bảng, anon chỉ gọi hàm học sinh, sao/quà do database quyết định, danh mục sự kiện, golden.
- Toán P1 (`TECH_PLAN.md` mục 1.3b, 4.0) đang giả định dùng lại `star_ledger`/`gifts` của Anh → cần báo chat Toán sửa. P1 muốn gộp thì chuyển dữ liệu Anh sang sau.

**M2 (07/12):** migration `100_anh6_core`, `110_anh6_rewards`, `120_anh6_rpc`, `130_anh6_views_seed`; pgTAP 65 test + test đổi quà song song (`anh6/tests/db`).
- `reason_key` dùng **đúng key legacy**: `diag`, `clc`, `mas:<KP>`, `set:<ts>`, `rev:<KP>:<stage>` (PLAN ghi `kp:SVA`, legacy thật là `mas:`). Mỗi kind có `key_pattern` trong `reward_rules`.
- Bằng chứng: event đúng `evidence_kind` của chính em đó, `payload.key = reason_key`, thêm kiểm `kp`/`stage`/`ok`/`n`/`first` theo kind. Bộ đề: **một** dòng ledger gồm 2 + 1 thưởng (`first ≥ ceil(0,8·n)`), giống `finishSet` legacy (một key, một toast); `exam_set_bonus` không xin riêng được.
- Vượt trần vẫn ghi dòng 0 sao kèm "(đủ trần 20 sao/ngày)" và key đã dùng thì không xin lại — đúng `ledger()` legacy.
- Dữ liệu chuyển từ bản cũ (`payload.legacy`, ts trước `legacy_cutoff` = 11/12 00:00 VN) tính trần theo ngày em làm thật để số sao khớp bản cũ. Nợ: client sửa được ts của event legacy trong khoảng đó; tối đa 20 sao/ngày cũ. P1 chấm lại trên máy chủ.
- **Giới hạn đã biết:** server chỉ kiểm có event bằng chứng hợp lệ, chưa chấm lại câu trả lời (việc của P1). Client bị sửa có thể tạo event giả, nhưng vẫn bị luật số sao, chống trùng key và trần ngày chặn.
- Quà: `stars` cho phép null (Kuromi "Chị đang định giá" — legacy hiện nhưng không đổi được) → `gift_no_price`. Link `http://` bị từ chối theo PLAN (legacy cho qua); link để trống vẫn được. Tên rỗng → "Quà em chọn", cắt 80 ký tự. Xoá quà riêng = ẩn (`active=false`) vì redemptions tham chiếu.
- Cờ CLC: cột `students.clc` (project riêng nên thêm cột được).
- Thêm hàm chị: `anh_set_start_stars`, `anh_hide_student_gift`, `anh_set_active`, `anh_teacher_{log_events,claim_stars,add_gift,request_redeem,save_state}` cho "Chị nhập tay" (mục 8).
- Giới hạn gọi: 60 lần/phút/em (`app_settings.rate_per_min`), PLAN ghi 30; nâng lên để nhập dữ liệu cũ không bị chặn.
- Seed sinh từ legacy bằng `anh6/tools/make_seed.py` → `seed.local.sql` (token cố định `tok-a6-0x`, chị test `chi@test.local`) và `seed.prod.sql` (chị sửa email + mã em CLC).

**M3 (07/12):**
- Cắt cơ học thêm: `private_notes.js` (PAPER+STUDENTS), `private_stars.js` (STARS_START), `gifts_legacy.js` (GIFTS), `teacher_legacy.js` (phần "Chị xem"), `boot_legacy.js` (`home();`). `build/legacy.html` ghép lại vẫn giống từng byte bản gốc (build.py tự kiểm mỗi lần).
- Bản em `web/index.html` = cùng thứ tự, thay khối riêng tư bằng stub (`stub_notes.js` chỉ giữ 4 mã cho bộ chọn mã; `stub_stars.js` rỗng), thêm `sync.js`, `rewards.js`, `boot.js`. build.py chặn nếu bản em chứa chuỗi cấm (PAPER, STARS_START, tCopyAll, service key…). **GIFTS giữ trong bản em** (không riêng tư) để chế độ không link vẫn đổi quà như cũ; có link thì thay bằng quà từ server.
- `sync.js`/`rewards.js` **không sửa code học**: "móc" (wrap) vào hàm có sẵn (`save`, `render`, `kdRecord`, `record`, `giveStars`, `ledger`, `redeem`…). Không có link → mọi hàm chạy y bản cũ (golden chạy trên cả 2 bundle; chỉ khác `ledger().start` vì bản em không có STARS_START).
- **Chị dặn 07/12:** bản em không có nút "Chị xem" (gỡ sau mỗi `render`); trang chị chỉ vào bằng URL `chi.html`. Khi có link cũng gỡ nút "Đổi mã em" (mã theo link).
- Sự kiện bằng chứng có `cid` cố định `ev:<reason_key>` → chuyển dữ liệu cũ và xin sao chạy lại không trùng. Sự kiện bản cũ: `lg:a:<id>:<ts>`, `lg:k:<kp>`, `lg:w:…`, `lg:n:<kp>`.
- `active_ms`: cộng khoảng giữa các thao tác (pointerdown/keydown/input) khi tab hiện, bỏ khoảng > 60 giây; `wall_ms` = như legacy.
- Migration `140`: `anh_save_state` trả `updated_at` (client so với `state_updated_at` của `anh_boot` để biết máy khác vừa lưu); số dư có `start`.
- Chữ giao diện giữ nguyên, kể cả toast đổi quà "Nhớ bấm Gửi kết quả cho chị." (giờ đã tự gửi — **hỏi chị** có bỏ câu này không). Chữ mới chỉ ở: băng nhắc khi không có link, chỉ báo góc "Đã lưu / Đang chờ mạng (n)", lời báo lỗi mạng/server (ERR_VI), hộp hỏi chuyển bài cũ.
- Link quà khi có link phải là https (server từ chối http); câu báo dùng lại chữ cũ "Link cần bắt đầu bằng https://".
- Nợ (P1): `plan9_click`, `nudge_*`, `pause/resume` chưa phát (nút inline trong HTML cũ, không móc được mà không sửa chữ/code); `vis` + `view` thay tạm. "Lịch sử sao" hiện `+-4` với dòng chị trừ sao (template cũ in `+${n}`). `exportData` vẫn ở chỗ cũ (PLAN muốn chuyển xuống cuối — giữ để không đổi giao diện).

**07/12 — đổi chữ (chị duyệt):** màn giới thiệu "lớp chị Nam" → "lớp chị Trúc". Mọi thay đổi chữ so với legacy ghi trong `APPROVED_TEXT` của build.py; build.py kiểm bản ghép cơ học = legacy + đúng các thay đổi đó.

**07/12 — chị chốt: bỏ link ?t=token, em đăng nhập Supabase Auth (migration 150).** Thay PLAN mục 1 "Em vào bằng gì" và 7.3.
- Mỗi em 1 user Auth, email giả `<mã thường>@anh6.example.com` (không email thật), `students.user_id`. Em gõ mã ngắn (`01`) + mật khẩu; client tự ghép email.
- Mọi hàm của em nhận diện bằng `auth.uid()` (`anh__student`); tham số `p_token` giữ cho khỏi đổi chữ ký nhưng bị bỏ qua. Lỗi mới: `not_logged_in`, `not_student`. **anon không thực thi được hàm nào.**
- Client gọi REST Auth trực tiếp (không thêm thư viện): đăng nhập password grant, lưu phiên `anh6_session`, tự gia hạn (refresh) khi sắp hết hạn hoặc gặp 401; mất mạng thì hàng chờ đợi.
- Không có phiên → màn đăng nhập (bỏ bộ chọn mã, chị chốt). "Đổi mã em" → "Đăng xuất" (cùng chỗ; cảnh báo nếu còn mục chưa gửi).
- `anh_create_student(code, clc, email)` gắn user có sẵn; bỏ `anh_rotate_token`. Tạo user trên project thật: `anh6/tools/create_student_users.py` (mật khẩu ngẫu nhiên → `passwords.local.txt`, không commit).
- **Phát hiện:** tự chuyển bài từ file HTML cũ chỉ chạy khi cùng địa chỉ web (localStorage tách theo origin). Bài các em làm trên file HTML gửi qua Zalo nằm ở origin khác → không tự chuyển được; cần "Gửi kết quả cho chị" (JSON) + chị nhập tay (màn nhập trong chi.html, đang để sau).

**07/12 tối — chị chốt (không cần duyệt từng thay đổi):** được đổi giao diện, chữ, luật sao/kinh tế thưởng; A6-01 thành em CLC. **Không đổi:** nội dung câu (`content*.js`), engine chấm/luật dò (`engine.js`) — build.py kiểm 4 file FROZEN là nguyên văn legacy; golden kiểm grade/norm/stripCtx/classify/needSecond/predict. Bỏ `test_legacy_flows.py` (t2/t3/t4 so bản ghép cơ học) vì giao diện đã được phép đổi; e2e thay thế.

**07/12 khuya — làm lại giao diện (desktop + trẻ em):**
- `render()` gắn `body[data-view]` = `quiz` (có `#chk`) / `home` (có `#homeMain`) / `onb` / `login` / `page`; CSS chọn bố cục theo đó. ≥980px: trang chủ 2 cột (1200px), làm bài 860px (bài đọc: 1200px, đoạn văn cột trái), trang thường 1040px.
- **Hợp đồng trang chủ:** `#homeMain` (lời chào + sao + điểm dự đoán, việc cần làm, lộ trình) và `#homeSide` (quà, sổ, gửi kết quả, liên kết). Thẻ chèn thêm dùng `.card`; thẻ nổi bật màu ấm dùng thêm `.goal-card`; tiêu đề thẻ dùng `.card-h`.
- Phím tắt khi làm bài: 1–4 / A–D chọn đáp án, Enter nộp / sang câu tiếp (`#nxt`). Màn của `engine.js` (bài dò, kết quả dò) chỉ đổi bằng CSS.
- Mọi ô nhập (cả password) cùng một kiểu; màn đăng nhập mới (nút Hiện/Ẩn mật khẩu). Lịch sử sao in đúng dấu âm (sửa nợ "+-4").
**07/12 tối — kinh tế sao gắn với nhớ lâu + mục tiêu chung cả lớp (migration 160, `anh6/src/economy.js`; chị: "cứ làm, không cần duyệt").**
Vấn đề từ dữ liệu thật (A6-01, tối 07/12): 4 mục "thạo" trong ~1 phút (3 câu đúng liền trong phiên → +2 ngay, chưa từng nhớ lại); Đọc hiểu 23 lượt trả lời nhưng 12 câu khác nhau, trung vị ~4 giây/câu (nhớ đáp án); 4 bộ = +12 sao/12 phút; chạm trần 20 sao sau ~30 phút.

Luật mới (server quyết định; client chỉ đặt key và giải thích):

| Việc | Sao | Trần ngày | Ghi chú |
|---|---|---|---|
| Dò kiến thức / bộ CLC | +5 / +5 | không | giữ nguyên |
| Thạo một mục hoặc một dạng đề (3 câu đúng liền) | **+1** ("thạo tạm") | có | trước +2, chỉ mục kiến thức; nay cả dạng đề để có mốc ôn |
| Nhớ lâu: ôn đúng khi đến hạn (≥2 ngày sau thạo; ≥5 ngày sau lần ôn 1) | **+2** mỗi lần | **không** | trước +1 có trần. Đo bằng giờ server (ledger `created_at`, event `received_at`), dung sai 6 giờ |
| Quên: ôn đến hạn mà sai | **−2** | — | server tự ghi bằng trigger `events_lapse`; mục quay lại phần luyện (engine đã reset) |
| Luyện lại thạo sau khi quên (vòng 2, 3…) | +1, rồi +2, +2 | như trên | key có hậu tố vòng: `mas:DO:2`, `rev:DO:2:2`, `lapse:DO:1` |
| Bộ đề ≥70% câu "tính được" | +2, +1 nếu đúng ngay ≥80% | có | "tính được" = câu mới (em chưa làm trong 3 ngày trước bộ) **và** không làm vội |
| Bộ đề 30–69% câu tính được | +1 | có | |
| Bộ đề <30% (toàn câu cũ / làm vội) | 0 | — | lý do ghi vào lịch sử sao + màn xong bộ |
| Trần ngày | **15** (trước 20) | | chỉ thạo + bộ đề |

Lý do chọn số: một mục học thật (thạo + 2 lần nhớ lâu) = 5 sao ≥ 2+1 của luật cũ, nhưng 4/5 nằm ở việc quay lại sau vài ngày → sao ≈ nhớ lâu, không cắt thẳng tay. Phạt −2 > thạo tạm +1: thạo vội rồi quên thì lỗ 1, nên em không "xả" mục cho nhanh; nhưng lấy lại được (+5 vòng mới) nên không nản. Nhớ lâu không tính trần để khuyến khích quay lại các ngày sau. "Làm vội" theo `wall_ms` (từ lúc hiện câu): mặc định <3 giây, Đọc hiểu <8, Đọc điền từ <6, viết câu <5, sắp xếp <4 (`app_settings.rush_ms`). Không dùng `active_ms` vì nó bỏ qua thời gian đọc trước thao tác đầu tiên. Câu "mới" = chưa làm trong `set_fresh_days` = 3 ngày: pool mỗi dạng chỉ 6–12 câu nên bộ thứ hai trong ngày gần như toàn câu cũ; làm lại sau 3 ngày là ôn cách quãng thật nên được tính lại.

Chống gian:
- Phạt do server ghi khi nhận event `answer` mode `review`, `first=false` (không cần client xin; client bị sửa vẫn bị trừ nếu đã gửi câu trả lời). Chỉ phạt khi server thấy mục đang ở lịch ôn và đã thật sự đến hạn; idempotent theo `lapse:<mục>:<vòng>`; câu từ bản cũ (`legacy`) không phạt.
- Thưởng nhớ lâu: chỉ khi `p_now ≥ mốc + hạn − 6 giờ`, mốc = giờ server lúc ghi "thạo"/"nhớ lâu lần 1" của đúng vòng (không thì `not_due`). Vòng = 1 + số câu ôn sai của mục trên server (client đếm cùng cách từ `S.attempts`); key sai vòng → `bad_cycle`. Em không xin được kind `lapse`.
- Bộ đề: server tự đếm câu trả lời theo `set_cid` (= `SETST.t0`; client nay gửi đúng trong `set_finish`, trước đây gửi nhầm giờ kết thúc), tự tính câu mới/làm vội/đúng ngay; bỏ qua `n`/`first` em gửi. Không thấy câu trả lời → 0 sao (lý do ghi rõ).
- Dữ liệu chuyển từ bản cũ (payload.legacy, ts < `legacy_cutoff`) giữ luật cũ (`app_settings.legacy_amounts`) để số sao khớp bản cũ.
- Còn hở (P1): client sửa được `wall_ms` và có thể tạo event `answer` giả; server chưa chấm lại đáp án. Câu ôn chỉ 1 câu (trắc nghiệm đoán đúng 25%). Em không quay lại ôn thì không bị trừ (chỉ mất +2); bù bằng nhắc và việc engine luôn hỏi ôn trước khi cho luyện tiếp.

Mục tiêu chung: **"Đi ăn lẩu cả lớp" cuối tháng 12** (`app_settings.team_goal`, chị sửa được): cần cả hai — (1) tổng sao cả lớp kiếm trên web trong tháng 12 ≥ **300 ★**; (2) ít nhất **3/4 bạn** có điểm dự đoán ≥ **8,0** (event `predict` mới nhất), hạn 31/12. Thành viên = danh sách `members` (A6-01…04; A6-99 và tài khoản e2e không tính).
- Sao tháng = tổng `delta` các kind trong `reward_rules` (gồm cả bị trừ), giờ VN; không tính `class_start`, `class_adjust` (chị chỉnh tay), không trừ khi đổi quà. Sao kiếm từ 01/12 theo luật cũ cũng tính.
- Ước lượng chỉ tiêu: còn 25 ngày (07→31/12), giả định mỗi em học ~12 buổi. Một em chăm: dò 5 (+CLC 5) + ~10 mục thạo ×1 + nhớ lâu ~10 mục × 2 lần × 2 × ~75% nhớ ≈ 30 + bộ đề mới ~12 bộ × ~2,5 ≈ 30 + thạo dạng đề ~5 ≈ **80 ★/em**. 4 em đều chăm ≈ 320; thực tế không đều ≈ 220–260. Chọn **300** ≈ 75 ★/em: phải quay lại ôn đều (phần nhớ lâu ~40% tổng), không đạt được bằng cày một buổi (trần 15/ngày, bộ cũ 0 sao). Điểm: 3/4 thay vì 4/4 để một bạn yếu không làm cả lớp mất buổi (tránh đổ lỗi); 8,0 thay vì 9 (mục tiêu cá nhân trên thước) để khả thi trong 3 tuần. Chị chỉnh sau tuần đầu nếu lệch nhiều.
- Hàm em `anh_team_goal(p_token)` và `anh_boot().team`: tiêu đề, hạn, số ngày còn, chỉ tiêu, tổng lớp, **phần của em**, số bạn đạt điểm, cần mấy bạn, mỗi ngày lớp cần thêm bao nhiêu. Không trả mã/điểm/sao của bạn khác, không xếp hạng. Chị xem từng em: view `v_anh_team_month`.

Nudge (client, `economy.js`, chèn vào đầu `#homeSide` nếu bố cục mới có, không thì ngay sau `.sky`; class `.card`, `.goal-card`, `.review-card`; style tối thiểu trong `<style id="econCss">`):
- Thẻ ôn lại: "N mục đến hạn ôn lại" + tên mục + luật (+2 không tính trần / −2 trừ cả vào sao của lớp, mục quá hạn >2 ngày) + nút "Ôn ngay" (chế độ chỉ ôn, xong thì báo lần ôn tới). Chưa đến hạn: "Sắp đến hạn ôn lại · Ngày mai: …".
- Thẻ mục tiêu lẩu: 2 thanh tiến độ, phần của em, điểm của em còn thiếu bao nhiêu, "mỗi ngày cả lớp cần thêm khoảng X ★".
- Màn câu ôn: "nhớ đúng +2 ★ · quên −2 ★ và luyện lại". Bị trừ: toast **sau khi server xác nhận** (đúng số thật), nói rõ cách lấy lại (+1, +2, +2).
- Xong bộ: giải thích số sao (bao nhiêu câu cũ trong 3 ngày, bao nhiêu câu làm vội, vì sao không tính), gợi ý dạng còn nhiều câu mới, tiến độ lẩu. Menu dạng đề: "Còn N câu mới" / "Câu mới trở lại: Ngày mai".
- "Cách kiếm sao nhanh nhất" (giftDetail): thêm "Ôn lại N mục đến hạn" lên đầu.
- Chữ đổi trong `app.js` (đúng dòng): onboarding bước 2–3, lộ trình, earnWays, giftDetail (trần), examMenu, lịch sử sao hiện "−2" thay "+-2"; `record` cho sao thạo cả dạng đề. `STAR_RULES` mới trong `rules.js`; client tự lấy số từ `anh_boot().rules/settings`.
- Golden: bản em bỏ so các trường sao (`ledger`, `plan9.acts[].stars`); predict, phần còn lại của plan9, grade/norm/stripCtx/classify/needSecond vẫn khớp 100%. Bản legacy vẫn so đủ.

**08/12 — chị dặn:** bỏ nút "Gửi kết quả cho chị" (copy JSON gửi Zalo) ở trang chủ và màn kết quả dò (màn này trong engine.js khoá → gỡ bằng hook render); toast đổi quà bỏ "Nhớ bấm Gửi kết quả cho chị". Thẻ trang chủ còn lại chỉ hỏi "Em đang làm ở đâu?" (nhà/lớp). Hàm `exportData` vẫn còn trong code (không có nút gọi).

**09/12 — chấm viết tắt + đáp án tương đương (chị cho sửa engine/nội dung):**
- `grade()`: thử đọc từng "X's" thành "X is" (tối đa 4 chỗ), chỉ đúng khi trùng khít đáp án chuẩn → "Lan's shorter than Hoa" đúng, "my friend's house" vẫn là sở hữu.
- Thêm đáp án (chỉ cấu trúc trong phạm vi đã học: so sánh hơn/nhất/bằng, not as/so…as, less): W_RW-03, W_RW-06, W_CUE-01, RWC-01, RWC-02, RWC-04, RWC-05. Bỏ "taller than any other" (ngoài phạm vi, chị dặn) và "than mine is" (golden bắt được tác dụng phụ đổi nhãn gõ nhầm).
- build.py không còn chặn sửa content/engine; golden (bản em) bắt buộc phép chấm cũ chỉ đổi sai → đúng, ghi `tests/golden/changes_vs_legacy.txt`.

**09/12 — trang theo dõi của chị `chi.html` (chỉ đọc; chị: "làm trang data tổng hợp từ tất cả các em… cho tôi monitor").**
- Nguồn `anh6/src/chi.html` → `web/chi.html` (build.py ghép CONFIG + `content.js`/`stub_notes.js`/`content2.js`/`engine.js` để có tên mục/dạng; không có PAPER/ghi chú riêng). Bản em **không có lối vào**: build.py thêm `"chi.html"` vào FORBIDDEN của bản em (đổi chữ trong một comment của `sync.js` cho khỏi trùng). Chị vào bằng URL `/chi.html`.
- Đăng nhập email + mật khẩu Supabase Auth (REST, không thư viện), phiên riêng `anh6_chi_session` (không đụng phiên của em nếu cùng máy). Sau đăng nhập gọi `anh_is_teacher()`; false → màn "Không xem được", không tải dữ liệu. RLS vẫn là lớp chặn thật (view `security_invoker`).
- **Migration `170_anh6_chi_views.sql`** (chỉ thêm view, không sửa 100–160): `v_anh_chi_answers` (thêm `tabs`, `unsure`, `rushed`, `ngay` giờ VN, `test`), `v_anh_chi_daily`, `v_anh_chi_items`, `v_anh_chi_kp`, `v_anh_chi_mastery` (từ `snapshots.state.mastery`), `v_anh_chi_overview` (mỗi em một dòng). Khác view cũ: không lọc A6-99 mà có cột `test` để xem riêng. `revoke all … from anon, public, authenticated; grant select … to authenticated`. pgTAP `07_chi_views.test.sql`.
- Định nghĩa số liệu: "làm vội" = `wall_ms` dưới `app_settings.rush_ms` theo dạng (cùng ngưỡng luật sao bộ đề); "rời tab" = `payload.tabs` của câu (đếm trong lúc đang làm câu), "ẩn trang" = event `vis` hidden mọi lúc; "chạm trần" = số ngày tổng sao bị trần ≥ `daily_cap` hoặc có dòng `delta < requested`; "sao tháng" giống `anh__team` (kind trong `reward_rules`, gồm phạt, không class_start/class_adjust). Mục đã thạo / đến hạn / quá hạn (>2 ngày, như thẻ nhắc của em) lấy từ **bài lưu gần nhất** (snapshot), không suy từ event — đúng trạng thái engine trên máy em, trễ tối đa ~15 giây.
- Lớp = `team_goal.members` (A6-01…04); A6-99 và tài khoản thử khác nằm trong mục gập "Tài khoản thử". Cảnh báo: đỏ = không vào > 2 ngày, rời tab ≥ 5 lần trong bài dò, làm vội ≥ 30% câu 7 ngày (≥ 10 câu), mục quá hạn ôn > 2 ngày, event `error` trong 24 giờ; vàng = rời tab 2–4 lần khi dò, làm vội ≥ 15% (≥ 5 câu), mục đến hạn ôn, yêu cầu đổi quà đang chờ. Ngưỡng ở hằng `AL` đầu script, chỉnh sau khi chị xem dữ liệu thật.
- PostgREST trả tối đa 1000 dòng/lần (`max_rows`): tổng hợp nằm ở view; bảng câu trả lời tải 100 câu/lần ("Xem thêm"); CSV lấy theo trang 1000. CSV có BOM để Excel mở đúng tiếng Việt. Tự làm mới 60 giây (chỉ khi tab đang hiện), giữ bộ lọc/ô cuộn.
- Chưa làm (để sau theo yêu cầu "chỉ đọc"): duyệt quà, cộng/trừ sao, tạo em, nhập JSON Zalo. "Câu em sai nhiều nhất" tính trên toàn bộ thời gian, không theo bộ lọc ngày/chế độ.

**09/12 — Từ điển trong web (chị: "làm feature dictionary… nghĩa phải sát, lưu vào mục từ mới để về sau các em ôn lại").**
- File mới: `anh6/src/dict.js` (dữ liệu, `const DICT`) và `anh6/src/dictionary.js` (giao diện), ghép vào bản em sau `economy.js` (build.py `STUDENT_JS`). Không sửa `app.js`, `engine.js`, `content*.js`; móc bằng `hook()` vào `nextPrac` (gắn tra từ sau khi vẽ câu), `render` (đóng popup), `wordsPage` (thêm Ôn từ), `home` (badge "N từ cần ôn"). CSS chèn bằng `<style id="dictCss">`. Không thư viện, không API từ điển ngoài (CSP giữ nguyên).
- **Dữ liệu soạn sẵn, offline, theo ngữ cảnh.** Thứ tự tra: `DICT.items[mã câu]` → `DICT.passages[mã đoạn]` (từ nằm trong đoạn văn) → `DICT.common` → `DICT.names` (tên riêng: hiện, không lưu). Khoá viết thường; khoá có dấu cách là cụm (ưu tiên cụm dài nhất, tối đa 8 từ, chỉ nối các từ cách nhau bằng dấu cách). Mục: `["nghĩa", "loại"]`, loại = `n v adj adv prep conj pron det mod num int phr pv name`. Từ biến đổi (-s/-es/-ies/-ves/-ed/-ing, 's) tự về từ gốc khi không có mục riêng (hiện "từ gốc: …"). Không ghi phiên âm: dễ lộ đáp án câu phát âm/trọng âm và khó bảo đảm đúng cho cả bộ.
- Hiện có: common 705 mục (551 từ + 154 cụm), tên riêng 33, đoạn văn 78 mục (5 đoạn, giữ nguyên nghĩa của `GLOSS` cũ), mục riêng cho 235 câu (315 nghĩa + 17 danh sách chặn). Độ phủ (đo bằng chính `dictScan`): 368/368 câu được tra có nghĩa cho 100% từ nội dung chạm được (1937 từ/cụm); 71 câu tắt tra theo chính sách dưới.
- **THÊM CÂU MỚI (agent khác):** câu mới tự tra được bằng `DICT.common`; từ chưa có nghĩa → popup "Chưa có nghĩa — em hỏi chị Trúc nhé", không có nút lưu, vẫn ghi event `word_lookup` với `miss:true` (chị lọc event này để biết từ cần bổ sung). Muốn nghĩa sát câu: thêm một dòng trong `dict.js`, khối `items`: `"MÃ-CÂU":{"từ":["nghĩa trong câu này","loại"],"cụm từ":["…","phr"]}`; từ cần giấu trong câu đó: `"_block":["từ"]`. Từ dùng chung nhiều câu thì thêm vào `common`. Đừng viết nghĩa "nói lộ" đáp án (ví dụ không ghi "(bắt buộc)" sau "It's the law" ở câu chọn must/mustn't).
- **Chính sách chống lộ đáp án (bắt buộc):**
  1. Chỉ bật ở màn luyện tập/bộ đề (`nextPrac`, kể cả câu ôn đến hạn). **Bài dò không bao giờ tra được** (`showKD` không đi qua `nextPrac`; thêm chặn khi có `#gs`). Kết quả dò, trang khác: không có.
  2. Tắt hẳn (hiện lý do, không chạm được từ nào) với câu hỏi về phát âm/trọng âm (`PRON, STRESS, PRS, PODD, STR`), từ loại (`WF, WF4, ADJ`), nghĩa biển báo (`SIGN`), nghĩa của câu (đề có "câu có nghĩa").
  3. Các lựa chọn A–D, ô xếp từ, phần gạch chân của câu tìm lỗi: không bao giờ chạm được. Trong đề và đoạn văn: từ/cụm (≤3 từ) trùng một lựa chọn hoặc đáp án của câu đang làm bị giấu (hiện như chữ thường, không báo "đây là đáp án" để khỏi gợi ý). Ví dụ WILL-01 "Will you visit…? – Yes, I ____" → "Will" không tra được.
  4. Câu hỏi nghĩa từ ("The word "X" is CLOSEST/OPPOSITE in meaning…"): giấu X ở cả câu hỏi lẫn đoạn văn, và gỡ nút X khỏi danh sách GLOSS cũ "Em không biết nghĩa 1 từ" (trước đây nút "gatherings" và "convenient" — đáp án R_CLOZE-05 — lộ nghĩa ngay trong bài đọc).
  5. Cụm động từ (`PHV`): giấu động từ ngay trước chỗ trống (cut ____ ____ → "cut"). Câu "Sửa phần sai": giấu chính phần sai (famouser, peacefulest, more trong "more bigger", best trong "best than"). Phần hướng dẫn tiếng Việt trước dấu ":" ("Điền must hoặc mustn't:", "Điền although / because / so / however:") không tra được.
  6. Từ chức năng (a, the, is, do/does, in/on/at, some/any/much/many, how/what/where…, more/most/less/than/as, there…) không chạm được: nghĩa không giúp gì và thường chính là điểm ngữ pháp đang hỏi.
- **Giao diện:** nút nhỏ "🔍 Tra từ: Bật/Tắt" ở hàng chip đầu thẻ câu (nhớ lựa chọn trong `localStorage anh6_dict`, mặc định bật), từ tra được gạch chấm nhạt. Chạm/click → popup cạnh từ: từ (hoặc cụm), loại từ, nghĩa, "Nghĩa trong câu này" nếu là nghĩa riêng của câu/đoạn; chạm từ nằm trong cụm thì hiện cụm trước, nghĩa từ lẻ bên dưới (chỉ với từ nội dung). Nút "＋ Lưu vào Sổ từ mới" → "✓ Đã lưu vào Sổ từ mới". Đóng bằng Esc, ×, chạm ngoài, hoặc khi sang câu. Phím tắt 1–4/A–D/Enter của câu vẫn chạy.
- **Sổ từ mới:** lưu vào `S.words` giữ dạng cũ `{w,m,pas,ts,item}` + `src:"dict"`, `pos`, `ex` (câu gốc chứa từ), `rv`. Trùng (cùng từ + cùng nghĩa) không lưu lại; cùng từ khác nghĩa (khác ngữ cảnh) lưu riêng. Thẻ từ hiện loại từ, nghĩa, câu ví dụ (tô từ), lịch ôn. Từ cũ từ GLOSS (không có `rv`) coi như đến hạn ôn, câu ví dụ lấy từ đoạn văn.
- **Ôn từ (thẻ lật):** thẻ "🃏 Ôn từ" đầu trang Sổ từ mới, tối đa 15 thẻ một lượt. Mặt trước: từ + loại + câu gốc; "Lật thẻ" (Enter/Space) → nghĩa; "Chưa nhớ" (phím 1) / "Nhớ rồi" (phím 2). Ôn cách quãng `S.words[i].rv = {box, due, n, ok, last}`: nhớ rồi → hộp +1, hẹn 1 / 3 / 7 / 14 / 30 ngày; chưa nhớ → hộp 0, quay lại sau 3 thẻ trong lượt này (tối đa 3 lần), sau đó 10 phút. Trang chủ: "N từ cần ôn" dưới nút Sổ từ mới. **Không cộng/trừ sao** (luật sao do server).
- Sự kiện (không cần migration, `anh_log_events` nhận mọi kind): `word_lookup` `{src:"dict", word, gloss, pos, ctx, miss, item, passage}` mỗi lần chạm (giống tính năng cũ, thêm `src`); `word_saved`; `word_review` `{word, ok, box, item}`; `word_review_start/end`; `dict_toggle`.
- Test: `anh6/tests/e2e/test_dict.py` (tạo em mới qua `chi.new_student()` thay vì dùng chung mã 99 để không đụng dữ liệu agent khác): tra từ → đúng nghĩa trong DICT (cả nghĩa riêng của câu) → lưu → Sổ từ mới + event `word_lookup`; ôn từ đủ vòng, không đổi sao; bài dò không có tra từ; R_COMP-04/09 giấu từ được hỏi nghĩa (cả nút GLOSS); PRON/WF/SIGN/STR tắt; WILL-01/PHV-01/MUST-01/ERR-02 giấu đáp án/động từ/hướng dẫn/phần gạch chân; câu mới chưa có mục riêng vẫn tra bằng common và báo "Chưa có nghĩa".
- Từ đa nghĩa đã xử lý theo câu: right (đúng hướng / bên phải / ngay sát / right now), left (bên trái / còn lại), floor (sàn / tầng), face (khuôn mặt / đối diện), back (lưng / phía sau), have (có / ăn sáng / bị đau / cho tôi xin / có tiết), take (mang theo / đi xe buýt / rẽ vào / đi thuyền), work (chỗ làm / bài làm / đi làm), one (một / "cái" thay danh từ), old (cũ / cổ), little (nhỏ / ít), time (thời gian / lần / dịp), see (nhìn thấy / xem tranh / đi khám nha sĩ), stop (dừng / tạnh mưa / thôi đừng), cook (nấu / người nấu ăn), end (kết thúc / cuối đường).
- Nợ: chưa cho tra lựa chọn A–D sau khi đã nộp câu (để học từ trong đáp án); chưa có trang chị xem "từ các em hay tra / từ còn thiếu nghĩa" (dữ liệu đã có trong events).
**09/12 — nhập câu từ đề thi + handout vào kho dạng đề (nhánh `nhap-cau-de`).**
- Nguồn (25 mã): 2 handout Unit 4 của GV (`ho-u4-tx2`, `ho-u4-u2`); loigiaihay đề 1–10 (`lgh-hk1-de01…10`); thuvienhoclieu Bộ đề (`tvhl-bo10-de02…06b`) + Đề cương (`tvhl-decuong`); VietJack 8 đề trường Hà Nội (`vj-*`). Đáp án: 2 lời giải độc lập (A/B) khớp nhau (+ khớp đáp án nguồn nếu có), hoặc theo phán quyết `cmp/DECISIONS.md` (09/12). Script dựng/chuyển ở ngoài repo (`/tmp/anh6-import-scripts/`: select → convert → emit).
- **1178 câu mới**, chèn thành MỘT khối ở cuối `content2.js` (ngay trước `const BYID=`), nên mã câu cũ không đổi; 67 đoạn văn mới thêm vào cuối `PASSAGES` (mã `de-lgh01-p1`, `ho-tx2-p2`, `dc-tvhl-p1`, `de-vj-ngt24-p3`…). Chỉ thêm vào 19 dạng đề (không thêm mục kiến thức `kind:"kp"`, không đụng bài dò). M/T có `o.u` (unit, null = không rõ) và `o.src` (mã nguồn); O/E không có tham số o.
- Theo dạng (trước → sau): PRON 10→94, STRESS 8→46, VOC 11→223, G_PS 10→38, G_PC 10→28, G_THERE 6→8, G_PREP 8→12, G_COMP 8→136, G_QTY 9→38, G_MOD 9→37, G_WILL 7→7, WF 8→39, COMM 9→33, SIGN 7→21, R_CLOZE 8→199, R_COMP 12→124, ERR 11→50, W_CUE 8→62, W_ORDER 8→52, W_RW 7→105 (tổng dạng đề 174→1352). Theo unit (câu mới): U1 71, U2 57, U3 60, U4 515, U5 133, U6 90, không rõ 252 (phần lớn phát âm/trọng âm). G_THERE và G_WILL vẫn < 10 câu.
- Cách chuyển: trắc nghiệm/đúng-sai (TRUE/FALSE = 2 lựa chọn)/nối (mỗi vế trái → 1 câu, đáp án + 3 vế phải khác cùng bài; bài 16 handout chọn vế nhiễu khác loại để không ghép được câu đúng) → `M`; tìm lỗi có A–D → `E` (`p[ubli]c` → gạch cả từ `public`); tìm lỗi handout không có chữ → `T` "Sửa phần sai: …\n→ … ____ …" (chấp nhận phần sửa hoặc cả câu đúng); điền/chia động từ/word form/viết lại/gợi ý → `T` (`pre` = phần câu cho sẵn sau "→"); hộp từ handout ghi vào đề (Ex5, Ex9 lấy từ file Word); sắp xếp → `O` (đáp án phải ghép được đúng từ các thẻ); biển báo → `sign` (emoji + chữ trên biển, hình vẽ thì mô tả tiếng Việt). Mã dạng kiến thức trong nguồn chuyển sang dạng đề: COMP1/COMP2 → G_COMP, RWC/CONJ → W_RW, WF4 → WF, PHV/DIR2 → VOC, MUST → G_MOD, SOME/AAS/PLUR2 → G_QTY, PSPC → G_PS/G_PC theo đáp án; câu ngữ pháp lẻ (sở hữu cách 's, Who/Which, to V, trật tự tính từ) gắn VOC (phần "Từ vựng – Ngữ pháp") vì chưa có dạng đề riêng.
- Đáp án tương đương: hợp `alternatives` của A và B, bỏ cấu trúc ngoài phạm vi (be going to + V, any other, than that/those, have to, nearly as, find it…), bỏ đáp án ngoài hộp từ. Riêng W_RW "use fewer/less plastic bags" giữ cả "less" theo DECISIONS.
- Sửa lỗi gõ hiển nhiên của đề (không đổi đáp án): bue→blue, York Minter→Minster, Vietnames→Vietnamese, "cạn buy"→can, musn't→mustn't, "I advice"→advise, "a countryside"→the countryside, streeet, comer→corner, whist→whilst, "tidy up room"→"tidy up your room", "turn left in the corner"→at the corner, "both A&B"→"both Vietnamese and the foreigners"; câu hỏi đường Gia Quất: người trả lời "Mai:" → "The girl:".
- Không nhập 366 câu (tổng nguồn 1544 = 1178 nhập + 366): trùng giữa nguồn 141 (giữ 1 bản; lgh đề 4 ≈ tvhl đề 5, lgh đề 5 ≈ tvhl de06a, de06b ≈ đề 4, đề cương chép lại…), nghe 102, viết đoạn 3, trùng kho 16 (9 theo `dup_of` + 7 trùng câu đang có: COMP1-10, COMP1-11, COMP2-10, SUP-07, RWC-04, CONJ-01, CONJ-02), uncertain 6, agent bỏ qua/cần ảnh 6, đọc hiểu trả lời tự do 28, sắp xếp câu a–c thành đoạn 11 + chọn câu kết 11, handout u2 Task 3 7 (hộp 8 cụm cho 7 chỗ, (5)/(6) đổi chỗ được), các câu LOẠI đích danh trong DECISIONS 13, sắp xếp có bộ từ lỗi 2 (tx2 Ex21 q8 thì quá khứ + thẻ "1"; lgh đề 7 q29 thừa "the"), biển báo 3 biểu tượng (Ngọc Lâm q11) 1, và 17 câu bị lần kiểm thứ 3 (khi viết lời giải) cắm cờ mơ hồ/2 đáp án — xem dưới.
- **Chờ chị chốt** (không nhập): ho-u4-u2 Ex5 q7 "much more larger" (A sửa "more larger", B sửa "much more larger", cùng ra "much larger"; DECISIONS không nói; gần trùng INT-05); vj-hat-mon q12 "only ____ students" (3 bên chọn some nhưng tin thấp, thiếu "a few"). 17 câu cờ mơ hồ: tx2 Ex1 q6 (tear 2 cách đọc), tx2 Ex13 q5 (thiếu chỗ trống), u2 Ex4 q1 ("more and more crowded than"), u2 Ex4 q5 (more / much more), đề cương ĐC1 Ex7 q2 (more fantastic), lgh đề 1 q27, q29, đề 4 q30, NGT mã 002 R_COMP q34 (thêm lựa chọn đúng theo bài), lgh đề 3 q30 (others/one another), tvhl đề 4 q23 (by/on bikes), Gia Quất q16 (walking along/in), tvhl đề 4 q26 (need to/must), lgh đề 3 q8 (turning/turn), lgh đề 7 q10, q11 (lựa chọn "Both A and B" phụ thuộc chữ cái), Tân Triều q18 (any/many).
- Lời giải thích `ex` (1 câu tiếng Việt) do 7 agent viết theo văn phong câu cũ; đồng thời là lần kiểm đáp án thứ 3. Câu phát âm có IPA phần gạch chân.
- Kiểm: `tests/test_new_items.py` (câu mới = mã không có trong golden): mọi đáp án/đáp án tương đương được `grade` chấm đúng, mcq ≤ 4 lựa chọn không trùng, err đủ A–D, ord ghép được từ thẻ, `pre` khớp, có `ex`, có đoạn văn; không có 2 câu cùng dạng trùng nội dung; mã cũ (golden) giữ nguyên answerText và đề khớp legacy; tổng số câu = cũ + mới. Golden (bản em) xanh: chỉ thêm câu.
- Rủi ro: G_COMP thêm 30 câu "viết dạng so sánh hơn của: small" (handout Ex12) — dễ, có thể làm loãng bộ đề G_COMP; VOC/R_CLOZE/R_COMP rất nhiều câu Unit 4 (handout) — engine chọn câu ngẫu nhiên theo dạng nên em sẽ gặp U4 nhiều hơn. Bundle `web/index.html` tăng ~235 KB → ~576 KB.
- e2e `test_set_old_or_rushed_items_few_stars`: bộ "làm lại ngay → câu cũ → 0 sao" đổi từ R_COMP sang G_PREP (12 câu), vì R_COMP nay > 100 câu nên bộ thứ hai toàn câu mới; ý của test giữ nguyên.

**10/12 — loại câu lặp (nhánh `loai-cau-lap`; chị: "rất không ok việc lặp câu").**
- Cách ẩn: `anh6/src/dedup.js` = `HIDDEN_IDS {mã: "lý do (trùng với MÃ_GIỮ)"}` rồi bỏ các câu đó khỏi `ITEMS` tại chỗ; **không xoá lệnh M/T/O/E** (giữ mã câu), `BYID` giữ mọi câu để tra lịch sử. Ghép ngay sau `content2.js` trong bản em và trong phần engine của `chi.html`. `content_version` (cv) tính cả `dedup.js`.
- "Lặp" = em sẽ thấy là cùng một câu/bài: cùng câu sau chuẩn hoá (kể cả khác 1–2 từ, khác tên/danh từ, đảo vế cùng điểm hỏi); câu chỉ có lệnh chung so bằng nội dung (bộ 4 từ phát âm/trọng âm: trùng ≥ 3/4 từ; bộ thẻ; chữ trên biển báo); cùng hỏi một điểm với cùng từ đích (nghĩa/gần nghĩa của cùng một từ; "Viết dạng so sánh hơn" mỗi tính từ ≤ 1 câu); đoạn văn trùng/gần trùng → ẩn mọi câu của một đoạn. Trùng giữa luyện kiến thức (kp) và dạng đề cũng tính. Lọc ứng viên bằng script (Jaccard câu/lựa chọn/đoạn văn), quyết từng cặp bằng đọc tay.
- Giữ: câu kp và câu cũ (golden) khi trùng câu mới (không ẩn câu kp nào); giữa câu mới: câu có ngữ cảnh/giải thích tốt hơn, đoạn văn có nhiều câu/4 lựa chọn hơn.
- **Ẩn 155 câu** (29 câu cũ, 126 câu mới): 58 trùng câu kp, 14 trùng câu đề cũ, 26 câu mới trùng câu mới, 35 câu của 8 đoạn văn trùng (Tra Co Beach, Phong/house near a lake, Northville ×2, Pilton, Trang An, My Brother, wonderful neighbourhood), 22 theo luật "so sánh hơn" (20 câu trơ trọi "Viết dạng so sánh hơn của tính từ: X" mà X đã được hỏi trong câu có ngữ cảnh + 2 câu cùng tính từ expensive/good). Còn 10 câu trơ trọi (small, handsome, ancient, clever, attractive, close, much, simple, fat, important).
- Số câu hiện mỗi dạng (trước → sau): PRON 94→90, STRESS 46→41, VOC 223→213, G_PS 38→36, G_PC 28→26, G_THERE 8→8, G_PREP 12→11, G_COMP 136→95, G_QTY 38→32, G_MOD 37→32, G_WILL 7→6, WF 39→34, COMM 33→32, SIGN 21→19, R_CLOZE 199→169, R_COMP 124→119, ERR 50→42, W_CUE 62→55, W_ORDER 52→46, W_RW 105→91 (tổng dạng đề 1352→1197; tổng ITEMS 1617→1462). **G_THERE (8) và G_WILL (6) vẫn < 10**: G_WILL-07 trùng nguyên câu với WILL-04 (kp) nên vẫn ẩn.
- Ranh giới đã chọn (chị xem lại nếu muốn chặt/lỏng hơn): câu cùng khung nhưng khác tính từ/khác điểm hỏi thì GIỮ (ví dụ "Living in a city is ____ (convenient)…" COMP2-01 và W_RW-61 "…noisier… → Living in the countryside…"; nhiều câu khác nhau cùng hỏi big → bigger trong ngữ cảnh khác nhau); cùng khung + cùng điểm thì ẩn (G_COMP-07/93/102 "… (far) from my house than …" trùng COMP2-03). Đoạn Tra Co Beach: ẩn 5 câu điền từ (dc-tvhl-p1), giữ 4 câu đọc hiểu (de-vj-nl25-p2) vì đọc hiểu nặng điểm hơn. Đoạn Northville bản viết lại (de-vj-nl25-p4, chỗ trống khác) cũng ẩn vì em nhận ra cùng bài.
- Kiểm: golden `probe.js` và `test_new_items.py` duyệt `Object.values(BYID)` (câu cũ bị ẩn vẫn được kiểm chấm; golden.json không sinh lại); `tests/test_dedup.py` + bộ dò `tests/dedup_detect.py`: mọi mã ẩn có trong BYID, không phải kp, câu giữ vẫn hiện; không còn cặp lặp trong ITEMS (3 cặp bộ dò bắt nhưng đọc tay là khác câu ghi trong `NOT_DUP`); câu trơ trọi ≤ 15 và chưa được hỏi trong ngữ cảnh; mỗi dạng đề ≥ 10 câu (G_THERE ≥ 8, G_WILL ≥ 6); `chi.html` có `HIDDEN_IDS` trước engine. e2e G_PREP: còn 11 câu hiện, ý test giữ nguyên.
**09/12 — chọn câu không lặp (nhánh `chon-cau-khong-lap`; chị: "rất không ok việc lặp câu").**
- Nguyên nhân lặp tìm được: (1) `pickItem` chỉ tránh 6 câu gần nhất của toàn bộ lịch sử, hết câu chưa làm thì lấy câu sai cũ rồi câu cũ nhất → lặp sau 7–8 câu, kể cả trong cùng một bộ đề (bộ G_PREP 12 câu làm lần 2 gần như toàn câu cũ); (2) ôn nhớ lâu dùng cùng `pickItem` → có thể hỏi lại đúng câu em làm lúc thạo; (3) câu sai → `force` cùng mục → câu sai có thể ra lại ngay sau 6 câu, trong cùng buổi; (4) mục kiến thức chỉ 6–11 câu (bài dò đã dùng 1–2) nên luyện vài lượt là hết; (5) `startSet` đặt số câu theo kho (không theo câu mới) nên bộ thứ hai luôn đủ 10 câu bằng câu cũ; (6) câu đã làm ở bài dò không được coi là "đã làm" ngoài 6 câu gần nhất; (7) nhiều máy: `S.attempts` chỉ tải khi mở web (`anh_load_state`), hai máy mở cùng lúc vẫn có thể ra trùng — chưa sửa, server vẫn không tính sao câu cũ trong bộ. Bài dò (`kdPickProbe`): đã kiểm, không lặp trong bài dò (loại câu đã dùng của mục), không sửa.
- Luật mới (`engine.js`: `pickTiers`, `pickItem(sk,mode)`, `pickSkill`; lịch sử = `S.attempts` mọi chế độ kể cả bài dò, theo `id`):
  - Câu làm trong 24 giờ qua **không bao giờ** ra lại (nên không lặp trong bộ, trong buổi).
  - Luyện: câu chưa làm → câu làm lần cuối ≥ 3 ngày (`set_fresh_days`, câu từng sai trước, rồi câu cũ nhất) → câu lần cuối làm sai, đã ≥ 1 ngày (ôn câu sai có khoảng cách). Đặt câu sai 1–3 ngày sau câu ≥ 3 ngày để giữ đúng "không lặp trong 3 ngày nếu còn câu khác". Câu sai quay lại trong cùng buổi: mặc định không (`NOREP.wrongGap = 1 ngày`, chị muốn khác thì đổi số này).
  - Bộ đề: chỉ câu mới theo đúng định nghĩa luật sao (chưa làm trong 3 ngày). Còn < 10 câu mới → bộ rút ngắn bằng số câu mới, câu đầu báo "Dạng này còn N câu mới nên bộ này có N câu."; < 5 câu mới → không mở bộ, màn "Dạng này em đã làm hết câu mới. Quay lại sau 3 ngày hoặc chọn dạng khác nhé." + ngày có lại câu mới. Menu: thẻ dạng ghi "Đã làm hết câu mới"; bản đồng bộ (economy.js) ghi "Hết câu mới · có lại: …" / "Còn N câu mới". Lưu ý luật sao server: bộ 5 câu mới làm kỹ vẫn được +2/+3 như bộ 10 câu (server tính theo số câu thật của bộ) — chị xem có cần chỉnh không.
  - Ôn nhớ lâu: câu chưa làm bao giờ → câu không làm trong vòng luyện tới lúc thạo (từ lần quên trước tới `mastered`) và không phải câu ôn trước, làm lần cuối ≥ 2 ngày → câu làm lâu nhất (≥ 2 ngày), không trùng câu ôn trước. Không có câu nào → mục chưa hiện "đến hạn" (`dueList`, đếm ở trang chủ) cho tới khi có câu.
  - Mục/dạng hết câu: `pickSkill` bỏ qua mục không còn câu (kể cả `force` sau câu sai → chuyển mục, toast "Mục X em đã làm hết câu mới hôm nay. Chị chuyển sang mục khác."); lời sau câu sai chỉ hứa "câu tiếp cùng mục" khi mục còn câu, không thì "Mục này em đã làm hết câu mới hôm nay. Câu vừa sai sẽ quay lại sau ít nhất 1 ngày để em thử lại; câu tiếp chị chuyển sang mục khác."; hết mọi mục cần luyện → màn "Hôm nay em đã làm hết câu mới của các mục cần luyện" (dạng đề: "Hết câu mới cần luyện hôm nay"), giải thích vì sao không làm lại câu cũ, nút sang luyện dạng đề.
  - Đánh đổi: mục 6 câu, em sai nhiều thì không thạo được trong một buổi (phải quay lại hôm sau). Đây là chủ ý: thạo bằng câu mới mới là thạo thật.
- Không đổi: chấm điểm, luật dò, luật sao server, `plan9`/`predict` (golden xanh). Test: `anh6/tests/test_pick_norep.py` (Playwright trong trang, `S` giả có timestamp). e2e `test_online.py`: bộ G_PREP lần 2 nay bị chặn (kiểm chữ báo), phần "server không tính sao câu cũ" giữ bằng cách ép `pickItem` ra câu cũ (giả lập máy khác); test ôn lại lùi `S.attempts` 3 ngày cùng với hạn ôn.

**14/12 — T-027 vòng học lớp – web: database (nhánh `t027`).** Gói bản 1 ở `anh6/t027/` (chỉ để đối chiếu), bản 2 ở `anh6/t027-v2/` (dùng). 130/131 và seed của bản 2 giống hệt bản 1.
- Đổi tên migration: gói `130/131/132` → **`180_anh6_loop.sql`, `181_anh6_catalog_seed.sql`, `182_anh6_loop_v2.sql`** (130 đã là `130_anh6_views_seed`). Thứ tự giữ nguyên.
- Khác biệt so với schema thật và cách đã sửa:
  1. Kiểm giáo viên: gói gọi `is_teacher()` và tự tạo `anh__require_teacher()` (lỗi 42501) → dùng `anh_is_teacher()` (policy) và `anh__need_teacher()` có sẵn (lỗi P0001 `not_teacher`).
  2. Helper token: gói gọi `anh_student_by_token(p_token)` → `anh__student(p_token)` (150: em đăng nhập Supabase Auth, p_token bỏ qua, lỗi `not_logged_in`/`not_student`) + `anh__rate`. `anh_missions` chỉ cấp cho `authenticated` (gói cấp cả `anon`; luật repo: anon không chạy hàm nào).
  3. `events`: unique `(student_code, cid)` và `cid`/`sid` text — khớp gói. `cid` ≤ 64 ký tự (md5→uuid 36) — khớp.
  4. `star_ledger`: cột khớp (`delta, requested, kind, reason, reason_key, cap_day, evidence_cid, created_by`), unique `(student_code, app, reason_key)` → `on conflict do nothing` của gói chạy đúng.
  5. `reward_rules` thật có cột **`key_pattern` bắt buộc** → thêm: mission `^mission:YYYY-MM-DD$`, paper_home `^home:YYYY-MM-DD$`, paper_exit `^paper:<buổi>$`, paper_level2/3 `^lvl2|lvl3:<mục>$`.
  6. `anh_claim_stars('mission', …)`: gói không viết phần kiểm → thêm nhánh `mission` vào `anh__claim` (thay bản 160, phần khác giữ y hệt): cần event `mission_finish` có `payload.key = reason_key` (luật chung của 160), `done = true`, `assignment_id` là bài giao web đang active của em và phủ ngày VN của event, key đúng ngày đó, event cách giờ server ≤ 2 ngày, và server thấy ≥ 3 câu `answer` có `mission_id` hôm đó (hoặc có `mission_pool_empty`). Kind `paper_home/paper_exit/paper_level2/paper_level3` em không xin được (`bad_kind`); chỉ hàm của chị ghi.
  7. Sao bộ đề viết cứng 2/+1/1 trong `anh__set_eval` → đọc `reward_rules` (exam_set, exam_set_bonus); đạt một phần = exam_set / 2. Với số cũ kết quả y hệt 160. Không làm vậy thì đổi `reward_rules` không có tác dụng với bộ đề.
  8. `v_anh_answers_all.kp`: câu ôn cũ (trước 11/12) không có `payload.kp` → lấy `skill` cho mode kp/review/diag. View vẫn bỏ em test A6-99 như gói.
  9. `anh_missions` trả thêm `levels` (mức thạo từng mục, để web chọn mục luyện ở bước B) và `kp_info` (tên, loại mục — web cần `kind = 'phon'`).
  10. `anh_grant_home` kiểm mã em có thật. Thu hồi quyền view mới cả từ `public`.
- Trigger quên (`events_lapse`) chạy trên mọi insert vào events; câu giấy có mode `paper_*` nên không bị tính quên.
- **Luật sao sau 182**: mission 1, paper_home 1, paper_exit 2, paper_level2 2, paper_level3 3; kp_mastered / exam_set / exam_set_bonus / review = 0. **lapse vẫn −2** (gói không nói) → em ôn đúng không được sao nhưng quên vẫn bị trừ: cần chị chốt.
- Test: `anh6/t027-v2/run_local_test.sh` viết lại cho Supabase local + schema thật (không stub; nạp `reports/export-2026-12-13/events_raw.csv`), test SQL của gói chuyển thành `t027-v2/supabase/tests/loop_test_real.sql` (chị = JWT email; anon bị chặn bằng quyền; người lạ nhận `not_teacher`) → **xanh**, gồm mức thạo thật A6-01 PHV=2, INT=0, RWC=1, A6-03 CONJ=0, ADJ=2. pgTAP độc lập `supabase/tests/08_loop.test.sql` (45 test, dữ liệu tự dựng: nhập/xác nhận idempotent, không đè chỗ chị sửa, mức 0–3, câu kiểm web, sao giấy, sửa sau xác nhận, kế hoạch, nhiệm vụ + sao một lần, quyền). Test cũ 03–07 kiểm logic với số sao của 160 nên ghim lại số cũ trong transaction của test. `supabase test db`: 180/180.

**T-027 trang chị (agent) — 14/12, nhánh `t027-chi`.** `chi.html` thêm tab **"🗓 Vòng học tuần"** (`#tab=vong`), tab cũ "📊 Theo dõi lớp" giữ nguyên mọi thứ. Chỉ sửa `src/chi.html` (+ `web/chi.html` build) và `tests/e2e/test_chi.py`.
- M1: 5.1 Nhập file (chọn file → đọc vào ô, hoặc dán; có `answers` → `anh_import_paper`, có `plan_items` → `anh_import_plan`; có cả hai / không có khoá nào / JSON hỏng → báo lỗi, không gọi server). Báo số trả về, và số dòng giữ nguyên (đã duyệt / chị đã sửa thì hàm không ghi đè). 5.2 Kế hoạch tuần (theo em: bảng `v_anh_plan_board` + bảng bài giao; Duyệt/Bỏ; việc đang làm có chọn Tiến/Giữ/Lùi/Chưa rõ + ghi chú → `anh_close_plan`, gắn nhãn "Đến ngày kiểm lại" khi `check_on ≤ hôm nay`; mặc định ẩn việc đã chốt/đã bỏ). 5.4 Hằng ngày (lưới em × 7 ngày, lùi/tiến theo tuần; nút "Đã nhận bài viết" cho mọi ngày ≤ hôm nay, kể cả ngày không giao bài giấy). Đổi nhãn "Vững" → "Nghi thạo (web)" chỉ ở chi.html (bản sao `STV` của `STATUS`, không sửa engine).
- M2: 5.3 Bài giấy (chọn buổi; mặc định hiện dòng `draft` có `conf ≠ H` hoặc `mark_conflict`, **cộng các dòng chị đã sửa** — vì `anh_review_paper` đặt lại `conf='H'`, nếu không thì dòng vừa sửa biến mất; "Xem tất cả"; sửa kết quả / mã lỗi (kiểm với `error_codes`) / ghi chú → `anh_review_paper`; "Bỏ dòng" = `status:'rejected'`; "Xác nhận cả buổi" hỏi lại (báo số dòng cần xem chưa sửa) → `anh_confirm_paper`; dòng đã ghi có "Lưu sửa" → `anh_amend_paper`). 5.5 Ma trận mục × em từ `v_anh_kp_level`, màu theo mức 0–4, nhãn CLC, mục CLC của em không CLC hiện "ngoài CLC"; mặc định chỉ mục có dữ liệu. 5.6 Ghi chú mỗi em (loại + nội dung ≤ 500) → `anh_add_observation`, hiện 5 ghi chú mới nhất. 5.7 Xuất `app:"anh6-loop-export", v:1`.
- Xuất 5.7: chỉ các em trong `members()` (giống thẻ lớp; không có A6-99 / tài khoản thử). `answers` lấy từ `v_anh_answers_all` (đã áp bản sửa) + ghép `events.payload.resps/key` để có "em viết" (view không có cột này). Thêm khoá `students`, `assignments` (bài giao trong file mẫu không gắn `plan_item_id` nên `plan_board` không chứa chúng). `item_pool` = mỗi em × mục (`KPS`), số câu `t ≠ mcq` trong `ITEMS` (đã lọc câu lặp; câu W51 do agent phía em thêm vào content.js sẽ tự được tính) mà em chưa có `answer` web nào; mục CLC bỏ với em không CLC. Copy bằng `navigator.clipboard`; trình duyệt chặn thì hiện ô để chị tự copy (ô luôn có JSON).
- Tab Vòng học **không tự làm mới** 60 giây (tránh xoá chỗ chị đang gõ); mỗi thao tác xong tải lại dữ liệu tab; ô nhập (`data-keep`) giữ giá trị qua mỗi lần vẽ lại. Lỗi server được dịch: `not_proposed`, `not_draft`, `not_confirmed`, khoá ngoại (riêng `session_id`: "nhập file bài giấy của buổi đó trước"), sai định dạng.
- **Thứ tự nhập:** `plan_2026-w51.json` có ghi chú trỏ `session_id = anh6-2026-12-13` (khoá ngoại) → phải nhập `paper_2026-12-13.json` trước (đúng thứ tự PLAN T-027 §7). Nhập ngược thì trang báo rõ.
- **Chưa xử lý / cần chị quyết:** (1) Câu giấy là `events.kind='answer'` nên cũng vào các view cũ `v_anh_chi_*` (thẻ em: số câu, % đúng ngay, "Câu khác nhau/lượt"; chế độ hiện mã `paper_*`) — chưa lọc vì đổi view 170 ngoài phạm vi trang. (2) Nút cũ "Copy dữ liệu gộp cho Claude" nằm ở `teacher_legacy.js` (chế độ giáo viên trong bản em), không có trong chi.html → không đụng. (3) Nút "Đã nhận bài viết" không có nút huỷ (hàm server không có chiều ngược).
- Test (`test_chi.py`, +4 test): dùng bản sao seed đổi id (uuid5, buổi `anh6-2026-12-13-ct`, mã câu `ct-…`) để không đụng dữ liệu người khác trên DB local dùng chung, dọn sạch trong `finally` (kể cả sao lvl2/lvl3 mới sinh). 4 test hỏng trong `test_online.py` (sao `mas:`/bộ đề/ôn = 0 theo 182) có sẵn trước thay đổi này, thuộc phía em.

**14/12 — đưa T-027 lên thật (chị: "deploy đi, tự sửa ghi chú và data").**
- **Không đổi sao của các loại đang chạy** (thạo, ôn, bộ đề giữ như 160) vì chị đang soạn luật sao mới: phần cắt sao của 180/182 tách ra `supabase/pending/cat_sao_t027.sql` (chưa chạy). Các loại mới (mission 1, paper_home 1, paper_exit 2, paper_level2 2, paper_level3 3) có trong `reward_rules`.
- `183_anh6_loop_live.sql`: (1) trang "Theo dõi lớp" chỉ tính câu web (`v_anh_chi_answers` lọc `source = 'web'`), "lần cuối vào" bỏ event chị ghi; (2) nhập file kế hoạch không phụ thuộc thứ tự: ghi chú trỏ buổi chưa có → `session_id` trống, nhập lại sau khi có buổi thì gắn; (3) sửa bài giấy sau xác nhận cũng cộng sao mức 2/3 (hàm chung `anh__paper_level_stars`). pgTAP 186/186; e2e trang chị 9/9.
- Phần web học sinh (nhiệm vụ, câu kiểm, khoá menu, 140 câu) chưa có trong lần deploy này.

**Bản 3 trang chị (agent) — 14/12, nhánh `v3-chi`** (`T027_v3_SAO_VA_MUC_TIEU.md` §5 + §3; dựa trên `184_anh6_rules_v3.sql`). Chỉ sửa `src/chi.html`, `tests/e2e/test_chi.py`, thêm `tests/e2e/test_chi_v3.py`.
- Tab mới **"⭐ Sao & mục tiêu"** (`#tab=sao`, không tự làm mới vì có ô nhập, như tab Vòng học). Phần nào máy chủ chưa có (view/bảng 404) thì chỉ phần đó báo "cần migration 184", các phần khác vẫn chạy.
- **Mục tiêu** (`v_anh_goals_chi`): bảng 4 em × (xong nhiệm vụ, bài viết, mục lên mức ≥ 2 trong tuần, huy hiệu tuần, mục mức ≥ 2 / mốc lớp); mục tiêu lớp (mục mức 3 cả lớp / 8, số bạn đủ 6 mục, hạn, còn mấy ngày). View chỉ có tuần hiện tại → bảng tuần chỉ hiện khi đang xem tuần này.
- **Sao trong tuần** (`v_anh_star_week`): ma trận em × loại sao (nhóm Nhiệm vụ / Bộ đề / Ôn / Giấy / Khác), ô = tổng sao + số lần, cột Tổng, Sao web, Bộ đề / web; lùi/tiến tuần. Cờ đỏ khi sao bộ đề > 60% sao web; cờ vàng khi em có ngày chạm trần luyện đề (đọc `star_ledger` exam_set_rec/free/review theo ngày VN ≥ `daily_cap`) mà trong tuần không có `paper_level2` (spec §8). "Sao web" = diag, clc, mission, mission_week, exam_set*, review, kp_mastered, lapse.
- **Thi thử**: chọn buổi (`class_sessions`, mặc định buổi mới nhất), mỗi em một nút "Đã làm đủ đề thi thử" → `anh_grant_mock`; đã ghi (`star_ledger` `mock:<buổi>`) thì hiện chip "✓ đã ghi (+N ★)". Nút "Đã nhận bài viết" giữ ở Vòng học › Hằng ngày.
- **Luật sao**: bảng `reward_rules` (nhãn + "khi nào được" + giới hạn tiếng Việt cho mọi loại, `daily_capped` từ DB), sửa số → `anh_set_rule` (số nguyên; `rate_change` chỉ đọc). **Trần, tỉ giá, mốc**: `daily_cap`, `star_vnd` (hỏi lại, ghi rõ không nhân sao cũ / không tính lại giá quà), `week_goals`, `class_goal` (chỉ sửa ô số và ngày; `title`, `emoji`, `members` giữ nguyên), `exam_weights` dạng bảng theo dạng đề → `anh_set_setting`. Không có ô cho `mission_rules` (hàm cho sửa nhưng spec không yêu cầu). **Lịch sử sửa luật**: 40 dòng `rules_edits` mới nhất (lúc, email, sửa gì, `from_value` → `to_value`).
- Tab "Theo dõi lớp": bỏ thẻ 300★ (`goalHTML`); thay bằng thẻ **"Mục tiêu lớp: đi ăn lẩu"** đọc `v_anh_goals_chi` (chị thấy số từng em). `members()` ưu tiên `class_goal.members`, rồi `team_goal.members`.
- Test: `test_chi_v3.py` 6 test (thẻ lớp, sửa luật + lịch sử, sửa cài đặt, thi thử, mục tiêu + ma trận tuần có cờ 75%, chuyển tab); trả lại mọi số đã đổi, xoá dòng `rules_edits`/`star_ledger`/`class_sessions` đã tạo. `test_chi.py`: chữ thẻ lớp mới; sao bài viết đọc `reward_rules.paper_home` (không ghim 1). 15/15 xanh trên DB local có 184.
- **Còn để ý:** thẻ từng em (view 170) vẫn có "Bị trừ vì quên" (lịch sử cũ, nay lapse = 0) và "Hôm nay (tính trần)" tính theo view 170 — chưa kiểm view này có đổi theo trần 9 / loại capped mới chưa. Chú giải "Thạo: 3 câu đúng liền" là chữ cũ.

**14/12 — T-027 web (agent) · M1 phần web em (`T027_PLAN.md` mục 3; nhánh `t027-web`).**
- File mới `anh6/src/mission.js` (ghép sau `dictionary.js`, trước `boot.js`). Không sửa engine chấm; móc vào `home`, `nextPrac`, `pickSkill`, `pickItem`, `record`, `emit`, `examMenu`/`startSet`/`startPrac`/`practiceSkill`/`startReview`, `kdResult`, `earnWays`, `applySrv`. Không đụng `src/chi.html`.
- **Dữ liệu:** gọi `anh_missions` khi về trang chủ (tối đa 1 lần/60 giây), lưu bản sao `localStorage['anh6_mis']` (chỉ dùng khi cùng mã em và cùng ngày VN). Không gọi được (mất mạng / server chưa có hàm) và không có bản sao → không có thẻ, menu không khoá. Ngày VN tính trên máy (UTC+7), so với `today` của server.
- **"Đã gặp"** = id trong `seen_items` của server **hoặc** trong `S.attempts` (mọi chế độ). Câu đã gặp chỉ dùng lại khi máy biết lần làm gần nhất ≥ 2 ngày (`S.attempts.ts`); câu chỉ có trong `seen_items` (không có giờ) coi như vừa gặp, không dùng lại.
- **Câu dùng được:** chỉ câu tự gõ (`t:"txt"`); trắc nghiệm chỉ cho mục `kind = 'phon'` (theo `kp_info`, dự phòng `isBtnKP`). **Câu xếp thẻ (`ord`) không dùng** trong nhiệm vụ (không phải tự gõ).
- **Phần 1 (câu kiểm):** mỗi mục 1 câu chưa gặp chọn ngẫu nhiên. Màn riêng (không qua `nextPrac`): không gợi ý, không lý thuyết, không "Em chưa chắc", không tra từ, không làm lại, không báo đúng/sai; xong hết mới hiện bảng đúng/sai + đáp án. Ghi `answer` `mode:'web_check'`, `hints:0`, `sol:false`, `mission_id`, `seen_before:false`; `S.attempts` mode `web_check`. Câu kiểm sai: chuỗi đúng của mục về 0. Mục không còn câu chưa gặp → không có câu kiểm (báo ở bảng), phần luyện vẫn thử câu ≥ 2 ngày.
- **Phần 2 (luyện):** mục câu kiểm sai **hoặc** `levels[kp] < 2` (không có mức = 0). Nếu mọi mục đều ổn mà nhiệm vụ mới có < 3 câu (server cần ≥ 3 câu `answer` có `mission_id` để cho sao) → luyện thêm các mục được giao cho đủ. Chọn: xen kẽ các mục (vòng tròn); vừa sai thì câu tiếp cùng mục (giữ ý "câu tiếp cùng mục để chốt cách làm"); trong mục: câu chưa gặp trước, rồi câu đã gặp ≥ 2 ngày; trong đó **câu khó nhất trước** theo bậc `misTier`: 0 = viết lại cả câu (có `pre`, hoặc không có chỗ trống và đáp án ≥ 4 từ), 1 = sửa lỗi ("Câu có 1 lỗi", "Sửa phần sai", dạng `err`), 2 = điền, 3 = trắc nghiệm. Không lặp câu trong một nhiệm vụ (kể cả câu kiểm). Vòng sửa lỗi là `pracCheck` cũ (sai → gợi ý → làm lại → đáp án + chọn lý do); nút "Xem lý thuyết", "Em không hiểu", tra từ vẫn có ở phần luyện. Câu luyện ghi `answer` `mode:'kp'` như luyện thường + `mission_id` + `seen_before`.
- **Dừng:** `max_items` **tính cả câu kiểm** (spec mẫu 12 câu/10 phút: 4–6 câu kiểm + 6–8 câu luyện, để buổi tối không dài quá dự kiến); phút = tổng `active_ms` của các câu (cả câu kiểm). Phần kiểm luôn làm hết, chỉ kiểm điều kiện dừng trước mỗi câu luyện. Thiếu `spec` thì mặc định 10 phút / 12 câu.
- **Hết câu:** mục hết câu (chưa gặp và ≥ 2 ngày) trong phần luyện → log `mission_pool_empty {assignment_id, kp, step:'practice', day}` một lần/mục/nhiệm vụ, chuyển mục khác; hết mọi mục → kết thúc sớm (vẫn `done:true`, `ended_early:true`).
- **Kết thúc:** `mission_finish {assignment_id, done:true, n, first, first_pct, active_ms, key:'mission:<ngày VN>', day, check_n, check_first, ended_early}`, cid `ev:mission:<ngày>`; rồi `claimQ('mission', key, cid)` (hàng chờ gửi event trước, xin sao sau). Số sao lấy `SYNC.srv.rules.mission`. Chỉ xin một lần/ngày (`S.misDone[aid]`, `done_today` của server, `S.starLog` key); làm thêm cùng ngày (nút "Làm thêm câu mới (không có sao)") vẫn ghi `mission_finish` cùng cid (server bỏ trùng) nhưng không xin sao. Màn kết thúc: số câu đúng ngay trước, rồi `finish_prompt`, rồi "Chụp gửi chị qua Zalo trước 21:00". Tiến độ lưu ở `S.mis` (đồng bộ qua save_state): "Tạm nghỉ" rồi bấm "Làm tiếp" trên thẻ là làm tiếp đúng chỗ (câu đang hiện dở chưa nộp có thể đổi câu khác).
- **Khoá menu:** có nhiệm vụ web hôm nay chưa xong → `examMenu`, `startSet`, `startPrac` (luyện kiến thức/dạng đề), `practiceSkill`, `startReview` (ôn lại) hiện màn "Em làm nhiệm vụ hôm nay trước nhé … Phần luyện thêm đó không có sao" + nút "Làm nhiệm vụ" (log `mission_lock`). Bài dò, Sổ, quà không khoá. Không có nhiệm vụ → mở như cũ. Lúc vừa mở web, trước khi `anh_missions` trả về, menu dựa vào bản sao trên máy (lần đầu trong ngày có thể mở vài giây).
- **Câu đã gặp không tính thạo (mọi chế độ, `app.js record`):** `seenBefore(id)` tính trước khi ghi; câu đã gặp mà đúng thì chuỗi giữ nguyên (không cộng), sai thì về 0. `S.attempts` thêm `sb:true`; mọi `answer` (luyện, bộ đề, bài dò, câu kiểm) có `seen_before`. Ôn nhớ lâu (mode review) không đổi.
- **Sao theo luật server:** thêm `starsOn(...)` trong `app.js`; việc 0 sao không hiện "+N ★" (việc cần làm, lộ trình, giới thiệu, menu dạng đề, xong bộ, cách kiếm sao, thẻ ôn lại, thẻ lẩu, toast quên). Bộ dạng đề nói thẳng "Không có sao" / "Bộ dạng đề không có sao". Phạt quên (`lapse` −2) vẫn hiện vì server vẫn trừ. `STAR_RULES.mission` lấy từ `rules.mission`.
- **Đổi chữ "Vững"** (chỉ bản em): `STATUS.VUNG.t` = "Làm tốt trên web, chị sẽ kiểm tra trên lớp" (đặt trong mission.js, `engine.js` và `chi.html` không đổi); màn kết quả dò "Em làm tốt trên web N/M mục kiến thức (chị sẽ kiểm tra trên lớp)"; trang chủ "Em đã làm tốt các mục trên web, chị sẽ kiểm tra trên lớp."
- **140 câu w51** (`content2.js`, khối cuối trước `BYID`): `PX`/`PBX` với mã ghi sẵn (PHV-21…, không qua `_id`), `kind:"kp"`, `src:"w51"`. Đáp án tương đương trong file nguồn cách nhau bằng " | ". "… / → X …" đổi thành xuống dòng "→ X …"; câu viết lại không có chỗ trống thì `pre = X` (gõ cả câu hay phần sau đều được). Trắc nghiệm ngữ âm giữ thứ tự lựa chọn (`noshuf`, như PB cũ). Câu mới cũng vào kho bài dò của mục (các em đã dò xong nên không ảnh hưởng). Golden: `tests/golden/golden_w51.json` + `test_golden_w51.py` (mọi đáp án chuẩn/tương đương, cả dạng viết thường bỏ dấu câu, đều đúng; bỏ trống/gõ bừa sai; trắc nghiệm chỉ đúng đáp án); golden cũ xanh (câu cũ chấm y hệt). `test_new_items.py` cho phép câu `src:"w51"` có `kind:"kp"`.
- **Test:** `tests/test_mission.py` (10 test, trang offline, đồng bộ giả: `SYNC.on`, `SYNC.blocked`, đọc `SYNC.q`); e2e `tests/e2e/test_mission_online.py` (A6-99, tạo/xoá bài giao + mọi dòng test sinh ra; chờ bằng vòng lặp Python). Sửa `test_online.py`: 4 test đang đỏ từ trước vì ghim số sao cũ (182 đổi `kp_mastered`, `exam_set`, `review` về 0) nay đọc số từ `SYNC.srv.rules`; khi bộ đề 0 sao, màn xong bộ chỉ còn "Bộ dạng đề không có sao" (lý do câu cũ/làm vội vẫn nằm ở `star_ledger.reason`).
- **Hỏi chị:** (1) `lapse` vẫn −2 trong khi ôn đúng 0 sao: em quên bị trừ mà nhớ không được cộng — có muốn đưa `lapse` về 0? (2) Mục tiêu lẩu 300 ★/tháng tính theo luật cũ, nay một em chăm chỉ được khoảng 8–18 ★/tuần → khó đạt; chị đổi `team_goal.stars_target`? (3) `max_items` có tính câu kiểm không (đang tính)?

**10/12 (chiều) — câu mới vào Luyện kiến thức + hạn mức Unit 4 (chị: "unit 4 nhiều quá", "có sửa đi").**
- Vấn đề: 1.178 câu nhập 09/12 chỉ vào dạng đề; Luyện kiến thức vẫn 265 câu (6–11 câu/mục), cộng luật không lặp 3 ngày → em luyện vài câu là "hết câu mới". Kho dạng đề lệch Unit 4 (VOC ~43%, W_CUE 60%, R_CLOZE/R_COMP ~37%…), bộ đề trung bình 4–6/10 câu Unit 4.
- `anh6/src/kpmap.js` (ghép sau `dedup.js`, cả bản em và engine của `chi.html`; tính vào `cv`):
  - `KP_EXTRA {mục: [mã câu dạng đề]}`: **452 câu** gắn thêm. Ngữ pháp gắn tay từng câu, chỉ khi câu hỏi đúng điểm của mục (G_PS/G_PC/G_THERE/G_PREP/G_COMP/G_QTY/G_MOD/G_WILL/WF/W_RW/ERR); theo luật: PRON gạch chân -s/-es → PRS, PRON khác → PODD, STRESS mà cả 4 từ 2 âm tiết → STR. Bỏ qua: câu đã ẩn, câu trùng nguyên văn câu kp của mục, câu kiểu "luật" (G_COMP-39..41), nối vế câu (G_COMP-62..71), câu hỏi nghĩa từ vựng. Một câu chỉ gắn một mục.
  - Mục trước → sau: COMP1 11→55, COMP2 10→50, PODD 8→79, RWC 6→41, MUST 6→32, PCF 6→28, STR 8→28, PRS 7→26, SHOULD 6→26, THERE 6→24, DO 7→20, WF4 8→20, AAS/SOME/PREP1/PREP2 →16, V3 →15, ING/HOW/MODV →14, ADV/CONJ →13, WILL →12, ADJ/SUP →11, SVA/DIR1/DIR2 →10, BE/DBL →9, PSPC/LESS/INT/PHV →8, FREQ/PLUR1/PLUR2 →7, ASAS 6 (không có câu phù hợp: ASAS, PHV, PLUR1).
  - `UNIT_EXTRA`: gắn unit cho 78 câu mới nguồn không ghi unit (theo chủ điểm/ngữ pháp Global Success 6), để hạn mức tính đúng. Câu cũ (không `src`) coi như không phải Unit 4.
- `engine.js`: `skPool(sk)` = câu của mục/dạng + bản sao câu gắn thêm mang `s` = mục (giữ `id`, `xs` = dạng gốc) → chuỗi đúng, thạo, ôn, sự kiện `answer` (payload `kp/skill`) tính cho mục đang luyện; `BYID` giữ nguyên dạng gốc. `itemHist` tính theo **mã câu ở mọi chế độ** (câu làm ở mục thì dạng đề không ra lại trong 3 ngày và ngược lại — khớp cách server tính "câu mới" theo `payload.id`). Bài dò không đổi (`kdPickProbe` chỉ lấy câu `kind:"kp"`).
- Hạn mức Unit 4 (`UNITQ`): trong một bộ đề (hoặc 10 câu luyện dạng đề gần nhất trong 6 giờ) đã có 3 câu Unit 4 thì ưu tiên câu unit khác **cùng tầng**; tầng chỉ còn Unit 4 thì vẫn lấy (không rút ngắn bộ, không lặp câu). Không áp cho dạng So sánh (G_COMP, vốn là ngữ pháp Unit 4) và câu ôn nhớ lâu. Đo 20 bộ/dạng: Unit 4 trung bình VOC 5,2→3,0; W_CUE 6,4→3,0; W_RW 5,0→2,8; WF 4,8→3,0; R_CLOZE 4,3→2,8; R_COMP 3,9→2,7.
- `app.js setBack`, `economy.js freshAvail` dùng `skPool` + `itemHist` (đếm "còn N câu mới" theo mã câu).
- Test: `tests/test_kp_extra.py` (KP_EXTRA hợp lệ; kho mục có câu gắn thêm, bản sao đúng `s`; bài dò không dùng câu gắn thêm; luyện mục ghi attempt theo mục và bộ đề không ra lại câu đó; bộ đề ≤ 3/10 câu Unit 4 ở VOC/R_CLOZE/W_CUE/W_RW/R_COMP; G_COMP không áp; hết câu unit khác thì vẫn đủ bộ bằng Unit 4). `test_pick_norep.py`: kho = `skPool`, attempt giả mang `s` = mục. Chưa chạy e2e/pgTAP ở phiên này (không có Supabase local); không đổi SQL.
- **10/12 — lỗi chấm em báo:** câu nhiều chỗ trống ("Điền các chỗ trống theo thứ tự, cách nhau bằng dấu /"), đáp án lưu "go / read", em gõ "go/read" → `norm` giữ nguyên dấu "/" nên hai chuỗi khác nhau → chấm sai. Sửa trong `grade`: nếu câu trả lời có "/", so lại sau khi chuẩn khoảng trắng quanh "/" (chỉ thêm đường đúng, golden vẫn "chỉ sai → đúng"). Test `test_cham_nhieu_cho_trong_dau_gach_khong_can_cach`.
- **10/12 — rà các lỗi chấm cùng kiểu** (`tests/grade_variants_audit.js`, chạy trên mọi câu tự điền): ngoài dấu "/", câu đúng còn bị chấm sai khi em (a) chép thêm 1 chữ ngay trước/sau chỗ trống — câu dạng đề không có `stripCtx` như câu kp (≈100 + 108 câu), (b) viết cả câu (276 câu, cả 168 câu kp), (c) viết chính tả Mỹ: neighborhood, center, color… (29 câu), (d) viết số bằng chữ số: 3 bedrooms (8 câu). Viết tắt hai chiều (don't/do not, it's…) đã đúng sẵn. Sửa: `altOK` trong `grade` — chỉ là đường "đúng" thêm sau khi so bình thường không khớp: thử bỏ chữ chép quanh chỗ trống (kể cả khi có gợi ý trong ngoặc), so với câu đầy đủ (điền đáp án vào chỗ trống, bỏ lệnh và gợi ý), quy chính tả Mỹ → Anh, số 0–20 → chữ. Golden: 0 phép chấm đổi (mẫu sai vẫn sai). Chưa xử lý: em bật bộ gõ tiếng Việt (Telex biến "does" thành chữ có dấu) — cần xem dữ liệu thật trước.

**10/12 (chiều) — độ chắc từng mục thay cho "đúng 3 câu liền", chống làm vội, thẻ bài học (chị: "tối ưu accuracy, không tối ưu thời gian").**
- `src/adaptive.js`: `S.mastery[sk].conf` 0–1. Khởi điểm theo bài dò (Vững .85, Ẩu .5, Cần đọc .35, Hổng .15; mục/dạng không có kết quả dò .35); dữ liệu cũ chưa có `conf` thì tính lại từ `S.attempts`. Mỗi câu (`confStep`): đúng ngay câu mới, không vội: p += (1−p)·g (g = .45 câu tự viết/sắp xếp, .30 trắc nghiệm/tìm lỗi); đúng câu đã gặp: g = .08; đúng mà vội: không đổi; sai rồi tự sửa ×.85 (sau "Em không hiểu" ×.75); sai hẳn ×.65; xem lời giải ×.60; sai mà vội ×.50; lặp lại đúng lỗi cũ (cùng `cause`) thêm ×.85. Thạo khi p ≥ .90 (từ Hổng: ~4 câu tự viết đúng liền, ~6–7 câu trắc nghiệm; từ Ẩu: ~3). "Vội" = lần nộp đầu sớm hơn ngưỡng `rush_ms` của dạng (câu gắn thêm dùng ngưỡng dạng gốc). `m.streak` vẫn đếm nhưng không còn quyết định thạo.
- Câu dạng đề gắn với một mục (KP_EXTRA): đúng ngay câu mới → mục đó tăng một nửa; sai → mục đó ×.85 (vội ×.50); mục đã thạo xuống dưới .60 → mất thạo (`mastered=null, stage=0`), quay lại luyện, báo em. Không trừ sao; thạo lại không cộng sao lần 2 (server đếm vòng theo câu ôn sai, nên key `mas:<mục>` trùng). Ôn nhớ lâu giữ luật cũ (đúng +2, sai mất thạo, −2 server tự ghi) và cũng cập nhật độ chắc.
- Khoá nút Kiểm tra: `lockMs` = 0,7 s + 0,11 s/từ (đề + lựa chọn), tối thiểu 1,5 s, tối đa 60% ngưỡng vội của dạng (khoảng còn lại vẫn tính là vội). Nút `disabled` với vạch tiến trình; Enter/phím tắt bị chặn bằng `lockBlocks`. Không áp cho bài dò.
- Nộp sai mà vội → cú (nhân vật tự vẽ, SVG) cầm búa hơi gõ "Bốp! Chậm lại nào!" + số giây + "sai vì vội làm độ chắc giảm mạnh". Đúng mà vội → cú nhắc "không tính vào độ chắc". Sau mỗi câu: "Độ chắc mục này ±x% (lý do) → y% · còn khoảng N câu đúng ngay nữa". Đầu câu: thanh độ chắc + vạch 90% + "còn ~N câu đúng" (thay "Chuỗi đúng x/3").
- "Em không hiểu" khi chưa thử trả lời: không hiện đáp án; hiện gợi ý + nút mở bài học, tính là một lần sai, em phải tự trả lời; sai thêm mới có lời giải.
- `src/lessons.js`: `LESSONS` cho STR, PRS (chị đã dạy quy tắc, nhấn mạnh), INT, LESS, DBL (chưa dạy kỹ), BE, ADV, PHV: quy tắc, các bước, ví dụ, cặp đúng/sai, bẫy. Hiện một lần trước câu luyện đầu tiên của mục (`S.lessonSeen`, event `lesson_view`), mở lại bằng "Xem lý thuyết". `hintFor`: gợi ý lần sai đầu theo `cause` (19 lỗi hay gặp), PHV theo nghĩa cần điền, PRS/STR theo quy tắc; còn lại gợi ý chung của mục.
- Test: `tests/test_adaptive.py` (luật độ chắc, số câu co giãn, thạo theo độ chắc, vội không thạo được, khoá nút + cú, "Em không hiểu", mất thạo qua bộ đề, thẻ bài học, gợi ý không lộ đáp án PHV). e2e sửa theo luật mới (`master()` giả lập 9 giây/câu, `give_up()`), chưa chạy được ở phiên này (không kéo được image Supabase).

- **10/12 — kịch bản thử** (`src/testkit.js`): đăng nhập mã 99 rồi mở `/?kichban=1` → xoá bài làm của A6-99, dựng: hổng STR, PRS, BE, LESS, DBL (có thẻ bài học); ẩu INT, ADV, COMP1, SVA; COMP1 đã thạo nhưng độ chắc 68% (sai 2 câu so sánh trong bộ đề là mất thạo); SVA thạo từ 3 ngày trước, đến hạn ôn. Chỉ chạy với A6-99.

## 10/12 (tối) · Em đang rối → bắt đọc lại → báo chị giảng
- adaptive.js `stuckCheck` (chỉ luyện kiến thức): 3 câu liền chưa đúng ngay (hoặc 5 câu gần nhất có ≥ 4 câu vội) → lần 1: màn đọc lại (3 câu em vừa làm + thẻ bài học, nút làm tiếp mở sau 10 giây). Lần 2 sau khi đã đọc lại (hoặc ≥ 8 câu mà độ chắc < 30%): do rối → tạm dừng mục 1 ngày (`S.park`, engine `parked()`), cờ "cần chị giảng"; do vội → cờ "cần chị nhắc", không dừng.
- Mỗi lần ghi sự kiện `stuck` {kp, kp_name, level, why, parked, conf, n_wrong, answers[q,resp,key,rush,sol]}. Không cần migration: `events` nhận kind tuỳ ý, chị đọc được qua policy t_events.
- chi.html: mục "Em đang rối" (7 ngày, bấm xem câu em làm) + cảnh báo đỏ "Cần chị giảng" / vàng "Rối/Làm vội ở …" trên thẻ từng em.
- Thẻ bài học thêm COMP1, PODD.
- A6-99: thẻ "Thử thuật toán" v2: 5 vai (mù mờ, vội, học dần, ẩu, vững) × mục kho lớn (COMP1, PODD), nút đặt lại riêng mục đó về Hổng.
- Mô phỏng 5 vai × 2 mục × 3 lần trên engine thật: vững thạo sau 4–14 câu; ẩu 8–20; học dần 10–17 (bị bắt đọc lại 1 lần); vội không thạo sau 20 câu, bị nhắc 3–4 lần; mù mờ bị dừng + báo chị sau 6–13 câu.

## 10/12 (chiều) · Họ từ + từ điển bài đọc
- `src/wordfam.js` (agent soạn, chị duyệt sau): AFFIX (21 phụ tố đã học + 7 phụ tố `extra` chỉ để ghi họ), WFAM 90 họ từ (mọi họ của câu WF/WF4/ADJ cũ + từ có phụ tố trong đoạn đọc + chủ đề Unit 1–6), 146 câu luyện mục mới WFX. Bỏ 3 câu khó hiểu (right to education, naturally curly, in agreement).
- `src/wordfam_kp.js`: SKILLS.WFX (không vào KPS/KP_ORDER → bài dò, golden giữ nguyên; probe golden bỏ WFX khỏi danh sách dạng để chuỗi ngẫu nhiên như cũ). Câu WFX thêm vào BYID cuối wordfam.js.
- `src/wordfam_ui.js`: activeKPs + WFX; kpStatus(WFX) = mức thấp hơn của WF4/ADJ, tối thiểu Ẩu (S.kd.res.WFX đặt tay thì theo đó); từ điển hiện cả họ (ẩn nếu họ chứa đáp án/lựa chọn của câu đang làm); lưu theo họ (S.words[].fam); Sổ từ mới, Ôn từ hiện cả họ; sau câu từ loại hiện họ của đáp án + nút lưu; gợi ý theo họ ("Em viết tính từ… chỗ này cần trạng từ"); CAUSE_HINT cho 11 nhãn lỗi từ loại; LESSONS.WFX.
- `src/dict_pas_a.js`, `dict_pas_b.js` (2 agent): nghĩa theo ngữ cảnh cho 67 đoạn đọc còn thiếu (1.051 mục), bỏ từ dễ (zipf ≥ 5), không giải nghĩa từ đang bị hỏi.
- A6-99: thêm vai "Họ từ (mới)".

## 10/12 (chiều muộn) · Câu khó ra ít hơn + mục "Từ mới trong bài đọc"
- Câu khó: `it.hard`. engine.js `HARDQ={cap:1,per:5}`: 5 câu gần nhất của mục đã có 1 câu khó → ưu tiên câu không khó cùng tầng. Chip "⭐ Câu khó" trên câu. Danh sách khó của Họ từ và chỉnh nhãn khó của từ mới ở `items_tail.js` (chị duyệt).
- Mục VOCR (`vocab_kp.js` + `vocab_pas_a/b.js`, 2 agent): 279 câu, 67 đoạn, mỗi đoạn 2–5 từ không thuộc họ từ; dạng chọn nghĩa trong câu trích (VRM) và dùng từ trong câu mới (VRU); 53 câu khó. Ưu tiên từ của đoạn em đã đọc. Trạng thái xuất phát "Chưa chắc" sau bài dò. Không tra từ trong câu (lộ nghĩa). Sau câu có nút lưu từ vào Sổ từ mới.
- `items_tail.js` thêm câu mới vào BYID (sau dòng dựng BYID của content2.js).

## 10/12 (tối) · Nút "Em gặp từ mới", ôn nhanh từ mới, bỏ "Em sai vì sao?"
- Từ điển: nút "📖 Em gặp từ mới" (mặc định tắt, khoá localStorage mới `anh6_dict2`); bật thì gạch chân từ, chạm từ → khung bên phải (máy tính, nội dung bài lùi sang trái) / tấm dưới đáy (điện thoại): nghĩa theo ngữ cảnh, họ từ, câu ví dụ, nút lưu, số từ trong Sổ từ mới và số từ đến lượt ôn. Khung không đóng khi em chọn đáp án; đóng bằng ×, đổi câu thì đóng.
- Ôn nhanh giữa giờ (`WQ` trong dictionary.js): giữa hai câu (không chen vào bộ đề), có ≥ 5 từ đến lượt ôn, hoặc có từ đến lượt và đã 20 phút từ lần ôn nhanh trước / lúc mở web → màn "Ôn nhanh 5 từ mới" (Ôn ngay / Để sau 15 phút); ôn xong "Làm tiếp bài luyện". Sự kiện word_quiz_prompt, word_quiz_later.
- Bỏ bước bắt chọn "Em sai vì sao?" (chị: em chọn bừa, gây vướng). Sai lần 2: hiện đáp án + giải thích + "Lỗi em vừa mắc" (khi đáp án sai khớp lỗi hay gặp), ghi bài ngay, "Câu tiếp" bấm được luôn; nút phụ "🤔 Em đọc lời giải rồi mà vẫn chưa hiểu" → self "K", cờ cho chị, sự kiện still_confused, mở bài học. e2e đã sửa theo (chưa chạy được ở đây).
- Mục Từ mới: bỏ 21 từ chị gạch (items_tail.js VOCR_DROP) → 258 câu.

## 10/12 (tối muộn) · Chị góp ý: từ vựng là BÀI TẬP riêng, họ từ là một phần của từ điển
- Nút "📖 Em gặp từ mới": vàng, chữ đậm, nổi trên nền; bật thì xanh "Đang chọn từ mới · Xong".
- Bỏ "Ôn nhanh giữa giờ" (chen vào bài ngữ pháp → đổi ngữ cảnh; thẻ lật tự chấm "Nhớ rồi" em bấm bừa; nút "Để sau" em luôn chọn; không có sao).
- `vocab_daily.js`: bài tập riêng "Từ vựng mỗi ngày" (thẻ ở trang chủ ngay dưới lời chào, viền vàng khi hôm nay chưa làm). Bộ 10 câu trắc nghiệm theo nhóm: ≤ 4 câu ôn từ đã lưu đến hạn (WQ: hỏi nghĩa trong câu ví dụ; từ lưu theo họ thì lượt lẻ hỏi dạng khác trong họ) → 3 câu họ từ (WFX, ưu tiên họ của từ đã lưu / gặp trong bài đọc) → 3 câu từ mới bài đọc (VOCR, ưu tiên đoạn đã đọc); tối đa 1 câu khó mỗi nhóm. Chạy như bộ đề (SETST "TUVUNG", mode exam, set_cid) → máy chủ chấm và thưởng như bộ đề (+2, +1 nếu đúng ngay ≥ 80%), không cần migration. Không tính độ chắc/thạo cho câu trong bộ. Từ đã lưu: đúng → hẹn 1, 3, 7… ngày; sai/vội → mai hỏi lại. Sổ từ mới: nút ôn mở bộ này.
- Họ từ và Từ mới không còn là mục kiến thức (bỏ khỏi activeKPs, không thẻ bài học, không thạo).
- Từ điển: mọi từ thuộc một họ (kể cả từ chưa có nghĩa riêng) đều hiện cả họ, tô đúng từ em gặp, thêm "Vì sao có các từ này": từ gốc + phụ tố → từ mới, nghĩa của phụ tố (`wfLogic`, cha = dạng ngắn hơn cùng phần đầu, ưu tiên đúng loại từ phụ tố nhận vào). Cũng hiện sau mỗi câu họ từ.
- A6-99: kịch bản v4.

## 11/12 · Chỉnh sao chống lạm phát (migration 180, chưa chạy trên project thật)
- Chị: giảm ≥ 30%, +2 không dễ, có phạt làm ẩu, GIỮ trần cao (15) để em cố thêm; mục tiêu luyện nhiều + đúng ngay cao.
- Bộ đề + Từ vựng mỗi ngày (≥ 70% câu mới không vội như cũ) chấm theo bậc đúng ngay: ≥ 90% +3 · ≥ 70% +2 · ≥ 50% +1 · dưới 0. Ít câu tính được (30–69%) +1.
- Phạt làm vội: cứ 3 câu vội −1 sao, bộ thấp nhất −2; sao âm không tính trần (không "trả lại" chỗ trong trần).
- Từ vựng mỗi ngày: từ bộ 2 trong ngày tối đa +1. Bộ đề cùng dạng: không giới hạn (luyện nhiều được nhiều).
- Giữ: thạo +1, nhớ lâu +2, quên −2, giá quà, trần 15. Lịch hạ trần để sẵn nhưng rỗng.
- Chấm lại dữ liệu 07–09/12 (39 bộ): 89 → 61 sao (−31%).
- Số trong app_settings.set_rules; web mirror economy.js SET_RULES (đổi một bên thì sửa bên kia).
- Test DB: 08_star_tuning (13 ý) + 05_economy cập nhật 4 ý theo luật mới; 01–08 xanh trên Postgres 16 cục bộ (auth giả).

## 11/12 · Kiểm tra bài cũ (recheck.js, chỉ web, không đổi server)
- Lý do: mục đã thạo bị bỏ qua khi chọn mục luyện, nên 409 câu thêm ngày 10/12 không đến được em đã thạo.
- Hàng chờ ở trang chủ: mọi mục kiến thức đã thạo mà bài dò từng chấm chưa vững (HONG/CHUA/AU) và còn ≥ 3 câu em chưa làm. Không giới hạn số mục/ngày (chị: "queue hết, các em làm dần").
- Mỗi mục 3 câu mới. Đúng ngay, không vội, ≥ 2/3: giữ thạo. Dưới: mục quay lại phần luyện, độ chắc hạ về 60%, không trừ sao.
- Không cho sao; luyện lại tới thạo cũng không thêm sao thạo (server coi trùng khoá). Kết quả lưu S.chk[mục].pool: mục chỉ vào hàng chờ lại khi kho lớn hơn. Sự kiện "recheck" gửi lên để chị xem.
- Mục bài dò chấm "vững" không vào hàng chờ (theo ý chị: chỉ mục em từng hổng).

## Gộp 14/12 (agent) · Nhiệm vụ hôm nay (T-027) + độ chắc / em đang rối / kiểm tra bài cũ (11/12)
- Nguyên nhân 6 test đỏ sau khi gộp: (1) test nhiệm vụ trả lời ngay lập tức nên bị khoá nút Kiểm tra vài giây (adaptive.js lockBlocks) → record() không chạy → câu không vào `S.mis.used`, `r.n` không tăng → lặp câu, không dừng ở max_items; (2) testkit.js dựng lại "kịch bản thử" của A6-99 ở home() đầu tiên, xoá bài làm dựng tay trong test; (3) test thạo viết cho luật "3 câu đúng liền", nay là độ chắc; (4) kho SVA có thêm câu dạng đề gắn vào mục (KP_EXTRA) nên "mọi câu SVA đã gặp" phải lấy theo skPool; (5) e2e còn bấm bước "Em sai vì sao?" đã bỏ 10/12; (6) 10 câu ADJ mới (w51) có 3 đáp án chưa có họ từ.
- Quyết định khi hai phần gặp nhau (mission.js):
  - Khoá nút Kiểm tra và đo vội vẫn áp dụng trong phần luyện của nhiệm vụ (câu kiểm không có khoá, như T-027).
  - Thẻ bài học (lessonGate) và màn "đọc lại bài" / "tạm dừng mục, chị giảng" (relearnGate) không chen vào phần luyện của nhiệm vụ: nhiệm vụ chỉ ra câu của mục chị giao, kể cả mục đang tạm dừng. stuckCheck vẫn chạy (sự kiện `stuck`, cờ cho chị); màn đọc lại hiện ở lần luyện tự do sau của mục đó.
  - Lượt kiểm tra bài cũ (CHKST) hay ôn lại (ECON.reviewOnly) còn dở thì bị bỏ khi vào phần luyện nhiệm vụ.
  - Khoá "làm nhiệm vụ trước" thêm `startChk` (kiểm tra bài cũ) và `startVocab` (nút Từ vựng mỗi ngày ở trang chủ gọi thẳng, không qua startSet; startSet('TUVUNG') vốn đã bị khoá).
  - Thạo: câu đã gặp mà đúng không cộng độ chắc, không tăng chuỗi, không bao giờ ra thạo, kể cả khi độ chắc đã ≥ CONF.pass; sai vẫn trừ. Câu mới: thạo khi độ chắc ≥ 90%, nên mục đang "Vững" có thể thạo ngay trong nhiệm vụ (xin sao kp_mastered riêng, hiện 0 sao), không ảnh hưởng sao nhiệm vụ.
- Họ từ: WFAM đã 90 họ (trần của check_wordfam.js, mỗi họ cần câu WFX) nên chưa thêm họ quiet / slow / safe. Câu ADJ-27/28/29 không hiện phần họ từ (wfAfter/hintFor bỏ qua, không lỗi). Chờ chị duyệt nếu muốn thêm họ + câu WFX.
- Test: test_mission (giả lập em nghĩ 9 giây, bỏ khoá; S.kichban; đếm sao kind='mission'; test thạo viết lại theo độ chắc; thêm test rối/tạm dừng không chen vào nhiệm vụ và khoá kiểm tra bài cũ/từ vựng); test_wordfam (giới hạn câu cũ + test riêng cho câu w51); e2e nhiệm vụ (bỏ bấm lý do sai khi không còn nút).
- Test e2e đã sửa theo cách làm 10/12 (lỗi có sẵn trên nhánh 11/12, không do gộp): test_dict bật nút "Em gặp từ mới" trước khi tra; Sổ từ mới ôn bằng bộ Từ vựng mỗi ngày thay cho thẻ lật.
- Còn đỏ (môi trường, không sửa ở nhánh này): Supabase local dùng chung đã có migration 184_anh6_rules_v3 (agent khác, chưa có trong repo): nhiệm vụ cần ≥ 8 câu, ôn +1 cả khi sai, quên 0 sao, bộ đề rec/free. 5 test e2e ghim luật 183 đỏ theo: test_chi::test_vong_plan_import_decide_and_daily, test_mission_online (max_items 6 < 8 → không có sao nhiệm vụ), test_online::test_link_diag_mastery_set_stars, ::test_set_old_or_rushed_items_few_stars, ::test_review_due_reward_and_lapse_penalty. Test nhiệm vụ e2e xanh khi chạy trước lúc 184 có hiệu lực. Khi gộp 184 cần sửa các test này theo luật v3.

## Bản 3 web học sinh (agent) · 14/12, nhánh `v3-web`
Theo `t027-v2/T027_v3_SAO_VA_MUC_TIEU.md` §2, §4, §6 và code thật của `184_anh6_rules_v3.sql`. Không sửa `chi.html`, `supabase/`.
- **File mới `src/v3.js`** (ghép sau `mission.js`): màn luật mới, trang Cách kiếm sao, thẻ Mục tiêu tuần / Mục tiêu lớp / Gợi ý hôm nay, hộp hỏi trước bộ đề, thông báo sao theo kết quả server, tỉ giá. Mọi số đọc từ `SYNC.srv.rules`, `settings`, `today_cap`, `rate_change`, `anh_goals`, `anh_recommend`.
- **Màn luật mới §4.1**: hiện khi `settings.rules_version` > `S.rulesAck` (lưu trong state, đồng bộ qua save_state); ack ghi `rules_ack {version}`; xem lại ở Quà › ⭐ Cách kiếm sao › "Xem lại thông báo luật mới" (không ghi rules_ack lần nữa). Chị sửa số trong reward_rules thì chữ đổi theo nhưng màn không hiện lại; chỉ tăng `rules_version` mới hiện lại.
  - Quyết định: **trang 3 (nhân đôi sao) chỉ có khi `rate_change` khác null** (185 đã chạy cho em đó). Chưa đổi tỉ giá thì màn có 2 trang, không nói chuyện nhân đôi (nói ra là sai sự thật).
  - Quyết định: **em mới** (chưa làm câu nào, chưa có dòng sao web) không cần màn "vì sao chị đổi": ghi nhận luôn `S.rulesAck`, không gửi `rules_ack`.
  - Vuốt ngang (scroll-snap) hoặc nút Tiếp; nút cuối "Em hiểu rồi".
- **Cách kiếm sao §4.2**: 3 nhóm, số từ reward_rules; "Hôm nay: x/9 sao luyện đề" từ `today_cap` (cộng ngay khi server trả sao exam_set_rec/free/review); trạng thái nhiệm vụ hôm nay; hai dòng "Quên không bị trừ sao." / "Bộ đề chỉ có sao sau khi xong nhiệm vụ.".
- **Trang chủ §4.3**: Nhiệm vụ hôm nay (thêm "Xong được {mission} sao") → Mục tiêu tuần (3 thanh, còn mấy ngày, huy hiệu khi `week.done`) → Mục tiêu lớp: đi ăn lẩu (lớp mức 3 / mục tiêu; của em mức ≥ 2 / 6; hạn + còn mấy ngày; "Cả lớp: x/y bạn đã đủ 6 mục"; không có số của bạn khác) → Gợi ý hôm nay (2 bộ, mờ + "Xong nhiệm vụ để mở sao bộ đề" khi nhiệm vụ todo). Bỏ thẻ 300★ (`teamCardHTML`, `anh_team_goal`) và thẻ "ôn lại". `goal_view {which:'week'|'class'}` một lần mỗi phiên mỗi thẻ. Tải `anh_goals` + `anh_recommend` khi về trang chủ (tối đa 1 lần/phút), lưu máy (`anh6_v3`).
- **Ôn trong câu kiểm §2.4** (mission.js): mục kiến thức thạo, stage 1–2, đến hạn (`S.mastery[k].due`) → thêm vào câu kiểm 1 câu tự gõ chưa gặp của đúng mục (ngữ âm được trắc nghiệm), `answer {mode:'web_check', review:true, kp, stage}`. Mục được giao mà đến hạn ôn: chính câu kiểm của mục là câu ôn (một câu). Sau câu: `review_done {key:'rev:<KP>:<stage>[:<vòng>]', ok}` + xin `review` (đúng hay sai). Vòng tính TRƯỚC khi ghi câu này (`econCycle` đếm cả `web_check`+`review`, khớp `anh__cycle` và phép trừ 1 ở server khi sai). Sai → mất thạo (mastered null, stage 0, độ chắc ≤ 60%), mục vào phần luyện của nhiệm vụ, toast "Phần này mình luyện lại nhé"; không có thông báo trừ sao ở đâu nữa (bỏ `econLapseCheck`).
  - Quyết định: tối đa **5 câu ôn** mỗi nhiệm vụ (đến hạn lâu nhất trước, `MIS_REV_MAX`); hết câu chưa gặp của mục thì để hôm sau. Dạng đề (EXAM_SK) không còn được hỏi ôn (bộ đề không tính thạo theo §2.3). Không có nhiệm vụ web thì câu ôn chờ tới nhiệm vụ sau (server không có hạn trên).
  - Không còn màn ôn riêng: `canPick(sk,'review')` trả false khi online (luyện tự do không hỏi ôn); `startReview()` dẫn vào nhiệm vụ. Bản không đăng nhập (test engine) giữ nguyên.
- **Bộ đề §2.3/§4.4**: không khoá cứng nữa. Nhiệm vụ todo → hộp "Bộ này chưa có sao vì em chưa xong nhiệm vụ hôm nay" [Làm nhiệm vụ trước] / [Vẫn làm bộ này] (cả Từ vựng mỗi ngày). `set_start {skill, recommended}`.
  - Quyết định: **luyện tự do (startPrac, practiceSkill mục kiến thức) và kiểm tra bài cũ vẫn khoá** tới khi xong nhiệm vụ (giữ "nhiệm vụ trước"; luyện tự do không có sao).
  - Menu dạng đề: "+{exam_set_rec} ⭐ (gợi ý)" / "+{exam_set_free} ⭐"; bỏ chữ thưởng ≥ 80%, bậc, phạt vội; bỏ mirror `SET_RULES`, `CAP_SCHEDULE`. `setEval` giờ ước lượng giống `anh__set_eval3` (câu chưa từng gặp + không vội ≥ 70%; chưa xong nhiệm vụ → 0; trần) chỉ để giải thích ở màn xong bộ.
- **Thông báo §4.4** (`claimResult` trong v3.js, sync.js gọi sau mỗi lần xin sao): theo `why` của server: few_new / cap / no_mission / "+n ⭐ lý do"; nhiệm vụ "+3 ⭐ Xong nhiệm vụ hôm nay"; `week_bonus>0` → "+5 ⭐ Em làm đủ 4 ngày tuần này!". Mỗi thông báo ghi `star_toast {kind, delta, reason}`. Thông báo ôn dùng lý do phía máy (không lộ đúng/sai khi còn ở phần câu kiểm). Không còn toast đoán trước lúc xin sao (rewards.js).
- **Nhiệm vụ §2.2/§4.5**: dừng theo spec nhưng **không trước khi phần luyện đủ `mission_rules.min_items` câu hoặc `min_minutes` phút** (đếm riêng `r.pn`, `r.pact`, không tính câu kiểm); các mục đều ổn thì vẫn luyện các mục được giao. Màn xong: "Hôm nay em làm {n} câu mới, {k} phần tiến bộ." (n = câu chưa gặp trong nhiệm vụ, kiểm + luyện; **k = số mục mà câu cuối em làm trong nhiệm vụ đúng ngay**), "Tuần này: {d}/4 ngày." (anh_goals; cộng tạm hôm nay rồi cập nhật khi server trả), lời nhắc viết, nút "Làm bộ đề gợi ý (+{exam_set_rec} ⭐)". Không hiện "+3" trước khi server trả lời. Server từ chối (`hint` few/rush/check, rpc giờ giữ `hint`) → nói rõ thiếu gì; few/rush thì mở lại nhiệm vụ (thêm 5 câu) để em làm tiếp rồi xin lại.
- **Tỉ giá**: `STAR_VND` (rules.js, đổi `const` → `let`) lấy `settings.star_vnd` (4000 hay 2000 đều chạy). Giá quà vẫn do server tính.
- Màn chào (app.js) nói theo luật bản 3 khi `rules_version ≥ 3`: luyện tự do không có sao, ôn trong nhiệm vụ, quên không trừ, bộ gợi ý / tự chọn.
- Test: `test_v3.py` (mới, 10), `test_star_tuning.py` viết lại theo bản 3, `test_mission.py` theo luật 184 (anh_boot giả `V3SRV`); e2e: `test_online.py` (bộ đề rec/free, few_new + trần, thẻ mục tiêu A6-99, màn luật mới), `test_mission_online.py` (≥ 8 câu luyện, hỏi trước bộ đề, câu ôn trong câu kiểm với em E2E mới). Bỏ test e2e "ôn riêng +2 / quên −2" và "thẻ 300★".
- Sửa kèm: `testkit.js` dựng lại kịch bản A6-99 làm mất `S.online_since` → lần mở sau sync.js "chuyển bài cũ lên" thành event `sid='legacy'` (không bị fixture xoá, làm hết câu mới BE/DO/PODD của A6-99 sau vài lần chạy e2e). Giữ `online_since` và `rulesAck`; fixture nhiệm vụ xoá cả event legacy, dòng rev:/lapse:/mas:/week: và rec:<ngày> do test sinh ra.
- Kết quả 14/12: `pytest anh6/tests` 127 xanh, 1 đỏ: `test_chi.py::test_vong_plan_import_decide_and_daily` (file của agent trang chị, còn ghim "+1 ★" nhiệm vụ của 183). Golden xanh.

**14/12 — deploy bản 3 (coordinator).** Nhánh GitHub 11/12 (phiên khác: từ vựng mỗi ngày, độ chắc, họ từ…) đã gộp với T-027; `180_anh6_star_tuning` của nhánh đó trùng số và chưa từng chạy trên thật → để ở `supabase/pending/` (bản 3 thay luật sao). 184 chạy trên thật; **185 (đổi tỉ giá, nhân đôi sao) chờ chị duyệt**, để ở `supabase/pending/185_anh6_rate_change.sql`. Sửa hiệu năng 184: mục tiêu tính mức thạo một lần cho cả nhóm; `v_anh_goals_chi` chỉ các em trong `class_goal.members` + A6-99, đọc `app_settings` trực tiếp (chị không có quyền chạy `anh__setting`). Mục tiêu tuần chỉ đọc `reason_key` đúng dạng ngày.

## Bản 4 web học sinh (agent) · 14/12, nhánh `v4-web`
Theo `t027-v2/V4_CONTRACT.md` (ưu tiên) + `T027_v4_HAI_TRU.md` §1, §3, §5, §6, §7 (lỗi 1, 2, 4, 5, 6, 13) và code thật của `186_anh6_v4.sql`. Không sửa `chi.html`, `supabase/`.
- **File:** `mission.js` viết lại (nhiệm vụ 3 ô theo `anh_today`, luật đếm, payload); `v3.js` → `v4.js` (trang chủ, luật sao, sao chờ, màn luật v4, Cách kiếm sao, thông báo sao); `recheck.js` + `test_recheck.py` bỏ ("Kiểm tra bài cũ"); `item_kps.js` mới (bản rỗng `const ITEM_KPS={}`, coordinator ghép bản thật; nằm sau `kpmap.js`, có trong content_version).
- **⚠ Lệch hợp đồng — loại câu gửi ở `item_t`, không phải `t`.** `t` của event là thời điểm (anh__log lấy `e->>'t'` làm ts); payload ghi đè `t` = "txt" làm server từ chối cả lô (400) và sync.js thử lại mãi (hàng chờ kẹt). Vì vậy trong `anh__kp_state` (186) `e.p->>'t'` luôn là số thời điểm → `typed` chỉ đúng với mục ngữ âm: **server cần đọc `payload->>'item_t'`**, nếu không câu tự gõ không bao giờ được đếm.
- **Nhiệm vụ:** ô ① câu kiểm + câu ôn (ôn trùng mục kiểm = một câu có `review:true, stage`); ô ② ≤ 3 mục xen kẽ, câu chưa gặp, khó trước, câu riêng hết thì mượn câu tự gõ (txt/ord; mục phon: cả mcq) của `skPool` (KP_EXTRA); dừng `mission_v4.p2_items` (8) câu hoặc `p2_minutes` (7) phút; hết câu → `mission_pool_empty {kp, day, part}` và bỏ mục, hết cả → ô xong; ô ③ 5 câu (`p3_items`) từ bộ sinh của vocab_daily; thiếu câu → `mission_pool_empty {kp:'VOCAB'}`. Xong ô → `mission_part` (cid `ev:pN:<ngày>`) + xin `mis_pN`. Ô sáng theo `done` của server; "Đang ghi sao…" khi đã xin; server từ chối → ô không sáng, có lời nói rõ. Ô ② chỉ mở sau ô ①.
  - Quyết định: câu kiểm ô ① cũng được mượn câu dạng đề (KP_EXTRA) khi câu riêng của mục đã hết (để ít phải báo hết câu).
  - Quyết định: server từ chối ô ② (few/rush) mà mục còn câu chưa gặp → "Làm tiếp ô ②" thêm 4 câu rồi xin lại; kho rỗng thì không mở thêm (lỗi 2). Ô ③ bị từ chối → làm thêm 2 câu.
  - Quyết định: lời xin đã gửi mà lần tải `anh_today` sau đó server vẫn chưa ghi và hàng chờ không còn lời xin → bỏ cờ "đã xin", em vào lại ô đó là xin lại.
  - Thẻ bài học bậc 2 (`kp_state.lesson`): trước câu đầu của mục ở ô ②: LESSONS (hoặc gợi ý mục) + 3 câu vừa sai, `lesson_view {kp, tier:2, day}`. Thẻ bài học tự hiện cũ (lessonGate) không chen vào ô ② / luyện thêm; màn "em đang rối" không chen vào ô ②, có ở luyện thêm.
- **Luật đếm (thay độ chắc %):** gốc là `kp_state` của server + câu vừa làm trên máy chưa gửi (`MIS.loc`, theo cid còn trong hàng chờ). Dòng chữ "Còn N câu đúng nữa (ở ngày khác) là chắc phần này" ở đầu câu luyện, sau mỗi câu, ở màn xong ô. Server trả `days` là **số** ngày (không phải danh sách) nên "hôm nay đã nằm trong chuỗi chưa" suy từ bài làm trên máy đã gửi trước lần tải. Câu kiểm sai khi có chuỗi/đang chắc = đứt chuỗi có tính (mất chắc); câu bộ đề sai = đứt chuỗi, mất chắc khi ≥ 2 câu đề chưa gặp sai trong 7 ngày; sai lúc luyện chỉ về 0. Mục chắc trên web của server → `S.mastery[kp].mastered` (sổ kiến thức "Chắc trên web ✓", plan9).
  - **Đã bỏ khỏi adaptive.js:** CONF, confGet/confStep/confRecord/confNeed/confLine/confNote, thạo theo độ chắc (mục và dạng đề), mất thạo khi câu dạng đề gắn mục làm độ chắc < 60%, nhánh "em đang rối" do độ chắc < 30%, trường `conf` trong event `stuck`. app.js `record` không còn tự cho thạo; chỉ đo vội. Giữ: khoá nút Kiểm tra, cú gõ búa, "Đúng, nhưng nhanh quá", em đang rối / tạm dừng mục, thẻ bài học.
- **Bỏ khỏi trang em (§5):** Lộ trình (còn thẻ nhỏ bộ CLC khi chưa làm; bài dò đã có thẻ "🚀 Việc đầu tiên"), Kiểm tra bài cũ, thẻ Từ vựng mỗi ngày (còn nút "Luyện thêm từ vựng" không sao, hiện sau khi xong ô ③), luyện kiến thức tự do (nút "Luyện thêm chỗ hổng" sau khi xong nhiệm vụ: cùng thuật toán ô ②, `mode:'kp'`, không `part`, không sao), hộp khoá bộ đề, chữ "thạo", số %, "+1–3 ★", giá quà cũ ở màn chào (đọc từ danh sách quà). Luyện một mục (sổ kiến thức, thẻ "Để lên 9 điểm") → nhiệm vụ hôm nay nếu chưa xong, không thì luyện thêm mục đó. Bản không đăng nhập giữ luyện tự do cũ (cho test engine).
- **Bộ đề:** luôn làm được; chưa có rương → màn xong bộ "+N ⭐ (chờ: xong nhiệm vụ hôm nay để nhận)" màu xám, thông báo theo `pending` của server, thẻ nhiệm vụ liệt kê sao chờ hôm nay và sao chờ hôm trước đã mất; sổ sao đổi "(chờ: …)" của ngày trước thành "(sao chờ đã mất…)". Trần bộ đề trên web tính cả sao chờ. "Để máy chọn dạng": `exam_weights` (hoặc trọng số dạng) × tỉ lệ sai ở 20 câu mới gần nhất (chưa làm = 0,5), không còn loại dạng "thạo".
- **Payload answer:** mọi câu `item_t`, `kp` (câu mục: mục; câu đề: `ITEM_KPS[id][0]`), `kps`, `seen_before`; ô ① `mode:'web_check', part:1, day, mission_id:'day:<ngày>'`; ô ② `mode:'kp', part:2`; ô ③ và luyện thêm từ vựng `mode:'vocab'` (ô ③ thêm `part:3`).
- **Màn luật v4** (rules_version 4): 2 trang (vì sao: chắc thật, 3 câu ở 2 ngày; từ hôm nay: 3 ô + rương, chuỗi tuần, bộ đề 2/1 + trần + sao chờ, quên không trừ, bài viết không sao) + trang nhân đôi khi có `rate_change`. Cách kiếm sao: bảng sao bản 4 từ reward_rules. Thông báo: ô +1, rương (hiệu ứng mở rương), `converted`, `streak`.
- Test: `test_v4.py` (26) thay `test_mission.py` + `test_v3.py`; `test_star_tuning.py`, `test_adaptive.py` (bỏ test độ chắc), `test_wordui.py` sửa theo; e2e `test_v4_online.py` thay `test_mission_online.py`.
**14/12 — Bản 4 trang chị (agent, nhánh `v4-chi`).** Chỉ sửa `anh6/src/chi.html` + e2e trang chị. Theo `V4_CONTRACT.md` §Trang chị và T027_v4 §6–7.
- **Đổi quà:** khối "Quà chờ trao" trên Theo dõi lớp (các em trong lớp) + bảng Đổi quà ở trang chi tiết có nút **Trao quà / Huỷ** → `anh_decide_redemption(p_id, 'given'|'cancelled', p_note)` (note "chị trao quà" / "chị huỷ"), hỏi xác nhận, tải lại số dư. Lỗi `not_pending` nói rõ "đã trao/huỷ từ trước". Trạng thái "Em huỷ" đổi thành "Đã huỷ" (chị cũng huỷ được).
- **Cộng/trừ sao tay** (trang chi tiết): số nguyên ≠ 0, |n| ≤ 1000, lý do bắt buộc (kiểm ở web trước khi gọi) → `anh_adjust_stars`; hiện trong Lịch sử sao (thẻ "chị").
- **Hàng luyện & cờ "cần chị giảng"**: phần mới ở Vòng học tuần (`#sQueue`) + trang chi tiết (`#detQueue`) + cột "Chuỗi (bản 4)" trong Bản đồ kiến thức, đọc `v_anh_kp_state_chi` (186; `reasons` là jsonb). Cờ `flag` → cảnh báo đỏ ở Cần chú ý; `lesson` → vàng "web bắt ôn lý thuyết". Thẻ em: "Chắc trên web / hàng luyện". Máy chủ chưa có view → báo "cần chạy migration 186", trang vẫn chạy.
- **Luật sao:** nhãn cho mis_p1/p2/p3, chest, streak3/5; luật cũ (review, mission, mission_week, kp_mastered, lapse, exam_set, exam_set_bonus, paper_home) gắn "không dùng từ bản 4", **chỉ đọc** (không còn ô sửa; cảnh báo nếu trên máy chủ khác 0). Sao trong tuần: nhóm "Nhiệm vụ" = loại mới; cột **Sao chờ** (`star_ledger.pending`: hôm nay "chờ", ngày trước "đã mất"), dòng chờ không tính vào "số lần".
- **Chữ cũ:** bỏ "Bị trừ vì quên" (thay bằng "Sao chờ hôm nay"), bỏ cột/nhãn "Bị trừ" ở bảng theo ngày (view chỉ đếm `lapse`), chú giải "Thạo: 3 câu đúng liền" → luật "chắc" bản 4; MODE thêm `web_check` ("Câu kiểm / ôn (nhiệm vụ)"), `vocab` ("Từ vựng"); `daysLeft` +1 (tính cả hôm nay, khớp server `dl − hôm nay + 1`).
- **Lưới hằng ngày:** phần ①②③ + 🎁 lấy từ sổ sao (`mis_p1/p2/p3/chest`, ngày đọc trong `reason_key`), T7/CN chỉ ① ③; ngày trước bản 4 không có dòng sổ sao thì dùng `web_done` cũ ("bản cũ"). "Đã nhận bài viết" khi `paper_home = 0` báo "bài viết không có sao".
- Test: `test_chi_v4.py` (mới, 8: quà, sao tay, hàng luyện bằng dữ liệu giả qua `page.route`, view thật khi có 186, lưới hằng ngày, sao chờ, chữ cũ + luật). Sửa `test_chi.py` (bài viết 0 sao) và `test_chi_v3.py` (sửa luật bằng `clc` vì `mission` giờ chỉ đọc). Kết quả trên DB local đã chạy 186: chi e2e 22 xanh, 1 bỏ qua (test "chưa có 186"); `pytest anh6/tests --ignore e2e` 101 xanh.
- Chưa làm: hàng luyện chỉ hiện các em có trong view (186 lọc `class_goal.members` + A6-99); không có nút cho chị xoá cờ "cần chị giảng" (contract không có hàm); "Thạo / ôn (cũ)" vẫn đọc bài lưu (state) như trước.
- Kết quả 14/12 (sau khi gộp v4 có 186 + item_kps.js thật): `pytest anh6/tests` 138 xanh, 1 bỏ qua (test_chi_v4, do agent trang chị đặt). Golden xanh. e2e A6-99 (`test_v4_online.py`) xanh trên DB local có 186, dọn dòng sao/event/kế hoạch do test sinh. Lưu ý: test trang chị xem A6-99 để lại `plan:<ngày>` / `rec:<ngày>` của A6-99 (đã xoá tay).
- **Cần server:** đọc `item_t` thay `t` trong `anh__kp_state` (xem trên); sync.js gặp lỗi 400 ở `anh_log_events` thì thử lại mãi (một event hỏng làm kẹt cả hàng chờ) — nên xử lý ở bản sau.

## M2 §6 · Nhập câu mới (agent) · 14/12, nhánh `m2-items`
Theo `t027-v2/M2_CONTRACT.md` §6. Migration **188** (`188_anh6_extra_items.sql`), file mới `src/extra_items.js` (ghép vào bản em sau `item_kps.js` và vào engine của trang chị), nút ở trang chị › Vòng học tuần › **Nhập câu mới** (`#sItems`, ngay dưới "Nhập file từ Claude").
- **Database:** bảng `extra_items(id pk, item jsonb, passage_id, passage, src, added_at, added_by, active)`; RLS bật, chỉ chị SELECT (policy `anh_is_teacher()`), không ai ghi thẳng. `anh_import_items(p_items jsonb)` (chị): mảng câu **dạng web** (`id, s, t, q, …` + tuỳ chọn `kps`, `pas`, `pas_text`), upsert theo id (cập nhật thì bật lại), trả `{inserted, updated}`; lỗi `bad_items` (mã sai định dạng `^[A-Za-z0-9_.:-]{1,64}$`, thiếu `s`, `t` lạ, câu > 32 KB, > 1000 câu), `dup_ids`. `pas_text` tách ra cột `passage`, không lưu trong `item`. `anh_set_item_active(p_id, p_active)` (chị; `not_found`). `anh_items(p_token)` (em, `anh__student`): mọi câu bật, mỗi câu = `item` + `pas_text` nếu có đoạn văn. Ba hàm chỉ cấp cho `authenticated`, không cho anon. pgTAP `12_extra_items.test.sql` (20).
- **Trang chị:** chọn file (hoặc dán) → `xiCheckAll` chuyển + kiểm → bảng xem trước (dòng lỗi tô đỏ, ghi rõ lỗi) → "Nhập N câu" chỉ gửi dòng hợp lệ → báo số câu mới / cập nhật / bỏ qua. Dưới là danh sách câu đã nhập (30 câu mới nhất, "Xem cả"), nút Tắt / Bật. Máy chủ chưa chạy 188 → báo "cần chạy migration 188", trang vẫn chạy.
- **Kiểm bằng engine** (cùng luật `test_new_items.py`): id đúng định dạng, chưa có trong bản dựng (`BYID`), không lặp trong file; `skill` có trong SKILLS; có `nguon`, `giai_thich`, đề; mcq 2–4 lựa chọn không trùng, đáp án nằm trong lựa chọn và `grade` chấm đúng, lựa chọn khác chấm sai; txt mọi đáp án chấm đúng, bắt đầu bằng `pre` nếu có, bỏ trống chấm sai; ord đáp án chấm đúng và ghép được từ thẻ; err đủ `{A|…}…{D|…}`, đáp án A–D, có `fix`; câu R_CLOZE/R_COMP phải có `doan_van`; mã đoạn đã có mà khác nội dung → lỗi; `kps` phải là mã mục; `loai:"kien_thuc"` mà skill không phải mục → lỗi.
- **Bản em:** `anh6Start` gọi `xiLoad()` song song với `anh_boot`, chờ xong trước khi dựng trang chủ (cả nhánh mất mạng). Câu thêm vào `ITEMS`/`BYID`/`PASSAGES`/`ITEM_KPS`; câu đề có `kps` thêm vào `KP_EXTRA[kps[0]]` (kho luyện mục / ô ②), xoá cache `POOLS`; câu mục (`kind:"kp"`) tự vào kho mục theo `s` (bài dò, ô ②). Bỏ qua: mã đã có trong bản dựng (bản dựng thắng), câu có `src` thuộc `MOCK_SRCS` (nếu hằng có), skill lạ, đoạn văn thiếu. Bản lưu trên máy `localStorage.anh6_xitems`: mất mạng / máy chủ lỗi / chưa có hàm → dùng bản lưu, không có thì bỏ qua (không lỗi). Câu đã tắt mà máy còn lưu → chỉ vào `BYID` (tra lịch sử), không vào `ITEMS`. Bản không đăng nhập (test engine, file HTML) không gọi gì.
- **Quyết định:** chuyển đổi theo đúng cách đã làm tay với 140 câu w51 (golden: `xiConvert` ra **y hệt từng câu `BYID`** của w51, mọi trường — `test_extra_items.py`). Mã đoạn văn tự sinh `x-<nguon>-<hash nội dung>` (cùng nội dung = cùng mã, nhập lại không đổi) nếu không ghi `passage_id`. Câu đề trắc nghiệm vẫn trộn lựa chọn như câu đề cũ (trừ khi `noshuf: true`); câu mục trắc nghiệm không trộn (như PBX). Không thêm `extra_items.js` vào `content_version` (câu nhập không đổi bản dựng).
- **Định dạng file chị / Claude dùng** (`items_*.json`, giống `seed/items_w51.json`; mảng câu, hoặc `{"items": [...]}`):
```json
[
 {"id":"SUP-31","skill":"SUP","type":"txt","loai":"kien_thuc","unit":null,"nguon":"w52",
  "de":"Lan is ____ (tall) girl in my class.","lua_chon":null,"dap_an":"the tallest","doan_van":null,
  "giai_thich":"tall → the tallest."},
 {"id":"RWC-31","skill":"RWC","type":"txt","loai":"kien_thuc","unit":null,"nguon":"w52",
  "de":"Nobody in my class is taller than Minh. / → Minh is …","lua_chon":null,
  "dap_an":"Minh is the tallest in my class. | Minh is the tallest student in my class.","doan_van":null,"giai_thich":"Không ai … hơn → … nhất."},
 {"id":"VOC-w52-01","skill":"VOC","type":"mcq","loai":"dang_de","unit":4,"nguon":"de-abc-2526",
  "de":"We use a ____ to find the right direction.","lua_chon":"compass | calculator | sleeping bag | sun cream","dap_an":"compass",
  "doan_van":null,"giai_thich":"compass = la bàn."},
 {"id":"R_COMP-w52-01","skill":"R_COMP","type":"mcq","loai":"dang_de","unit":2,"nguon":"de-abc-2526",
  "de":"What is next to the park?","lua_chon":"a school | a river | a zoo","dap_an":"a river",
  "doan_van":"My town is small. There is a big park next to a river.","giai_thich":"…a big park next to a river.","kps":["PREP1"]},
 {"id":"ERR-w52-01","skill":"ERR","type":"err","loai":"dang_de","unit":5,"nguon":"de-abc-2526","de":"",
  "sent":"There {A|aren't} {B|some} {C|apples} in the fridge {D|now}.","dap_an":"B","fix":"any","giai_thich":"Câu phủ định → any."},
 {"id":"W_ORDER-w52-01","skill":"W_ORDER","type":"ord","loai":"dang_de","unit":1,"nguon":"de-abc-2526","de":"",
  "tiles":["my","is","This","school"],"dap_an":"This is my school.","giai_thich":"S + be + N."}
]
```
  - `id` duy nhất, **không trùng mã trong bản dựng** (câu mục: `<MỤC>-<số>` tiếp số đang có; câu đề: thêm hậu tố nguồn, ví dụ `VOC-w52-01`). `skill` = mã dạng đề (PRON, VOC, G_PS, …, W_RW) hoặc mã mục kiến thức (KPS: V3, DO, …, PHV, CONJ). `loai`: `kien_thuc` (câu mục) hoặc `dang_de`. `nguon` bắt buộc (mã đề / tuần; đề trong kho thi thử thì em không gặp ở luyện).
  - Nhiều đáp án tương đương / nhiều lựa chọn: cách nhau bằng `" | "` (hoặc mảng). mcq: `dap_an` là nguyên văn một lựa chọn (hoặc chữ A–D). Ngữ âm gạch chân bằng `[...]` như `h[ou]se`.
  - Câu viết lại: `"… / → X …"` thành xuống dòng `→ X …`; không có chỗ trống `____` thì `X` thành phần cho sẵn (`pre`) nếu mọi đáp án bắt đầu bằng X; ghi `pre` để chỉ định.
  - Tuỳ chọn: `kps` (mảng mã mục, mục đầu = mục chính), `alternatives` (đáp án thêm), `tiles` (ord), `sent` + `fix` (err), `pre`, `passage_id` (dùng lại đoạn đã có, ví dụ `"N1"`), `sign` (biển báo), `noshuf`.
- Test: `test_extra_items.py` (8: golden w51 trên bản em và trang chị, đủ loại câu và lỗi, nạp vào bản em, mất mạng có / không bản lưu), e2e `test_extra_items_online.py` (chị chọn file 4 câu: 1 dòng đỏ, nhập 3, tắt 1; em E2E mới thấy câu bật, không thấy câu tắt, câu mục trong kho ô ②, câu đề ra trong bộ đề VOC và chấm đúng; dọn `extra_items` của test).
- **Trước khi lên thật:** chạy 188 trên project thật (chị duyệt). Bản em cũ (chưa có extra_items.js) không gọi `anh_items` nên chạy 188 trước hay sau deploy web đều được; web mới gặp máy chủ chưa có 188 thì bỏ qua câu nhập.
## M2 · Đề thi thử có giờ (agent) · 14/12, nhánh `m2-mock`
Theo `t027-v2/M2_CONTRACT.md` §1–5 (§6 "Nhập câu mới" của agent khác, migration 188 — không đụng).
- **Server `187_anh6_mock.sql`:** `reward_rules.mock` = 5 (key `mock:<ms>`, không `daily_capped`), `app_settings` `exam_structure` (giả thuyết đề lgh), `mock_pool`, `mock_daily` 2, `mock_min_answered` 0,8, `mock_min_time` 0,5; `anh_mock_start`, `anh_mocks`, view `v_anh_mocks_chi` (security_invoker, chỉ chị đọc được nhờ RLS events/star_ledger). Hàm em chỉ cấp `authenticated`.
  - **Tạo lại `anh__claim`** (từ 186, thêm nhánh `mock` + khối trần/sao chờ đề thi thử; nhánh khác giữ nguyên) và **`anh__chest`** (thêm: dòng chờ `kind='mock'` của ngày đó cũng được cộng khi mở rương).
  - Quyết định: dòng sao đề thi thử **không có `cap_day`** (để trần bộ đề, `today_cap` của anh_boot, `today_practice`, "ngày chạm trần" trang chị không tính nhầm); ngày của dòng = ngày VN của `created_at`. Trần 2 đề đếm dòng `delta > 0 or pending` cùng ngày.
  - Quyết định: đề thứ 3 trong ngày **không ném lỗi** mà ghi dòng `delta 0, requested 5`, trả `why:'cap'` (giống bộ đề quá trần). Thiếu câu / vội → `no_evidence` hint `few` / `rush` (ném lỗi, không ghi dòng).
  - Quyết định (an toàn dữ liệu): số câu `n` lấy từ đề server ghi lúc bắt đầu; số câu đã trả lời **đếm từ event answer** (mode mock, cùng mock_id, không `blank`, id thuộc đề), không tin số web gửi trong `mock_submit`. Thời gian = min(lúc server nhận `mock_submit`, lúc xin sao) − `received_at` của `mock_start`.
  - Quyết định: số phút lấy từ `exam_structure.minutes` của server (web gửi `minutes` chỉ để ghi lại `client_minutes`), để em không tự rút ngắn ngưỡng thời gian. Event `mock_start` do server ghi có `ts = received_at`; event em tự gửi qua `anh_log_events` (ts theo máy) không được coi là đề đã bắt đầu (`bad_mock`).
- **Web:** `mock_pool.js` ngay sau `dedup.js` (có trong content_version): rút 61 câu của 3 đề kho khỏi `ITEMS` sang `MOCK_ITEMS` (BYID giữ), `MOCK_POOL` (Set, `v4Excl` của mission.js đã đọc). Quyết định: câu khác cùng đoạn văn với câu kho cũng rút khỏi ITEMS (thực tế chỉ 27 câu "Từ mới trong bài đọc" — VOCR) để đoạn văn kho chỉ ra trong đề thi thử.
  - `mock.js` (sau `v4.js`): ghép đề §1, màn làm bài (đếm ngược theo giờ server, nhảy câu, đánh dấu 🚩, lưu `localStorage anh6_mock`, thoát ra đồng hồ vẫn chạy, hết giờ tự nộp — đang ở màn khác thì nộp ngầm + thông báo, không kéo em sang màn kết quả), không báo đúng sai / gợi ý / tra từ / lý thuyết / thẻ bài học (dùng `itemHTML(…, diag=true)`, không qua `nextPrac`). Chấm bằng `grade` của engine.
  - Payload `answer` theo hợp đồng + thêm `first`/`correct` (= ok, vì `anh__kp_state` đọc `first`), `wall_ms`/`active_ms` (= ms), `skill`, `q`, `key`; cid `<mock_id>:<id>`. mission.js: hook `emit` không gắn ngữ cảnh nhiệm vụ cho `mode:'mock'`. Câu đề thi thử vào `S.attempts` (`mode:'mock', scope:'exam'`) và chuỗi đếm trên máy (`v4Count` kiểu câu đề).
  - `mock_submit` thêm `wrong:[id…]` (câu sai không trống — thẻ "Phần em mất nhiều điểm nhất" cần) và `auto` (hết giờ tự nộp). Bài làm từng câu để xem lại lưu ở `S.mockRes` (5 đề gần nhất, đồng bộ qua save_state).
  - Quyết định: phần nào kho cạn hẳn (0 câu) thì bỏ phần đó và quy điểm về thang 10 theo các phần còn lại; phần chỉ ngắn lại thì giữ điểm phần (đúng hợp đồng).
  - Trang chủ (khi đăng nhập, sau bài dò): thẻ "📝 Đề thi thử" (hôm nay x/2 đề có sao, làm dở + đồng hồ, sao chờ hôm nay / đã mất, đề gần nhất + Xem lại); điểm dự đoán = trung bình 2 đề gần nhất (`predict(S)` khi đăng nhập trả điểm này, `predict(S, ov)` của plan9 giữ nguyên); thẻ "🎯 Phần em mất nhiều điểm nhất" thay "Để lên 9 điểm" (có mục → "Luyện thêm chỗ hổng" = `misExtra(kps)`; không có → bộ đề dạng em sai nhiều nhất trong phần).
- **Trang chị:** mục "Đề thi thử" ở Theo dõi lớp (`v_anh_mocks_chi`; các em trong lớp trước, rồi tài khoản thử; chưa có 187 thì báo).
- **Cần lưu ý:** câu bỏ trống gửi `ok:false` nên `anh__kp_state` (186) tính như câu đề sai (có thể mở lại mục khi ≥ 2 câu trống gắn cùng mục trong 7 ngày) — giữ nguyên server, chị muốn khác thì sửa `anh__kp_state` bỏ qua `blank`.
- `anh_mocks` / view trả thêm `star_day` (ngày của dòng sao) vì đề bắt đầu trước 0 giờ mà nộp sau 0 giờ có sao (chờ) thuộc ngày nộp.
- Test: pgTAP `11_mock.test.sql` (24), pytest `test_mock.py` (9), e2e `test_mock_online.py` (em E2E mới, lùi giờ `mock_start` trong DB để giả 40 phút). Sửa theo: `test_dedup.py` (câu kho tính là "được giữ"), `test_wordfam.py` (bớt 27 từ mới của 8 đoạn kho). Kết quả: pytest 148 xanh, 1 bỏ qua; `supabase test db` 270 xanh.

## Nghe (agent) · 14/12, nhánh `m2-listen`
Chị duyệt làm trình phát. Thêm dạng đề **LISTEN "Nghe"** ở phần mới **"Nghe"** (`PARTS[7]`, 🎧, cuối menu Luyện theo dạng đề); 6 phần / 20 dạng cũ giữ nguyên. Trọng số `SKILLS.LISTEN.w = 0.5` (thấp; chỉ dùng cho "Để máy chọn dạng" khi server không có `exam_weights`). **Không đổi công thức điểm dự đoán** (`predict` liệt kê dạng đích danh, không có LISTEN).
- **Nguồn:** 6 đề loigiaihay có file mp3 (lgh đề 1, 2, 3, 8, 9, 10). Mỗi file: chép vào thư mục làm việc, chép lời bằng `transcribe -l en` (whisper), đối chiếu với đề + đáp án nguồn (+ lời bài nghe in trong lời giải nếu có). File nào cũng nghe đủ các câu (de-3-1 chỉ 35 giây nhưng đủ 7 thứ của bài tick; de-3-2 chỉ phát 1 lần nhưng đủ 5 chỗ trống).
- **Âm thanh** `anh6/web/audio/` (9 file, mono 48 kbps, **tổng ≈ 2,4 MB**): `lgh01-1` (55 s), `lgh01-2` (40 s), `lgh02-1` (42 s), `lgh02-2` (57 s), `lgh03-1` (35 s), `lgh03-2` (55 s), `lgh08-1` (38 s), `lgh09-1` (43 s), `lgh10-1` (42 s). Quyết định: **cắt phần đọc lệnh ở đầu và lượt phát thứ hai** ("Now listen again…") — lệnh đã in ở đoạn văn, nghe lại thì bấm "Nghe lại" (đề thi thử cho `maxPlays: 2`). Mỗi bài một file nên chưa câu nào cần `clip`; trình phát vẫn hỗ trợ `clip:[s,e]`.
- **46 câu** (khối "NGHE" cuối `content2.js`, mã `LISTEN-01…46`, mã cũ không đổi; 10 đoạn `nghe-lgh01-p1 … nghe-lgh10-p2` cuối `PASSAGES`). Đoạn văn = lệnh + bảng/danh sách của đề, **không có lời bài nghe** (test so cụm 6 từ). Theo đề: đề 1: 10 (5 trắc nghiệm Mai–Kevin + 5 nối Tết → mỗi bạn một câu 4 lựa chọn), đề 2: 9 (4 Đúng/Sai Daisy + 5 điền bảng Tom–Ha), đề 3: 12 (bài tick 7 thứ → 7 câu Có/Không theo đáp án nguồn "river, garden, village yard, bamboo trees, vegetables" + 5 điền bảng Mrs. Green), đề 8: 5 Đúng/Sai, đề 9: 4 Đúng/Sai, đề 10: 6 (4 Đúng/Sai + 2 trắc nghiệm). Unit: 1, 2, 3, 4, 5, 6 theo chủ đề bài. Lời giải `ex` trích câu trong bài nghe (chỉ hiện sau khi trả lời; gợi ý "Em không hiểu" là `SKILLS.LISTEN.hint` chung, không lộ đáp án).
- **Bỏ (2 câu):** đề 2 câu 15 "Daisy is in the top 5 of the class" (nguồn F, bài nghe "top three" — top 3 cũng là trong top 5, hai cách hiểu); đề 9 câu 20 "They built the city on three islands" (nguồn True, bài nghe "built **most of it** on three main islands"). Đề 1 câu 23 (Toan, nguồn D "go to visit grandparents"): giữ, nhưng bỏ lựa chọn "visit relatives in the South" khỏi câu này (cũng khớp "grandparents in the South"); câu Minh bỏ "make banh chung" (bố mẹ bạn ấy làm). Sửa lỗi gõ của đề: bảng đề 3 "11:30 pm – 12:30 p.m" → "11:30 a.m. – 12:30 p.m." (bài nghe: giờ ăn trưa). Không trùng câu nào trong kho (Phú Quốc chỉ lấy bản lgh đề 10; bài Khang–Vy của VietJack không có file âm thanh nên không nhập).
- Câu điền giờ (đề 3 câu 21, 23) nhận nhiều cách gõ: "8 a.m. – 5 p.m.", "8am to 5pm", "from 8 am to 5 pm", số bằng chữ "eight a.m. – five p.m."… (`norm` bỏ dấu . : - nên 4:30 = 4.30); đáp án hiện cho em là "8 a.m. – 5 p.m." / "2 p.m. – 4:30 p.m.".
- **Bộ đề Nghe giữ bài liền nhau:** `listen.js` hook `pickItem` (chỉ dạng LISTEN, trừ ôn): trong tầng câu của `pickTiers` (luật không lặp giữ nguyên), còn câu của bài nghe em làm gần nhất thì ra câu tiếp theo của bài đó (đúng thứ tự đề); không thì chọn ngẫu nhiên một bài, từ câu đầu. Bộ 10 câu có thể cắt giữa một bài; bộ sau làm tiếp bài đó.
- **Trình phát** (`src/listen.js`, ghép sau `dictionary.js`): nút ▶/⏸, thanh tiến độ, giờ "0:12 / 0:55", "↺ Nghe lại" (về đầu đoạn). Nằm giữa lệnh của đề và câu hỏi. Luyện/bộ đề: nghe không giới hạn. Mỗi lượt (bấm ▶ lần đầu hoặc Nghe lại; tạm dừng rồi nghe tiếp không tính) ghi event **`audio_play` {item, audio, n, replay, ctx, max}** (server nhận mọi kind ≤ 40 ký tự). Một lúc chỉ một âm thanh; `render()` nào cũng tắt tiếng (rời câu là dừng). `preload="metadata"`, play() gọi ngay trong cú chạm (iPhone Safari). Không tải được (mất mạng / file thiếu, kể cả mở file HTML) → "Chưa tải được âm thanh. Em kiểm tra mạng rồi bấm lại.", bấm ▶ là tải lại, không lỗi JS. Từ điển tắt trên câu nghe (`DOFF_SK.LISTEN` + mọi câu có `audio`).
- **Dùng lại cho đề thi thử** (không sửa `mock.js`): `audioPlayer(el, item, {maxPlays, key, ctx})` → `{stop(), plays(), audio, el}`; `audioStop()`. Một bài nghe nhiều câu: gọi một lần với câu đầu của bài (cùng `pas`). `maxPlays` = số lượt nghe (hết lượt: nút mờ, "Em đã nghe đủ N lần.", lượt đang dở vẫn nghe hết); `key` giữ số lượt khi dựng lại màn (ví dụ `"mock:<mã đề>:<pas>"`); `ctx:"mock"` vào event. Câu LISTEN có `src` lgh-hk1-de01/02/03/08/09/10: nếu kho đề thi thử giữ riêng các đề này (`MOCK_SRCS`) thì câu nghe của đề đó không ra ở luyện — coordinator quyết.
- **Triển khai:** file tĩnh `anh6/web/audio/*.mp3` commit cùng web, Vercel (Root Directory `anh6/web`) phục vụ ở `/audio/…`; CSP trong `web/vercel.json` thêm `media-src 'self'`. `build.py --env local` chép `web/audio` sang `build/local/audio` cho e2e. Vercel có Range (cần để tua/Nghe lại); `Cache-Control: no-cache` chung nên mỗi lần nghe trình duyệt hỏi lại (304), không tải lại cả file.
- **Test:** `tests/test_listen.py` (10): số câu theo đề, file tồn tại + clip trong độ dài (ffprobe/afinfo), tổng < 4 MB, đáp án `grade` đúng / lựa chọn sai chấm sai, không lộ lời bài nghe (`tests/listen_scripts.json` = lời whisper đã sửa tên; câu nhận định của đề gốc trùng nguyên văn lời bài nghe được liệt kê riêng), từ điển tắt, menu có phần Nghe, bộ đề giữ bài liền nhau; trình phát trên web/ phục vụ HTTP với đúng header Vercel (CSP + Range): bấm mới phát, tạm dừng không tính lượt, Nghe lại về đầu + `audio_play`, chấm câu, sang câu sau tắt tiếng, `maxPlays`, `clip`, một âm thanh một lúc, thiếu file báo lỗi (HTTP và file://). Golden: `probe.js` bỏ LISTEN khỏi danh sách dạng sinh bài làm giả (như WFX/VOCR) để chuỗi ngẫu nhiên giống legacy. `dedup_detect.py`: không so "đoạn văn" của câu nghe (lệnh chung kiểu "Listen and choose True or False." của đề 9 và 10 bị bắt là gần trùng); trùng bài nghe kiểm bằng file âm thanh (mỗi file một đề nguồn, không file thừa).

## M2 · Phần Nghe trong đề thi thử (agent) · 15/12, nhánh `m2-mock-listen`
- **`189_anh6_mock_listen.sql`** chỉ đổi `app_settings.exam_structure` (187 không sửa; chạy lại được): thêm phần **Nghe** đứng đầu (1,0 điểm, `["LISTEN",4,"passage"]`); Từ vựng – Ngữ pháp còn 2,5 điểm / 10 câu (VOC 3, G_COMP 2, G_PS 1, G_PC 1, G_MOD|G_QTY 1, G_PREP|G_THERE|G_WILL 1, WF 1). Vẫn 40 câu × 0,25, vẫn là giả thuyết. `MOCK_DEF` của web đổi theo. pgTAP `13_mock_listen.test.sql` (Nghe đầu, 7 phần, 40 câu, 10 điểm).
- **Ghép đề:** ô có LISTEN lấy một bài nghe (≥ 4 câu chưa gặp → 4 câu đầu theo thứ tự đề; không thì bài nhiều câu chưa gặp nhất), **không ghép hai bài**. Không còn câu nghe chưa gặp → bỏ phần, điểm quy về thang 10 (luật cũ).
- **Làm bài:** dùng `audioPlayer` của listen.js qua hook `lpMount` (khi đang ở màn đề thi thử): luôn phát file của câu đầu bài, `maxPlays: 2`, khoá `mock:<mock_id>:<pas>` (mọi câu của bài dùng chung lượt), `ctx:"mock"`. Số lượt lưu vào bài làm (`MK.plays`) nên tải lại trang không được nghe thêm. `render()` tắt tiếng khi rời câu / phần. Đoạn văn câu nghe là lệnh của đề (không có lời bài nghe); lời giải chỉ hiện ở màn kết quả.
- `mock_submit` thêm **`plays:{<pas>: n}`**.
- Kết quả: pytest 169 xanh, 1 bỏ qua; `supabase test db` 294 xanh (13 file).
- Test: `test_mock.py` 11 (thêm: phần Nghe đầu, một bài, đúng thứ tự, không ghép bài, bỏ phần khi hết câu nghe, trình phát 2 lượt + giữ lượt khi tải lại + rời phần thì tắt), e2e `test_mock_online.py` (câu 1 có trình phát, bấm nghe → `audio_play ctx mock`, `plays` trong `mock_submit`).

**16/12 — chị duyệt sau dữ liệu 15/12 (migration 190).**
- Dữ liệu: A6-01 làm 5 đề thi thử liền trong 1 giờ, mỗi đề 9–12 phút, 7,25–9,5 điểm; cả 5 đề 0 sao vì luật "làm từ 50% thời gian" (30 phút). Em làm nhanh thật, không ẩu. Mỗi đề tiêu 40 câu chưa gặp: A6-01 đã hết câu PRON, VOC (còn 1), WF, SIGN, R_COMP, G_PREP/G_THERE/G_WILL.
- `mock_min_time` 0,5 → **0,25** (60 phút → làm từ 15 phút là có sao).
- **Tối đa 2 đề thi thử mỗi ngày, kể cả đề không có sao** (`mock_daily` dùng chung cho số đề có sao và số đề được bắt đầu): `anh_mock_start` báo `mock_limit` khi hôm nay (giờ VN) đã bắt đầu đủ 2 đề; mở lại đề đang làm vẫn được. Web: thẻ trang chủ "Hôm nay: đã làm x/2 đề · y đề có sao"; đủ 2 thì thay nút bằng "Hôm nay em đã làm đủ 2 đề thi thử. Mai em làm tiếp nhé."
- Đáp án thêm (chị duyệt, chỉ sai → đúng): W_RW-21 nhận "The old library is older than the new one/library."; W_RW-66 nhận "I am going to visit my grandparents next weekend."
- Test: `supabase/tests/14_mock_limits.test.sql`, `test_mock.py::test_toi_da_2_de_moi_ngay`, e2e đề thi thử kiểm đủ 2 đề thì hết nút.

## Trang chủ bản 2 (agent) · 16/12, nhánh `home-v2`
Chị: trang chủ rối, quá nhiều thẻ, luật và lựa chọn chồng một cột. Chỉ đổi bố cục / chữ + điểm tạm tính; luật sao, engine, nhiệm vụ, đề thi thử giữ nguyên.
- **`src/home2.js`** (ghép sau `mock.js`): khi đăng nhập (`SYNC.on`) một hàm `h2Paint()` vẽ cả trang 2 cột từ dữ liệu sẵn có. Các hàm cũ tự chèn thẻ (`misHomeCard`, `mkHome`, `v3HomeCards`, `v4HomeTidy`, `kbCard`) trỏ về `h2Paint` khi đang ở trang chủ, nên dữ liệu tải xong (anh_today / anh_mocks / anh_goals) là vẽ lại cả trang, không chèn lệch chỗ. Trong một lần `home()` chỉ vẽ một lần (cờ `H2.busy`). Bản không đăng nhập (mở file, golden, legacy) giữ trang chủ cũ.
- **Cột trái:** "Việc tiếp theo" = một thẻ, một nút (`h2Pick`): bài dò → bộ nâng cao CLC → **đề thi thử đang làm dở** (quyết định: đồng hồ đang chạy nên đứng trước nhiệm vụ) → ô tiếp theo của nhiệm vụ (① ② ③ + rương, "Mỗi ô +1 ⭐, xong cả 3 ô mở rương +2 ⭐") → đề thi thử (chưa đủ `mkDaily()` đề hôm nay) → bộ đề gợi ý đầu tiên chưa làm hôm nay (`S.sets` hôm nay) → "Hôm nay em xong rồi 🎉". Chưa tải được nhiệm vụ: thẻ giữ chỗ cùng kích thước ("Chị đang tải…" / Tải lại). Chưa tải được gợi ý hôm nay: "Luyện theo dạng đề" thay vì báo xong. Dưới là "Làm thêm" (≤ 4 dòng: bộ gợi ý còn lại, đề thi thử, luyện thêm chỗ hổng khi xong nhiệm vụ, luyện thêm từ vựng / Sổ từ mới), một dòng sao chờ khi chưa xong nhiệm vụ, link "Luyện theo dạng đề ›". Thẻ kịch bản thử (A6-99) cuối cột trái.
- **Cột phải:** điểm dự đoán (+ "Phần em mất nhiều điểm nhất" khi có đề thi thử), sao + Đổi quà + quà gần nhất + các dòng sao chờ / đã mất, thẻ nhiệm vụ nhỏ (khi nhiệm vụ không phải việc chính), mục tiêu tuần (ngày có rương lấy từ anh_today, hiện cả khi chưa tải anh_goals), mục tiêu lớp, sổ, ở nhà / ở lớp, Lịch sử sao, Đăng xuất. Đoạn luật dài bỏ khỏi trang chủ (đã có ở Quà › Cách kiếm sao). Màn ≥ 900 px: 2 cột 60/40; điện thoại: một cột, trái trước phải sau; nút ≥ 48 px.
- **Điểm tạm tính:** 0 đề thi thử → "Điểm tạm tính x,x (từ bài dò và bộ đề) · làm 1 đề thi thử để biết điểm sát hơn" = `predict(S, {})` (công thức cũ, bài dò + tỉ lệ bộ đề). ≥ 1 đề: luật đề thi thử. Quyết định: chỉ là chữ trên trang chủ, `predict(S)` (sự kiện `predict`, plan9) vẫn trả null khi chưa có đề.
- Id giữ: `misCard` (thẻ chính khi nhiệm vụ là việc chính, thẻ nhỏ cột phải khi không), `misCell1–3`, `misGoBtn`, `misExtraBtn`, `vocabMore`, `misPend`, `misLost`, `mockCard`, `mockBtn`, `mockPend`, `mkPred`, `weakCard`, `weakBtn`, `weekCard`, `classCard`, `v3Cards`, `moreCard`, `kbCard`. Mới: `nextCard`, `predCard`, `starCard`, `examLink`. Bỏ: `.sky`/thước điểm, `recCard`, `v4Start` trên trang chủ đăng nhập.
- Test sửa theo cùng ý: `test_v4.py` (dòng lý do nhiệm vụ, tuần ở `#weekCard`, gợi ý trong `#moreCard`), `test_mock.py` (điểm tạm tính, `#predCard`, sao chờ ở `#mockPend`, đề thi thử là việc chính khi xong nhiệm vụ), e2e `test_online.py` / `test_mock_online.py` (thứ tự thẻ cột phải, `#starCard`).

## w52 (agent) · 18/12 tối, nhánh `w52-content` — việc 1–3 của `t027-v2/w52/HUONG_DAN_TECH_w52.md` (chị duyệt đổi chấm §2, §3)
- **ART thành mục web.** `wordfam_kp.js` thêm `KPS.ART` ("Mạo từ: a / an / the / không dùng", gợi ý theo §1.1) + `SKILLS.ART`, *sau* khi `KP_ORDER`/`KP_CLC` đã tính ở content2.js → bài dò, `mainDone`, điểm dự đoán không đổi (quyết định: thêm ART vào KP_ORDER thì mọi em mất "xong bài dò"). `lessons.js` thêm thẻ bài học ART. Golden: probe bỏ ART khỏi danh sách dạng ngẫu nhiên (như WFX/VOCR); `test_golden.py` cho phép đúng một khoá mới `NEW_KPS={"ART"}` ở classifyAll / needSecond / counts.kps, mục cũ khớp 100%.
- **Migration 192** (`192_anh6_w52.sql`): chép nguyên văn `anh__kp_state` và `anh__queue` từ 186 (187–191 không tạo lại), chỉ đổi: (1) ART bỏ khỏi danh sách loại trừ của `anh__kp_state` và của hàng luyện `anh__queue` (để mục chị giao ART cho A6-01 / A6-04 vào được nhiệm vụ) — hàng dự phòng (không lý do) vẫn không lấy ART; (2) câu trả lời có `payload.rush = true` bị bỏ qua khi đếm chuỗi (không +1, không đứt), vẫn tính "đã gặp"; (3) `kps.name` của ART. pgTAP `16_w52.test.sql` (10). Lưu ý nội dung: ART có 9 câu trắc nghiệm (không đếm vào chuỗi) + 3 câu tự gõ → muốn "chắc" phải đúng cả 3 câu tự gõ trong ≥ 2 ngày; cần thêm câu tự gõ ART.
- **103 câu w52:** `xiCheckAll` (validator thật) 103/103 hợp lệ, không trùng BYID / câu xác nhận. Bản dạng web: `supabase/pending/w52/extra_items_w52.json`; `01_import_items_w52.sql` nhập y hệt `anh_import_items` (upsert, bật lại), mặc định ROLLBACK. Chạy SAU khi deploy web mới (chị bấm "Nhập câu mới" với file gốc cũng được — chọn một cách).
- **Chấm câu "Câu có 1 lỗi" (§2.1).** `engine.js` bảng `ERR1` (8 câu INT-29, DO-28, DIR2-28/29, ADV-27/30, CONJ-29, SUP-29 + 2 câu xác nhận "Sửa một từ" DO-07, ADJ-10): em gõ một khúc liền của câu đã sửa, có phần sửa (`need`), không còn chữ sai (`bad`) → đúng. Quyết định: bảng theo từng câu (không suy luận tự động) cho chắc; CONJ-30 và câu w52 đã yêu cầu viết cả câu nên không cần. Golden xanh (chỉ sai → đúng).
- **Câu gõ rác / quá ngắn (§2.2).** `mission.js junkResp`: câu tự gõ, chấm sai, đáp án dài (≥ 20 chữ cái) mà độ dài em gõ (bỏ khoảng trắng, bỏ phần cho sẵn nếu em không gõ lại) < 40% đáp án ngắn nhất — quyết định thêm ngưỡng 20 sau khi rà export 18/12: "isn't" cho "doesn't usually go" là lỗi kiến thức thật, phải đứt chuỗi —, hoặc đáp án ≥ 6 chữ mà em gõ không có nguyên âm ("df", "zzz qqq"). Chỉ khi đăng nhập. Hệ quả: attempt `rush+junk`, payload `rush:true, rush_why:"short"` (server 192 bỏ qua), sự kiện `flag {reason:"RUSH"}` cho chị, chuỗi trên máy không đổi, hộp "Em viết đủ câu nhé." (ô ①: toast). Không áp cho bài dò, đề thi thử, từ vựng, bài xác nhận 10 câu. Test cũ dùng "zzz qqq" làm câu sai → đổi sang câu sai thật (đáp án viết ngược + "q").
- **Bộ câu xác nhận (§3).** BE-04 đổi đề "Điền một từ (is / are / do / does): Where ____ the school bus usually stop?"; BE-06, BE-08, DO-01, DO-03, DO-08 thêm "(is / are / do / does)"; CONJ-05/06/09/10 → "Viết lại CẢ CÂU, nối bằng …" (CONJ-06 nhận cả "Because …, …"). `knowledge_check.js KC_W52` (chạy một lần mỗi bản S, cờ `S.kcW52`): chấm lại bài trước 19/12 có BE-04 = "is" → A6-01 BE 9/10 đạt; A6-03: bài CONJ 17/12 mở lại thành bài đang làm (giữ 6 câu đúng, làm 4 câu đề mới, cid mới `kc:<id>:<n>:w52` vì cid cũ đã có trên server), 4 lượt cũ chuyển sang `S.voided` và không tính "đã gặp". Trang chị chỉ hiện kết quả mới nhất mỗi `check_id` (+ "(chấm lại w52)").
- **Chấm lại trên project thật:** `supabase/pending/w52/02_regrade.sql` (mặc định ROLLBACK, dừng cả file nếu một dòng không khớp đúng 1 sự kiện): 5 lượt "1 lỗi" (A6-01 INT-29; A6-04 INT-29, SUP-29, ADV-27, ADV-30) + A6-01 KC BE-04 → `first/correct=true, out=R, regraded:"w52"`; thêm `knowledge_check_finish` 9/10 đạt cho A6-01 BE (cid `w52:kcfix:<check_id>`); 4 lượt CONJ của A6-03 → kind `answer_void`, kết quả 6/10 → `knowledge_check_finish_void`; lượt "df" của A6-01 (RWC-22, 18/12) → `rush:true` + cờ RUSH (chạy sau 192). Danh sách sinh bằng cách chạy engine mới và cũ trên toàn bộ export 18/12 (không đoán).
## Bài về nhà bắt buộc (agent) · 18/12 tối, nhánh `w52-homework` · HUONG_DAN_TECH_w52.md §5–6
- **Migration `193_anh6_homework.sql`** (không sửa `anh__claim`/`anh__chest`; chỉ tạo lại `anh_claim_stars` của 120 để báo "sao chờ bài về nhà"):
  - Bảng `homework(id=hw_id, student, title, open_at, due_at, blocks jsonb, bonus_stars, active, released_at, created_by…)`, khoá (id, student); `homework_holds` (sao bị giữ). Cả hai bật RLS, chỉ chị SELECT. `app_settings.hw_rules` = {typed_ms 4000, mcq_ms 2000, min_len 0.4, hold_days 3, max_answer_ms 300000}.
  - `anh_hw_set(p_json)` (chị): nhận **nguyên file** `hw_*.json` ({hw_id, title, open, due, bonus_stars, students:{mã em:[block]}}), upsert theo (hw_id, em); em không có trong file giữ nguyên; `"active": false` để tắt. Sai mẫu → `bad_hw` (hint chỉ chỗ sai).
  - `anh_hw_status(p_token)` (em), `anh_hw_report()` (chị), nội bộ `anh__hw_progress(code, hw_id)` → `anh__hw_eval(code, open, due, blocks, hw_id)`: **tiến độ không lưu**, tính lại từ `events`/`star_ledger` mỗi lần.
- **Luật đếm (quyết định của agent, ghi để chị/Claude duyệt):**
  - Câu trả lời tính từ `open_at` (ts máy em), bỏ câu `mode=mock`. **Câu làm sau hạn vẫn đếm** (bài trễ vẫn phải làm); `on_time` = xong hết và lúc xong (câu/ô/đề cuối cùng) ≤ `due_at` → chỉ khi đó mới có thưởng.
  - Vội (§5.3): `active_ms` (thiếu thì `wall_ms`) < 4000 với câu `item_t` txt/ord, < 2000 với câu khác; hoặc câu txt có `resps[0]` ngắn hơn 40% `key`. Câu vội không tính, đếm RUSH. **Làm lại câu đó kỹ thì được tính** (không theo "chỉ lần đầu" cứng, vì §5.3 bảo câu vội quay lại cuối block).
  - "Câu chưa gặp" (kp/dang) = mã câu chưa có câu trả lời nào trước `open_at` và câu trả lời đầu tiên trong cửa sổ có `seen_before ≠ true`. items: đủ mọi mã có một lần làm kỹ (không cần đúng, không cần chưa gặp).
  - Mỗi câu chỉ tính cho một block: gán items trước, rồi kp, rồi dang (cả fallback), theo thứ tự trong file. kp khớp `kp`/`kps[]`/`skill`; dang khớp `skill`/`dang`/`xs`. Câu nhiệm vụ (ô ②), bộ đề… cũng được tính nếu khớp (không bắt phải bấm "Làm" trong thẻ).
  - mission: đủ sao `p<ô>:<ngày>` cho các ô trong `plan:<ngày>` (không có kế hoạch → 3 ô), hoặc đã mở rương ngày đó.
  - mock: đề server bắt đầu sau `open_at`, đã nộp, giờ server (nhận mock_submit − bắt đầu) ≥ `min_minutes` **phút** (không phải tỉ lệ), trả lời ≥ `min_answered` × số câu. **Fallback do web tính** (server không có danh sách câu kho đề): khi kho đề thi thử còn < 35 câu chưa gặp, web ghi event `hw_mock_fallback {hw_id, block, unseen}` rồi cho làm các phần fallback; server chỉ chấp nhận fallback khi có event đó. Báo cáo luôn hiện tiến độ fallback.
  - verify: có `knowledge_check_finish` của mục sau `open_at` (đạt hay không đều tính là đã làm).
  - Phút làm thật = tổng `active_ms` (mỗi câu tối đa 5 phút) + phút làm đề thi thử (tối đa số phút đề). Đúng ngay = câu chưa gặp đúng ở lần đầu / số câu chưa gặp.
- **Sao (P3):** trigger `hw_hold_ins` trên `star_ledger`: dòng `exam_set_rec/free` và `mock` (chỉ khi bài về nhà của em **không** có block mock) do em xin trong lúc có bài đang mở chưa xong (`open_at ≤ lúc xin ≤ due_at + 3 ngày`) → sao chờ, lý do thêm "(chờ: xong bài về nhà bắt buộc để nhận)", ghi `homework_holds` (cờ `also_chest` nếu dòng vốn đã chờ rương). Trigger `hw_hold_upd` không cho `anh__chest` cộng dòng đang bị giữ (biến `converted` trong kết quả rương có thể đếm cả dòng này: chỉ là chữ thông báo). `anh_hw_status` thấy xong hết lần đầu → `anh__hw_release`: ghi `released_at`, xong đúng hạn → `star_ledger` kind **`hw_bonus`**, key **`hw:<hw_id>`**, `bonus_stars` (không có dòng reward_rules nên em không tự xin được qua anh_claim_stars), cộng các dòng bị giữ (dòng chờ rương thì chỉ khi rương ngày đó đã mở).
- **Web em (`src/hw.js`, ghép trước `home2.js`):** thẻ "Bài về nhà bắt buộc · hạn …" đầu cột trái (`#hwCard`, không ẩn được), đếm ngược (30 giây), thanh tiến độ theo phút ước tính, block theo ngày (`#hwRow<i>`, nút `#hwGo<i>` "Làm"), trễ hạn → viền đỏ "Trễ hạn · em vẫn phải làm cho xong", xong → màn chúc mừng (+bonus). Tiến độ = server + câu máy vừa tính mà server chưa nhận. Nút Làm: items → đúng các mã chưa tính theo thứ tự; kp → `skPool(kp)` chưa gặp; dang → `skPool(dang)` chưa gặp (ITEMS đã rút kho đề thi thử); cả hai bỏ mã thuộc block items của cùng bài; mock → màn giải thích điều kiện rồi `mockIntro()` (hoặc fallback); mission → `misStart()`; verify → `kcStart(kp)`. Màn làm câu riêng (một lần trả lời, hiện đáp án + giải thích), answer `mode:"hw"` + `hw_id`, `hw_block`, `dang`, `rush`. Câu vội: "Em làm chậm lại / viết đủ câu nhé", quay lại cuối phần (tối đa 3 lần/câu). Hết câu mới → event `hw_pool_empty`, báo em làm phần khác. Sao chờ vì bài về nhà không hiện ở dòng "sao chờ nhiệm vụ" (lọc theo lý do).
- **Trang chị:** mục "Bài về nhà bắt buộc" đầu tab Theo dõi lớp (`#sHw`): bảng từng em (% xong, phút làm thật, đúng ngay, phần chưa xong + chi tiết từng phần/đề thi thử, RUSH, vào web gần nhất), "Copy tin nhắc" từng em / cả lớp (ví dụ "A6-02: Em còn 2 phần: Viết câu từ gợi ý (4/10), Đọc hiểu (0/5). Hạn 15:00 Chủ nhật 20/12."), "Nạp bài về nhà" (chọn file hoặc dán JSON → `anh_hw_set`).
- **Báo cáo chạy tay (§5.6):** `python3 anh6/tools/hw_report.py "<DB URL>" [--zalo] [--from-db hw-2026-12-20] [--json]` — chép khối `anh__hw_eval` của 193 vào `pg_temp` rồi ROLLBACK, nên chạy được cả trên database chưa có 193, không ghi gì.
- **Nạp bài 19–20/12:** chạy 193 → trang chị › Theo dõi lớp › Bài về nhà bắt buộc › Nạp bài về nhà › chọn `anh6/t027-v2/w52/hw_2026-12-20.json` (hạn 15:00 Chủ nhật 20/12 theo chị). Hoặc SQL (vai chị): `select anh_hw_set('<nội dung file>'::jsonb);`.
- Test: `supabase/tests/17_homework.test.sql` (38), e2e `tests/e2e/test_hw_online.py` (thẻ đầu cột trái, câu vội quay lại, server tính 2/2 RUSH 1; trang chị bảng + copy tin nhắc + nạp file).
- Chưa làm: dòng sao chờ đề thi thử ở thẻ sao (cột phải) vẫn ghi "xong nhiệm vụ hôm nay để nhận" cho đề bị giữ vì bài về nhà (thẻ bài về nhà có dòng riêng "Sao chờ bài về nhà"); trang chị chưa có nút tắt bài (nạp lại với `"active": false`).
- Nhiệm vụ trong bài về nhà gắn với ngày: thẻ chỉ có nút Làm đúng ngày đó (trước ngày: "Làm ngày dd/mm"; qua ngày chưa xong: "Đã qua ngày", không làm bù được vì nhiệm vụ là theo ngày). Khi đó bài không bao giờ "xong" → sao bộ đề bị giữ không được cộng: chị nạp lại file đã bỏ block đó (cùng hw_id), lần mở web sau server thấy xong và mở sao (không có thưởng nếu đã quá hạn).

## Backlog (sau thi)
- **Bộ xác nhận không lý thuyết (KC-*, 120 câu, `knowledge_check*.js`):** 18/12 chị yêu cầu ẨN thẻ "Tự làm không lý thuyết" khỏi trang chủ (chỉ bỏ `kcCard()` trong `home2.js`). KHÔNG xoá câu, KHÔNG xoá code: dữ liệu và kết quả cũ giữ nguyên; block `verify` của bài về nhà vẫn mở `kcStart` được. Làm sau: chị muốn bộ này **phân vào các bộ** (dùng làm câu kiểm/luyện theo mục trong nhiệm vụ và bộ đề) thay vì một thẻ và luật đạt 9/10 riêng; khi làm cần tách câu trả lời KC khỏi luật đếm chuỗi "chắc" (hiện ghi `mode:web_check` nên sai có thể tính đứt chuỗi).
