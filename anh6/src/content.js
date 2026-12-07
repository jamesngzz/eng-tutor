"use strict";
/* ============ Tầng B: các dạng của đề HK1 Tiếng Anh 6 (Global Success U1–6) ============
   w = trọng số ước tính (điểm/10) — GIẢ THUYẾT, chỉnh khi có cấu trúc đề thật của trường */
const PARTS=["Ngữ âm","Từ vựng – Ngữ pháp","Giao tiếp – Biển báo","Đọc hiểu","Tìm lỗi sai","Viết","Kiến thức ngữ pháp"];
const SKILLS={
 PRON:{n:"Phát âm (gạch chân)",p:0,w:0.5,hint:"Đọc to từng từ, chỉ nghe phần gạch chân. Đuôi -s/-es: /s/ sau âm vô thanh p,t,k,f; /ɪz/ sau s,x,sh,ch,ce,ge; còn lại /z/."},
 STRESS:{n:"Trọng âm 2 âm tiết",p:0,w:0.5,hint:"Phần lớn danh từ, tính từ 2 âm tiết nhấn âm 1 (PENcil, HAPpy). Phần lớn động từ 2 âm tiết nhấn âm 2 (enJOY, beGIN, exPLORE)."},
 VOC:{n:"Từ vựng theo Unit 1–6",p:1,w:1,hint:"Đọc cả câu, tìm từ khoá quyết định nghĩa (ví dụ: 'hot sun' → sun cream; 'helps people' → kind)."},
 G_PS:{n:"Hiện tại đơn, be/do, trạng từ tần suất",p:1,w:0.5,hint:"He/She/It + V-s/es; phủ định doesn't + V nguyên mẫu. Trạng từ tần suất đứng SAU 'be', TRƯỚC động từ thường. Chủ ngữ là V-ing (Reading books) → động từ số ít."},
 G_PC:{n:"Hiện tại tiếp diễn",p:1,w:0.5,hint:"am/is/are + V-ing. Dấu hiệu: now, right now, at the moment, Look!, Listen!, Be quiet!. Chính tả: sleep→sleeping, run→running, make→making. Đừng quên am/is/are."},
 G_THERE:{n:"There is / There are",p:1,w:0.25,hint:"There is + a/an + danh từ số ít / danh từ không đếm được. There are + danh từ số nhiều. Phủ định: isn't/aren't + any."},
 G_PREP:{n:"Giới từ chỉ vị trí",p:1,w:0.25,hint:"on: trên bề mặt (on the wall, on the table). in: bên trong (in the box, in the room). under, behind, next to, between A and B, in front of, opposite."},
 G_COMP:{n:"So sánh hơn",p:1,w:0.5,hint:"Tính từ ngắn: adj-er + than (big→bigger, busy→busier). Tính từ dài: more + adj + than. Bất quy tắc: good→better, bad→worse, far→farther/further."},
 G_QTY:{n:"Đếm được/không đếm được, How many/much, some/any",p:1,w:0.5,hint:"How many + danh từ số nhiều; How much + danh từ không đếm được (water, milk, rice). some: câu khẳng định, lời mời; any: câu phủ định, câu hỏi."},
 G_MOD:{n:"must/mustn't, should/shouldn't",p:1,w:0.5,hint:"must = bắt buộc; mustn't = cấm; should = nên; shouldn't = không nên. Sau must/should là V nguyên mẫu (không 'to', không -s)."},
 G_WILL:{n:"will / won't",p:1,w:0.25,hint:"will + V nguyên mẫu: kế hoạch tương lai, dự đoán (I think it will rain). Phủ định won't. Câu hỏi: Will + S + V?"},
 WF:{n:"Từ loại (tính từ, trạng từ, danh từ)",p:1,w:0.25,hint:"Trước danh từ cần TÍNH từ (beautiful scenery). Sau động từ thường cần TRẠNG từ (speak well, carefully). Sau look/smell/taste/feel/be cần TÍNH từ (smells delicious)."},
 COMM:{n:"Giao tiếp",p:2,w:0.5,hint:"Đọc câu của người kia rồi hỏi: câu trả lời có khớp loại câu không? Lời rủ → Good idea!/That sounds great!; Cảm ơn → You're welcome; Hỏi đường → chỉ đường."},
 SIGN:{n:"Biển báo",p:2,w:0.5,hint:"NO + V-ing / DO NOT = mustn't (cấm). PLEASE … = should. Chọn câu nói đúng ý biển, không thêm ý mới."},
 R_CLOZE:{n:"Đọc điền từ",p:3,w:1,hint:"Đọc cả câu chứa chỗ trống và câu trước/sau. Xác định chỗ trống cần loại từ gì (động từ, tính từ, danh từ) rồi mới chọn nghĩa."},
 R_COMP:{n:"Đọc hiểu",p:3,w:1.5,hint:"Gạch từ khoá trong câu hỏi, tìm đúng câu đó trong bài. Câu NOT TRUE: kiểm tra từng phương án, phương án trái với bài là đáp án."},
 ERR:{n:"Tìm lỗi sai (A, B, C, D)",p:4,w:0.5,hint:"Kiểm tra lần lượt 4 phần gạch chân: chủ ngữ – động từ có hợp nhau không, dấu hiệu thì, much/many, some/any, giới từ, tính từ/trạng từ."},
 W_CUE:{n:"Viết câu từ gợi ý",p:5,w:0.75,hint:"Chia động từ theo chủ ngữ và dấu hiệu thì; thêm be, a/the, to khi cần. Kiểm tra lại: đủ chủ ngữ + động từ chưa?"},
 W_ORDER:{n:"Sắp xếp từ thành câu",p:5,w:0.75,hint:"Tìm chủ ngữ trước, rồi động từ, rồi phần còn lại. Câu hỏi: từ để hỏi + trợ động từ/be + chủ ngữ."},
 W_RW:{n:"Viết lại câu giữ nguyên nghĩa",p:5,w:0.5,hint:"'It is a bad idea to…' → You shouldn't…; 'It is against the rules…' → You mustn't…; đổi chủ ngữ trong so sánh thì đổi tính từ ngược nghĩa (taller ↔ shorter)."}
};
const SK_ORDER=Object.keys(SKILLS);

const EXAM_SK=Object.keys(SKILLS);
/* Bài giấy 07/12: mục kiến thức HK1 em đã sai (mức "nghi") → khi dò luôn hỏi đủ 2 câu.
   DO: cả lớp sai câu "Does your father work…?" */

/* Bài kiểm tra giấy 07/12 (phiếu ôn ngữ pháp nâng cao, 50 chỗ: A chia động từ 24 · B ghép câu 11 · C tìm và sửa lỗi 15).
   Ghi câu sai và nhận định ẩu/hổng; [HK1] = trùng phạm vi học kỳ I. Nguồn: lop-anh6-hk1.md tầng C */
const PAPER={
 "A6-01":{note:"Phần HK1 gần như đúng hết. Ẩu chép/chính tả: 'have live', 'made me me to', 'smale'.",wrong:[
  "A6② were going → went (quá khứ đơn, ngoài HK1)","A8① has cry → had been crying (ngoài HK1)","A10② will be finishing → will have finished (ngoài HK1)","A11① has raining → has been raining (ngoài HK1)","A12① will be have working → will have been working (ngoài HK1)","[HK1·DO] A12② Will your father work → Does (cả lớp sai câu này)","B5 Lan's English not good as my English → My English is not as good as Lan's (as…as đảo nghĩa, thiếu is)","B9 am used to get up → getting (ngoài HK1)","C8 sửa 'that→so' (đúng: a few→few; chọn sai chỗ lỗi)","[HK1·PREP2] C13 chuyển 'is' ra sau thay vì sửa in → on (có thể chỉ chọn sai chỗ lỗi)"]},
 "A6-02":{note:"Phần HK1 gần như đúng hết. Ẩu: B5 thiếu 'is' (C1 thêm is đúng), 'start' thiếu -ed, A4 đang đúng tự đổi thành sai. Cần founder xem lại: C10 'used to smoke' bị gạch sai; A11① 'rains' được tick.",wrong:[
  "[HK1·ING] A1② is slepping → is sleeping (swimming, having lại đúng → nghi ẩu)","A4② đổi saw → seen (ngoài HK1; thiếu tự tin)","A7① had already start → started","A8① cried → had been crying (ngoài HK1)","[HK1·SVA] A9① viết is rồi tự đổi thành are (chủ ngữ V-ing; C15 chủ ngữ ở xa lại đúng)","A10① will having → will be having; A10② will finished → will have finished (ngoài HK1)","A12① will have working → will have been working (ngoài HK1)","[HK1·DO] A12② Have your father → Does … work","B1 'used to play marbles everyday' bị X (chưa rõ lý do)","B2 getting used to moving … last month → living (ngoài HK1)","B5 Lan's English as good as my English → is not as good as (as…as)","B9 I'm used to get up → getting (ngoài HK1)"]},
 "A6-03":{note:"Ẩu có hệ thống: tự viết câu thì bỏ 'be' trước V-ing (A6, B2), câu có gợi ý thì đúng (A1, A2). Chép thiếu chữ: 'My make me'.",wrong:[
  "[HK1·PCF] A6② going → went (dùng V-ing không có be)","A7① was already starting → had already started (ngoài HK1)","A8① cried → had been crying; A8② wasn't wanted → didn't want (lẫn be/do; ở hiện tại A3 lại đúng)","A10 'll having / 'll finished (ngoài HK1)","A11① rained → has been raining (ngoài HK1)","A12① will working (ngoài HK1)","[HK1·DO] A12② Ha… your father worked → Does … work","[HK1·PCF] B2 Minh getting used to … → Minh is getting used to living (thiếu is)","B3 My make me tidy … → My mum made me tidy (chép thiếu chữ, sai thì)","B5 Lan's English is as good as my English (đảo nghĩa)","B9 I'm used to got up → getting (ngoài HK1)","[HK1·HOW] C6 để nguyên much (không thấy lỗi How many)","C8 sửa thành so (chọn sai chỗ lỗi)","[HK1·PREP2] C13 sửa thành 'is above the wall' (biết in sai nhưng không dùng on)"]},
 "A6-04":{note:"Biết dạng will (dùng nhiều chỗ) nhưng chưa dùng để dự đoán. C3 lệch dòng. B8 đúng ngữ pháp, sai ý (kỹ năng hiểu nghĩa).",wrong:[
  "A4① Did you ever seen → Have you ever seen (ngoài HK1)","A7① was already starting → had already started (ngoài HK1)","A8① cried → had been crying (ngoài HK1)","A10① am having → will be having (thực ra chấp nhận được); A10② will finished → will have finished","A11① had rained → has been raining (ngoài HK1)","[HK1·WILL] A11② is stopping → will stop","A12① will working (ngoài HK1)","[HK1·DO] A12② will your father work → Does","B2 getting used to moving … last month (ngoài HK1)","B3 made me to tidy (ngoài HK1)","[HK1·SHOULD] B8 because your teeth are bad (đúng ngữ pháp, sai ý)","B9 I'm used to get up → getting (ngoài HK1)","[HK1·ADJ] C3 viết 'good' (lệch dòng sang câu 2 → nghi ẩu)","C8 bored (chọn sai chỗ lỗi; a few → few)"]}
};
const STUDENTS={
 "A6-01":["PREP2","DO"],
 "A6-02":["SVA","ING","DO"],
 "A6-03":["HOW","PREP2","PCF","DO"],
 "A6-04":["WILL","ADJ","DO"]
};

const PASSAGES={
 N1:"CLEAN-UP DAY\nDear students,\nOur school is going to have a Neighbourhood Clean-up Day this Sunday.\n• Students (1) ____ come to school at 7 a.m.\n• Please bring (2) ____ gloves and a rubbish bag.\n• You mustn't (3) ____ rubbish on the street.\n• There will be (4) ____ prizes for the cleanest class.",
 N2:"My neighbourhood is in the centre of Ha Noi. It is very (1) ____ because there are many shops, a supermarket and a hospital near my house. However, it is also (2) ____ and crowded because there are a lot of cars and motorbikes. In the evening, I often go to the (3) ____ with my friends to play football. I think living here is (4) ____ than living in the countryside, but the air is more polluted.",
 P1:"Tet is the most important holiday in Viet Nam. Before Tet, people clean and decorate their houses with peach blossoms or kumquat trees. They also go shopping for new clothes and special food. On New Year's Eve, many families watch fireworks. On the first day of Tet, children wear new clothes and wish their grandparents a long and healthy life. Adults give them lucky money in red envelopes. People shouldn't sweep the floor or break things on the first days of Tet because they think it brings bad luck. Tet is a time for family gatherings, and everyone feels happy.",
 P2:"Phong Nha – Ke Bang is a national park in Quang Binh. It is famous for its beautiful caves and green forests. Son Doong is the largest cave in the world. It is so big that it has its own river and forest inside. Many tourists come here every year. They explore the caves on foot or take a boat trip along the river. Visitors must follow the guide inside the caves, and they mustn't leave rubbish. If you go there, you should bring good walking shoes and a waterproof coat.",
 P3:"My favourite day of the week is Sunday.\na. First, I get up late and have a big breakfast with my family.\nb. Then, I go to the park and play badminton with my friends.\nc. In the evening, we watch a film together at home."
};

/* ============ Ngân hàng câu ============
   M: trắc nghiệm (phương án đầu tiên là đáp án đúng, sẽ được xáo khi hiện)
   T: tự điền (danh sách đáp án chấp nhận)  O: sắp xếp từ  E: tìm lỗi sai */
