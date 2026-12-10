/* ============ HỌ TỪ: tiền tố, hậu tố (mục kiến thức WFX) ============
   Nạp SAU content2.js (dùng P() và _id()). File này chỉ khai báo dữ liệu và đẩy câu WFX vào ITEMS;
   việc đăng ký WFX vào KPS/SKILLS/KP_ORDER do người tích hợp làm (xem WFX_KP bên dưới).
   AFFIX: phụ tố đã học (extra:true = phụ tố chưa học, chỉ để tra họ từ, không ra câu luyện riêng).
   WFAM: khoá = từ gốc viết thường; forms[].aff = phụ tố tạo ra dạng đó; irr:true = dạng bất quy tắc;
   alt = chính tả Mỹ (chấp nhận khi chấm). */

const WFX_CAUSES=[
 "Dùng danh từ thay cho tính từ",
 "Dùng tính từ thay cho danh từ",
 "Dùng tính từ thay cho trạng từ",
 "Dùng trạng từ thay cho tính từ",
 "Dùng động từ thay cho danh từ",
 "Dùng danh từ thay cho động từ",
 "Không nhận ra ý trái nghĩa (cần tiền tố phủ định)",
 "Sai tiền tố phủ định",
 "Sai chính tả khi thêm hậu tố",
 "Nhầm -ed và -ing",
 "Thiếu -s số nhiều"
];

const WFX_KP={u:"Từ vựng",n:"Họ từ: tiền tố, hậu tố",hint:"Xem chỗ trống cần loại từ gì: trước danh từ, sau be/very → tính từ; sau động từ thường → trạng từ (-ly); sau a/the/my → danh từ. Rồi chọn phụ tố đúng nghĩa: -ful (có), -less (không có), un-/dis-/in-/im- (trái nghĩa)."};

const AFFIX={
 "-ful":{vi:"có nhiều, đầy",from:"n",to:"adj",rule:"Chỉ một chữ l (useful, không viết usefull). beauty → beautiful (y đổi thành i).",ex:["peaceful","colourful","useful"]},
 "-less":{vi:"không có, thiếu",from:"n",to:"adj",rule:"Thường là nghĩa trái với -ful: careful ↔ careless, useful ↔ useless.",ex:["careless","useless","homeless"]},
 "-ly":{vi:"một cách … (tạo trạng từ); với vài danh từ thì tạo tính từ",from:"adj",to:"adv",rule:"Phụ âm + y → ily (easy → easily, happy → happily). friendly, lovely là TÍNH từ dù có -ly. good → well (bất quy tắc).",ex:["carefully","easily","perfectly","friendly"]},
 "-ness":{vi:"sự …, tính … (biến tính từ thành danh từ)",from:"adj",to:"n",rule:"Phụ âm + y → iness (happy → happiness).",ex:["happiness","kindness","sadness"]},
 "-tion":{vi:"sự …, việc … (biến động từ thành danh từ)",from:"v",to:"n",rule:"Động từ tận cùng -e thì bỏ e (decorate → decoration). Có khi thêm -ation (invite → invitation, transport → transportation).",ex:["pollution","decoration","celebration"]},
 "-sion":{vi:"sự …, việc … (biến động từ thành danh từ)",from:"v",to:"n",rule:"Hay gặp với động từ tận cùng -de, -ss, -se: decide → decision, discuss → discussion, revise → revision.",ex:["decision","discussion","revision"]},
 "-ment":{vi:"sự …, việc … (biến động từ thành danh từ)",from:"v",to:"n",rule:"Thường giữ nguyên động từ rồi thêm -ment (enjoy → enjoyment, excite → excitement).",ex:["enjoyment","excitement","development"]},
 "-able":{vi:"có thể …, dễ …",from:"v",to:"adj",rule:"Động từ tận cùng -e thường bỏ e (value → valuable).",ex:["comfortable","affordable","enjoyable"]},
 "-ous":{vi:"có tính chất …, nhiều …",from:"n",to:"adj",rule:"Tận cùng -e thường bỏ e (fame → famous, nerve → nervous).",ex:["famous","dangerous","mountainous"]},
 "-al":{vi:"thuộc về …, liên quan đến …",from:"n",to:"adj",rule:"Tận cùng -e thì bỏ e (nature → natural).",ex:["natural","traditional","personal"]},
 "-ive":{vi:"có tính …, hay …",from:"v",to:"adj",rule:"Tận cùng -e thì bỏ e (create → creative).",ex:["creative","attractive","active"]},
 "-er":{vi:"người làm việc …, vật dùng để …",from:"v",to:"n",rule:"Tận cùng -e chỉ thêm -r (write → writer). Đôi khi từ danh từ: village → villager.",ex:["teacher","singer","owner"]},
 "-or":{vi:"người làm việc …",from:"v",to:"n",rule:"Một số từ dùng -or chứ không dùng -er: visitor, actor, inventor, creator.",ex:["visitor","actor","inventor"]},
 "-y":{vi:"có nhiều …, đầy …",from:"n",to:"adj",rule:"Tận cùng -e thì bỏ e (noise → noisy).",ex:["noisy","lucky","rainy","healthy"]},
 "-ed":{vi:"cảm thấy … (tả cảm xúc của người); hoặc: có …, bị …",from:"v",to:"adj",rule:"Người cảm thấy → -ed (I am bored). Tận cùng -e chỉ thêm -d (excite → excited).",ex:["excited","interested","crowded","talented"]},
 "-ing":{vi:"gây ra cảm giác … (tả người/vật làm mình thấy thế)",from:"v",to:"adj",rule:"Vật/việc gây cảm giác → -ing (The film is boring). Tận cùng -e thì bỏ e (amaze → amazing).",ex:["exciting","interesting","boring"]},
 "-en":{vi:"làm cho … hơn (tạo động từ); làm bằng … (tạo tính từ)",from:"adj",to:"v",rule:"wide → widen (bỏ e trùng), short → shorten; wood → wooden (làm bằng gỗ).",ex:["widen","shorten","wooden"]},
 "un-":{vi:"không, trái với",from:"adj",to:"adj",rule:"Hay đi với tính từ: unhappy, unfriendly, unlucky, uncomfortable. Không đổi chính tả từ gốc.",ex:["unhappy","unfriendly","unlucky"]},
 "dis-":{vi:"không, ngược lại",from:"v",to:"v",rule:"Hay đi với động từ: dislike, disagree, disappear; và vài tính từ: dishonest.",ex:["dislike","disagree","disappear"]},
 "in-":{vi:"không",from:"adj",to:"adj",rule:"Dùng với nhiều tính từ: inconvenient, incorrect, inexpensive, incomplete.",ex:["inconvenient","incorrect","inexpensive"]},
 "im-":{vi:"không",from:"adj",to:"adj",rule:"Dùng thay in- khi từ gốc bắt đầu bằng p, m, b: impossible, impolite, impatient, imperfect.",ex:["impossible","impolite","impatient"]},
 /* phụ tố chưa học: chỉ để tra họ từ */
 "-ic":{vi:"thuộc về …, có tính …",from:"n",to:"adj",rule:"fantasy → fantastic, history → historic.",ex:["fantastic","historic"],extra:true},
 "-ence":{vi:"sự … (danh từ của tính từ -ent)",from:"adj",to:"n",rule:"-ent → -ence: convenient → convenience, different → difference.",ex:["convenience","difference","patience"],extra:true},
 "-ance":{vi:"sự … (danh từ của tính từ -ant)",from:"adj",to:"n",rule:"-ant → -ance: significant → significance.",ex:["significance"],extra:true},
 "-ent":{vi:"có tính …",from:"v",to:"adj",rule:"differ → different.",ex:["different"],extra:true},
 "-ity":{vi:"sự …, cái …",from:"v",to:"n",rule:"facility (cơ sở vật chất).",ex:["facility"],extra:true},
 "-ate":{vi:"có …",from:"n",to:"adj",rule:"fortune → fortunate (bỏ e).",ex:["fortunate"],extra:true},
 "-ship":{vi:"tình …, mối quan hệ …",from:"n",to:"n",rule:"friend → friendship.",ex:["friendship"],extra:true}
};

