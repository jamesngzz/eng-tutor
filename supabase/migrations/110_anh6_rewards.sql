-- Anh 6 · P0.5 · sao, quà, đổi quà, ghi chú trước về từng em (D-020)
-- Số sao do database quyết định: client chỉ "xin" theo reason_key, không gửi số sao.

create table reward_rules(
  app text not null default 'anh6-hk1',
  kind text not null,                -- diag | clc | kp_mastered | exam_set | exam_set_bonus | review
  amount int not null,
  daily_capped boolean not null,
  evidence_kind text,                -- loại event phải có trong events trước khi nhận sao
  key_pattern text not null,         -- reason_key hợp lệ (regex), đúng key của bản legacy
  primary key (app, kind)
);

create table star_ledger(              -- Toán có thể dùng cùng mô hình cho lượt quay (app khác)
  id uuid primary key default gen_random_uuid(),
  student_code text not null references students(code),
  app text not null default 'anh6-hk1',
  delta int not null,                  -- số sao thật sự được cộng (sau trần ngày)
  requested int,                       -- số sao theo luật trước trần ngày
  kind text not null,                  -- class_start | class_adjust | kind trong reward_rules
  reason text not null,                -- chữ hiện trong "Lịch sử sao"
  reason_key text not null,            -- 'diag' 'clc' 'mas:SVA' 'set:<ts>' 'rev:SVA:2' 'adj:<uuid>' 'start'
  cap_day date,                        -- ngày (giờ VN) tính trần, chỉ với kind bị trần
  evidence_cid text,
  created_by text not null check (created_by in ('student','teacher','system')),
  created_at timestamptz not null default now(),
  unique (student_code, app, reason_key)
);
create index star_ledger_cap on star_ledger(student_code, app, cap_day);

create table gifts(
  id uuid primary key default gen_random_uuid(),
  app text not null default 'anh6-hk1',
  legacy_id text,                      -- id trong GIFTS / myGifts của bản cũ (sticker, so-be, c<ts>…)
  owner_code text references students(code),   -- null = quà của chị
  name text not null check (char_length(name) between 1 and 80),
  note text,
  url text check (url is null or url ~ '^https://'),
  emoji text,
  price_vnd int check (price_vnd is null or price_vnd > 0),
  stars int check (stars is null or stars > 0),  -- null = chị đang định giá, chưa đổi được
  url_ok boolean not null default true,
  active boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now()
);
create unique index gifts_legacy_uq on gifts(app, coalesce(owner_code, ''), legacy_id) where legacy_id is not null;

create table redemptions(
  id uuid primary key default gen_random_uuid(),
  student_code text not null references students(code),
  app text not null default 'anh6-hk1',
  gift_id uuid not null references gifts(id),
  gift_snapshot jsonb not null,        -- tên, link, sao lúc xin
  stars int not null check (stars > 0),
  status text not null default 'pending' check (status in ('pending','given','cancelled')),
  legacy_key text,                     -- chống nhập trùng yêu cầu từ bản cũ
  requested_at timestamptz not null default now(),
  decided_at timestamptz,
  note text,
  unique (student_code, legacy_key)
);
create index redemptions_student on redemptions(student_code, status);

create table student_priors(           -- chỉ em đó (qua anh_boot) và chị đọc được
  student_code text primary key references students(code),
  suspect_kps text[] not null default '{}',   -- STUDENTS của legacy
  paper jsonb not null default '{}'           -- PAPER[code] của legacy: {note, wrong[]}
);

alter table reward_rules enable row level security;
alter table star_ledger enable row level security;
alter table gifts enable row level security;
alter table redemptions enable row level security;
alter table student_priors enable row level security;

-- ===== số dư =====
-- số dư = tổng delta − sao của yêu cầu đổi đang chờ hoặc đã trao
create function anh__balance(p_code text) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select jsonb_build_object(
    'balance', coalesce((select sum(delta) from star_ledger where student_code = p_code and app = 'anh6-hk1'), 0)
             - coalesce((select sum(stars) from redemptions where student_code = p_code and app = 'anh6-hk1' and status in ('pending','given')), 0),
    'earned', coalesce((select sum(delta) from star_ledger where student_code = p_code and app = 'anh6-hk1'), 0),
    'held', coalesce((select sum(stars) from redemptions where student_code = p_code and app = 'anh6-hk1' and status = 'pending'), 0),
    'spent', coalesce((select sum(stars) from redemptions where student_code = p_code and app = 'anh6-hk1' and status = 'given'), 0),
    'today_practice', coalesce((select sum(delta) from star_ledger where student_code = p_code and app = 'anh6-hk1'
                                  and cap_day = (now() at time zone 'Asia/Ho_Chi_Minh')::date), 0)
  );
$$;

-- ===== nhận sao (lõi; p_now chỉ để test trần ngày, hàm public truyền now()) =====
create function anh__claim(p_code text, p_kind text, p_reason_key text, p_evidence_cid text,
                           p_by text, p_now timestamptz) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  r reward_rules; ev events; old star_ledger;
  amt int; req int; d int; day date; used int; cap int; why text; kp text; stage text; n int; first int;