const ITEMS=[];let _c={};
function _id(s){_c[s]=(_c[s]||0)+1;return s+"-"+String(_c[s]).padStart(2,"0");}
function M(s,q,opts,ex,o){ITEMS.push(Object.assign({id:_id(s),s,t:"mcq",q,opts,ans:opts[0],ex},o||{}));}
function T(s,q,ans,ex,o){ITEMS.push(Object.assign({id:_id(s),s,t:"txt",q,ans,ex},o||{}));}
function O(s,q,tiles,ans,ex){ITEMS.push({id:_id(s),s,t:"ord",q,tiles,ans,ex});}
function E(s,sent,letter,fix,ex){ITEMS.push({id:_id(s),s,t:"err",q:"Chọn phần gạch chân cần sửa.",sent,ans:letter,fix,ex});}
const QP="Chọn từ có phần gạch chân phát âm khác các từ còn lại.";
const QS="Chọn từ có trọng âm khác các từ còn lại.";

// PRON
M("PRON",QP,["m[o]ther","f[a]ther","p[a]rty","m[a]rket"],"mother /ʌ/; father, party, market /ɑː/.");
M("PRON",QP,["comp[u]ter","s[u]bject","st[u]dy","s[u]nny"],"computer /juː/; còn lại /ʌ/.");
M("PRON",QP,["bed[s]","book[s]","cat[s]","cup[s]"],"beds /z/ (sau âm hữu thanh d); books, cats, cups /s/.");
M("PRON",QP,["room[s]","class[es]","watch[es]","dish[es]"],"rooms /z/; classes, watches, dishes /ɪz/.");
M("PRON",QP,["lamp[s]","play[s]","bag[s]","pen[s]"],"lamps /s/ (sau p); plays, bags, pens /z/.");
M("PRON",QP,["c[i]ty","b[ea]ch","cl[ea]n","str[ee]t"],"city /ɪ/; beach, clean, street /iː/.");
M("PRON",QP,["ch[ea]p","v[i]llage","h[i]storic","b[u]sy"],"cheap /iː/; village, historic, busy /ɪ/ (busy đọc /ˈbɪzi/).");
M("PRON",QP,["[s]ummer","[s]ugar","[sh]irt","[sh]oes"],"summer /s/; sugar, shirt, shoes /ʃ/.");
M("PRON",QP,["[s]ure","[s]chool","[s]ee","[s]mile"],"sure /ʃ/; school, see, smile /s/.");
M("PRON",QP,["stor[es]","hous[es]","brush[es]","glass[es]"],"stores /z/; houses, brushes, glasses /ɪz/.");
// STRESS
M("STRESS",QS,["between","pencil","people","village"],"beTWEEN nhấn âm 2; còn lại nhấn âm 1.");
M("STRESS",QS,["enjoy","lucky","money","summer"],"enJOY (động từ) nhấn âm 2.");
M("STRESS",QS,["behave","finish","picnic","busy"],"beHAVE nhấn âm 2; FInish, PICnic, BUsy nhấn âm 1.");
M("STRESS",QS,["decide","desert","island","forest"],"deCIDE nhấn âm 2; DEsert (sa mạc), ISland, FOrest nhấn âm 1.");
M("STRESS",QS,["hotel","modern","noisy","quiet"],"hoTEL nhấn âm 2.");
M("STRESS",QS,["machine","cupboard","kitchen","sofa"],"maCHINE nhấn âm 2.");
M("STRESS",QS,["polite","funny","caring","friendly"],"poLITE nhấn âm 2.");
M("STRESS",QS,["explore","travel","compass","valley"],"exPLORE nhấn âm 2.");
// VOC
M("VOC","We use a ____ to find the right direction when we go hiking.",["compass","calculator","sleeping bag","sun cream"],"compass = la bàn, dùng để tìm hướng.");
M("VOC","My sister is very ____. She always helps other people.",["kind","lazy","shy","boring"],"'always helps other people' → kind (tốt bụng).");
M("VOC","Put the plates in the ____ in the kitchen.",["cupboard","bathroom","lamp","poster"],"cupboard = tủ chén trong bếp.");
M("VOC","There are a lot of cars and motorbikes in my street. It's very ____.",["noisy","quiet","peaceful","empty"],"Nhiều xe → noisy (ồn ào).");
M("VOC","At Tet, children often receive ____ money from adults.",["lucky","happy","rich","new"],"lucky money = tiền lì xì.");
M("VOC","Ha Long Bay is a famous natural ____ of Viet Nam.",["wonder","building","market","school"],"natural wonder = kỳ quan thiên nhiên.");
M("VOC","We have Maths, English and Science today. Which ____ do you like best?",["subject","uniform","classmate","playground"],"subject = môn học.");
M("VOC","Let's go to the ____ to see some old paintings.",["art gallery","railway station","post office","bus stop"],"Xem tranh → art gallery.");
M("VOC","Don't forget to bring ____. The sun on the beach is very hot.",["sun cream","a compass","a sleeping bag","a tent"],"Nắng to → sun cream (kem chống nắng).");
M("VOC","My best friend has long black ____ and big brown eyes.",["hair","legs","arms","shoulders"],"long black hair = tóc dài đen.");
M("VOC","At night we sleep in a ____ when we go camping.",["tent","museum","temple","cinema"],"Cắm trại ngủ trong tent (lều).");
// G_PS
M("G_PS","My father usually ____ to work by bus.",["goes","go","is going","going"],"usually → hiện tại đơn; my father = he → goes.");
M("G_PS","She ____ like fish. She prefers chicken.",["doesn't","don't","isn't","not"],"Phủ định với she + động từ thường: doesn't + V.");
M("G_PS","Chọn câu đúng.",["He is always late for school.","He always is late for school.","Always he is late for school.","He is late always for school."],"Trạng từ tần suất đứng SAU 'be': is always.");
M("G_PS","____ your brother play football after school?",["Does","Do","Is","Are"],"Câu hỏi với động từ thường, chủ ngữ số ít → Does.");
M("G_PS","Lan and Mai ____ very friendly and helpful.",["are","is","am","does"],"Hai người → are.");
M("G_PS","My friends ____ English on Mondays and Thursdays.",["study","studies","is studying","studying"],"My friends = they → study.");
T("G_PS","Tom ____ (watch) TV every evening.",["watches"],"every evening → hiện tại đơn; watch + es.");
T("G_PS","I ____ (not / have) breakfast at home on Sundays.",["don't have","do not have"],"I → don't + V.");
M("G_PS","Reading comic books ____ my favourite hobby.",["is","are","am","be"],"Chủ ngữ là V-ing (Reading…) → số ít → is.");
M("G_PS","My brother ____ tired after school. He wants to sleep.",["is","does","has","do"],"tired là tính từ → dùng be: is tired (không dùng does).");
// G_PC
M("G_PC","Look! The children ____ in the garden.",["are playing","play","plays","is playing"],"Look! → hiện tại tiếp diễn; the children số nhiều → are playing.");
M("G_PC","Be quiet! The baby ____.",["is sleeping","sleeps","sleep","are sleeping"],"Be quiet! → đang ngủ: is sleeping.");
M("G_PC","We ____ dinner right now. Can I call you later?",["are having","have","has","having"],"right now → are having.");
M("G_PC","She usually walks to school, but today she ____ by bike.",["is going","goes","go","went"],"today (khác thói quen) → is going.");
T("G_PC","Listen! Someone ____ (knock) at the door.",["is knocking"],"Listen! → is knocking.");
T("G_PC","My mum ____ (make) banh chung at the moment.",["is making"],"make → making (bỏ e).");
T("G_PC","They ____ (swim) in the lake now.",["are swimming"],"swim → swimming (gấp đôi m).");
M("G_PC","Minh ____ to music at the moment.",["is listening","listening","listens","are listening"],"Phải có is: Minh is listening. Thiếu 'is' là lỗi hay gặp.");
T("G_PC","Look! My brother ____ (run) to the bus stop.",["is running"],"run → running (gấp đôi n).");
T("G_PC","Shh! Grandpa ____ (sleep) on the sofa.",["is sleeping"],"sleep → sleeping (không gấp đôi p vì có hai nguyên âm ee).");
// G_THERE
M("G_THERE","____ two bedrooms in my house.",["There are","There is","It has","Have"],"two bedrooms số nhiều → There are.");
M("G_THERE","____ a big lamp next to my bed.",["There is","There are","There aren't","Are there"],"a big lamp số ít → There is.");
M("G_THERE","____ any posters on the wall in your room?",["Are there","Is there","There are","Have"],"Câu hỏi + posters số nhiều → Are there.");
M("G_THERE","There ____ any milk in the fridge.",["isn't","aren't","not","don't"],"milk không đếm được → isn't.");
M("G_THERE","In our dining room, ____ six chairs and a table.",["there are","there is","it is","there isn't"],"six chairs (đứng ngay sau) số nhiều → there are.");
T("G_THERE","There ____ (be) three books on the desk.",["are"],"three books → are.");
// G_PREP
M("G_PREP","The picture is ____ the wall above the sofa.",["on","in","at","under"],"Tranh treo trên bề mặt tường → on the wall.");
M("G_PREP","The cat is sleeping ____ the bed. I can only see its tail.",["under","on","in","at"],"Chỉ thấy đuôi → nó ở dưới gầm giường: under.");
M("G_PREP","The bookshelf is ____ the desk and the window.",["between","next","in front","behind"],"between A and B.");
M("G_PREP","Please don't stand ____ the TV. I can't see!",["in front of","behind","under","between"],"Đứng chắn trước TV → in front of.");
M("G_PREP","My school is ____ the post office. They face each other across the street.",["opposite","between","under","in"],"Đối diện → opposite.");
M("G_PREP","My clothes are ____ the wardrobe.",["in","on","at","between"],"Bên trong tủ → in.");
M("G_PREP","Go straight and turn left. The restaurant is ____ your right.",["on","in","at","to"],"on your right / on your left.");
T("G_PREP","The lamp is ____ the table, next to the phone.",["on"],"Trên mặt bàn → on.");
// G_COMP
M("G_COMP","A city is ____ than a village.",["noisier","noisy","more noisy","noisiest"],"noisy → noisier (y → ier).");
M("G_COMP","Living in the countryside is ____ than living in the city.",["more peaceful","peacefuler","peaceful","most peaceful"],"peaceful là tính từ dài → more peaceful.");
M("G_COMP","My house is ____ than Lan's house.",["bigger","biger","more big","big"],"big → bigger (gấp đôi g).");
M("G_COMP","Which is ____, Fansipan or Ba Den Mountain?",["higher","high","highest","more high"],"So sánh 2 thứ → higher.");
M("G_COMP","The weather today is ____ than yesterday. It's raining heavily.",["worse","badder","more bad","bad"],"bad → worse (bất quy tắc).");
T("G_COMP","This street is ____ (busy) than that street.",["busier"],"busy → busier.");
T("G_COMP","The museum is ____ (far) from my house than the park.",["farther","further"],"far → farther / further.");
M("G_COMP","English is ____ than Maths for me.",["easier","more easy","easyer","easiest"],"easy → easier.");
// G_QTY
M("G_QTY","How ____ students are there in your class?",["many","much","long","often"],"students đếm được, số nhiều → How many.");
M("G_QTY","How ____ water do we need for the trip?",["much","many","old","far"],"water không đếm được → How much.");
M("G_QTY","There aren't ____ apples in the fridge, so we need to buy some.",["any","some","a","much"],"Câu phủ định → any.");
M("G_QTY","Would you like ____ orange juice?",["some","any","a","many"],"Lời mời → some.");
M("G_QTY","I'd like ____ apple and ____ banana, please.",["an / a","a / an","a / a","an / an"],"an + nguyên âm (apple); a + phụ âm (banana).");
M("G_QTY","There isn't ____ sand on this beach. It's all rocks.",["any","some","many","a"],"Phủ định + không đếm được → any.");
M("G_QTY","Which noun is UNCOUNTABLE?",["water","island","cave","mountain"],"water không đếm được.");
T("G_QTY","How ____ eggs do we need to make a cake?",["many"],"eggs số nhiều → many.");
M("G_QTY","How ____ rice do you eat every day?",["much","many","a","any"],"rice không đếm được → much.");
// G_MOD
M("G_MOD","You ____ wear a helmet when you ride a motorbike. It's the law.",["must","mustn't","shouldn't","don't"],"Luật → bắt buộc: must.");
M("G_MOD","You ____ look at other students' work in the test. It's against the rules.",["mustn't","must","should","can"],"Trái luật → cấm: mustn't.");
M("G_MOD","You look tired. You ____ go to bed early.",["should","shouldn't","mustn't","don't"],"Lời khuyên nên làm → should.");
M("G_MOD","Children ____ break things at Tet.",["shouldn't","should","must","will"],"Không nên → shouldn't.");
M("G_MOD","You ____ eat too many sweets because they are bad for your teeth.",["shouldn't","should","must","will"],"'because they are bad' → không nên: shouldn't.");
M("G_MOD","Tet is coming. We ____ clean and decorate our house.",["should","shouldn't","mustn't","are"],"Việc nên làm trước Tết → should.");
M("G_MOD","We must ____ our homework before we watch TV.",["do","does","doing","to do"],"must + V nguyên mẫu.");
T("G_MOD","You should ____ (go) to the dentist twice a year.",["go"],"should + V nguyên mẫu.");
M("G_MOD","Chọn câu có nghĩa đúng: 'Sweets are bad for your teeth.'",["You shouldn't eat a lot of sweets because they are bad for your teeth.","You shouldn't eat a lot of sweets because your teeth are bad.","You should eat a lot of sweets because they are bad for your teeth.","You mustn't eat sweets because your teeth are good."],"Vế 'because' phải giải thích đúng lý do: kẹo có hại cho răng (they are bad for your teeth).");
// G_WILL
M("G_WILL","I think it ____ rain tomorrow. Take an umbrella.",["will","is","does","are"],"Dự đoán (I think) → will + V.");
M("G_WILL","We ____ visit our grandparents at Tet next month.",["will","are","do","did"],"next month → will visit.");
M("G_WILL","She ____ go to school tomorrow. It's Sunday.",["won't","doesn't","isn't","not"],"tomorrow → won't go.");
M("G_WILL","____ you come to my birthday party next Sunday?",["Will","Do","Are","Does"],"Câu hỏi tương lai → Will you come…?");
M("G_WILL","Look at those dark clouds! I think it ____ soon.",["will rain","rains","is rain","raining"],"I think + dự đoán → will rain. Không dùng 'is raining/is stopping' cho dự đoán.");
T("G_WILL","This year, my family ____ (not / go) out on New Year's Eve. We'll stay at home.",["won't go","will not go"],"Tương lai phủ định → won't go.");
T("G_WILL","It's raining now, but I think it ____ (stop) soon.",["will stop"],"I think … soon → will stop.");
// WF
M("WF","Ha Long Bay is famous for its ____ scenery.",["beautiful","beauty","beautifully","beautify"],"Trước danh từ scenery cần tính từ → beautiful.");
M("WF","This soup smells ____.",["delicious","deliciously","delicacy","deliciousness"],"Sau smell/taste/look cần TÍNH từ → delicious.");
M("WF","She speaks English very ____.",["well","good","goodly","best"],"Bổ nghĩa cho động từ speak → trạng từ well.");
M("WF","The doctor looked at the boy's arm ____.",["carefully","careful","care","careless"],"Bổ nghĩa cho động từ looked at → carefully.");
M("WF","My neighbourhood is very ____. Everything is near my house.",["convenient","convenience","conveniently","inconvenience"],"Sau very, làm vị ngữ → tính từ convenient.");
M("WF","Tet is the most important ____ in Viet Nam.",["festival","festive","festively","festivals"],"Sau the most important cần danh từ số ít → festival.");
T("WF","We had a ____ (wonder) time at the beach.",["wonderful"],"Trước danh từ time cần tính từ → wonderful.");
M("WF","The streets are very ____ at Tet. Everyone is happy.",["colourful","colour","colourfully","colours"],"Sau are very → tính từ colourful.");
// COMM
M("COMM","A: Shall we go to the museum this weekend?\nB: ____",["Good idea!","Yes, I am.","No, I don't.","You're welcome."],"Lời rủ → Good idea!");
M("COMM","A: Excuse me. How can I get to the post office?\nB: ____",["Go straight and turn left. It's on your right.","It's very big.","By the post office.","Yes, you can."],"Hỏi đường → chỉ đường.");
M("COMM","A: Thank you very much for your help.\nB: ____",["You're welcome.","Yes, please.","Good idea.","I'm fine."],"Đáp lời cảm ơn → You're welcome.");
M("COMM","A: What does your best friend look like?\nB: ____",["She has long hair and big eyes.","She likes music.","She's very kind.","She's fine, thanks."],"look like = hỏi ngoại hình.");
M("COMM","A: Why don't we go to the cinema tonight?\nB: ____",["That sounds great!","Because it's far.","I don't go.","Yes, we don't."],"Why don't we…? là lời rủ → That sounds great!");
M("COMM","Chọn lời rủ đúng ngữ pháp.",["How about going to the zoo?","How about go to the zoo?","Let's going to the zoo.","Shall we going to the zoo?"],"How about + V-ing; Let's / Shall we + V nguyên mẫu.");
M("COMM","A: Happy New Year!\nB: ____",["Happy New Year! Same to you!","Thank you, I'm fine.","Yes, it is.","Good idea!"],"Đáp lại lời chúc → chúc lại.");
M("COMM","A: Would you like some cake?\nB: ____",["Yes, please.","Yes, I would like.","Yes, I do.","No, I wouldn't like."],"Would you like…? → Yes, please. / No, thanks.");
M("COMM","A: Is there a bank near here?\nB: ____",["Yes, there is. It's next to the school.","Yes, it is.","No, I'm not.","Yes, I can."],"Is there…? → Yes, there is. / No, there isn't.");
// SIGN
M("SIGN","What does this sign mean?",["You must not park here.","You can park here.","You must park here.","Parking is free here."],"NO PARKING = cấm đỗ xe.",{sign:"🅿️ NO PARKING"});
M("SIGN","What does this sign mean?",["You shouldn't make noise here.","You can play music here.","You must talk loudly.","The library is closed."],"KEEP QUIET = giữ im lặng.",{sign:"🤫 LIBRARY · PLEASE KEEP QUIET"});
M("SIGN","What does this sign mean?",["You mustn't give food to the animals.","You must feed the animals.","The animals are hungry.","You can buy animal food here."],"DO NOT FEED = cấm cho ăn.",{sign:"🐒 DO NOT FEED THE ANIMALS"});
M("SIGN","What does this sign mean?",["It is dangerous to swim here.","You can swim here.","The water is not deep.","There are swimming lessons here."],"NO SWIMMING – DEEP WATER = nước sâu, cấm bơi.",{sign:"🚫🏊 NO SWIMMING · DEEP WATER"});
M("SIGN","What does this sign mean?",["Be careful. You may fall.","Please clean the floor.","You mustn't walk in this building.","The floor is new."],"WET FLOOR = sàn ướt, cẩn thận trơn ngã.",{sign:"⚠️ CAUTION · WET FLOOR"});
M("SIGN","What does this sign mean?",["You mustn't use your phone in the exam room.","You should use your phone in the exam room.","Phones are sold here.","You can call your friends here."],"NO MOBILE PHONES = cấm dùng điện thoại.",{sign:"📵 NO MOBILE PHONES IN THE EXAM ROOM"});
M("SIGN","What does this sign mean?",["You mustn't ride your bike here.","You can ride your bike here.","You must ride your bike here.","Bikes are sold here."],"Biển hình xe đạp bị gạch = cấm đi xe đạp.",{sign:"🚳 NO CYCLING"});
// R_CLOZE
M("R_CLOZE","Chỗ trống (1)",["should","shouldn't","mustn't","are"],"Nên đến lúc 7 giờ → should.",{pas:"N1"});
M("R_CLOZE","Chỗ trống (2)",["some","any","much","a"],"Câu khẳng định, lời yêu cầu + gloves (số nhiều) → some.",{pas:"N1"});
M("R_CLOZE","Chỗ trống (3)",["drop","drops","dropping","to drop"],"mustn't + V nguyên mẫu → drop.",{pas:"N1"});
M("R_CLOZE","Chỗ trống (4)",["many","much","any","a"],"prizes số nhiều, câu khẳng định → many.",{pas:"N1"});
M("R_CLOZE","Chỗ trống (1)",["convenient","boring","quiet","historic"],"Có nhiều cửa hàng, siêu thị, bệnh viện gần nhà → convenient (thuận tiện).",{pas:"N2"});
M("R_CLOZE","Chỗ trống (2)",["noisy","peaceful","empty","friendly"],"'and crowded… a lot of cars' → noisy.",{pas:"N2"});
M("R_CLOZE","Chỗ trống (3)",["park","post office","railway station","cathedral"],"Chơi đá bóng → park.",{pas:"N2"});
M("R_CLOZE","Chỗ trống (4)",["more exciting","excitinger","most exciting","exciting"],"Có 'than' → so sánh hơn; exciting là tính từ dài → more exciting.",{pas:"N2"});
// R_COMP
M("R_COMP","What is the passage mainly about?",["The Tet holiday in Viet Nam","Shopping in Viet Nam","Fireworks in big cities","How to make banh chung"],"Cả bài nói về Tết.",{pas:"P1"});
M("R_COMP","What do people decorate their houses with?",["Peach blossoms or kumquat trees","Fireworks","Red envelopes","New clothes"],"Câu 2: decorate their houses with peach blossoms or kumquat trees.",{pas:"P1"});
M("R_COMP","Which sentence is NOT TRUE according to the passage?",["Children give lucky money to adults.","People clean their houses before Tet.","Many families watch fireworks on New Year's Eve.","People shouldn't break things at Tet."],"Bài viết: ADULTS give lucky money to children, không phải ngược lại.",{pas:"P1"});
M("R_COMP","The word \"gatherings\" is CLOSEST in meaning to ____.",["meetings","presents","games","holidays"],"family gatherings = gia đình tụ họp → meetings.",{pas:"P1"});
M("R_COMP","Why shouldn't people sweep the floor on the first days of Tet?",["They think it brings bad luck.","The floor is already clean.","They are very tired.","It is against the law."],"'because they think it brings bad luck'.",{pas:"P1"});
M("R_COMP","Where is Phong Nha – Ke Bang?",["In Quang Binh","In Quang Ninh","In Ha Noi","In Ninh Binh"],"Câu 1: a national park in Quang Binh.",{pas:"P2"});
M("R_COMP","What is special about Son Doong?",["It is the largest cave in the world.","It is a small island.","It has a big city inside.","It is a desert."],"Son Doong is the largest cave in the world.",{pas:"P2"});
M("R_COMP","Which sentence is NOT TRUE according to the passage?",["Visitors can leave rubbish in the caves.","Tourists can explore the caves on foot.","There is a river inside Son Doong.","Visitors must follow the guide."],"Bài viết: they mustn't leave rubbish.",{pas:"P2"});
M("R_COMP","The word \"largest\" is OPPOSITE in meaning to ____.",["smallest","biggest","longest","highest"],"largest ↔ smallest.",{pas:"P2"});
M("R_COMP","What should visitors bring?",["Good walking shoes and a waterproof coat","Only a sleeping bag","Sun cream and a swimsuit","Nothing"],"Câu cuối: bring good walking shoes and a waterproof coat.",{pas:"P2"});
M("R_COMP","Put the sentences (a–c) in the correct order.",["a – b – c","b – a – c","c – b – a","a – c – b"],"First → Then → In the evening.",{pas:"P3"});
M("R_COMP","Choose the sentence that can END the text most appropriately.",["I always feel relaxed and happy on Sundays.","My school has a big library.","Summer is very hot in Ha Noi.","I don't like Maths very much."],"Câu kết phải nói về chủ đề của đoạn: ngày Chủ nhật.",{pas:"P3"});
// ERR
E("ERR","My brother {A|always is} late {B|for} school, so his teacher {C|is} often {D|angry}.","A","is always","Trạng từ tần suất đứng sau be: is always.");
E("ERR","There {A|aren't} {B|some} {C|apples} in the fridge {D|now}.","B","any","Câu phủ định → any.");
E("ERR","How {A|much} {B|students} {C|are} there {D|in} your class?","A","many","students đếm được → How many.");
E("ERR","Look! The children {A|plays} {B|football} {C|in} the {D|park}.","A","are playing","Look! → hiện tại tiếp diễn: are playing.");
E("ERR","My house is {A|more big} {B|than} {C|my} friend's {D|house}.","A","bigger","big là tính từ ngắn → bigger.");
E("ERR","You {A|shouldn't} {B|to eat} too {C|many} sweets {D|because} they are bad for your teeth.","B","eat","shouldn't + V nguyên mẫu, không có 'to'.");
E("ERR","The picture {A|is} {B|in} the wall {C|above} the sofa {D|in} the living room.","B","on","Tranh treo trên tường → on the wall.");
E("ERR","She {A|don't} {B|like} fish, but she {C|likes} {D|chicken}.","A","doesn't","She → doesn't.");
E("ERR","I think it {A|rains} {B|tomorrow}, so {C|take} {D|an} umbrella.","A","will rain","Dự đoán tương lai → will rain.");
E("ERR","This soup {A|smells} {B|deliciously}, and the bread {C|is} {D|very} good.","B","delicious","Sau smell cần tính từ → delicious.");
E("ERR","There {A|is} {B|a} sofa {C|and} two armchairs {D|on} the living room.","D","in","Đồ vật ở trong phòng → in the living room.");
// W_CUE
T("W_CUE","My house / big / than / my friend's house.",["My house is bigger than my friend's house."],"So sánh hơn: big → bigger; thêm 'is'.");
T("W_CUE","Listen! / My sister / sing / in her room / now.",["Listen! My sister is singing in her room now.","Listen! My sister is singing in her room right now."],"Listen!/now → is singing.");
T("W_CUE","It / be / important / keep / our neighbourhood / clean.",["It is important to keep our neighbourhood clean."],"It is important + to V.");
T("W_CUE","There / be / three bedrooms / and / a kitchen / in my house.",["There are three bedrooms and a kitchen in my house."],"three bedrooms → There are.");
T("W_CUE","My best friend / usually / walk / to school / with me.",["My best friend usually walks to school with me."],"usually đứng trước động từ thường; friend → walks.");
T("W_CUE","Living / in / city / be / more / exciting / than / living / in / countryside.",["Living in the city is more exciting than living in the countryside.","Living in a city is more exciting than living in the countryside."],"Chủ ngữ V-ing → is; thêm the trước city/countryside.");
T("W_CUE","We / will / visit / our grandparents / on / first day / Tet.",["We will visit our grandparents on the first day of Tet."],"on the first day of Tet.");
T("W_CUE","How many / student / there / be / in / your class?",["How many students are there in your class?"],"How many + danh từ số nhiều + are there.");
// W_ORDER
O("W_ORDER","Sắp xếp thành câu đúng.",["should","We","clean","our houses","before","Tet"],["We should clean our houses before Tet"],"S + should + V.");
O("W_ORDER","Sắp xếp thành câu đúng.",["How much","milk","is","there","in the fridge","?"],["How much milk is there in the fridge ?"],"How much + danh từ không đếm được + is there.");
O("W_ORDER","Sắp xếp thành câu đúng.",["mustn't","You","use","your phone","in","the library"],["You mustn't use your phone in the library"],"S + mustn't + V.");
O("W_ORDER","Sắp xếp thành câu đúng.",["is","My","sister","taller","than","me"],["My sister is taller than me"],"S + is + adj-er + than.");
O("W_ORDER","Sắp xếp thành câu đúng.",["often","Lan","goes","to the park","on Sundays"],["Lan often goes to the park on Sundays","On Sundays Lan often goes to the park"],"Trạng từ tần suất trước động từ thường.");
O("W_ORDER","Sắp xếp thành câu đúng.",["There","aren't","any","shops","near","my house"],["There aren't any shops near my house"],"There aren't any + danh từ số nhiều.");
O("W_ORDER","Sắp xếp thành câu đúng.",["is","Mai","doing","her homework","now"],["Mai is doing her homework now","Now Mai is doing her homework"],"S + is + V-ing.");
O("W_ORDER","Sắp xếp thành câu đúng.",["will","I","my grandparents","visit","at Tet"],["I will visit my grandparents at Tet","At Tet I will visit my grandparents"],"S + will + V.");
// W_RW
T("W_RW","It is a bad idea to eat a lot of fast food.\n→ You shouldn't …",["You shouldn't eat a lot of fast food."],"bad idea → shouldn't + V.",{pre:"You shouldn't"});
T("W_RW","It is against the rules to run in the corridor.\n→ You mustn't …",["You mustn't run in the corridor."],"against the rules → mustn't.",{pre:"You mustn't"});
T("W_RW","Hoa is taller than Lan.\n→ Lan is …",["Lan is shorter than Hoa."],"Đổi chủ ngữ → đổi tính từ ngược nghĩa: taller ↔ shorter.",{pre:"Lan is"});
T("W_RW","My house has a big garden.\n→ There …",["There is a big garden in my house.","There is a big garden at my house."],"has → There is … in my house.",{pre:"There"});
T("W_RW","It is a good idea to wear warm clothes in winter.\n→ You should …",["You should wear warm clothes in winter."],"good idea → should + V.",{pre:"You should"});
T("W_RW","The city is noisier than the village.\n→ The village is …",["The village is quieter than the city.","The village is more peaceful than the city."],"noisier ↔ quieter / more peaceful.",{pre:"The village is"});
T("W_RW","It is wrong of us to write on the classroom walls.\n→ We …",["We mustn't write on the classroom walls.","We shouldn't write on the classroom walls."],"wrong → mustn't / shouldn't.",{pre:"We"});

