/* ============ M2 · Kho đề thi thử (M2_CONTRACT §2, 14/12) ============
   Câu của 3 đề trong kho (theo `src`) bị RÚT KHỎI ITEMS ngay sau dedup.js, sang MOCK_ITEMS (BYID giữ nguyên để chấm, xem lại, tra lịch sử).
   Mọi chỗ chọn câu (nhiệm vụ, bộ đề, luyện, KP_EXTRA qua skPool, bài dò, từ vựng) đọc ITEMS nên câu kho không bao giờ ra ở đó.
   Đoạn văn của câu kho cũng chỉ dùng trong đề thi thử: câu khác cùng đoạn (kể cả từ mới trong bài đọc, VOCR) cũng rút khỏi ITEMS.
   Danh sách đề ghi lại ở app_settings.mock_pool (migration 187) cho trang chị; web dùng hằng này. */
const MOCK_SRCS=["tvhl-bo10-de04","vj-hat-mon-2526","vj-duc-giang-2526"];
const MOCK_ITEMS=[],MOCK_PASSAGES=new Set();
(()=>{
 const src=new Set(MOCK_SRCS);
 for(let i=ITEMS.length-1;i>=0;i--){const it=ITEMS[i];if(src.has(it.src)){MOCK_ITEMS.unshift(it);if(it.pas)MOCK_PASSAGES.add(it.pas);ITEMS.splice(i,1);}}
 for(let i=ITEMS.length-1;i>=0;i--){const it=ITEMS[i];if((it.pas&&MOCK_PASSAGES.has(it.pas))||(it.pas2&&MOCK_PASSAGES.has(it.pas2)))ITEMS.splice(i,1);}
})();
const MOCK_POOL=new Set(MOCK_ITEMS.map(i=>i.id));   // mission.js v4Excl đọc hằng này
