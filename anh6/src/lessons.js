
/* ============ THẺ BÀI HỌC + GỢI Ý THEO LỖI (10/12) ============
   LESSONS[mục]: hiện trước câu luyện đầu tiên của mục (adaptive.js: lessonGate) và khi bấm "Xem lý thuyết".
   Ưu tiên: trọng âm, đuôi -s/-es (chị đã dạy quy tắc), và các mục chị chưa dạy kỹ (bổ nghĩa so sánh, less/the least, so sánh kép).
   hintFor(): gợi ý sau lần sai đầu, nhắm vào lỗi máy nhận ra; không có thì dùng gợi ý chung của mục. Không lộ đáp án. */
const LESSONS={
 STR:{rule:[
  "Từ 2 âm tiết là <b>danh từ hoặc tính từ</b> → thường nhấn <b>âm 1</b>: <b>PEN</b>cil, <b>VIL</b>lage, <b>BU</b>sy, <b>MO</b>dern, <b>QUI</b>et.",
  "Từ 2 âm tiết là <b>động từ hoặc giới từ</b> → thường nhấn <b>âm 2</b>: en<b>JOY</b>, de<b>CIDE</b>, be<b>TWEEN</b>, be<b>HIND</b>.",
  "Ngoại lệ hay gặp, phải nhớ: danh từ/tính từ nhấn âm 2: ho<b>TEL</b>, ma<b>CHINE</b>, po<b>LITE</b>, bal<b>LOON</b>, gui<b>TAR</b>, can<b>TEEN</b>; động từ nhấn âm 1: <b>VI</b>sit, <b>O</b>pen, <b>AN</b>swer, <b>LIS</b>ten, <b>TRA</b>vel, <b>HAP</b>pen."],
  steps:["Đọc to từng từ, gõ nhịp bằng tay: âm nào mạnh hơn?","Ghi loại từ của 4 từ: danh / tính / động / giới.","Nếu 3 từ cùng loại, từ khác loại thường là đáp án. Kiểm tra lại với danh sách ngoại lệ."],
  ex:["village, city, busy, <b>polite</b> → polite (ngoại lệ, nhấn âm 2), 3 từ kia nhấn âm 1.","<b>enjoy</b>, answer, money, mother → enjoy (động từ, nhấn âm 2). answer là động từ nhưng là ngoại lệ, nhấn âm 1."],
  trap:"Bẫy: thấy từ dài hay lạ thì đoán bừa. Luôn xác định loại từ trước khi chọn."},
 PRS:{rule:[
  "Đọc <b>/ɪz/</b> khi từ tận cùng bằng âm xuýt: <b>s, ss, x, z, sh, ch, ce, ge</b> → buses, boxes, watches, dishes, houses, oranges.",
  "Đọc <b>/s/</b> khi từ tận cùng bằng âm vô thanh <b>p, t, k, f, th</b> (mẹo: <i>\"Thời phong kiến phương Tây\"</i>) → maps, cats, books, laughs (gh đọc f), months.",
  "Còn lại đọc <b>/z/</b>: tận cùng bằng nguyên âm hoặc b, d, g, l, m, n, r, v, y… → bags, beds, pens, trees, plays."],
  steps:["Bỏ đuôi -s/-es, đọc to phần còn lại.","Nghe <b>âm cuối</b> (không nhìn chữ cuối): laugh kết thúc bằng âm f, house kết thúc bằng âm s.","Xếp vào 1 trong 3 nhóm /ɪz/, /s/, /z/."],
  pairs:[["hous<b>es</b> /ɪz/","/z/","house tận cùng âm s → nhóm âm xuýt"],["laugh<b>s</b> /s/","/z/","gh trong laugh đọc là f → âm vô thanh"]],
  trap:"Bẫy: nhìn CHỮ cuối thay vì nghe ÂM cuối. Ví dụ clothes, laughs, houses."},
 INT:{rule:[
  "<b>much / far / a lot / considerably</b> = hơn NHIỀU. <b>a little / slightly</b> = hơn MỘT CHÚT.",
  "Công thức: <b>từ nhấn + [so sánh hơn giữ nguyên]</b>. Chỉ THÊM từ nhấn vào trước, không bỏ và không thêm chữ nào khác.",
  "Mẹo tự kiểm: che từ nhấn đi, phần còn lại phải là một so sánh hơn đúng."],
  ex:["The city is noisier than the village. (much) → The city is <b>much noisier</b> than the village.","My phone is more expensive than yours. (considerably) → considerably <b>more expensive</b> (giữ more)."],
  pairs:[["much bigger","much more bigger","che much → more bigger: sai"],["considerably more expensive","considerably expensive","che considerably → expensive: không phải so sánh hơn"],["much worse","very worse","không dùng very với so sánh hơn"]],
  trap:"Bẫy: tưởng much / considerably thay cho more. Không thay, chỉ thêm vào."},
 COMP1:{rule:[
  "Tính từ ngắn (1 âm tiết, và tính từ 2 âm tiết tận cùng -y): <b>tính từ + -er + than</b>: tall → <b>taller than</b>. Không dùng more.",
  "Chính tả: tận cùng -e chỉ thêm -r (nice → nicer, large → larger); 1 nguyên âm + 1 phụ âm → gấp đôi phụ âm (big → bigger, hot → hotter, thin → thinner); phụ âm + y → <b>-ier</b> (happy → happier, busy → busier).",
  "Đặc biệt: good → <b>better</b>, bad → <b>worse</b>."],
  steps:["Tìm tính từ trong ngoặc, đếm âm tiết: ngắn → -er; dài → more.","Xem chữ cuối của tính từ để viết đúng chính tả.","Có than phía sau → chắc chắn là so sánh hơn."],
  pairs:[["bigger","biger","1 nguyên âm + 1 phụ âm: gấp đôi g"],["happier","happyer / more happy","phụ âm + y → -ier"],["nicer","niceer","đã có e: chỉ thêm -r"],["taller than","more tall than","tính từ ngắn: không dùng more"]],
  trap:"Bẫy: viết cả more và -er (more bigger). Chỉ chọn một: ngắn → -er."},
 PODD:{rule:[
  "Đọc to từng từ, chỉ nghe <b>phần gạch chân</b>, không nhìn mặt chữ: cùng chữ cái vẫn có thể khác âm.",
  "Các cặp âm hay ra trong đề: chữ a: /ɑː/ (garden, class) khác /æ/ (cat) và /eɪ/ (lake); chữ o, u: /ʌ/ (Monday, compass, sun) khác /ɒ/ (hot); /ɪ/ (busy, village) khác /iː/ (cheap, peaceful); /s/ (summer, sell) khác /ʃ/ (sugar, sure).",
  "3 từ cùng âm, 1 từ khác: chọn từ khác."],
  steps:["Đọc nhỏ cả 4 từ, viết phiên âm phần gạch chân ra nháp nếu nhớ.","Nhóm các từ cùng âm; từ còn lại là đáp án.","Không chắc cách đọc từ nào: bấm Em không hiểu để chị biết, đừng đoán bừa."],
  pairs:[["Monday /ʌ/","Monday /ɒ/","o trong Monday đọc /ʌ/ như sun"],["sugar /ʃ/","sugar /s/","s trong sugar, sure đọc /ʃ/"],["busy /ɪ/","busy /ʌ/","u trong busy đọc /ɪ/"]],
  trap:"Bẫy: nhìn chữ cái giống nhau rồi đoán là cùng âm. Phải đọc thành tiếng."},
 LESS:{rule:[
  "<b>less + tính từ + than</b> = ÍT … hơn, kém … hơn: Walking is <b>less dangerous than</b> riding a motorbike.",
  "<b>the least + tính từ</b> = ÍT … nhất, so với cả nhóm (không có than): the least expensive restaurant in our street.",
  "Sau less / the least, tính từ giữ nguyên, không thêm -er / -est."],
  steps:["Đọc nghĩa câu bằng tiếng Việt: NHIỀU hơn hay ÍT hơn? Ít hơn → less.","Câu có than (so 2 thứ) → less. So với cả nhóm (in…, of all, at school) → the least."],
  pairs:[["Walking is less dangerous than riding a motorbike.","Walking is more dangerous than riding a motorbike.","đi bộ ÍT nguy hiểm hơn đi xe máy"],["less cheap","less cheaper","không thêm -er sau less"],["the least interesting subject","less interesting subject","so với cả các môn → the least"]],
  trap:"Bẫy: thấy tính từ là viết ngay more. Luôn đọc nghĩa trước."},
 DBL:{rule:[
  "<b>Càng ngày càng</b>: tính từ ngắn → <b>-er and -er</b> (colder and colder). Tính từ dài → <b>more and more + tính từ</b> (more and more crowded).",
  "<b>Càng … càng</b>: <b>The + so sánh hơn …, the + so sánh hơn …</b>: The more you practise, the <b>better</b> you speak.",
  "Sau the trong mẫu này luôn là so sánh HƠN, không phải so sánh nhất."],
  steps:["Viết so sánh hơn của tính từ trước: cold → colder, crowded → more crowded, good → better.","Càng ngày càng: lặp lại phần so sánh. Tính từ dài chỉ lặp more."],
  pairs:[["colder and colder","more and more cold","cold là tính từ ngắn"],["more and more crowded","crowded and crowded","tính từ dài: lặp more"],["the better","the best / the more better","dùng so sánh hơn"]],
  trap:"Bẫy: làm 2 việc cùng lúc. Làm từng bước: so sánh hơn trước, rồi mới lặp."},
 BE:{rule:[
  "Câu <b>không có động từ thường</b> (chỉ có tính từ, danh từ, nơi chốn) → dùng <b>am / is / are</b>: Are you tired? She isn't at home.",
  "Câu <b>có động từ thường</b> (like, go, have, walk…) → dùng <b>do / does / don't / doesn't</b>: Do you like it?",
  "Mẹo: bỏ chữ hỏi, đọc thành câu kể. You ___ often tired → You <b>are</b> often tired → hỏi: <b>Are</b> you often tired?"],
  pairs:[["Are you often tired?","Do you often tired?","tired là tính từ, không phải động từ"],["Do you often feel tired?","Are you often feel tired?","feel là động từ"],["My parents don't like noise.","My parents doesn't like noise.","my parents = they"]],
  trap:"Bẫy: thấy often / usually là viết Do. Nhìn xem câu có động từ thường không."},
 ADV:{rule:[
  "always, usually, often, sometimes, never đứng <b>SAU be</b>: She <b>is always</b> kind.",
  "… và <b>TRƯỚC động từ thường</b>: He <b>always helps</b> his mum.",
  "Với don't/doesn't và câu hỏi: doesn't <b>usually</b> walk · Do you <b>often</b> go…?"],
  steps:["Chia động từ theo chủ ngữ trước (We + be → are).","Động từ là be → trạng từ đứng sau. Động từ thường → trạng từ đứng trước."],
  pairs:[["We are never late.","We never be late.","phải chia be: we → are"],["My dad is usually at work.","My dad usually is at work.","sau be"]]},
 PHV:{rule:[
  "Nghĩa của tiểu từ giúp em đoán cả cụm: <b>off</b> = tách ra, rời khỏi (take off: cởi ra) · <b>out</b> = dùng đến hết (wear out: mòn hỏng) · <b>in</b> = vào trong (break in: đột nhập, get in: về đến nhà) · <b>up</b> = lên, sẵn sàng (warm up: khởi động, dress up: diện đồ) · <b>around</b> = vòng quanh (turn around: xoay người lại) · <b>down on</b> = giảm xuống (cut down on: cắt giảm).",
  "Riêng <b>show off</b> = khoe khoang: phải nhớ cả cụm."],
  steps:["Đọc câu, nói ra nghĩa cần điền bằng tiếng Việt.","Chọn tiểu từ có hình ảnh khớp với nghĩa đó."],
  trap:"Bẫy: turn back = quay ngược đường về, khác turn around = xoay người lại."},
 /* w52 (18/12): mục ART, lý thuyết theo HUONG_DAN_TECH_w52 §1.1 */
 ART:{rule:[
  "<b>the</b> + city / countryside / suburbs / city centre: luôn có the (in <b>the</b> city, in <b>the</b> countryside, in <b>the</b> suburbs, in <b>the</b> city centre).",
  "<b>the</b> với thứ đã nhắc hoặc đã xác định: <b>the</b> new market, <b>the</b> students in my class.",
  "<b>a / an</b> khi nhắc lần đầu.",
  "<b>Không dùng mạo từ</b> khi nói chung chung: I like music."],
  steps:["Danh từ là city / countryside / suburbs / city centre? Có → the.","Người nghe đã biết đó là cái nào chưa (đã nhắc ở câu trước, có \"in my class\")? Biết rồi → the. Nhắc lần đầu → a / an.","Nói chung chung (music, books nói chung) → không dùng mạo từ."]}
};