/* ============ BƯỚC 1 · Thành phần kiến thức HK1 (bám bảng tổng hợp + đề mẫu của trường; A10) ============
   Độ khó ngang đề cương: có câu hỏi/phủ định, chủ ngữ bẫy, danh từ bất quy tắc, cụm giới từ, hỏi – chỉ đường.
   dc = nguyên nhân mặc định khi câu sắp xếp sai */
const KPS={
 V3:{u:"U1·U3",n:"Hiện tại đơn: động từ theo chủ ngữ (-s/-es, has)",hint:"he/she/it/1 người → V-s/es (watches, goes, studies, has). I/you/we/they, 2 người trở lên (My brother and I) → động từ nguyên mẫu."},
 DO:{u:"U1·U3",n:"Hiện tại đơn: phủ định và câu hỏi (do/does)",hint:"I/you/we/they: don't, Do…? · he/she/it: doesn't, Does…? Câu hỏi có từ để hỏi: What/Where/How often + do/does + S + V nguyên mẫu?"},
 BE:{u:"U1·U3",n:"Dùng be hay do",hint:"Trước tính từ, danh từ, nơi chốn dùng am/is/are (is shy, aren't at home). Do/does chỉ đi với động từ thường (doesn't like)."},
 ADV:{u:"U1",n:"Trạng từ tần suất: vị trí trong câu",hint:"always/usually/often/sometimes/never: SAU be (is usually), TRƯỚC động từ thường (always helps), sau don't/doesn't (doesn't usually walk), sau chủ ngữ trong câu hỏi (Do you often go…?)."},
 FREQ:{u:"U1",n:"Hỏi và nói về tần suất (How often, once, twice…)",hint:"How often…? → once a week (1 lần), twice a month (2 lần), three times a year, every day."},
 SVA:{u:"U1·U3",n:"Chia động từ theo đúng chủ ngữ",hint:"Tìm chủ ngữ thật. Chủ ngữ là V-ing (Reading books…) → số ít. The girl with long hair → is. people, children → số nhiều."},
 PCF:{u:"U3",n:"Hiện tại tiếp diễn: khẳng định, phủ định, câu hỏi",hint:"am/is/are + V-ing; phủ định isn't/aren't + V-ing; câu hỏi: (What) + am/is/are + S + V-ing?"},
 ING:{u:"U3",n:"Chính tả V-ing",hint:"Tận cùng e → bỏ e (make → making). 1 nguyên âm + 1 phụ âm → gấp đôi phụ âm (swim → swimming, shop → shopping). 2 nguyên âm (sleep, read) → không gấp đôi."},
 PSPC:{u:"U1·U3",n:"Hiện tại đơn hay tiếp diễn",hint:"Thói quen, sự thật, lịch lặp lại (usually, every Friday) → hiện tại đơn. Đang diễn ra (now, at the moment, Look!, Listen!, Hurry up!, today khác thường ngày) → tiếp diễn."},
 THERE:{u:"U2",n:"There is / There are (cả câu hỏi, câu trả lời ngắn)",hint:"There is + số ít / không đếm được (furniture, bread). There are + số nhiều (people, children). Câu hỏi: Is/Are there…? → Yes, there is. / No, there aren't. How many … are there?"},
 PREP1:{u:"U2",n:"Giới từ vị trí: between, next to, opposite, behind, in front of, under",hint:"between A and B (ở giữa), next to (ngay cạnh), opposite (đối diện, bên kia đường), behind (phía sau), in front of (phía trước), under (bên dưới)."},
 PREP2:{u:"U2·U4",n:"in / on / at theo cụm chỉ nơi chốn",hint:"on the wall / on the floor / on the shelf / on the third floor · in the corner / in the picture / in the middle of / in the tree · at the bus stop / at the end of the street / at home."},
 COMP1:{u:"U4",n:"So sánh hơn: tính từ ngắn và chính tả",hint:"adj-er + than: big → bigger, thin → thinner, happy → happier, nice → nicer, quiet → quieter. Không dùng more với tính từ ngắn."},
 COMP2:{u:"U4",n:"So sánh hơn: tính từ dài và bất quy tắc",hint:"more + tính từ dài (more convenient, more expensive). good → better, bad → worse, far → farther/further, many/much → more."},
 DIR1:{u:"U4",n:"Hỏi đường",hint:"Could you tell me the way to…? · How can I get to…? · Where is the…? · Is there a … near here?"},
 DIR2:{u:"U4",n:"Chỉ đường",hint:"Go straight (ahead). Turn left/right (at the traffic lights). Take the first/second turning on the left. It's on your left/right. It's at the end of the street."},
 PLUR1:{u:"U2·U5",n:"Danh từ số nhiều có quy tắc (-s, -es, -ies, -ves)",hint:"s, x, sh, ch, o → -es (boxes, beaches, potatoes). Phụ âm + y → -ies (cities); nguyên âm + y → -s (toys). f/fe → -ves (shelves, knives)."},
 PLUR2:{u:"U2·U3·U5",n:"Danh từ số nhiều bất quy tắc",hint:"child → children, person → people, tooth → teeth, foot → feet, man → men, woman → women, mouse → mice, fish → fish."},
 AAS:{u:"U5",n:"a / an / some với danh từ đếm được và không đếm được",hint:"a + phụ âm, an + nguyên âm (an apple, an egg) cho 1 vật đếm được. some + danh từ không đếm được (some water) hoặc số nhiều."},
 HOW:{u:"U5",n:"How many / How much",hint:"How many + danh từ đếm được số nhiều (people, bottles). How much + không đếm được (money, furniture, homework, milk)."},
 SOME:{u:"U5",n:"some / any",hint:"some: khẳng định, lời mời và lời đề nghị (Would you like some…? Can I have some…?). any: phủ định và câu hỏi thường."},
 MUST:{u:"U5",n:"must / mustn't (nghĩa)",hint:"must = bắt buộc (luật, nội quy). mustn't = bị cấm."},
 SHOULD:{u:"U6",n:"should / shouldn't (nghĩa)",hint:"should = nên (lời khuyên tốt). shouldn't = không nên."},
 MODV:{u:"U5·U6",n:"Sau must / should / will: động từ nguyên mẫu",hint:"must, mustn't, should, shouldn't, will, won't + V nguyên mẫu: không to, không -s, không -ing. Câu hỏi: Should I + V…? What should I + V?"},
 WILL:{u:"U6",n:"will / won't (khẳng định, phủ định, câu hỏi, trả lời ngắn)",hint:"will + V; won't + V; Will + S + V? → Yes, S will. / No, S won't. Dự đoán (I think, I'm sure, maybe) → will."},
 ADJ:{u:"đọc hiểu",n:"Tính từ hay trạng từ",hint:"Trước danh từ, sau be/look/smell/taste → tính từ. Sau động từ thường → trạng từ (drive carefully). good → well."},
 PRS:{u:"U2",n:"Phát âm đuôi -s/-es",hint:"/s/ sau âm vô thanh p, t, k, f, θ (books, laughs, months). /ɪz/ sau s, x, sh, ch, ce, ge (houses, boxes, changes). Còn lại /z/ (beds, gardens)."},
 PODD:{u:"Ngữ âm",n:"Phát âm: chọn từ có phần gạch chân khác",hint:"Âm trong đề cương: /ɑː/ (garden, class) – /ʌ/ (compass, Monday); /ɪ/ (busy, village) – /iː/ (cheap, peaceful); /s/ (summer, sell) – /ʃ/ (sugar, sure, special); /b/ – /p/; /t/ – /d/."},
 STR:{u:"Ngữ âm",n:"Trọng âm từ 2 âm tiết",hint:"Phần lớn danh từ, tính từ 2 âm tiết nhấn âm 1 (PENcil, BUsy, MOdern). Phần lớn động từ và giới từ 2 âm tiết nhấn âm 2 (enJOY, deCIDE, beTWEEN, beHIND). Ngoại lệ hay gặp: hoTEL, maCHINE, poLITE."},
 SUP:{u:"U4",n:"So sánh nhất",hint:"the + adj-est (the tallest, the biggest, the busiest); the most + tính từ dài (the most beautiful); good → the best, bad → the worst. one of the + so sánh nhất + danh từ số nhiều."},
 LESS:{u:"U4",n:"So sánh kém: less / the least",hint:"less + tính từ + than = kém hơn (less expensive than); the least + tính từ = kém nhất. Không thêm -er sau less. Đổi chủ ngữ thì less ↔ more."},
 INT:{u:"U4",n:"Bổ nghĩa cho so sánh hơn: much, far, a lot, slightly, considerably",hint:"much / far / a lot / considerably = hơn nhiều; a little / slightly = hơn một chút. Đứng TRƯỚC dạng so sánh hơn: much bigger, slightly more expensive. Không dùng very với so sánh hơn; không viết much more bigger."},
 WF4:{u:"U4",n:"Từ loại của từ Unit 4",hint:"convenient (adj) / convenience (n) / inconvenient (trái nghĩa); famous / fame; noisy / noise; pollute (v) / pollution (n) / polluted (adj); history / historic; like / dislike."},
 ASAS:{clc:1,u:"CLC U4",n:"So sánh bằng: as … as / not as … as",hint:"as + tính từ NGUYÊN DẠNG + as (as old as). not as … as = không bằng. Không dùng than trong as…as."},
 DBL:{clc:1,u:"CLC U4",n:"So sánh kép: càng ngày càng / càng … càng",hint:"Tính từ ngắn: colder and colder. Tính từ dài: more and more popular. The + so sánh hơn …, the + so sánh hơn … (The more you practise, the better you speak)."},
 RWC:{clc:1,u:"CLC U4",n:"Biến đổi câu so sánh",hint:"No other … is -er than X ↔ X is the -est. A is not as … as B ↔ B is -er than A. the best … I have ever seen ↔ I have never seen a better …"},
 PHV:{clc:1,u:"CLC U4",n:"Phrasal verbs Unit 4",hint:"cut down on (giảm), dress up (ăn mặc trang trọng), warm up (khởi động), take off (cởi ra), turn around (quay lại), show off (khoe), wear out (mòn, hỏng), get in (về đến nhà), break in (đột nhập)."},
 CONJ:{clc:1,u:"CLC U4",n:"Từ nối: although, because, so, however",hint:"although + mệnh đề (mặc dù); because + lý do; so + kết quả; However, đứng đầu câu sau, có dấu phẩy (tuy nhiên)."}
};
const KP_ORDER=Object.keys(KPS).filter(k=>!KPS[k].clc), KP_CLC=Object.keys(KPS).filter(k=>KPS[k].clc);
function activeKPs(){return KP_ORDER.concat(S&&S.clc?KP_CLC:[]);}
Object.keys(KPS).forEach(k=>{SKILLS[k]={n:KPS[k].n,p:6,w:1,hint:KPS[k].hint,kp:true};});
const MM="Điền must hoặc mustn't: ", SS="Điền should hoặc shouldn't: ", VI="Viết dạng V-ing của: ";
function P(kp,q,ans,ex,pats){ITEMS.push({id:_id(kp),s:kp,t:"txt",q,ans,ex,pats:pats||[],kind:"kp"});}
function PO(kp,tiles,ans,ex){ITEMS.push({id:_id(kp),s:kp,t:"ord",q:"Sắp xếp thành câu đúng.",tiles,ans,ex,kind:"kp"});}
function PRW(kp,q,pre,ans,ex,pats){ITEMS.push({id:_id(kp),s:kp,t:"txt",q,pre,ans,ex,pats:pats||[],kind:"kp"});}
function PB(kp,q,opts,ans,ex){ITEMS.push({id:_id(kp),s:kp,t:"mcq",q,opts,ans,ex,kind:"kp",noshuf:true});}
const QUEN="Quên -s/-es (he/she/it)", THUA="Thêm -s với chủ ngữ số nhiều", DOBE="Dùng do thay cho be", BEDO="Dùng be thay cho do", GAN="Chia theo danh từ đứng gần", THIEUBE="Thiếu am/is/are trước V-ing", VT="Sai vị trí trạng từ tần suất";