const WFAM={
 "beauty":{forms:[{w:"beauty",pos:"n",vi:"vẻ đẹp"},{w:"beautiful",pos:"adj",vi:"đẹp",aff:"-ful"},{w:"beautifully",pos:"adv",vi:"một cách đẹp đẽ",aff:"-ly"}]},
 "delicious":{forms:[{w:"delicious",pos:"adj",vi:"ngon"},{w:"deliciously",pos:"adv",vi:"một cách ngon lành",aff:"-ly"}]},
 "care":{forms:[{w:"care",pos:"n",vi:"sự cẩn thận, sự chăm sóc"},{w:"careful",pos:"adj",vi:"cẩn thận",aff:"-ful"},{w:"carefully",pos:"adv",vi:"một cách cẩn thận",aff:"-ly"},{w:"careless",pos:"adj",vi:"bất cẩn, cẩu thả",aff:"-less"},{w:"carelessly",pos:"adv",vi:"một cách cẩu thả",aff:"-ly"}]},
 "convenient":{forms:[{w:"convenient",pos:"adj",vi:"thuận tiện, tiện lợi"},{w:"convenience",pos:"n",vi:"sự tiện lợi",aff:"-ence"},{w:"conveniently",pos:"adv",vi:"một cách tiện lợi",aff:"-ly"},{w:"inconvenient",pos:"adj",vi:"bất tiện",aff:"in-"},{w:"inconvenience",pos:"n",vi:"sự bất tiện",aff:"in-"}]},
 "festival":{forms:[{w:"festival",pos:"n",vi:"lễ hội"},{w:"festive",pos:"adj",vi:"(không khí) lễ hội, vui tươi",irr:true}]},
 "wonder":{forms:[{w:"wonder",pos:"n",vi:"kỳ quan; điều kỳ diệu"},{w:"wonderful",pos:"adj",vi:"tuyệt vời",aff:"-ful"},{w:"wonderfully",pos:"adv",vi:"một cách tuyệt vời",aff:"-ly"}]},
 "colour":{forms:[{w:"colour",pos:"n",vi:"màu sắc"},{w:"colourful",pos:"adj",vi:"nhiều màu sắc, sặc sỡ",aff:"-ful"},{w:"colourfully",pos:"adv",vi:"một cách sặc sỡ",aff:"-ly"},{w:"coloured",pos:"adj",vi:"có màu",aff:"-ed"}],alt:{"colour":"color","colourful":"colorful","colourfully":"colorfully","coloured":"colored"}},
 "good":{forms:[{w:"good",pos:"adj",vi:"tốt, giỏi"},{w:"well",pos:"adv",vi:"tốt, giỏi (trạng từ)",irr:true}]},
 "tradition":{forms:[{w:"tradition",pos:"n",vi:"truyền thống"},{w:"traditional",pos:"adj",vi:"(thuộc) truyền thống",aff:"-al"},{w:"traditionally",pos:"adv",vi:"theo truyền thống",aff:"-ly"}]},
 "fame":{forms:[{w:"fame",pos:"n",vi:"danh tiếng"},{w:"famous",pos:"adj",vi:"nổi tiếng",aff:"-ous"}]},
 "noise":{forms:[{w:"noise",pos:"n",vi:"tiếng ồn"},{w:"noisy",pos:"adj",vi:"ồn ào",aff:"-y"},{w:"noisily",pos:"adv",vi:"một cách ồn ào",aff:"-ly"}]},
 "pollute":{forms:[{w:"pollute",pos:"v",vi:"làm ô nhiễm"},{w:"pollution",pos:"n",vi:"sự ô nhiễm",aff:"-tion"},{w:"polluted",pos:"adj",vi:"bị ô nhiễm",aff:"-ed"}]},
 "history":{forms:[{w:"history",pos:"n",vi:"lịch sử"},{w:"historic",pos:"adj",vi:"có tính lịch sử, cổ kính",aff:"-ic"},{w:"historical",pos:"adj",vi:"(thuộc về) lịch sử",aff:"-al"}]},
 "like":{forms:[{w:"like",pos:"v",vi:"thích"},{w:"dislike",pos:"v",vi:"không thích",aff:"dis-"}]},
 "busy":{forms:[{w:"busy",pos:"adj",vi:"bận rộn; đông đúc"},{w:"busily",pos:"adv",vi:"một cách bận rộn",aff:"-ly"}]},
 "fantasy":{forms:[{w:"fantasy",pos:"n",vi:"sự tưởng tượng"},{w:"fantastic",pos:"adj",vi:"tuyệt vời",aff:"-ic"}]},
 "incredible":{forms:[{w:"incredible",pos:"adj",vi:"khó tin, tuyệt vời"},{w:"incredibly",pos:"adv",vi:"thật khó tin là; cực kỳ",aff:"-ly"}]},
 "congest":{forms:[{w:"congest",pos:"v",vi:"làm tắc nghẽn"},{w:"congested",pos:"adj",vi:"tắc nghẽn",aff:"-ed"},{w:"congestion",pos:"n",vi:"sự tắc nghẽn",aff:"-tion"}]},
 "suit":{forms:[{w:"suit",pos:"v",vi:"hợp với"},{w:"suitable",pos:"adj",vi:"phù hợp",aff:"-able"},{w:"unsuitable",pos:"adj",vi:"không phù hợp",aff:"un-"}]},
 "significant":{forms:[{w:"significant",pos:"adj",vi:"quan trọng, đáng kể"},{w:"significance",pos:"n",vi:"tầm quan trọng",aff:"-ance"},{w:"significantly",pos:"adv",vi:"một cách đáng kể",aff:"-ly"}]},
 "facilitate":{forms:[{w:"facilitate",pos:"v",vi:"làm cho dễ dàng"},{w:"facility",pos:"n",vi:"cơ sở vật chất (thường dùng số nhiều: facilities)",aff:"-ity"}]},
 "relax":{forms:[{w:"relax",pos:"v",vi:"thư giãn"},{w:"relaxed",pos:"adj",vi:"thấy thư thái",aff:"-ed"},{w:"relaxing",pos:"adj",vi:"làm người ta thư giãn",aff:"-ing"},{w:"relaxation",pos:"n",vi:"sự thư giãn",aff:"-tion"}]},
 "crowd":{forms:[{w:"crowd",pos:"n",vi:"đám đông"},{w:"crowded",pos:"adj",vi:"đông đúc",aff:"-ed"}]},
 "create":{forms:[{w:"create",pos:"v",vi:"tạo ra, sáng tạo"},{w:"creative",pos:"adj",vi:"sáng tạo",aff:"-ive"},{w:"creation",pos:"n",vi:"sự sáng tạo; tác phẩm",aff:"-tion"},{w:"creator",pos:"n",vi:"người tạo ra",aff:"-or"}]},
 "peace":{forms:[{w:"peace",pos:"n",vi:"hoà bình, sự yên bình"},{w:"peaceful",pos:"adj",vi:"yên bình",aff:"-ful"},{w:"peacefully",pos:"adv",vi:"một cách yên bình",aff:"-ly"}]},
 "fortune":{forms:[{w:"fortune",pos:"n",vi:"vận may"},{w:"fortunate",pos:"adj",vi:"may mắn",aff:"-ate"},{w:"fortunately",pos:"adv",vi:"may mắn là",aff:"-ly"},{w:"unfortunate",pos:"adj",vi:"không may",aff:"un-"},{w:"unfortunately",pos:"adv",vi:"không may là",aff:"un-"}]},
 "talent":{forms:[{w:"talent",pos:"n",vi:"tài năng"},{w:"talented",pos:"adj",vi:"có tài",aff:"-ed"}]},
 "wide":{forms:[{w:"wide",pos:"adj",vi:"rộng"},{w:"widen",pos:"v",vi:"mở rộng, làm rộng ra",aff:"-en"},{w:"widely",pos:"adv",vi:"rộng rãi",aff:"-ly"}]},
 "behave":{forms:[{w:"behave",pos:"v",vi:"cư xử"},{w:"behaviour",pos:"n",vi:"cách cư xử, hành vi",irr:true}],alt:{"behaviour":"behavior"}},
 "hope":{forms:[{w:"hope",pos:"v",vi:"hy vọng"},{w:"hopeful",pos:"adj",vi:"đầy hy vọng",aff:"-ful"},{w:"hopefully",pos:"adv",vi:"hy vọng là",aff:"-ly"},{w:"hopeless",pos:"adj",vi:"tuyệt vọng, vô vọng",aff:"-less"}]},
 "differ":{forms:[{w:"differ",pos:"v",vi:"khác"},{w:"different",pos:"adj",vi:"khác, khác nhau",aff:"-ent"},{w:"difference",pos:"n",vi:"sự khác nhau",aff:"-ence"},{w:"differently",pos:"adv",vi:"một cách khác",aff:"-ly"}]},
 "decorate":{forms:[{w:"decorate",pos:"v",vi:"trang trí"},{w:"decoration",pos:"n",vi:"đồ trang trí, việc trang trí",aff:"-tion"},{w:"decorative",pos:"adj",vi:"để trang trí",aff:"-ive"}]},
 "danger":{forms:[{w:"danger",pos:"n",vi:"mối nguy hiểm"},{w:"dangerous",pos:"adj",vi:"nguy hiểm",aff:"-ous"},{w:"dangerously",pos:"adv",vi:"một cách nguy hiểm",aff:"-ly"}]},
 "nature":{forms:[{w:"nature",pos:"n",vi:"thiên nhiên"},{w:"natural",pos:"adj",vi:"(thuộc) tự nhiên",aff:"-al"},{w:"naturally",pos:"adv",vi:"một cách tự nhiên",aff:"-ly"}]},
 "amaze":{forms:[{w:"amaze",pos:"v",vi:"làm kinh ngạc"},{w:"amazed",pos:"adj",vi:"thấy kinh ngạc",aff:"-ed"},{w:"amazing",pos:"adj",vi:"kỳ thú, tuyệt vời",aff:"-ing"},{w:"amazingly",pos:"adv",vi:"một cách đáng kinh ngạc",aff:"-ly"}]},
 "use":{forms:[{w:"use",pos:"v",vi:"dùng, sử dụng"},{w:"useful",pos:"adj",vi:"có ích",aff:"-ful"},{w:"useless",pos:"adj",vi:"vô dụng",aff:"-less"}]},
 "help":{forms:[{w:"help",pos:"v",vi:"giúp đỡ"},{w:"helpful",pos:"adj",vi:"có ích, hay giúp đỡ",aff:"-ful"},{w:"helper",pos:"n",vi:"người giúp đỡ",aff:"-er"}]},
 "success":{forms:[{w:"success",pos:"n",vi:"sự thành công"},{w:"succeed",pos:"v",vi:"thành công",irr:true},{w:"successful",pos:"adj",vi:"thành công",aff:"-ful"},{w:"successfully",pos:"adv",vi:"một cách thành công",aff:"-ly"}]},
 "friend":{forms:[{w:"friend",pos:"n",vi:"bạn"},{w:"friendly",pos:"adj",vi:"thân thiện",aff:"-ly"},{w:"unfriendly",pos:"adj",vi:"không thân thiện",aff:"un-"},{w:"friendship",pos:"n",vi:"tình bạn",aff:"-ship"}]},
 "easy":{forms:[{w:"easy",pos:"adj",vi:"dễ"},{w:"easily",pos:"adv",vi:"một cách dễ dàng",aff:"-ly"}]},
 "perfect":{forms:[{w:"perfect",pos:"adj",vi:"hoàn hảo"},{w:"perfectly",pos:"adv",vi:"một cách hoàn hảo",aff:"-ly"},{w:"imperfect",pos:"adj",vi:"không hoàn hảo",aff:"im-"}]},
 "luck":{forms:[{w:"luck",pos:"n",vi:"sự may mắn"},{w:"lucky",pos:"adj",vi:"may mắn",aff:"-y"},{w:"luckily",pos:"adv",vi:"may mắn là",aff:"-ly"},{w:"unlucky",pos:"adj",vi:"không may, xui",aff:"un-"}]},
 "nice":{forms:[{w:"nice",pos:"adj",vi:"tốt, dễ chịu"},{w:"nicely",pos:"adv",vi:"một cách dễ chịu, tử tế",aff:"-ly"}]},
 "happy":{forms:[{w:"happy",pos:"adj",vi:"vui, hạnh phúc"},{w:"happily",pos:"adv",vi:"một cách vui vẻ",aff:"-ly"},{w:"happiness",pos:"n",vi:"niềm hạnh phúc",aff:"-ness"},{w:"unhappy",pos:"adj",vi:"không vui, buồn",aff:"un-"}]},
 "comfort":{forms:[{w:"comfort",pos:"n",vi:"sự thoải mái"},{w:"comfortable",pos:"adj",vi:"thoải mái, êm",aff:"-able"},{w:"comfortably",pos:"adv",vi:"một cách thoải mái",aff:"-ly"},{w:"uncomfortable",pos:"adj",vi:"không thoải mái",aff:"un-"}]},
 "afford":{forms:[{w:"afford",pos:"v",vi:"có đủ tiền (mua)"},{w:"affordable",pos:"adj",vi:"giá phải chăng",aff:"-able"}]},
 "mountain":{forms:[{w:"mountain",pos:"n",vi:"núi"},{w:"mountainous",pos:"adj",vi:"có nhiều núi",aff:"-ous"}]},
 "transport":{forms:[{w:"transport",pos:"v",vi:"chở, vận chuyển (danh từ: phương tiện đi lại)"},{w:"transportation",pos:"n",vi:"sự vận chuyển, giao thông",aff:"-tion"}]},
 "person":{forms:[{w:"person",pos:"n",vi:"người"},{w:"personal",pos:"adj",vi:"cá nhân, riêng tư",aff:"-al"},{w:"personally",pos:"adv",vi:"về phần mình",aff:"-ly"}]},
 "visit":{forms:[{w:"visit",pos:"v",vi:"thăm"},{w:"visitor",pos:"n",vi:"khách tham quan",aff:"-or"}]},
 "village":{forms:[{w:"village",pos:"n",vi:"làng"},{w:"villager",pos:"n",vi:"dân làng",aff:"-er"}]},
 "own":{forms:[{w:"own",pos:"v",vi:"sở hữu"},{w:"owner",pos:"n",vi:"chủ, người sở hữu",aff:"-er"}]},
 "enjoy":{forms:[{w:"enjoy",pos:"v",vi:"thích, tận hưởng"},{w:"enjoyable",pos:"adj",vi:"thú vị, vui",aff:"-able"},{w:"enjoyment",pos:"n",vi:"niềm vui thích",aff:"-ment"}]},
 "attract":{forms:[{w:"attract",pos:"v",vi:"thu hút"},{w:"attraction",pos:"n",vi:"điểm thu hút, sự thu hút",aff:"-tion"},{w:"attractive",pos:"adj",vi:"hấp dẫn",aff:"-ive"}]},
 "excite":{forms:[{w:"excite",pos:"v",vi:"làm háo hức"},{w:"excited",pos:"adj",vi:"thấy háo hức",aff:"-ed"},{w:"exciting",pos:"adj",vi:"thú vị, sôi động",aff:"-ing"},{w:"excitement",pos:"n",vi:"sự háo hức",aff:"-ment"}]},
 "interest":{forms:[{w:"interest",pos:"n",vi:"sự quan tâm, sở thích"},{w:"interested",pos:"adj",vi:"thấy thích, quan tâm",aff:"-ed"},{w:"interesting",pos:"adj",vi:"thú vị",aff:"-ing"}]},
 "bore":{forms:[{w:"bore",pos:"v",vi:"làm chán"},{w:"bored",pos:"adj",vi:"thấy chán",aff:"-ed"},{w:"boring",pos:"adj",vi:"chán, tẻ nhạt",aff:"-ing"}]},
 "surprise":{forms:[{w:"surprise",pos:"n",vi:"sự ngạc nhiên"},{w:"surprised",pos:"adj",vi:"thấy ngạc nhiên",aff:"-ed"},{w:"surprising",pos:"adj",vi:"đáng ngạc nhiên",aff:"-ing"}]},
 "tire":{forms:[{w:"tire",pos:"v",vi:"làm mệt"},{w:"tired",pos:"adj",vi:"thấy mệt",aff:"-ed"},{w:"tiring",pos:"adj",vi:"gây mệt",aff:"-ing"}]},
 "celebrate":{forms:[{w:"celebrate",pos:"v",vi:"ăn mừng, tổ chức (lễ)"},{w:"celebration",pos:"n",vi:"lễ kỷ niệm, sự ăn mừng",aff:"-tion"}]},
 "invite":{forms:[{w:"invite",pos:"v",vi:"mời"},{w:"invitation",pos:"n",vi:"lời mời, thiệp mời",aff:"-tion"}]},
 "educate":{forms:[{w:"educate",pos:"v",vi:"giáo dục"},{w:"education",pos:"n",vi:"sự giáo dục, việc học",aff:"-tion"},{w:"educational",pos:"adj",vi:"có tính giáo dục",aff:"-al"}]},
 "develop":{forms:[{w:"develop",pos:"v",vi:"phát triển"},{w:"development",pos:"n",vi:"sự phát triển",aff:"-ment"}]},
 "announce":{forms:[{w:"announce",pos:"v",vi:"thông báo"},{w:"announcement",pos:"n",vi:"lời thông báo",aff:"-ment"}]},
 "entertain":{forms:[{w:"entertain",pos:"v",vi:"giải trí, làm vui"},{w:"entertainment",pos:"n",vi:"sự giải trí",aff:"-ment"}]},
 "agree":{forms:[{w:"agree",pos:"v",vi:"đồng ý"},{w:"disagree",pos:"v",vi:"không đồng ý",aff:"dis-"},{w:"agreement",pos:"n",vi:"sự đồng ý",aff:"-ment"}]},
 "appear":{forms:[{w:"appear",pos:"v",vi:"xuất hiện"},{w:"disappear",pos:"v",vi:"biến mất",aff:"dis-"}]},
 "honest":{forms:[{w:"honest",pos:"adj",vi:"trung thực"},{w:"honestly",pos:"adv",vi:"một cách trung thực",aff:"-ly"},{w:"dishonest",pos:"adj",vi:"không trung thực",aff:"dis-"}]},
 "kind":{forms:[{w:"kind",pos:"adj",vi:"tốt bụng"},{w:"kindly",pos:"adv",vi:"một cách tử tế",aff:"-ly"},{w:"kindness",pos:"n",vi:"lòng tốt",aff:"-ness"},{w:"unkind",pos:"adj",vi:"không tử tế",aff:"un-"}]},
 "polite":{forms:[{w:"polite",pos:"adj",vi:"lịch sự"},{w:"politely",pos:"adv",vi:"một cách lịch sự",aff:"-ly"},{w:"impolite",pos:"adj",vi:"bất lịch sự",aff:"im-"}]},
 "possible":{forms:[{w:"possible",pos:"adj",vi:"có thể"},{w:"possibly",pos:"adv",vi:"có lẽ",aff:"-ly"},{w:"impossible",pos:"adj",vi:"không thể",aff:"im-"}]},
 "patient":{forms:[{w:"patient",pos:"adj",vi:"kiên nhẫn"},{w:"patiently",pos:"adv",vi:"một cách kiên nhẫn",aff:"-ly"},{w:"patience",pos:"n",vi:"sự kiên nhẫn",aff:"-ence"},{w:"impatient",pos:"adj",vi:"thiếu kiên nhẫn",aff:"im-"}]},
 "correct":{forms:[{w:"correct",pos:"adj",vi:"đúng"},{w:"correctly",pos:"adv",vi:"một cách chính xác",aff:"-ly"},{w:"incorrect",pos:"adj",vi:"sai, không đúng",aff:"in-"}]},
 "complete":{forms:[{w:"complete",pos:"adj",vi:"đầy đủ, hoàn thành"},{w:"completely",pos:"adv",vi:"hoàn toàn",aff:"-ly"},{w:"incomplete",pos:"adj",vi:"chưa hoàn thành, còn thiếu",aff:"in-"}]},
 "expense":{forms:[{w:"expense",pos:"n",vi:"chi phí"},{w:"expensive",pos:"adj",vi:"đắt",aff:"-ive"},{w:"inexpensive",pos:"adj",vi:"rẻ, không đắt",aff:"in-"}]},
 "decide":{forms:[{w:"decide",pos:"v",vi:"quyết định"},{w:"decision",pos:"n",vi:"quyết định (danh từ)",aff:"-sion"}]},
 "discuss":{forms:[{w:"discuss",pos:"v",vi:"thảo luận"},{w:"discussion",pos:"n",vi:"cuộc thảo luận",aff:"-sion"}]},
 "revise":{forms:[{w:"revise",pos:"v",vi:"ôn tập"},{w:"revision",pos:"n",vi:"việc ôn tập",aff:"-sion"}]},
 "confuse":{forms:[{w:"confuse",pos:"v",vi:"làm bối rối"},{w:"confused",pos:"adj",vi:"thấy bối rối",aff:"-ed"},{w:"confusing",pos:"adj",vi:"khó hiểu, gây rối",aff:"-ing"},{w:"confusion",pos:"n",vi:"sự nhầm lẫn",aff:"-sion"}]},
 "teach":{forms:[{w:"teach",pos:"v",vi:"dạy"},{w:"teacher",pos:"n",vi:"giáo viên",aff:"-er"}]},
 "sing":{forms:[{w:"sing",pos:"v",vi:"hát"},{w:"singer",pos:"n",vi:"ca sĩ",aff:"-er"}]},
 "act":{forms:[{w:"act",pos:"v",vi:"diễn, hành động"},{w:"actor",pos:"n",vi:"diễn viên",aff:"-or"},{w:"active",pos:"adj",vi:"năng động, hoạt bát",aff:"-ive"}]},
 "invent":{forms:[{w:"invent",pos:"v",vi:"phát minh"},{w:"inventor",pos:"n",vi:"nhà phát minh",aff:"-or"},{w:"invention",pos:"n",vi:"phát minh (danh từ)",aff:"-tion"}]},
 "health":{forms:[{w:"health",pos:"n",vi:"sức khoẻ"},{w:"healthy",pos:"adj",vi:"khoẻ mạnh, tốt cho sức khoẻ",aff:"-y"},{w:"unhealthy",pos:"adj",vi:"không tốt cho sức khoẻ",aff:"un-"}]},
 "home":{forms:[{w:"home",pos:"n",vi:"nhà"},{w:"homeless",pos:"adj",vi:"vô gia cư",aff:"-less"}]},
 "wood":{forms:[{w:"wood",pos:"n",vi:"gỗ"},{w:"wooden",pos:"adj",vi:"bằng gỗ",aff:"-en"}]},
 "sharp":{forms:[{w:"sharp",pos:"adj",vi:"sắc, nhọn"},{w:"sharpen",pos:"v",vi:"gọt (bút chì), mài sắc",aff:"-en"},{w:"sharpener",pos:"n",vi:"cái gọt bút chì",aff:"-er"}]},
 "short":{forms:[{w:"short",pos:"adj",vi:"ngắn"},{w:"shorten",pos:"v",vi:"làm ngắn lại",aff:"-en"}]},
 "nerve":{forms:[{w:"nerve",pos:"n",vi:"thần kinh"},{w:"nervous",pos:"adj",vi:"lo lắng, hồi hộp",aff:"-ous"},{w:"nervously",pos:"adv",vi:"một cách lo lắng",aff:"-ly"}]},
 "travel":{forms:[{w:"travel",pos:"v",vi:"đi du lịch, đi lại"},{w:"traveller",pos:"n",vi:"khách du lịch, người đi xa",aff:"-er"}],alt:{"traveller":"traveler"}},
};

