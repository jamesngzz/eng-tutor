-- M2 §6 (migration 188): nhập câu mới. Chỉ chị nhập/bật tắt; em đọc câu đang bật qua anh_items; câu tắt bị ẩn;
-- anon không gọi được hàm nào, không đọc được bảng; em/người lạ không SELECT được bảng.
begin;
select plan(20);

-- ===== anon =====
set local role anon;
select throws_ok($$select * from extra_items$$, '42501', null, 'anon không đọc được extra_items');
select throws_ok($$select anh_items('x')$$, '42501', null, 'anon không gọi được anh_items');
select throws_ok($$select anh_import_items('[]')$$, '42501', null, 'anon không gọi được anh_import_items');
select throws_ok($$select anh_set_item_active('x', false)$$, '42501', null, 'anon không gọi được anh_set_item_active');
reset role;

-- ===== em (A6-02) không nhập được, không đọc bảng =====
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000602","email":"a6-02@anh6.example.com","role":"authenticated"}', true);
select throws_ok($$select anh_import_items('[{"id":"T12-X","s":"VOC","t":"txt","q":"q","ans":["a"],"ex":"e"}]')$$,
  'P0001', 'not_teacher', 'em không nhập được câu');
select throws_ok($$select anh_set_item_active('T12-X', false)$$, 'P0001', 'not_teacher', 'em không bật/tắt được câu');

-- ===== chị nhập =====
select set_config('request.jwt.claims', '{"email":"chi@test.local","role":"authenticated"}', true);
select is(anh_import_items($$[
  {"id":"T12-A","s":"VOC","t":"mcq","q":"Pick one.","opts":["a","b","c"],"ans":"a","ex":"vì a","src":"t12"},
  {"id":"T12-B","s":"R_COMP","t":"mcq","q":"What?","opts":["x","y"],"ans":"y","ex":"vì y","src":"t12","pas":"x-t12-p1","pas_text":"Đoạn văn thử."},
  {"id":"T12-C","s":"PHV","t":"txt","q":"Điền: ____","ans":["take off"],"ex":"cởi","kind":"kp","pats":[],"src":"t12","kps":["PHV"]}
]$$::jsonb), '{"inserted": 3, "updated": 0}'::jsonb, 'chị nhập 3 câu mới');
select is((select (passage_id, passage, src, item ? 'pas_text')::text from extra_items where id = 'T12-B'),
  '(x-t12-p1,"Đoạn văn thử.",t12,f)', 'đoạn văn tách ra cột passage, không nằm trong item');
select is((select added_by from extra_items where id = 'T12-A'), 'chi@test.local', 'ghi người nhập');
select is(anh_import_items('[{"id":"T12-A","s":"VOC","t":"mcq","q":"Pick one!","opts":["a","b"],"ans":"a","ex":"vì a"},{"id":"T12-D","s":"VOC","t":"txt","q":"q","ans":["d"],"ex":"e"}]'),
  '{"inserted": 1, "updated": 1}'::jsonb, 'nhập lại cùng mã = cập nhật');
select is((select item->>'q' from extra_items where id = 'T12-A'), 'Pick one!', 'bản cập nhật ghi đè');
select throws_ok($$select anh_import_items('[{"id":"bad id!","s":"VOC","t":"txt"}]')$$, 'P0001', 'bad_items', 'mã câu sai định dạng → bad_items');
select throws_ok($$select anh_import_items('[{"id":"T12-E","s":"VOC","t":"zzz"}]')$$, 'P0001', 'bad_items', 'dạng lạ → bad_items');
select throws_ok($$select anh_import_items('[{"id":"T12-E","s":"VOC","t":"txt"},{"id":"T12-E","s":"VOC","t":"txt"}]')$$, 'P0001', 'dup_ids', 'trùng mã trong file → dup_ids');
select ok(anh_set_item_active('T12-D', false) = false, 'chị tắt câu T12-D');
select is((select count(*)::int from extra_items where id like 'T12-%'), 4, 'chị SELECT được bảng');

-- ===== em đọc =====
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000602","email":"a6-02@anh6.example.com","role":"authenticated"}', true);
select is((select array_agg(x->>'id' order by x->>'id') from jsonb_array_elements(anh_items('')) x where x->>'id' like 'T12-%'),
  array['T12-A','T12-B','T12-C'], 'em thấy câu đang bật, không thấy câu đã tắt (T12-D)');
select is((select x->>'pas_text' from jsonb_array_elements(anh_items('')) x where x->>'id' = 'T12-B'), 'Đoạn văn thử.', 'câu đọc kèm pas_text');
select is((select x->'kps' from jsonb_array_elements(anh_items('')) x where x->>'id' = 'T12-C'), '["PHV"]'::jsonb, 'câu giữ kps');
select is((select count(*)::int from extra_items), 0, 'em SELECT bảng ra 0 dòng (RLS)');
reset role;

select * from finish();
rollback;