P("V3","My best friend ____ (have) long black hair and big eyes.",["has"],"she → has.",[["have",QUEN],["haves","Không biết have → has"]]);
P("V3","My brother and I ____ (go) to school together every day.",["go"],"My brother and I = we → go.",[["goes",THUA]]);
P("V3","Lan ____ (study) very hard for her tests.",["studies"],"Phụ âm + y → -ies.",[["study",QUEN],["studys","Sai chính tả: y → ies"]]);
P("V3","Every evening, my dad ____ (watch) the news on TV.",["watches"],"Sau ch thêm -es.",[["watch",QUEN],["watchs","Sai chính tả: sau ch thêm -es"]]);
P("V3","The students in my class ____ (like) English very much.",["like"],"The students = they → like.",[["likes",THUA]]);
P("V3","My mum ____ (do) the shopping on Sundays.",["does"],"do → does.",[["do",QUEN],["dos","Sai chính tả: do → does"]]);
P("V3","Nam ____ (play) the guitar very well.",["plays"],"Nguyên âm + y → giữ y, thêm s.",[["play",QUEN],["plaies","Sai chính tả: play → plays"]]);

P("DO","What ____ your best friend look like?",["does"],"your best friend = he/she → does.",[["do","Dùng do với chủ ngữ số ít"],["is",BEDO]]);
P("DO","____ your father work at weekends?",["Does"],"your father = he → Does.",[["do","Dùng Do với chủ ngữ số ít"],["is",BEDO],["will","Dùng sai thì (không nhìn dấu hiệu at weekends)"],["has","Dùng sai trợ động từ"]]);
P("DO","Where ____ your grandparents live?",["do"],"your grandparents = they → do.",[["does","Dùng does với chủ ngữ số nhiều"],["are",BEDO]]);
P("DO","My mum ____ (not / drink) coffee.",["doesn't drink","does not drink"],"doesn't + V nguyên mẫu.",[["don't drink","Dùng don't với he/she/it"],["doesn't drinks","Thêm -s sau doesn't"],["isn't drink",BEDO],["not drink","Thiếu trợ động từ"]]);
P("DO","____ Nam and Minh play football after school?",["Do"],"Nam and Minh = they → Do.",[["does","Dùng Does với chủ ngữ số nhiều"],["are",BEDO]]);
P("DO","____ your sister have long hair?",["Does"],"your sister → Does … have.",[["do","Dùng Do với chủ ngữ số ít"],["has","Dùng has làm trợ động từ"],["is",BEDO]]);
P("DO","My friends ____ (not / walk) to school. They go by bus.",["don't walk","do not walk"],"they → don't + V.",[["doesn't walk","Dùng doesn't với số nhiều"],["aren't walk",BEDO],["not walk","Thiếu trợ động từ"]]);