/* Câu luyện WFX. Nhãn lỗi chỉ lấy từ WFX_CAUSES. */
const _N2A="Dùng danh từ thay cho tính từ", _A2N="Dùng tính từ thay cho danh từ", _A2D="Dùng tính từ thay cho trạng từ", _D2A="Dùng trạng từ thay cho tính từ",
 _V2N="Dùng động từ thay cho danh từ", _N2V="Dùng danh từ thay cho động từ", _OPP="Không nhận ra ý trái nghĩa (cần tiền tố phủ định)", _PRE="Sai tiền tố phủ định",
 _SP="Sai chính tả khi thêm hậu tố", _EDING="Nhầm -ed và -ing", _PL="Thiếu -s số nhiều";

/* -ful */
P("WFX","The beach in Nha Trang is really ____ (beauty).",["beautiful"],"Sau is really cần tính từ. -ful = có, đầy → beautiful (đẹp). Nhớ y → i.",[["beauty",_N2A],["beautifully",_D2A],["beautyful",_SP]]);
P("WFX","You must be ____ (care) when you cross the street.",["careful"],"Sau be cần tính từ. -ful = có → careful (cẩn thận).",[["care",_N2A],["carefully",_D2A],["carefull",_SP]]);
P("WFX","The view from the top of Fansipan is ____ (wonder).",["wonderful"],"Sau is cần tính từ. -ful → wonderful (tuyệt vời).",[["wonder",_N2A],["wonderfully",_D2A]]);
P("WFX","At Tet, the flower market is full of ____ (colour) flowers.",["colourful","colorful"],"Trước danh từ flowers cần tính từ. -ful = nhiều → colourful (nhiều màu sắc).",[["colour",_N2A],["colourfully",_D2A],["colourfull",_SP]]);
P("WFX","A map is very ____ (use) when you visit a new city.",["useful"],"Sau very cần tính từ. -ful = có → useful (có ích).",[["use",_N2A],["usefull",_SP]]);
P("WFX","Thank you! Your advice is very ____ (help).",["helpful"],"Sau very cần tính từ. -ful → helpful (có ích).",[["help",_N2A],["helper",_N2A]]);
P("WFX","I hope you will be ____ (succeed) in the exam.",["successful"],"Sau will be cần tính từ. success + -ful → successful (thành công).",[["success",_N2A],["succeed",_N2A],["successfully",_D2A]]);
P("WFX","My village is quiet and ____ (peace) at night.",["peaceful"],"Sau quiet and cần thêm một tính từ. -ful → peaceful (yên bình).",[["peace",_N2A],["peacefully",_D2A]]);