/* gợi ý sau lần sai đầu, theo lỗi máy nhận ra (không chứa đáp án) */
const CAUSE_HINT={
 "Dùng do thay cho be":"Câu này có động từ thường không? Nếu chỉ có tính từ / danh từ / nơi chốn thì dùng am / is / are, không dùng do.",
 "Dùng be thay cho do":"Câu này có động từ thường (like, go, have…). Có động từ thường thì dùng do / does.",
 "Dùng doesn't với số nhiều":"Xem lại chủ ngữ: số nhiều (they, my parents…) thì dùng don't.",
 "Dùng does với chủ ngữ số nhiều":"Xem lại chủ ngữ: số nhiều thì dùng do.",
 "Bỏ mất more":"Câu gốc có sẵn more. Em chỉ THÊM từ trong ngoặc vào phía trước, không bỏ chữ nào.",
 "Vừa more vừa -er":"Tính từ đã có -er thì đã là so sánh hơn rồi. Không thêm more nữa.",
 "Thêm more trước dạng -er":"Tính từ đã có -er thì đã là so sánh hơn rồi. Không thêm more nữa.",
 "Dùng very với so sánh hơn":"very không đi với so sánh hơn. Muốn nói 'hơn nhiều' thì dùng từ nào?",
 "Dùng more thay vì less (ngược nghĩa)":"Đọc lại nghĩa: câu này nói NHIỀU hơn hay ÍT hơn? Ít hơn thì dùng less.",
 "Dùng most thay vì least (ngược nghĩa)":"Đọc lại nghĩa: nhiều nhất hay ÍT nhất?",
 "Nhầm the least với less":"Câu có than không? Không có than mà so với cả nhóm thì dùng the least.",
 "Dùng less thay cho the least":"Câu có than không? Không có than mà so với cả nhóm thì dùng the least.",
 "Không chia be":"Chia be theo chủ ngữ trước (we → are, he → is), rồi mới đặt trạng từ.",
 "Sai vị trí trạng từ tần suất":"Động từ là be thì trạng từ đứng SAU. Động từ thường thì trạng từ đứng TRƯỚC.",
 "Thiếu dạng lặp lại":"'Càng ngày càng' cần lặp lại phần so sánh hai lần.",
 "Dùng more and more với tính từ ngắn":"Tính từ ngắn thì lặp -er: … -er and … -er.",
 "Dùng so sánh nhất":"Trong mẫu 'the …, the …' luôn dùng so sánh HƠN.",
 "Quên dạng so sánh hơn":"Sau từ nhấn vẫn phải là dạng so sánh hơn (-er hoặc more).",
 "Quên -s/-es (he/she/it)":"Chủ ngữ là he / she / it hay một người, một vật? Động từ cần thêm -s/-es."
};
function hintFor(it,resp){
 let c=null;try{if(resp!=null&&it.t!=="mcq"&&it.t!=="err")c=grade(it,resp).cause;}catch(e){}
 if(c&&CAUSE_HINT[c])return CAUSE_HINT[c];
 if(it.s==="PHV"&&it.ex&&it.ex.indexOf("=")>0){const m=it.ex.split("=")[1].split(/[;.]/)[0].trim();/* chỉ lấy nghĩa: câu w51 ghi cả đáp án sau ";" */if(m)return `Câu này cần nghĩa "${m}". Tiểu từ nào mang ý đó? (off = tách ra, out = hết, in = vào trong, up = lên, around = vòng quanh)`;}
 if(it.s==="PRS")return "Bỏ đuôi -s/-es rồi nghe âm cuối: âm xuýt (s, x, ch, sh, ce, ge) → /ɪz/; âm p, t, k, f, th (\"Thời phong kiến phương Tây\") → /s/; còn lại → /z/.";
 if(it.s==="STR"||it.xs==="STRESS"||it.s==="STRESS")return "Ghi loại từ của 4 từ: danh từ / tính từ thường nhấn âm 1, động từ / giới từ thường nhấn âm 2. Từ khác loại thường là đáp án, nhưng nhớ kiểm tra ngoại lệ (hotel, machine, polite, visit, answer…).";
 return SKILLS[it.s].hint;
}