P("BE","____ your brother good at Maths?",["Is"],"good (tính từ) → Is.",[["does",DOBE],["do",DOBE]]);
P("BE","My parents ____ (not / like) noisy places.",["don't like","do not like"],"like là động từ thường → don't.",[["aren't like",BEDO],["isn't like",BEDO],["doesn't like","Dùng doesn't với số nhiều"]]);
P("BE","I ____ (not / be) interested in sport.",["am not","'m not"],"interested (tính từ) → am not.",[["don't",DOBE],["isn't","Sai ngôi"]]);
P("BE","____ you often tired after school?",["Are"],"tired (tính từ) → Are.",[["do",DOBE],["is","Sai ngôi"]]);
P("BE","Lan ____ (not / be) shy. She is very outgoing.",["isn't","is not"],"shy (tính từ) → isn't.",[["doesn't",DOBE],["don't",DOBE]]);
P("BE","Mai ____ (not / have) a bike. She walks to school.",["doesn't have","does not have"],"have là động từ thường → doesn't have.",[["isn't have",BEDO],["hasn't","Phủ định sai"],["doesn't has","Giữ has sau doesn't"]]);

P("ADV","Lan ____ (always / help) her mum with the housework.",["always helps"],"Trước động từ thường; Lan → helps.",[["helps always",VT],["always help",QUEN],["is always helping","Dùng sai thì"]]);
P("ADV","My dad ____ (usually / be) at work at 8 a.m.",["is usually"],"Sau be: is usually.",[["usually is",VT],["usually be","Không chia be"]]);
P("ADV","____ (you / often / go) to the cinema at weekends?",["Do you often go"],"Do + S + often + V?",[["Do you go often",VT],["Often do you go",VT],["Are you often go",BEDO]]);
P("ADV","He ____ (not / usually / walk) to school.",["doesn't usually walk","does not usually walk"],"doesn't + usually + V.",[["usually doesn't walk",VT],["doesn't walk usually",VT],["isn't usually walk",BEDO]]);
P("ADV","We ____ (never / be) late for class.",["are never"],"Sau be: are never.",[["never are",VT],["never be","Không chia be"]]);
P("ADV","My little brother ____ (often / be) noisy in the morning.",["is often"],"Sau be: is often.",[["often is",VT],["often be","Không chia be"]]);

P("FREQ","A: How ____ do you play badminton? – B: Twice a week.",["often"],"How often = bao lâu một lần.",[["many","Nhầm How many với How often"],["much","Nhầm How much với How often"],["long","Nhầm How long với How often"]]);
P("FREQ","I visit my grandparents one time a month. → I visit my grandparents ____ a month.",["once"],"1 lần = once.",[["one","Không biết once"],["one time","Không biết once"]]);
P("FREQ","She goes swimming two times a week. → She goes swimming ____ a week.",["twice"],"2 lần = twice.",[["two","Không biết twice"],["two time","Không biết twice"]]);
P("FREQ","A: ____ ____ does Nam go to the library? – B: Every Friday. (viết 2 từ)",["How often"],"Hỏi tần suất → How often.",[["How many","Nhầm How many với How often"],["What time","Hỏi giờ thay vì tần suất"],["When","Hỏi thời điểm thay vì tần suất"]]);
P("FREQ","We have English four ____ a week.",["times"],"từ 3 lần trở lên: three/four … times.",[["time","Thiếu -s: times"]]);
P("FREQ","My family goes to the beach ____ a year: in June and in August.",["twice","two times"],"2 lần một năm → twice a year.",[["once","Đọc sót số lần"],["two","Thiếu times"]]);

P("SVA","Reading comic books ____ (be) my favourite hobby.",["is"],"Chủ ngữ là V-ing → số ít.",[["are",GAN]]);
P("SVA","Playing video games every night ____ (be) not good for you.",["is"],"Chủ ngữ là V-ing → số ít.",[["are",GAN]]);
P("SVA","The girl with long black hair ____ (be) my cousin.",["is"],"Chủ ngữ là the girl.",[["are",GAN]]);
P("SVA","The books on that shelf ____ (be) all new.",["are"],"Chủ ngữ là the books.",[["is",GAN]]);
P("SVA","The people in my neighbourhood ____ (be) very friendly.",["are"],"people là số nhiều.",[["is","Coi people là số ít"]]);
P("SVA","The boy next to the girls ____ (be) my brother.",["is"],"Chủ ngữ là the boy.",[["are",GAN]]);
P("SVA","My sister and her friends ____ (be) at the cinema now.",["are"],"Hai chủ ngữ nối bằng and → are.",[["is",GAN]]);

P("PCF","What ____ (you / do) now?",["are you doing"],"What + are + you + V-ing?",[["you are doing","Sai trật tự câu hỏi"],["do you do","Dùng hiện tại đơn"],["are you do","Thiếu -ing"],["you doing",THIEUBE]]);
P("PCF","Look! The girls ____ (not / wear) their uniforms today.",["aren't wearing","are not wearing"],"aren't + V-ing.",[["not wearing",THIEUBE],["don't wear","Dùng hiện tại đơn"],["isn't wearing","Sai ngôi"],["aren't wear","Thiếu -ing"]]);
P("PCF","Listen! ____ (someone / knock) at the door?",["Is someone knocking"],"Is + S + V-ing?",[["Someone is knocking","Sai trật tự câu hỏi"],["Does someone knock","Dùng hiện tại đơn"],["someone knocking",THIEUBE]]);
P("PCF","My parents ____ (watch) TV in the living room at the moment.",["are watching"],"are + V-ing.",[["watching",THIEUBE],["watch","Dùng hiện tại đơn"],["is watching","Sai ngôi"]]);
P("PCF","Why ____ (Lan / cry)?",["is Lan crying"],"Why + is + S + V-ing?",[["Lan is crying","Sai trật tự câu hỏi"],["does Lan cry","Dùng hiện tại đơn"],["Lan crying",THIEUBE]]);
P("PCF","Minh ____ (listen) to music in his room right now.",["is listening"],"is + V-ing.",[["listening",THIEUBE],["listens","Dùng hiện tại đơn"]]);

P("ING",VI+"shop",["shopping"],"1 nguyên âm + 1 phụ âm → gấp đôi p.",[["shoping","Không gấp đôi phụ âm"]]);
P("ING",VI+"sleep",["sleeping"],"2 nguyên âm (ee) → không gấp đôi.",[["sleepping","Gấp đôi phụ âm khi không cần"]]);
P("ING",VI+"come",["coming"],"Bỏ e.",[["comeing","Không bỏ e"],["comming","Gấp đôi phụ âm khi không cần"]]);
P("ING",VI+"swim",["swimming"],"Gấp đôi m.",[["swiming","Không gấp đôi phụ âm"]]);
P("ING",VI+"take",["taking"],"Bỏ e.",[["takeing","Không bỏ e"]]);
P("ING",VI+"plan",["planning"],"Gấp đôi n.",[["planing","Không gấp đôi phụ âm"]]);
P("ING",VI+"write",["writing"],"Bỏ e, không gấp đôi t.",[["writeing","Không bỏ e"],["writting","Gấp đôi phụ âm khi không cần"]]);
P("ING",VI+"put",["putting"],"Gấp đôi t.",[["puting","Không gấp đôi phụ âm"]]);

P("PSPC","My dad usually drives to work, but today he ____ (take) the bus.",["is taking"],"today (khác thường ngày) → tiếp diễn.",[["takes","Dùng hiện tại đơn cho việc đang diễn ra"],["taking",THIEUBE]]);
P("PSPC","Water ____ (boil) at 100°C.",["boils"],"Sự thật → hiện tại đơn.",[["is boiling","Dùng tiếp diễn cho sự thật"],["boil",QUEN]]);
P("PSPC","Hurry up! The bus ____ (come).",["is coming"],"Hurry up! → đang diễn ra.",[["comes","Dùng hiện tại đơn cho việc đang diễn ra"],["coming",THIEUBE]]);
P("PSPC","We ____ (go) to the library every Friday afternoon.",["go"],"every Friday → hiện tại đơn.",[["are going","Dùng tiếp diễn cho lịch lặp lại"],["goes",THUA]]);
P("PSPC","Listen! The birds ____ (sing) in the garden.",["are singing"],"Listen! → tiếp diễn.",[["sing","Dùng hiện tại đơn cho việc đang diễn ra"],["singing",THIEUBE]]);
P("PSPC","Mai is my best friend. She ____ (have) a round face and short hair.",["has"],"Miêu tả ngoại hình → hiện tại đơn.",[["is having","Dùng tiếp diễn cho miêu tả"],["have",QUEN]]);

P("THERE","A: Is there a cinema near here? – B: No, there ____.",["isn't","is not"],"Is there…? → No, there isn't.",[["aren't","Sai số ít / số nhiều"],["not","Trả lời ngắn sai"],["doesn't",DOBE]]);
P("THERE","How many bedrooms ____ ____ in your house? (viết 2 từ)",["are there"],"How many + N số nhiều + are there?",[["there are","Sai trật tự câu hỏi"],["is there","Sai số ít / số nhiều"]]);
P("THERE","There ____ (not / be) any furniture in the new room.",["isn't","is not"],"furniture không đếm được → isn't.",[["aren't","Coi furniture là số nhiều"],["don't",DOBE]]);
P("THERE","There ____ (be) a lot of people in the square tonight.",["are"],"people là số nhiều → are.",[["is","Coi people là số ít"]]);
P("THERE","____ ____ any children in the playground right now? (viết 2 từ)",["Are there"],"children số nhiều → Are there.",[["Is there","Coi children là số ít"],["There are","Sai trật tự câu hỏi"]]);
P("THERE","There ____ (be) a lot of water on the kitchen floor.",["is"],"water không đếm được → is.",[["are","Coi water là số nhiều (bị a lot of kéo)"]]);

P("PREP1","Hoa sits on Lan's left and Mai sits on Lan's right. Lan sits ____ Hoa and Mai.",["between"],"Ở giữa hai người → between.",[["next to","Chưa phân biệt between / next to"],["opposite","Sai giới từ"]]);
P("PREP1","My house is number 5 and the bakery is number 7, right beside it. The bakery is ____ my house.",["next to"],"Ngay cạnh → next to.",[["near","Gần đúng nhưng đề hỏi ngay cạnh: next to"],["between","Sai giới từ"],["opposite","Nhầm đối diện với bên cạnh"]]);
P("PREP1","The school is on one side of the road and the park is on the other side, facing it. The park is ____ the school.",["opposite"],"Đối diện → opposite.",[["in front of","Nhầm in front of với opposite"],["next to","Sai giới từ"]]);
P("PREP1","I can't see the board because a tall boy is sitting ____ me.",["in front of"],"Ngồi phía trước che mất → in front of.",[["behind","Nhầm trước / sau"],["opposite","Nhầm opposite với in front of"]]);
P("PREP1","The garden is ____ the house. You can see it from the back window.",["behind","at the back of"],"Phía sau → behind.",[["in front of","Nhầm trước / sau"]]);
P("PREP1","My shoes are ____ the bed. I put them on the floor below it.",["under"],"Bên dưới → under.",[["on","Sai giới từ"],["behind","Sai giới từ"]]);