/* -less */
P("WFX","Nam is ____ (care). He often leaves his books at school.",["careless"],"Hay để quên sách → ý xấu. -less = không có → careless (bất cẩn).",[["care",_N2A],["carelessly",_D2A]]);
P("WFX","This old phone is ____ (use). It doesn't work at all.",["useless"],"Điện thoại không chạy → -less = không có ích → useless (vô dụng).",[["use",_N2A],["useles",_SP]]);
P("WFX","Don't feel ____ (hope). You can do better next time.",["hopeless"],"Lời khuyên đừng thấy … → nghĩa xấu. -less → hopeless (tuyệt vọng).",[["hope",_N2A],["hopelessly",_D2A]]);
P("WFX","We give warm clothes to ____ (home) people in winter.",["homeless"],"Trước danh từ people cần tính từ. -less = không có → homeless (không có nhà).",[["homes",_N2A]]);
P("WFX","He writes ____ (careless), so his homework has many mistakes.",["carelessly"],"Sau động từ writes cần trạng từ. careless + -ly → carelessly (cẩu thả).",[["careless",_A2D],["carelesly",_SP]]);

/* -ly (tính từ → trạng từ) */
P("WFX","Mai dances ____ (beauty) at the school festival.",["beautifully"],"Sau động từ dances cần trạng từ. beautiful + -ly → beautifully.",[["beautiful",_A2D],["beautifuly",_SP]]);
P("WFX","My best friend plays badminton very ____ (good).",["well"],"Sau động từ plays cần trạng từ. good → well (bất quy tắc).",[["good",_A2D],["goodly",_SP]]);
P("WFX","I can do this exercise ____ (easy).",["easily"],"Sau động từ do cần trạng từ. easy → easily (y → i).",[["easy",_A2D],["easyly",_SP]]);
P("WFX","Mai speaks English ____ (perfect).",["perfectly"],"Sau động từ speaks (English) cần trạng từ → perfectly (hoàn hảo).",[["perfect",_A2D]]);
P("WFX","____ (luck), the bus is still at the bus stop.",["luckily"],"Đứng đầu câu, bổ nghĩa cả câu → trạng từ. lucky → luckily (y → i).",[["lucky",_A2D],["luckyly",_SP],["luck",_A2D]]);
P("WFX","Nam's sister always talks to us ____ (nice).",["nicely"],"Sau động từ talks cần trạng từ → nicely (dễ chịu, tử tế).",[["nice",_A2D]]);
P("WFX","The children laugh ____ (happy) when they get lucky money.",["happily"],"Sau động từ laugh cần trạng từ. happy → happily (y → i).",[["happy",_A2D],["happyly",_SP]]);
P("WFX","Don't ride your bike ____ (danger) on busy roads.",["dangerously"],"Sau ride your bike cần trạng từ. dangerous + -ly → dangerously.",[["dangerous",_A2D]]);
P("WFX","____ (fortune), it doesn't rain on the day of our trip.",["fortunately"],"Đứng đầu câu, bổ nghĩa cả câu → trạng từ. Trời không mưa là điều tốt → fortunately (may mắn là).",[["fortunate",_A2D],["fortune",_A2D]]);
P("WFX","____ (tradition), Vietnamese people visit their relatives at Tet.",["traditionally"],"Đứng đầu câu, có dấu phẩy → trạng từ. traditional + -ly → traditionally (theo truyền thống).",[["traditional",_A2D],["tradition",_A2D]]);
P("WFX","The new road makes travelling ____ (significant) faster.",["significantly"],"Bổ nghĩa cho faster → trạng từ. significant + -ly → significantly (đáng kể).",[["significant",_A2D],["significance",_A2D]]);
P("WFX","The view from the top of the tower is ____ (incredibly).",["incredible"],"Sau is cần tính từ, bỏ -ly → incredible (khó tin, tuyệt vời).",[["incredibly",_D2A]]);