begin
  select * into r from reward_rules where app = 'anh6-hk1' and kind = p_kind;
  if r.kind is null or p_kind = 'exam_set_bonus' then raise exception 'bad_kind' using errcode = 'P0001'; end if;
  if p_reason_key is null or p_reason_key !~ r.key_pattern then raise exception 'bad_key' using errcode = 'P0001'; end if;

  -- khoá theo em: trần ngày và chống trùng chạy tuần tự
  perform 1 from students where code = p_code for update;

  select * into old from star_ledger where student_code = p_code and app = 'anh6-hk1' and reason_key = p_reason_key;
  if found then
    return anh__balance(p_code) || jsonb_build_object('delta', old.delta, 'requested', old.requested, 'duplicate', true, 'reason', old.reason);
  end if;

  -- bằng chứng: event đúng kind của chính em này, payload.key = reason_key
  if r.evidence_kind is not null then
    select * into ev from events
     where student_code = p_code and cid = p_evidence_cid and kind = r.evidence_kind
       and payload->>'key' = p_reason_key;
    if ev.id is null then raise exception 'no_evidence' using errcode = 'P0001'; end if;
  end if;

  amt := r.amount;
  if p_kind = 'kp_mastered' then
    kp := substr(p_reason_key, 5);
    if ev.payload->>'kp' is distinct from kp then raise exception 'no_evidence' using errcode = 'P0001'; end if;
    why := 'Thạo mục ' || coalesce(ev.payload->>'kp_name', kp);
  elsif p_kind = 'review' then
    kp := split_part(p_reason_key, ':', 2); stage := split_part(p_reason_key, ':', 3);
    if ev.payload->>'kp' is distinct from kp or ev.payload->>'stage' is distinct from stage
       or coalesce((ev.payload->>'ok')::boolean, false) is not true then
      raise exception 'no_evidence' using errcode = 'P0001';
    end if;
    why := 'Ôn lại đúng hạn: ' || coalesce(ev.payload->>'kp_name', kp);
  elsif p_kind = 'exam_set' then
    n := (ev.payload->>'n')::int; first := (ev.payload->>'first')::int;
    if n is null or first is null or n < 1 or n > 50 or first < 0 or first > n then
      raise exception 'no_evidence' using errcode = 'P0001';
    end if;
    -- luật legacy: đúng ngay ≥ ceil(0,8·n) câu thì thêm sao thưởng
    if first >= ceil(0.8 * n) then
      amt := amt + (select amount from reward_rules where app = 'anh6-hk1' and kind = 'exam_set_bonus');
      why := 'Xong bộ ' || coalesce(ev.payload->>'skill_name', ev.payload->>'skill', '') || ' (đúng ngay ' || first || '/' || n || ')';
    else
      why := 'Xong bộ ' || coalesce(ev.payload->>'skill_name', ev.payload->>'skill', '');
    end if;
  elsif p_kind = 'diag' then
    why := 'Làm xong bài dò kiến thức';
  elsif p_kind = 'clc' then
    if not (select clc from students where code = p_code) then raise exception 'not_clc' using errcode = 'P0001'; end if;
    why := 'Làm xong bộ nâng cao CLC';
  end if;

  req := amt; d := amt;
  if r.daily_capped then
    -- ngày tính trần theo giờ VN. Dữ liệu chuyển từ bản cũ (payload.legacy, trước mốc legacy_cutoff)
    -- tính theo ngày em làm thật, để số sao khớp bản cũ.
    if ev.id is not null and coalesce((ev.payload->>'legacy')::boolean, false)
       and ev.ts < coalesce((anh__setting('legacy_cutoff')#>>'{}')::timestamptz, '-infinity') then
      day := (ev.ts at time zone 'Asia/Ho_Chi_Minh')::date;
    else
      day := (p_now at time zone 'Asia/Ho_Chi_Minh')::date;
    end if;
    cap := coalesce((anh__setting('daily_cap'))::int, 20);
    select coalesce(sum(delta), 0) into used from star_ledger
     where student_code = p_code and app = 'anh6-hk1' and cap_day = day;
    d := greatest(0, least(amt, cap - used));
    if d < amt then why := why || ' (đủ trần ' || cap || ' sao/ngày)'; end if;
  end if;

  insert into star_ledger(student_code, delta, requested, kind, reason, reason_key, cap_day, evidence_cid, created_by, created_at)
  values (p_code, d, req, p_kind, why, p_reason_key, case when r.daily_capped then day end, p_evidence_cid, p_by, p_now);

  return anh__balance(p_code) || jsonb_build_object('delta', d, 'requested', req, 'duplicate', false, 'reason', why);
end $$;

create function anh__gift_json(g gifts) returns jsonb
language sql immutable as $$
  select jsonb_build_object('id', g.id, 'legacy_id', g.legacy_id, 'mine', g.owner_code is not null,
    'name', g.name, 'note', g.note, 'url', g.url, 'emoji', g.emoji, 'price_vnd', g.price_vnd,
    'stars', g.stars, 'url_ok', g.url_ok, 'sort', g.sort, 'created_at', g.created_at);
$$;