P("PREP2","There is a big clock ____ the wall in my classroom.",["on"],"on the wall.",[["in","Dùng in thay cho on (bề mặt)"],["at","Sai giới từ"]]);
P("PREP2","There is a lamp ____ the corner of my bedroom.",["in"],"in the corner (of a room).",[["on","Dùng on thay cho in"],["at","Sai giới từ (at the corner dùng cho góc phố)"]]);
P("PREP2","We live ____ the third floor of that building.",["on"],"on the … floor.",[["in","Dùng in thay cho on"],["at","Sai giới từ"]]);
P("PREP2","Wait for me ____ the bus stop.",["at"],"at the bus stop (một điểm).",[["in","Dùng in thay cho at"],["on","Dùng on thay cho at"]]);
P("PREP2","Who is the girl ____ this picture?",["in"],"in the picture.",[["on","Dùng on thay cho in"],["at","Sai giới từ"]]);
P("PREP2","The post office is ____ the end of this street.",["at"],"at the end of.",[["in","Dùng in thay cho at"],["on","Dùng on thay cho at"]]);
P("PREP2","There is a big table ____ the middle of the living room.",["in"],"in the middle of.",[["on","Dùng on thay cho in"],["at","Sai giới từ"]]);
P("PREP2","My books are ____ the shelf above the desk.",["on"],"on the shelf.",[["in","Dùng in thay cho on (bề mặt)"]]);

P("COMP1","My sister is ____ (thin) than me.",["thinner"],"thin → thinner.",[["thiner","Không gấp đôi phụ âm"],["more thin","Dùng more với tính từ ngắn"]]);
P("COMP1","Today I feel ____ (happy) than yesterday.",["happier"],"y → ier.",[["happyer","Không đổi y → i"],["more happy","Dùng more với tính từ ngắn"]]);
P("COMP1","The countryside is ____ (quiet) than the city.",["quieter"],"quiet → quieter.",[["more quiet","Dùng more với tính từ ngắn"],["quietter","Gấp đôi phụ âm khi không cần"]]);
P("COMP1","Your new house is ____ (nice) than your old one.",["nicer"],"e → thêm r.",[["niceer","Sai chính tả: tận cùng e chỉ thêm r"],["more nice","Dùng more với tính từ ngắn"]]);
P("COMP1","Hanoi is ____ (big) than Hue.",["bigger"],"big → bigger.",[["biger","Không gấp đôi phụ âm"],["more big","Dùng more với tính từ ngắn"]]);
P("COMP1","The streets in my town are ____ (narrow) than the streets in Hanoi.",["narrower"],"narrow → narrower.",[["more narrow","Dùng more với tính từ ngắn"]]);

P("COMP2","Living in a city is ____ (convenient) than living in the countryside.",["more convenient"],"Tính từ dài → more.",[["convenienter","Thêm -er cho tính từ dài"],["much convenient","Thiếu more"]]);
P("COMP2","This film is ____ (bad) than the film we watched last week.",["worse"],"bad → worse.",[["badder","Không biết so sánh bất quy tắc"],["more bad","Không biết so sánh bất quy tắc"]]);
P("COMP2","The market is ____ (far) from my house than the school.",["farther","further"],"far → farther / further.",[["farer","Không biết so sánh bất quy tắc"],["more far","Không biết so sánh bất quy tắc"]]);
P("COMP2","My new school is ____ (modern) than my old school.",["more modern"],"modern dùng more.",[["moderner","Thêm -er cho tính từ dài"]]);
P("COMP2","Phong's English is ____ (good) than mine.",["better"],"good → better.",[["gooder","Không biết so sánh bất quy tắc"],["more good","Không biết so sánh bất quy tắc"]]);
P("COMP2","The air in the city is ____ (polluted) than the air in the village.",["more polluted"],"Tính từ dài → more.",[["polluteder","Thêm -er cho tính từ dài"]]);

P("DIR1","Excuse me. Could you tell me the ____ to the post office?",["way"],"Could you tell me the way to…?",[["road","Không thuộc cụm the way to"],["street","Không thuộc cụm the way to"]]);
P("DIR1","Excuse me. How can I ____ to the railway station?",["get"],"How can I get to…?",[["go","Không thuộc cụm get to"],["come","Không thuộc cụm get to"]]);
P("DIR1","Excuse me. ____ there a bank near here?",["Is"],"Is there a … near here?",[["are","Sai số ít / số nhiều"],["does",DOBE]]);
P("DIR1","Excuse me. ____ is the nearest bus stop? – It's next to the park.",["Where"],"Hỏi vị trí → Where.",[["what","Sai từ để hỏi"],["how","Sai từ để hỏi"]]);
PO("DIR1",["the way","Could","tell","you","me","to the museum","?"],["Could you tell me the way to the museum ?"],"Could you tell me the way to + nơi?");
PO("DIR1",["get","How","I","can","to Tan Ky House","?"],["How can I get to Tan Ky House ?"],"How can I get to + nơi?");

P("DIR2","Go ____ ahead for 200 metres.",["straight"],"Go straight (ahead).",[["strait","Sai chính tả straight"],["right","Sai cụm"]]);
P("DIR2","____ the second turning on the left.",["Take"],"Take the first/second turning…",[["turn","Nhầm Turn với Take"],["go","Sai cụm"]]);
P("DIR2","Turn right ____ the traffic lights.",["at"],"at the traffic lights.",[["in","Sai giới từ"],["on","Sai giới từ"]]);
P("DIR2","Go along this street. The supermarket is ____ your left.",["on"],"on your left / right.",[["at","Sai giới từ"],["in","Sai giới từ"]]);
P("DIR2","Take the ____ turning on the right. (thứ 3)",["third"],"first, second, third.",[["three","Dùng số đếm thay số thứ tự"],["thrid","Sai chính tả third"]]);
P("DIR2","Go straight and ____ left at the cinema.",["turn"],"turn left / right.",[["take","Nhầm Take với Turn"],["go","Sai cụm"]]);

P("PLUR1","There are three ____ (shelf) in my bedroom.",["shelves"],"f → ves.",[["shelfs","Không đổi f → ves"],["shelf","Quên số nhiều"]]);
P("PLUR1","We visited many beautiful ____ (beach) in Da Nang.",["beaches"],"ch → es.",[["beachs","Sai: sau ch thêm -es"],["beach","Quên số nhiều"]]);
P("PLUR1","Ha Noi and Hue are old ____ (city).",["cities"],"Phụ âm + y → ies.",[["citys","Không đổi y → ies"],["city","Quên số nhiều"]]);
P("PLUR1","There are a lot of ____ (toy) in my little brother's room.",["toys"],"Nguyên âm + y → s.",[["toies","Đổi y → ies khi không cần"],["toy","Quên số nhiều"]]);
P("PLUR1","I have two ____ (box) of pencils.",["boxes"],"x → es.",[["boxs","Sai: sau x thêm -es"],["box","Quên số nhiều"]]);
P("PLUR1","Mum bought some ____ (potato) and some carrots.",["potatoes"],"o → es.",[["potatos","Sai: potato → potatoes"],["potato","Quên số nhiều"]]);
P("PLUR1","Put the ____ (knife) in the drawer, please.",["knives"],"fe → ves.",[["knifes","Không đổi fe → ves"],["knife","Quên số nhiều"]]);

P("PLUR2","There are thirty ____ (child) in my class.",["children"],"child → children.",[["childs","Không biết số nhiều bất quy tắc"],["childrens","Thêm -s vào children"],["child","Quên số nhiều"]]);
P("PLUR2","Brush your ____ (tooth) twice a day.",["teeth"],"tooth → teeth.",[["tooths","Không biết số nhiều bất quy tắc"],["tooth","Quên số nhiều"]]);
P("PLUR2","Many ____ (person) visit Ha Long Bay every year.",["people"],"person → people.",[["persons","Không biết people"],["peoples","Thêm -s vào people"],["person","Quên số nhiều"]]);
P("PLUR2","There are two ____ (woman) at the door.",["women"],"woman → women.",[["womans","Không biết số nhiều bất quy tắc"],["woman","Quên số nhiều"]]);
P("PLUR2","After the long walk, my ____ (foot) hurt.",["feet"],"foot → feet.",[["foots","Không biết số nhiều bất quy tắc"],["foot","Quên số nhiều"]]);
P("PLUR2","The cat is looking at two ____ (mouse).",["mice"],"mouse → mice.",[["mouses","Không biết số nhiều bất quy tắc"],["mouse","Quên số nhiều"]]);

P("AAS","Would you like ____ apple?",["an"],"apple bắt đầu bằng nguyên âm → an.",[["a","Dùng a trước nguyên âm"],["some","Dùng some với danh từ đếm được số ít"]]);
P("AAS","Would you like ____ orange juice?",["some"],"juice không đếm được → some.",[["an","Dùng a/an với danh từ không đếm được"],["a","Dùng a/an với danh từ không đếm được"]]);
P("AAS","There is ____ egg in the fridge.",["an"],"egg → an.",[["a","Dùng a trước nguyên âm"],["some","Dùng some với danh từ đếm được số ít"]]);
P("AAS","Can I have ____ bread, please?",["some"],"bread không đếm được → some.",[["a","Dùng a/an với danh từ không đếm được"],["any","Lời đề nghị dùng some"]]);
P("AAS","Ha Long Bay is ____ amazing place.",["an"],"amazing bắt đầu bằng nguyên âm → an.",[["a","Dùng a trước nguyên âm"]]);
P("AAS","I need ____ water. I'm very thirsty.",["some"],"water không đếm được → some.",[["a","Dùng a/an với danh từ không đếm được"],["an","Dùng a/an với danh từ không đếm được"]]);

P("HOW","How ____ people are there in your family?",["many"],"people đếm được số nhiều → many.",[["much","Coi people là không đếm được"]]);
P("HOW","How ____ money do you need for the trip?",["much"],"money không đếm được → much.",[["many","Coi money là đếm được"]]);
P("HOW","How ____ furniture is there in your bedroom?",["much"],"furniture không đếm được → much.",[["many","Coi furniture là đếm được"]]);
P("HOW","How ____ bottles of water do we need?",["many"],"bottles đếm được → many.",[["much","Nhìn vào water thay vì bottles"]]);
P("HOW","How ____ homework do you have tonight?",["much"],"homework không đếm được → much.",[["many","Coi homework là đếm được"]]);
P("HOW","How ____ students are there in your class?",["many"],"students → many.",[["much","Dùng much với danh từ đếm được"]]);

P("SOME","Can I have ____ milk, please?",["some"],"Lời đề nghị → some.",[["any","Dùng any trong lời đề nghị"]]);
P("SOME","Are there ____ lakes in your town?",["any"],"Câu hỏi thường → any.",[["some","Dùng some trong câu hỏi thường"]]);
P("SOME","Would you like ____ biscuits?",["some"],"Lời mời → some.",[["any","Dùng any trong lời mời"]]);
P("SOME","Sorry, there isn't ____ juice left.",["any"],"Phủ định → any.",[["some","Dùng some trong câu phủ định"]]);
P("SOME","I don't have ____ brothers or sisters.",["any"],"Phủ định → any.",[["some","Dùng some trong câu phủ định"]]);
P("SOME","There are ____ beautiful caves in Quang Binh.",["some"],"Khẳng định → some.",[["any","Dùng any trong câu khẳng định"]]);

P("MUST",MM+"You ____ wear a helmet on a motorbike. It's the law.",["must"],"Luật → bắt buộc.",[["mustn't","Nhầm nghĩa must / mustn't"]]);
P("MUST",MM+"You ____ look at other students' work. It's against the rules.",["mustn't","must not"],"Trái nội quy → cấm.",[["must","Nhầm nghĩa must / mustn't"]]);
P("MUST",MM+"Students ____ do their homework. The teacher checks it every day.",["must"],"Bắt buộc → must.",[["mustn't","Nhầm nghĩa must / mustn't"]]);
P("MUST",MM+"Visitors ____ touch the old paintings in the museum.",["mustn't","must not"],"Bị cấm → mustn't.",[["must","Nhầm nghĩa must / mustn't"]]);
P("MUST",MM+"We ____ stop when the traffic light is red.",["must"],"Luật giao thông → must.",[["mustn't","Nhầm nghĩa must / mustn't"]]);
P("MUST",MM+"You ____ swim here. The water is very deep.",["mustn't","must not"],"Nguy hiểm, bị cấm → mustn't.",[["must","Nhầm nghĩa must / mustn't"]]);

P("SHOULD",SS+"You have a toothache. You ____ see a dentist.",["should"],"Lời khuyên nên làm.",[["shouldn't","Nhầm nghĩa should / shouldn't"]]);
P("SHOULD",SS+"You ____ eat too many sweets at Tet. They are bad for your teeth.",["shouldn't","should not"],"Không nên.",[["should","Nhầm nghĩa should / shouldn't"]]);
P("SHOULD",SS+"It's cold outside. You ____ wear a warm coat.",["should"],"Nên.",[["shouldn't","Nhầm nghĩa should / shouldn't"]]);
P("SHOULD",SS+"You ____ stay up late before a test.",["shouldn't","should not"],"Không nên.",[["should","Nhầm nghĩa should / shouldn't"]]);
P("SHOULD",SS+"Children ____ break things on the first day of Tet.",["shouldn't","should not"],"Không nên.",[["should","Nhầm nghĩa should / shouldn't"]]);
P("SHOULD",SS+"We ____ clean and decorate our house before Tet.",["should"],"Nên.",[["shouldn't","Nhầm nghĩa should / shouldn't"]]);