/* -ly (danh từ → tính từ) */
P("WFX","The people in my neighbourhood are very ____ (friend).",["friendly"],"Sau are very cần tính từ. friend + -ly → friendly (thân thiện). Ở đây -ly tạo TÍNH từ.",[["friend",_N2A],["friends",_N2A]]);

/* -ness */
P("WFX","Money cannot buy ____ (happy).",["happiness"],"Sau động từ buy cần danh từ. happy + -ness → happiness (y → i).",[["happy",_A2N],["happyness",_SP]]);
P("WFX","Thank you for your ____ (kind).",["kindness"],"Sau your cần danh từ. kind + -ness → kindness (lòng tốt).",[["kind",_A2N],["kindly",_A2N]]);
P("WFX","Her ____ (kind) makes everyone in class love her.",["kindness"],"Sau Her cần danh từ → kindness (lòng tốt).",[["kind",_A2N]]);
P("WFX","Tet brings ____ (happy) to every family.",["happiness"],"Sau động từ brings cần danh từ → happiness (niềm hạnh phúc).",[["happy",_A2N],["happily",_A2N],["happyness",_SP]]);

/* -tion */
P("WFX","We should not throw rubbish into rivers. It causes ____ (polluted).",["pollution"],"Sau causes cần danh từ. pollute → pollution (-tion = sự …).",[["polluted",_A2N],["pollute",_V2N]]);
P("WFX","We buy peach blossoms for ____ (decorate) at Tet.",["decoration","decorations"],"Sau for cần danh từ. decorate → decoration (bỏ e, thêm -tion).",[["decorate",_V2N],["decorative",_A2N],["decoratetion",_SP]]);
P("WFX","Tet is the biggest ____ (celebrate) of the year in Viet Nam.",["celebration"],"Sau the biggest cần danh từ. celebrate → celebration (bỏ e, thêm -tion).",[["celebrate",_V2N]]);
P("WFX","Thanks for the ____ (invite) to your birthday party!",["invitation"],"Sau the cần danh từ. invite → invitation (lời mời).",[["invite",_V2N],["invition",_SP]]);
P("WFX","Ha Long Bay is a famous tourist ____ (attract).",["attraction"],"Sau tourist cần danh từ. attract + -tion → attraction (điểm thu hút).",[["attract",_V2N],["attractive",_A2N]]);
P("WFX","The telephone is a great ____ (invent).",["invention"],"Sau a great cần danh từ (vật). invent + -tion → invention (phát minh).",[["invent",_V2N],["inventor",_V2N]]);
P("WFX","Traffic ____ (congest) is a big problem in my city.",["congestion"],"Sau Traffic cần danh từ: traffic congestion (tắc đường). -tion = sự …",[["congest",_V2N],["congested",_A2N]]);

/* -sion */
P("WFX","Choosing a new school is a big ____ (decide).",["decision"],"Sau a big cần danh từ. decide → decision (-sion).",[["decide",_V2N],["decition",_SP]]);
P("WFX","Our class is having a ____ (discuss) about the school trip.",["discussion"],"Sau a cần danh từ. discuss + -sion → discussion.",[["discuss",_V2N],["discution",_SP]]);
P("WFX","We need a lot of ____ (revise) before the end-of-term test.",["revision"],"Sau a lot of cần danh từ. revise → revision (bỏ e, thêm -sion).",[["revise",_V2N],["revition",_SP]]);
P("WFX","There is some ____ (confuse) about the time of the party.",["confusion"],"Sau some cần danh từ. confuse → confusion (bỏ e, thêm -sion).",[["confuse",_V2N],["confused",_A2N],["confusing",_A2N]]);

/* -ment */
P("WFX","Reading gives me a lot of ____ (enjoy).",["enjoyment"],"Sau a lot of cần danh từ. enjoy + -ment → enjoyment.",[["enjoy",_V2N],["enjoyable",_A2N]]);
P("WFX","We can feel the ____ (excite) in the streets before Tet.",["excitement"],"Sau the cần danh từ. excite + -ment → excitement (giữ e).",[["excite",_V2N],["excited",_A2N],["excitment",_SP]]);
P("WFX","The ____ (develop) of our town brings more jobs.",["development"],"Sau The cần danh từ. develop + -ment → development.",[["develop",_V2N],["developement",_SP]]);
P("WFX","Listen! The head teacher is making an important ____ (announce).",["announcement"],"Sau an important cần danh từ. announce + -ment → announcement.",[["announce",_V2N]]);
P("WFX","There are many kinds of ____ (entertain) in the city centre.",["entertainment"],"Sau kinds of cần danh từ. entertain + -ment → entertainment (giải trí).",[["entertain",_V2N]]);

/* -able */
P("WFX","This sofa is big and very ____ (comfort).",["comfortable"],"Sau very cần tính từ. comfort + -able → comfortable (thoải mái).",[["comfort",_N2A],["comfortably",_D2A]]);
P("WFX","Food at the village market is cheap and ____ (afford).",["affordable"],"Sau cheap and cần tính từ. afford + -able → affordable (giá phải chăng).",[["afford",_N2A]]);
P("WFX","Our trip to Da Lat is very ____ (enjoy).",["enjoyable"],"Sau very cần tính từ. enjoy + -able → enjoyable (thú vị).",[["enjoyment",_N2A],["enjoy",_N2A]]);
P("WFX","This park is very ____ (suit) for family picnics.",["suitable"],"Sau very cần tính từ. suit + -able → suitable (phù hợp).",[["suit",_N2A]]);

/* -ous */
P("WFX","Hoi An is ____ (fame) for its old houses and lanterns.",["famous"],"Sau is cần tính từ: be famous for (nổi tiếng về). fame → famous (bỏ e).",[["fame",_N2A],["fameous",_SP]]);
P("WFX","The road near my school is ____ (danger) for children.",["dangerous"],"Sau is cần tính từ. danger + -ous → dangerous.",[["danger",_N2A],["dangerously",_D2A]]);
P("WFX","Sa Pa is a ____ (mountain) area in the north of Viet Nam.",["mountainous"],"Trước danh từ area cần tính từ. mountain + -ous → mountainous (có nhiều núi).",[["mountain",_N2A]]);
P("WFX","I always feel ____ (nerve) before a big test.",["nervous"],"Sau feel cần tính từ. nerve → nervous (bỏ e, thêm -ous).",[["nerve",_N2A],["nervously",_D2A]]);

/* -al */
P("WFX","Banh chung is a ____ (tradition) food at Tet.",["traditional"],"Trước danh từ food cần tính từ. tradition + -al → traditional.",[["tradition",_N2A],["traditionally",_D2A]]);
P("WFX","We visit many ____ (history) places in Hue.",["historic","historical"],"Trước danh từ places cần tính từ → historic / historical.",[["history",_N2A]]);
P("WFX","Please don't ask about her age. It's a ____ (person) question.",["personal"],"Trước danh từ question cần tính từ. person + -al → personal (riêng tư).",[["person",_N2A]]);
P("WFX","We watch ____ (educate) programmes about animals on TV.",["educational"],"Trước danh từ programmes cần tính từ. education + -al → educational.",[["education",_N2A]]);
P("WFX","Cuc Phuong is famous for its ____ (nature) beauty.",["natural"],"Trước danh từ beauty cần tính từ. nature → natural (bỏ e, thêm -al).",[["nature",_N2A],["naturally",_D2A]]);

/* -ive */
P("WFX","Our art teacher is very ____ (create). She has many new ideas.",["creative"],"Sau very cần tính từ. create → creative (bỏ e, thêm -ive).",[["creation",_N2A],["createive",_SP]]);
P("WFX","The new park is ____ (attract) to young people.",["attractive"],"Sau is cần tính từ. attract + -ive → attractive (hấp dẫn).",[["attraction",_N2A]]);
P("WFX","My grandpa is 80, but he is still very ____ (act).",["active"],"Sau very cần tính từ. act + -ive → active (năng động).",[["actor",_N2A]]);
P("WFX","Hotels in the city centre are very ____ (expense).",["expensive"],"Sau very cần tính từ. expense → expensive (bỏ e, thêm -ive).",[["expense",_N2A]]);
P("WFX","Mum puts some ____ (decorate) lights on the kumquat tree.",["decorative"],"Trước danh từ lights cần tính từ. decorate → decorative (bỏ e, thêm -ive).",[["decoration",_N2A],["decorate",_N2A]]);

/* -er */
P("WFX","My English ____ (teach) gives us a lot of homework.",["teacher"],"Sau My English cần danh từ chỉ người. teach + -er → teacher.",[["teach",_V2N]]);
P("WFX","My sister wants to be a famous ____ (sing).",["singer"],"Sau a famous cần danh từ chỉ người. sing + -er → singer.",[["sing",_V2N],["song",_V2N]]);
P("WFX","The ____ (own) of this shop is very friendly.",["owner"],"Sau The cần danh từ chỉ người. own + -er → owner (chủ).",[["own",_V2N]]);
P("WFX","The ____ (village) here grow rice and keep buffaloes.",["villagers"],"Sau The cần danh từ chỉ người; động từ grow → số nhiều. village + -er + s → villagers.",[["villager",_PL],["village",_PL]]);
P("WFX","Can I borrow your pencil ____ (sharp)?",["sharpener"],"Sau your pencil cần danh từ chỉ vật. sharpen + -er → sharpener (cái gọt bút chì).",[["sharpen",_V2N],["sharp",_A2N]]);
P("WFX","Hoi An welcomes many ____ (travel) from around the world.",["travellers","travelers"],"Sau many cần danh từ số nhiều. travel + -er → traveller (Anh-Anh gấp đôi l).",[["traveller",_PL],["traveler",_PL],["travel",_V2N]]);
P("WFX","Grandma says my brother is a good ____ (help) in the kitchen.",["helper"],"Sau a good cần danh từ chỉ người. help + -er → helper (người phụ giúp).",[["help",_V2N],["helpful",_A2N]]);