P("MODV","We should ____ (go) camping this weekend.",["go"],"should + V nguyên mẫu.",[["going","Dùng V-ing sau should"],["to go","Thêm to sau should"],["goes","Thêm -s sau should"]]);
P("MODV","What should I ____ (do) to stay healthy?",["do"],"What should I + V?",[["doing","Dùng V-ing sau should"],["to do","Thêm to sau should"]]);
P("MODV","You shouldn't ____ (spend) all your lucky money on games.",["spend"],"shouldn't + V nguyên mẫu.",[["spending","Dùng V-ing sau shouldn't"],["to spend","Thêm to sau shouldn't"],["spends","Thêm -s"]]);
P("MODV","Should I ____ (bring) a raincoat for the trip?",["bring"],"Should I + V?",[["bringing","Dùng V-ing sau should"],["to bring","Thêm to sau should"]]);
P("MODV","Peter must ____ (finish) this essay today. He's going out tomorrow.",["finish"],"must + V nguyên mẫu.",[["finishing","Dùng V-ing sau must"],["to finish","Thêm to sau must"],["finishes","Thêm -es sau must"],["finished","Chia quá khứ sau must"]]);
P("MODV","My grandparents will ____ (stay) with us during Tet.",["stay"],"will + V nguyên mẫu.",[["staying","Dùng V-ing sau will"],["to stay","Thêm to sau will"],["stays","Thêm -s sau will"]]);
PO("MODV",["shouldn't","You","a lot of","eat","sweets","at Tet"],["You shouldn't eat a lot of sweets at Tet","At Tet you shouldn't eat a lot of sweets"],"S + shouldn't + V.");

P("WILL","A: Will you visit your grandparents at Tet? – B: Yes, I ____.",["will"],"Will you…? → Yes, I will.",[["do","Trả lời ngắn sai trợ động từ"],["am","Trả lời ngắn sai trợ động từ"],["will visit","Trả lời ngắn chỉ cần will"]]);
P("WILL","____ (it / rain) tomorrow?",["Will it rain","Is it going to rain"],"Will + S + V?",[["It will rain","Sai trật tự câu hỏi"],["Does it rain","Dùng hiện tại đơn"],["Is it raining","Dùng tiếp diễn"]]);
P("WILL","I think it ____ (not / be) cold tomorrow.",["won't be","will not be"],"won't + be.",[["isn't","Dùng hiện tại để dự đoán"],["won't","Thiếu be"],["doesn't be","Phủ định sai"]]);
P("WILL","It's raining now, but I think it ____ (stop) soon.",["will stop","'ll stop","is going to stop"],"I think … soon → will stop.",[["is stopping","Dùng tiếp diễn để dự đoán"],["stops","Dùng hiện tại đơn để dự đoán"]]);
P("WILL","A: Will Nam come to the party? – B: No, he ____.",["won't","will not"],"Will…? → No, he won't.",[["doesn't","Trả lời ngắn sai trợ động từ"],["isn't","Trả lời ngắn sai trợ động từ"]]);
P("WILL","Don't worry. I'm sure you ____ (pass) the test.",["will pass","'ll pass","are going to pass"],"I'm sure → will.",[["pass","Dùng hiện tại đơn để dự đoán"],["are passing","Dùng tiếp diễn để dự đoán"]]);

P("ADJ","She sings very ____ (beautiful).",["beautifully"],"Sau động từ sing → trạng từ.",[["beautiful","Dùng tính từ sau động từ thường"]]);
P("ADJ","This banh chung tastes ____ (delicious).",["delicious"],"Sau taste → tính từ.",[["deliciously","Dùng trạng từ sau taste / smell / look"]]);
P("ADJ","He is a ____ (careful) driver.",["careful"],"Trước danh từ → tính từ.",[["carefully","Dùng trạng từ trước danh từ"]]);
P("ADJ","Please drive ____ (careful). The road is wet.",["carefully"],"Sau động từ drive → trạng từ.",[["careful","Dùng tính từ sau động từ thường"]]);
P("ADJ","She speaks English very ____ (good).",["well"],"good → well.",[["good","Dùng tính từ sau động từ thường"],["goodly","Không biết good → well"]]);
P("ADJ","Students should wear ____ (tradition) clothes at the festival.",["traditional"],"Trước danh từ clothes → tính từ.",[["tradition","Dùng danh từ thay cho tính từ"],["traditionally","Dùng trạng từ trước danh từ"]]);

const SND=["/s/","/z/","/ɪz/"], VOW=["/ɑː/","/ʌ/","/ɪ/","/iː/"], QSND="Phần gạch chân đọc là gì?";
PB("PRS",QSND+"\nlaugh[s]",SND,"/s/","gh đọc /f/ (vô thanh) → /s/.");
PB("PRS",QSND+"\nmonth[s]",SND,"/s/","th /θ/ vô thanh → /s/.");
PB("PRS",QSND+"\nhous[es]",SND,"/ɪz/","Tận cùng âm /s/ → /ɪz/.");
PB("PRS",QSND+"\ngarden[s]",SND,"/z/","Tận cùng /n/ hữu thanh → /z/.");
PB("PRS",QSND+"\nchang[es]",SND,"/ɪz/","Tận cùng ge → /ɪz/.");
PB("PRS",QSND+"\nclock[s]",SND,"/s/","Tận cùng /k/ → /s/.");
PB("PRS",QSND+"\nfriend[s]",SND,"/z/","Tận cùng /d/ hữu thanh → /z/.");

/* ---- Bổ sung 07/12 tối: câu khó hơn (cả 4 em), so sánh nhất, so sánh kém, bổ nghĩa, từ loại U4, ngữ âm; bộ CLC ---- */
const FIX="Sửa phần sai: ";
P("COMP1","This road is ____ (wide) than the road in front of my school.",["wider"],"wide → wider (tận cùng e chỉ thêm r).",[["wideer","Sai chính tả: tận cùng e chỉ thêm r"],["more wide","Dùng more với tính từ ngắn"]]);
P("COMP1","My little sister is ____ (pretty) than her doll.",["prettier"],"y → ier.",[["prettyer","Không đổi y → i"],["more pretty","Dùng more với tính từ 2 âm tiết tận cùng y"]]);
P("COMP1","He looks ____ (sad) today than yesterday.",["sadder"],"sad → sadder (gấp đôi d).",[["sader","Không gấp đôi phụ âm"],["more sad","Dùng more với tính từ ngắn"]]);
P("COMP1",FIX+"Australia is more bigger than England.\n→ Australia is ____ than England.",["bigger"],"Đã có -er thì không thêm more.",[["more bigger","Vừa more vừa -er"],["biger","Không gấp đôi phụ âm"]]);
P("COMP1",FIX+"Travelling by underground is more cheap than travelling by taxi.\n→ Travelling by underground is ____ than travelling by taxi.",["cheaper"],"cheap là tính từ ngắn → cheaper.",[["more cheap","Dùng more với tính từ ngắn"],["more cheaper","Vừa more vừa -er"]]);
P("COMP2","Going out with friends is ____ (fun) than staying at home.",["more fun"],"fun → more fun (không dùng funner).",[["funner","Thêm -er cho fun"],["funnier","Nhầm fun với funny"]]);
P("COMP2","I have ____ (little) free time than my sister.",["less"],"little → less.",[["littler","Không biết bất quy tắc little → less"],["more little","Không biết bất quy tắc little → less"]]);
P("COMP2",FIX+"I think this film is best than the first one.\n→ I think this film is ____ than the first one.",["better"],"Có than → so sánh hơn: better.",[["best","Dùng so sánh nhất với than"],["more good","Không biết bất quy tắc"]]);
P("COMP2",FIX+"This art gallery is famouser than that one.\n→ This art gallery is ____ than that one.",["more famous"],"famous là tính từ dài → more famous.",[["famouser","Thêm -er cho tính từ dài"]]);

P("DIR1","Excuse me. Where can I ____ the nearest bank?",["find"],"Where can I find…?",[["see","Không thuộc cụm Where can I find"],["go","Không thuộc cụm Where can I find"]]);
P("DIR1","Excuse me. Can you ____ me the way to the museum?",["show","tell"],"Can you show/tell me the way to…?",[["say","Dùng say thay cho show/tell"],["give","Không thuộc cụm"]]);
P("DIR1","Excuse me. Can you tell me how ____ get to the railway station?",["to"],"how to get to…",[["can","Sai cấu trúc how to + V"],["i","Sai cấu trúc how to + V"]]);
P("DIR2","Go ____ the cinema and then turn right.",["past"],"go past = đi ngang qua.",[["pass","Nhầm past với pass"],["across","Sai giới từ"]]);
P("DIR2","Turn left ____ Le Loi Street.",["into"],"turn left/right into + tên đường.",[["to","Sai giới từ"],["at","Sai giới từ"],["in","Sai giới từ"]]);
P("DIR2","The bakery is ____ the corner of Green Street and King Road.",["at","on"],"at/on the corner of (góc phố).",[["in","Dùng in cho góc phố (in the corner dùng cho góc phòng)"]]);

P("SUP","Fansipan is ____ (high) mountain in Viet Nam.",["the highest"],"high → the highest.",[["highest","Thiếu the"],["the most high","Dùng most với tính từ ngắn"],["higher","Dùng so sánh hơn thay cho so sánh nhất"]]);
P("SUP","My Khe is one of ____ (beautiful) beaches in Da Nang.",["the most beautiful"],"one of the most + tính từ dài + danh từ số nhiều.",[["most beautiful","Thiếu the"],["the beautifulest","Thêm -est cho tính từ dài"],["more beautiful","Dùng so sánh hơn thay cho so sánh nhất"]]);
P("SUP","My grandmother is ____ (good) cook in our family.",["the best"],"good → the best.",[["the goodest","Không biết bất quy tắc good → best"],["best","Thiếu the"],["better","Dùng so sánh hơn thay cho so sánh nhất"]]);
P("SUP","Today is ____ (bad) day of my life!",["the worst"],"bad → the worst.",[["the baddest","Không biết bất quy tắc bad → worst"],["worst","Thiếu the"],["worse","Dùng so sánh hơn thay cho so sánh nhất"]]);
P("SUP","This is ____ (busy) street in my town.",["the busiest"],"y → iest.",[["the busyest","Không đổi y → i"],["the most busy","Dùng most với tính từ ngắn"],["busiest","Thiếu the"]]);
P("SUP","This is one of ____ (old) pagodas in Ha Noi.",["the oldest"],"one of the + so sánh nhất.",[["oldest","Thiếu the"],["the most old","Dùng most với tính từ ngắn"],["the old","Không chia so sánh nhất"]]);
P("SUP",FIX+"My neighbourhood is the peacefulest place in the city.\n→ My neighbourhood is ____ place in the city.",["the most peaceful"],"peaceful là tính từ dài → the most peaceful.",[["the peacefulest","Thêm -est cho tính từ dài"],["the most peacefulest","Vừa most vừa -est"],["most peaceful","Thiếu the"]]);

const LL="Dùng less hoặc the least: ";
P("LESS",LL+"Living in the suburbs is ____ (expensive) than living in the city centre.",["less expensive"],"less + tính từ + than.",[["more expensive","Dùng more thay vì less (ngược nghĩa)"],["less expensiver","Thêm -er sau less"],["least expensive","Nhầm less với the least"]]);
P("LESS",LL+"The streets in my village are ____ (crowded) than the streets in Ha Noi.",["less crowded"],"less + tính từ + than.",[["more crowded","Dùng more thay vì less (ngược nghĩa)"],["less crowdeder","Thêm -er sau less"],["least crowded","Nhầm less với the least"]]);
P("LESS",LL+"This is ____ (expensive) restaurant in our street. Everyone can eat here.",["the least expensive"],"the least + tính từ.",[["less expensive","Nhầm the least với less"],["least expensive","Thiếu the"],["the less expensive","Dùng less thay cho the least"]]);
P("LESS",LL+"For me, Maths is ____ (interesting) subject at school.",["the least interesting"],"the least + tính từ.",[["less interesting","Nhầm the least với less"],["least interesting","Thiếu the"],["the most interesting","Dùng most thay vì least (ngược nghĩa)"]]);
P("LESS",LL+"Walking is ____ (dangerous) than riding a motorbike.",["less dangerous"],"less + tính từ + than.",[["more dangerous","Dùng more thay vì less (ngược nghĩa)"],["least dangerous","Nhầm less với the least"]]);
P("LESS","The old market is less convenient than the new shopping centre.\n→ The new shopping centre is ____ than the old market.",["more convenient"],"Đổi chủ ngữ: less ↔ more.",[["less convenient","Giữ less khi đổi chủ ngữ (ngược nghĩa)"],["convenienter","Thêm -er cho tính từ dài"]]);