/* -or */
P("WFX","Thousands of ____ (visit) come to Hoi An every year.",["visitors"],"Sau Thousands of cần danh từ số nhiều. visit + -or + s → visitors.",[["visitor",_PL],["visiters",_SP],["visits",_V2N]]);
P("WFX","Tom Hanks is my favourite ____ (act).",["actor"],"Sau my favourite cần danh từ chỉ người. act + -or → actor (diễn viên).",[["acter",_SP],["act",_V2N]]);
P("WFX","Thomas Edison is a famous ____ (invent).",["inventor"],"Sau a famous cần danh từ chỉ người. invent + -or → inventor.",[["inventer",_SP],["invention",_V2N]]);
P("WFX","Walt Disney is the ____ (create) of Mickey Mouse.",["creator"],"Sau the cần danh từ chỉ người. create → creator (bỏ e, thêm -or).",[["creater",_SP],["create",_V2N]]);

/* -y */
P("WFX","My street is very ____ (noise) because of the traffic.",["noisy"],"Sau very cần tính từ. noise → noisy (bỏ e, thêm -y).",[["noise",_N2A],["noisey",_SP]]);
P("WFX","Red is a ____ (luck) colour at Tet.",["lucky"],"Trước danh từ colour cần tính từ. luck + -y → lucky.",[["luck",_N2A],["luckily",_D2A]]);
P("WFX","Vegetables and fruit are ____ (health) food.",["healthy"],"Trước danh từ food cần tính từ. health + -y → healthy.",[["health",_N2A],["healthily",_D2A]]);
P("WFX","Please don't be ____ (noise) in the library.",["noisy"],"Sau be cần tính từ. noise → noisy (bỏ e, thêm -y).",[["noise",_N2A],["noisily",_D2A],["noisey",_SP]]);

/* -ed */
P("WFX","Many big cities have ____ (pollute) air.",["polluted"],"Trước danh từ air cần tính từ. pollute + -d → polluted (bị ô nhiễm).",[["pollution",_N2A],["pollute",_N2A]]);
P("WFX","The roads in the city centre are ____ (congest) in the rush hour.",["congested"],"Sau are cần tính từ → congested (tắc nghẽn).",[["congestion",_N2A]]);
P("WFX","The market is always ____ (crowd) before Tet.",["crowded"],"Sau is always cần tính từ. crowd + -ed → crowded (đông đúc).",[["crowd",_N2A]]);
P("WFX","My cousin is a ____ (talent) young singer.",["talented"],"Trước young singer cần tính từ. talent + -ed → talented (có tài).",[["talent",_N2A]]);
P("WFX","After a long week, I feel ____ (relax) at the beach.",["relaxed"],"Người cảm thấy → -ed: relaxed (thư thái).",[["relaxing",_EDING],["relax",_N2A]]);
P("WFX","Tourists are ____ (amaze) at the rock columns of Ganh Da Dia.",["amazed"],"Người cảm thấy kinh ngạc → -ed: amazed.",[["amazing",_EDING]]);
P("WFX","The children are very ____ (excite) about the Tet holiday.",["excited"],"Người cảm thấy háo hức → -ed: excited.",[["exciting",_EDING],["excitement",_N2A]]);
P("WFX","I am ____ (interest) in Vietnamese history.",["interested"],"Người thấy thích → -ed: be interested in.",[["interesting",_EDING]]);
P("WFX","I am ____ (bore) because there is nothing to do.",["bored"],"Người cảm thấy chán → -ed: bored.",[["boring",_EDING]]);

/* -ing */
P("WFX","Listening to music is very ____ (relax).",["relaxing"],"Việc làm mình thư giãn → -ing: relaxing.",[["relaxed",_EDING]]);
P("WFX","The fireworks at Tet are ____ (amaze)!",["amazing"],"Pháo hoa gây cảm giác kinh ngạc → -ing: amazing.",[["amazed",_EDING],["amazeing",_SP]]);
P("WFX","The football match on TV is very ____ (excite).",["exciting"],"Trận đấu gây háo hức → -ing: exciting.",[["excited",_EDING],["exciteing",_SP]]);
P("WFX","This book about wild animals is very ____ (interest).",["interesting"],"Cuốn sách gây hứng thú → -ing: interesting.",[["interested",_EDING]]);
P("WFX","The film is so ____ (bore) that I fall asleep.",["boring"],"Bộ phim gây chán → -ing: boring.",[["bored",_EDING]]);
P("WFX","Climbing the mountain is ____ (tire), but the view is great.",["tiring"],"Việc leo núi gây mệt → -ing: tiring.",[["tired",_EDING],["tireing",_SP]]);
P("WFX","The map is ____ (confuse). I can't find the way.",["confusing"],"Tấm bản đồ gây khó hiểu → -ing: confusing.",[["confused",_EDING]]);
P("WFX","The news about the new school is very ____ (surprise).",["surprising"],"Tin tức gây ngạc nhiên → -ing: surprising.",[["surprised",_EDING]]);

/* -en */
P("WFX","They are going to ____ (wide) the road near my school.",["widen"],"Sau are going to cần động từ. wide + -en → widen (mở rộng). Chỉ một chữ e.",[["wide",_N2V],["wideen",_SP]]);
P("WFX","There is a small ____ (wood) table next to my bed.",["wooden"],"Trước danh từ table cần tính từ. wood + -en → wooden (bằng gỗ).",[["wood",_N2A]]);
P("WFX","I need a knife to ____ (sharp) my pencil.",["sharpen"],"Sau to cần động từ. sharp + -en → sharpen (gọt).",[["sharpener",_N2V],["sharp",_N2V]]);
P("WFX","Your story is too long. Please ____ (short) it.",["shorten"],"Đầu câu mệnh lệnh cần động từ. short + -en → shorten (làm ngắn lại).",[["short",_N2V],["shorter",_N2V]]);

/* un- */
P("WFX","Sandals are ____ (suit) for climbing mountains. Wear trainers!",["unsuitable"],"Khuyên đi giày khác → ý không phù hợp. un- + suitable → unsuitable.",[["suitable",_OPP],["insuitable",_PRE],["disuitable",_PRE]]);
P("WFX","The shopkeeper never smiles. He is ____ (friend).",["unfriendly"],"Không bao giờ cười → ý không thân thiện. un- + friendly → unfriendly.",[["friendly",_OPP],["disfriendly",_PRE]]);
P("WFX","Lan is ____ (happy) because she can't find her new bike.",["unhappy"],"Mất xe → buồn. un- + happy → unhappy.",[["happy",_OPP],["happiness",_N2A],["inhappy",_PRE]]);
P("WFX","These new shoes are too small and ____ (comfort).",["uncomfortable"],"Giày quá chật → không thoải mái. un- + comfortable.",[["comfortable",_OPP],["discomfortable",_PRE],["comfort",_N2A]]);
P("WFX","Don't eat too much fast food. It's ____ (health).",["unhealthy"],"Lời khuyên đừng ăn nhiều → không tốt cho sức khoẻ. un- + healthy.",[["healthy",_OPP],["health",_N2A]]);
P("WFX","I lost my wallet on the bus. It's really ____ (fortune).",["unfortunate"],"Mất ví → điều không may. un- + fortunate → unfortunate.",[["fortunate",_OPP],["unfortunately",_D2A],["infortunate",_PRE]]);
P("WFX","____ (fortune), the museum is closed on Mondays.",["unfortunately"],"Đứng đầu câu → trạng từ; bảo tàng đóng cửa là điều không may → unfortunately.",[["fortunately",_OPP],["unfortunate",_A2D]]);

/* dis- */
P("WFX","I ____ (like) cold weather, so winter is my least favourite season.",["dislike"],"Mùa ít thích nhất → ý ngược với like. dis- + like → dislike.",[["like",_OPP],["unlike",_PRE]]);
P("WFX","You say the city is quiet, but I ____ (agree). It's very noisy.",["disagree"],"Ý kiến ngược nhau → dis- + agree → disagree.",[["agree",_OPP],["unagree",_PRE]]);
P("WFX","Look! The sun ____ (appear) behind the clouds and it gets dark.",["disappears"],"Trời tối đi → mặt trời biến mất. dis- + appear, the sun → disappears.",[["appears",_OPP],["unappears",_PRE]]);
P("WFX","Don't trust him. He is ____ (honest) and often tells lies.",["dishonest"],"Hay nói dối → không trung thực. dis- + honest → dishonest.",[["honest",_OPP],["unhonest",_PRE]]);

/* in- */
P("WFX","There is no bus stop near my house. It's really ____ (convenient).",["inconvenient"],"Không có bến xe buýt → bất tiện. in- + convenient.",[["convenient",_OPP],["unconvenient",_PRE],["inconvenience",_N2A]]);
P("WFX","Your answer is ____ (correct). Please try again.",["incorrect"],"Phải làm lại → câu trả lời sai. in- + correct → incorrect.",[["correct",_OPP],["uncorrect",_PRE]]);
P("WFX","Street food is ____ (expensive), so you don't need much money.",["inexpensive"],"Không cần nhiều tiền → rẻ. in- + expensive → inexpensive.",[["expensive",_OPP],["unexpensive",_PRE]]);
P("WFX","Your homework is ____ (complete). You must do exercise 3, too.",["incomplete"],"Còn phải làm thêm bài 3 → chưa xong. in- + complete → incomplete.",[["complete",_OPP],["uncomplete",_PRE]]);

/* im- */
P("WFX","Nobody is perfect. We are all ____ (perfect).",["imperfect"],"Không ai hoàn hảo → im- + perfect → imperfect (perfect bắt đầu bằng p → im-).",[["perfect",_OPP],["unperfect",_PRE],["inperfect",_PRE]]);
P("WFX","It is ____ (polite) to talk with your mouth full.",["impolite"],"Vừa ăn vừa nói là bất lịch sự → im- + polite → impolite.",[["polite",_OPP],["unpolite",_PRE],["inpolite",_PRE]]);
P("WFX","We can't climb Fansipan in one hour. It's ____ (possible).",["impossible"],"Không làm được → im- + possible → impossible.",[["possible",_OPP],["unpossible",_PRE],["inpossible",_PRE]]);
P("WFX","Don't be so ____ (patient)! The bus will come soon.",["impatient"],"Khuyên đừng sốt ruột → im- + patient → impatient.",[["patient",_OPP],["unpatient",_PRE],["inpatient",_PRE]]);

/* danh từ ↔ tính từ, động từ ↔ danh từ, gốc */
P("WFX","My mum's spring rolls are always ____ (deliciously).",["delicious"],"Sau are always cần tính từ, bỏ -ly → delicious (ngon).",[["deliciously",_D2A]]);
P("WFX","Viet Nam has many interesting ____ (festive) in a year.",["festivals"],"Sau many interesting cần danh từ số nhiều → festivals.",[["festival",_PL],["festive",_A2N]]);
P("WFX","Ha Long Bay is one of the natural ____ (wonderful) of the world.",["wonders"],"Sau one of the natural cần danh từ số nhiều → wonders (kỳ quan).",[["wonder",_PL],["wonderful",_A2N]]);
P("WFX","Our trip to Phong Nha Cave is ____ (fantasy)!",["fantastic"],"Sau is cần tính từ → fantastic (tuyệt vời).",[["fantasy",_N2A]]);
P("WFX","Our new school has modern sports ____ (facilitate).",["facilities"],"Sau modern sports cần danh từ số nhiều → facilities (cơ sở vật chất).",[["facility",_PL],["facilitate",_V2N]]);
P("WFX","Students should ____ (behaviour) well in class.",["behave"],"Sau should cần động từ nguyên mẫu → behave (cư xử).",[["behaviour",_N2V],["behavior",_N2V]]);
P("WFX","Good ____ (behave) is important at school.",["behaviour","behavior"],"Sau tính từ Good cần danh từ → behaviour (cách cư xử).",[["behave",_V2N]]);
P("WFX","My house is very ____ (differ) from my friend's house.",["different"],"Sau very cần tính từ: be different from (khác với).",[["difference",_N2A]]);
P("WFX","What is the ____ (different) between a city and a village?",["difference"],"Sau the cần danh từ → difference (sự khác nhau).",[["different",_A2N]]);
P("WFX","Living near the market is very ____ (convenience) for my mum.",["convenient"],"Sau very cần tính từ → convenient (tiện lợi).",[["convenience",_N2A],["conveniently",_D2A]]);
P("WFX","We should protect ____ (natural) and keep our rivers clean.",["nature"],"Sau protect cần danh từ → nature (thiên nhiên).",[["natural",_A2N]]);
P("WFX","Many people come to Hue to learn about Vietnamese ____ (historic).",["history"],"Sau learn about Vietnamese cần danh từ → history (lịch sử).",[["historic",_A2N],["historical",_A2N]]);
P("WFX","Trucks ____ (transportation) vegetables to the city every day.",["transport"],"Sau chủ ngữ Trucks cần động từ → transport (chở).",[["transportation",_N2V],["transports",_N2V]]);
P("WFX","I really ____ (hopeful) to visit Ha Long Bay this summer.",["hope"],"Sau I really cần động từ → hope (hy vọng).",[["hopeful",_N2V]]);
P("WFX","Our class wants to ____ (decoration) the classroom for Tet.",["decorate"],"Sau wants to cần động từ nguyên mẫu → decorate.",[["decoration",_N2V]]);
P("WFX","Pupils must not ____ (pollution) the river near the school.",["pollute"],"Sau must not cần động từ nguyên mẫu → pollute.",[["pollution",_N2V],["polluted",_N2V]]);
P("WFX","My family can't ____ (affordable) a big house in the city centre.",["afford"],"Sau can't cần động từ nguyên mẫu → afford (có đủ tiền mua).",[["affordable",_N2V]]);
P("WFX","Ha Long Bay ____ (attraction) millions of tourists every year.",["attracts"],"Cần động từ; Ha Long Bay (số ít) → attracts.",[["attraction",_N2V],["attract",_N2V]]);
P("WFX","Our teacher always ____ (announcement) the test results on Friday.",["announces"],"Sau always cần động từ; Our teacher → announces.",[["announcement",_N2V],["announce",_N2V]]);
P("WFX","We ____ (celebration) Tet with our grandparents in the countryside.",["celebrate"],"Sau We cần động từ → celebrate.",[["celebration",_N2V],["celebrates",_N2V]]);
P("WFX","I sometimes ____ (decision) to walk to school with my friends.",["decide"],"Sau sometimes cần động từ → decide.",[["decision",_N2V]]);
P("WFX","Our new neighbours are very ____ (friendship).",["friendly"],"Sau very cần tính từ → friendly (thân thiện).",[["friendship",_N2A],["friend",_N2A]]);
P("WFX","Phuong is ____ (busily). She is doing her homework.",["busy"],"Sau is cần tính từ → busy (bận).",[["busily",_D2A]]);
P("WFX","Everyone should do exercise for good ____ (healthy).",["health"],"Sau tính từ good cần danh từ → health (sức khoẻ).",[["healthy",_A2N]]);
P("WFX","There is a lot of ____ (noisy) from the market every morning.",["noise"],"Sau a lot of cần danh từ → noise.",[["noisy",_A2N]]);
P("WFX","We wish you good ____ (lucky) in the new year!",["luck"],"Sau good cần danh từ: good luck (chúc may mắn).",[["lucky",_A2N]]);
P("WFX","My classmates and I ____ (revision) for the test every evening.",["revise"],"Sau chủ ngữ số nhiều cần động từ → revise (ôn tập).",[["revision",_N2V],["revises",_N2V]]);

// câu WFX nằm sau dòng dựng BYID của content2.js: thêm vào BYID
ITEMS.forEach(i=>{if(!BYID[i.id])BYID[i.id]=i;});