const ADD="Thêm từ trong ngoặc vào câu: ";
P("INT",ADD+"The city is noisier than the village. (much)\n→ The city is ____ than the village.",["much noisier"],"much đứng trước dạng so sánh hơn.",[["much more noisier","Vừa more vừa -er"],["noisier much","Sai vị trí từ bổ nghĩa"],["much noisy","Quên dạng so sánh hơn"]]);
P("INT",ADD+"My new phone is more expensive than my old one. (considerably)\n→ My new phone is ____ than my old one.",["considerably more expensive"],"considerably + more + tính từ dài.",[["more considerably expensive","Sai vị trí từ bổ nghĩa"],["considerably expensive","Bỏ mất more"]]);
P("INT",ADD+"Today is warmer than yesterday. (slightly)\n→ Today is ____ than yesterday.",["slightly warmer"],"slightly đứng trước dạng so sánh hơn.",[["warmer slightly","Sai vị trí từ bổ nghĩa"],["slightly more warmer","Vừa more vừa -er"]]);
P("INT",FIX+"The traffic today is very worse than yesterday.\n→ The traffic today is ____ than yesterday.",["much worse","far worse","a lot worse","considerably worse"],"Không dùng very với so sánh hơn; dùng much/far/a lot.",[["very worse","Dùng very với so sánh hơn"],["more worse","Thêm more vào worse"],["worse","Bỏ từ bổ nghĩa, mất ý 'hơn nhiều'"]]);
P("INT",FIX+"My new flat is much more larger than my old one.\n→ My new flat is ____ than my old one.",["much larger"],"much + larger (không thêm more).",[["much more larger","Vừa more vừa -er"],["more larger","Vừa more vừa -er"]]);
P("INT","Điền một từ, nghĩa là 'chỉ rẻ hơn một chút': The local market is ____ cheaper than the supermarket.",["slightly","a little","a bit"],"slightly / a little = hơn một chút.",[["very","Dùng very với so sánh hơn"],["much","Sai nghĩa: much = hơn nhiều"],["more","Thêm more trước dạng -er"]]);
P("INT","Điền một từ, nghĩa là 'đông hơn nhiều': The city centre is ____ more crowded than the suburbs.",["much","far","considerably","a lot"],"much / far / considerably / a lot = hơn nhiều.",[["very","Dùng very với so sánh hơn"],["slightly","Sai nghĩa: slightly = hơn một chút"],["more","Lặp more"]]);

P("WF4","Most of us like the ____ (convenient) of using credit cards.",["convenience"],"Sau the cần danh từ → convenience.",[["convenient","Dùng tính từ thay cho danh từ"]]);
P("WF4","Monday is a bit ____ (convenience) for me. How about Wednesday?",["inconvenient"],"Ý không thuận tiện → inconvenient.",[["convenient","Không nhận ra ý trái nghĩa (cần inconvenient)"],["inconvenience","Dùng danh từ thay cho tính từ"]]);
P("WF4","Many ____ (fame) people have stayed in this hotel.",["famous"],"Trước danh từ people → tính từ famous.",[["fame","Dùng danh từ thay cho tính từ"]]);
P("WF4","I can't sleep because of the ____ (noisy) from the street.",["noise"],"Sau the cần danh từ → noise.",[["noisy","Dùng tính từ thay cho danh từ"]]);
P("WF4","Air ____ (pollute) is a big problem in big cities.",["pollution"],"Cần danh từ → pollution.",[["pollute","Dùng động từ thay cho danh từ"],["polluted","Dùng tính từ thay cho danh từ"]]);
P("WF4","The river is very ____ (pollution) because of the factories.",["polluted"],"Sau very cần tính từ → polluted.",[["pollution","Dùng danh từ thay cho tính từ"],["pollute","Dùng động từ thay cho tính từ"]]);
P("WF4","Hoi An is a ____ (history) town with many old houses.",["historic","historical"],"Trước danh từ town → tính từ historic.",[["history","Dùng danh từ thay cho tính từ"]]);
P("WF4","Why do you ____ (like) him so much? He is always kind to you.",["dislike"],"Ý ngược lại (không thích) → dislike.",[["like","Không nhận ra ý trái nghĩa"],["unlike","Sai tiền tố (dislike)"]]);

const QO="Chọn từ có phần gạch chân phát âm khác các từ còn lại.", QT="Chọn từ có trọng âm khác các từ còn lại.";
PB("PODD",QO,["sm[a]rt","g[a]rden","cl[a]ss","c[o]mpass"],"c[o]mpass","compass /ʌ/; còn lại /ɑː/.");
PB("PODD",QO,["M[o]nday","br[o]ther","l[u]nch","p[a]rk"],"p[a]rk","park /ɑː/; còn lại /ʌ/.");
PB("PODD",QO,["ch[ea]p","str[ee]t","b[u]sy","p[ea]ceful"],"b[u]sy","busy /ɪ/; còn lại /iː/.");
PB("PODD",QO,["v[i]llage","h[i]storic","c[i]ty","conv[e]nient"],"conv[e]nient","convenient /iː/; còn lại /ɪ/.");
PB("PODD",QO,["[s]ugar","[s]ummer","[s]chool","[s]ister"],"[s]ugar","sugar /ʃ/; còn lại /s/.");
PB("PODD",QO,["[sh]y","[sh]ine","[s]ure","[s]mile"],"[s]mile","smile /s/; shy, shine, sure /ʃ/.");
PB("PODD",QO,["wi[sh]","spe[c]ial","[s]ell","[sh]oes"],"[s]ell","sell /s/; wish, special, shoes /ʃ/.");
PB("PODD",QO,["[d]ay","[d]ecide","[d]elicious","wa[t]erfall"],"wa[t]erfall","waterfall /t/; còn lại /d/.");
PB("STR",QT,["village","city","busy","polite"],"polite","poLITE nhấn âm 2; còn lại nhấn âm 1.");
PB("STR",QT,["hotel","temple","market","city"],"hotel","hoTEL nhấn âm 2.");
PB("STR",QT,["enjoy","answer","money","mother"],"enjoy","enJOY nhấn âm 2.");
PB("STR",QT,["explore","desert","island","valley"],"explore","exPLORE nhấn âm 2.");
PB("STR",QT,["between","picnic","pencil","people"],"between","beTWEEN nhấn âm 2.");
PB("STR",QT,["decide","wonder","summer","winter"],"decide","deCIDE nhấn âm 2.");
PB("STR",QT,["behind","garden","kitchen","sofa"],"behind","beHIND nhấn âm 2.");
PB("STR",QT,["modern","noisy","quiet","machine"],"machine","maCHINE nhấn âm 2.");

/* ---- BỘ CLC (chỉ mở cho em học lớp chất lượng cao: link có ?clc=1) ---- */
P("ASAS","My neighbourhood is not as ____ (crowded) as yours.",["crowded"],"as + tính từ nguyên dạng + as.",[["more crowded","Dùng so sánh hơn trong as…as"],["crowdeder","Dùng so sánh hơn trong as…as"]]);
P("ASAS","The cathedral is as ____ (old) as the palace.",["old"],"as + tính từ nguyên dạng + as.",[["older","Dùng so sánh hơn trong as…as"]]);
P("ASAS","The city is noisier than the suburbs.\n→ The suburbs are not as ____ as the city.",["noisy"],"Giữ tính từ gốc noisy.",[["noisier","Dùng so sánh hơn trong as…as"],["quiet","Đổi tính từ khi không cần"]]);
P("ASAS","The countryside is quieter than the city.\n→ The city is not as ____ as the countryside.",["quiet"],"Giữ tính từ gốc quiet.",[["quieter","Dùng so sánh hơn trong as…as"],["noisy","Đổi tính từ khi không cần"]]);
P("ASAS","My English is not as ____ (good) as Lan's English.",["good"],"as good as.",[["better","Dùng so sánh hơn trong as…as"],["well","Dùng trạng từ sau be"]]);
P("ASAS","Điền một từ: The old railway station is not as modern ____ the new one.",["as"],"not as … as.",[["than","Dùng than trong as…as"]]);

const CC="Điền dạng 'càng ngày càng': ";
P("DBL",CC+"It is getting ____ (cold).",["colder and colder"],"Tính từ ngắn: -er and -er.",[["more and more cold","Dùng more and more với tính từ ngắn"],["colder","Thiếu dạng lặp lại"]]);
P("DBL",CC+"The town is becoming ____ (popular) with tourists.",["more and more popular"],"Tính từ dài: more and more + tính từ.",[["popularer and popularer","Thêm -er cho tính từ dài"],["more popular","Thiếu dạng lặp lại"]]);
P("DBL",CC+"The city centre is becoming ____ (crowded).",["more and more crowded"],"more and more + tính từ dài.",[["crowdeder and crowdeder","Thêm -er cho tính từ dài"],["more crowded","Thiếu dạng lặp lại"]]);
P("DBL","The more you practise, the ____ (good) you speak English.",["better"],"The + so sánh hơn …, the + so sánh hơn …",[["more good","Không biết bất quy tắc"],["best","Dùng so sánh nhất"]]);
P("DBL","The ____ (hot) it is, the more water we drink.",["hotter"],"the hotter …",[["more hot","Dùng more với tính từ ngắn"],["hoter","Không gấp đôi phụ âm"]]);
P("DBL","The more trees the city plants, the ____ (healthy) the environment becomes.",["healthier","more healthy"],"the healthier …",[["healthyer","Không đổi y → i"],["healthy","Không chia so sánh"]]);

PRW("RWC","No building in this town is taller than the cathedral.\n→ The cathedral …","The cathedral",["The cathedral is the tallest building in this town.","The cathedral is the tallest building in the town.","The cathedral is the tallest in this town."],"No … taller than X ↔ X is the tallest.",[]);
PRW("RWC","This is the most peaceful street in the neighbourhood.\n→ No other street in the neighbourhood …","No other street in the neighbourhood",["No other street in the neighbourhood is more peaceful than this street.","No other street in the neighbourhood is more peaceful than this one.","No other street in the neighbourhood is as peaceful as this street.","No other street in the neighbourhood is as peaceful as this one."],"the most … ↔ No other … is more … than / as … as.",[]);
PRW("RWC","My neighbourhood is not as crowded as yours.\n→ Your neighbourhood …","Your neighbourhood",["Your neighbourhood is more crowded than mine.","Your neighbourhood is more crowded than my neighbourhood."],"A not as … as B ↔ B is more … than A.",[]);
PRW("RWC","This is the best film I have ever seen.\n→ I have never …","I have never",["I have never seen a better film.","I have never seen a better film than this.","I have never seen a better film than this one.","I have never seen such a good film."],"the best … I have ever seen ↔ I have never seen a better …",[]);
PRW("RWC","This restaurant is cheaper than all the others in the neighbourhood. (CHEAPEST)\n→ This restaurant …","This restaurant",["This restaurant is the cheapest in the neighbourhood.","This restaurant is the cheapest restaurant in the neighbourhood.","This restaurant is the cheapest one in the neighbourhood."],"cheaper than all the others ↔ the cheapest.",[]);
PRW("RWC","The countryside is quieter than the city. (AS)\n→ The city …","The city",["The city is not as quiet as the countryside.","The city is not so quiet as the countryside."],"A -er than B ↔ B is not as … as A.",[]);

P("PHV","The doctor told him to cut ____ ____ sugar. (viết 2 từ)",["down on"],"cut down on = giảm bớt.",[["down","Thiếu on"],["off on","Sai tiểu từ"]]);
P("PHV","You don't need to dress ____ to go to the mall. Jeans are fine.",["up"],"dress up = ăn mặc trang trọng.",[["on","Sai tiểu từ"]]);
P("PHV","If you don't warm ____ before exercising, you may hurt yourself.",["up"],"warm up = khởi động.",[["on","Sai tiểu từ"]]);
P("PHV","She took ____ her coat because it was hot.",["off"],"take off = cởi ra.",[["out","Sai tiểu từ"],["on","Nghĩa ngược (take on)"]]);
P("PHV","Turn ____ and let me look at your back.",["around"],"turn around = quay người lại.",[["back","Sai tiểu từ"],["off","Sai tiểu từ"]]);
P("PHV","Stop showing ____! Nobody cares about your new phone.",["off"],"show off = khoe khoang.",[["up","Sai tiểu từ"],["out","Sai tiểu từ"]]);
P("PHV","These cheap shoes will wear ____ very quickly.",["out"],"wear out = mòn, hỏng.",[["off","Sai tiểu từ"],["up","Sai tiểu từ"]]);
P("PHV","Burglars broke ____ last night and stole our TV.",["in"],"break in = đột nhập.",[["out","Nghĩa khác (break out)"],["into","into cần tân ngữ phía sau"]]);

const BK="Điền although / because / so / however: ";
P("CONJ",BK+"____ the city centre has many facilities, it has serious traffic problems.",["Although"],"Hai ý trái ngược trong cùng câu → Although.",[["however","However không nối hai mệnh đề trong cùng câu"],["because","Sai quan hệ ý (không phải lý do)"]]);
P("CONJ",BK+"The suburbs have more green spaces, ____ they are more suitable for children.",["so"],"Kết quả → so.",[["because","Đảo quan hệ nguyên nhân – kết quả"],["although","Sai quan hệ ý"]]);
P("CONJ",BK+"The city centre is noisy ____ there are many vehicles.",["because"],"Lý do → because.",[["so","Đảo quan hệ nguyên nhân – kết quả"],["although","Sai quan hệ ý"]]);
P("CONJ",BK+"Living in the city centre is convenient. ____, it is more expensive.",["However"],"Đầu câu sau, ý trái ngược, có dấu phẩy → However.",[["although","Although không đứng một mình đầu câu với dấu phẩy"],["so","Sai quan hệ ý"]]);
P("CONJ",BK+"It was raining, ____ we stayed at home.",["so"],"Kết quả → so.",[["because","Đảo quan hệ nguyên nhân – kết quả"],["however","Sai cách dùng however"]]);
P("CONJ",BK+"____ my house is small, I love it.",["Although"],"Trái ngược trong cùng câu → Although.",[["however","However không nối hai mệnh đề trong cùng câu"],["because","Sai quan hệ ý"]]);
P("CONJ",BK+"The test was very difficult. ____, I passed it.",["However"],"Đầu câu sau, trái ngược → However.",[["although","Although không đứng một mình đầu câu với dấu phẩy"],["so","Sai quan hệ ý"]]);
P("CONJ",BK+"I like the countryside ____ it is quiet and peaceful.",["because"],"Lý do → because.",[["so","Đảo quan hệ nguyên nhân – kết quả"]]);

const BYID={};ITEMS.forEach(i=>BYID[i.id]=i);

