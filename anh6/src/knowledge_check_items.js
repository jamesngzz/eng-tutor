/* Câu dành riêng cho bài xác nhận 17/12; không đưa vào luyện thường hay kho thi thử.
   Không tên thật; câu tự gõ, nhiều ngữ cảnh và kiểu hỏi. BYID giữ để đọc lịch sử. */
const KC_ITEMS={};
function kcAdd(kp,rows){
 KC_ITEMS[kp]=rows.map(([q,ans],i)=>{
  const it={id:`KC-20261217-${kp}-${String(i+1).padStart(2,"0")}`,s:kp,t:"txt",kind:"kp",q,
   ans:Array.isArray(ans)?ans:[ans],pats:[],ex:KPS[kp].hint};
  BYID[it.id]=it;return it;
 });
}
kcAdd("BE",[
 ["Điền một từ: ____ your cousins at the sports centre now?","Are"],
 ["Điền một từ: ____ your uncle drive to work every day?","Does"],
 ["Điền một từ: Why ____ these shoes so expensive?","are"],
 ["Điền một từ (is / are / do / does): Where ____ the school bus usually stop?","does"],
 ["Điền một từ: ____ there a mirror above the sink?","Is"],
 ["Điền một từ (is / are / do / does): What time ____ the children have lunch?","do"],
 ["Điền một từ: This suitcase ____ not very heavy.","is"],
 ["Điền một từ (is / are / do / does): We ____ not use the lift after midnight.","do"],
 ["Điền một từ: How old ____ your twin brothers?","are"],
 ["Điền một từ: ____ this machine need clean water?","Does"]
]);
kcAdd("DO",[
 ["Điền một từ (is / are / do / does): My grandparents ____ not eat meat.","do"],
 ["Điền một từ: ____ the new pupil know your name?","Does"],
 ["Điền một từ (is / are / do / does): When ____ you and your sister practise the piano?","do"],
 ["Điền dạng đúng: The museum does not ____ (open) on Mondays.","open"],
 ["Viết câu phủ định: Our coach works on Sundays.",["Our coach does not work on Sundays.","Our coach doesn't work on Sundays."]],
 ["Viết thành câu hỏi Yes/No: The last train leaves at ten.","Does the last train leave at ten?"],
 ["Sửa đúng một từ: Does your sister collects stamps?","collect"],
 ["Điền một từ (is / are / do / does): How often ____ these workers check the machines?","do"],
 ["Viết câu phủ định: I borrow books from that library.",["I do not borrow books from that library.","I don't borrow books from that library."]],
 ["Điền câu trả lời ngắn: Does the cafe sell sandwiches? — No, it ____.",["doesn't","does not"]]
]);
kcAdd("PREP1",[
 ["Điền một từ: The cinema is on your left; the bank is on your right. You are standing ____ them.","between"],
 ["Điền một từ: The bakery faces the pharmacy across the road. It is ____ the pharmacy.","opposite"],
 ["Điền một từ: The garage is at the back of the house. It is ____ the house.","behind"],
 ["Điền hai từ: The seats are side by side. My seat is ____ yours.","next to"],
 ["Điền ba từ: The driver sits at the front; the passengers sit further back. The driver sits ____ the passengers.","in front of"],
 ["Điền một từ: The number 46 comes ____ 45 and 47.","between"],
 ["Điền một từ: The hotel is across the street from the station. The hotel is ____ the station.","opposite"],
 ["Điền một từ: I cannot see the dog because it is hiding at the back of the sofa. It is ____ the sofa.","behind"],
 ["Điền hai từ: In this row, locker 8 is immediately beside locker 9. Locker 8 is ____ locker 9.","next to"],
 ["Điền ba từ: The teacher faces the pupils from the front of the room. She stands ____ the class.","in front of"]
]);
kcAdd("ADV",[
 ["Viết lại câu, đặt usually đúng vị trí: The caretaker unlocks the gate at six.","The caretaker usually unlocks the gate at six."],
 ["Viết lại câu, đặt never đúng vị trí: Our neighbours are noisy at night.","Our neighbours are never noisy at night."],
 ["Viết lại câu, đặt often đúng vị trí: My nephew reads comics after dinner.","My nephew often reads comics after dinner."],
 ["Viết lại câu, đặt always đúng vị trí: The classrooms are clean.","The classrooms are always clean."],
 ["Viết lại câu, đặt sometimes đúng vị trí: We take the ferry to school.",["We sometimes take the ferry to school.","Sometimes we take the ferry to school.","We take the ferry to school sometimes."]],
 ["Viết lại câu, đặt rarely đúng vị trí: I am tired before lunchtime.","I am rarely tired before lunchtime."],
 ["Viết lại câu, đặt usually đúng vị trí: They do not watch television before school.",["They do not usually watch television before school.","They don't usually watch television before school."]],
 ["Viết lại câu, đặt often đúng vị trí: Does your cousin visit the aquarium?","Does your cousin often visit the aquarium?"],
 ["Viết lại câu, đặt never đúng vị trí: The bus arrives early.","The bus never arrives early."],
 ["Viết lại câu, đặt always đúng vị trí: Are the windows open?","Are the windows always open?"]
]);
kcAdd("CONJ",[
 ["Điền because hoặc although: ____ the path was wet, we finished the walk.","Although"],
 ["Điền because hoặc although: The shop closed early ____ the owner was ill.","because"],
 ["Điền so hoặc because: The printer had no paper, ____ I could not print the ticket.","so"],
 ["Điền so hoặc although: ____ the suitcase looks small, it holds a lot of clothes.","Although"],
 ["Viết lại CẢ CÂU, nối bằng although (bắt đầu bằng Although): The soup was hot. I drank it.",["Although the soup was hot, I drank it.","Although the soup was hot, I still drank it."]],
 ["Viết lại CẢ CÂU, nối bằng because: We stayed at the station. Our train was late.",["We stayed at the station because our train was late.","Because our train was late, we stayed at the station."]],
 ["Điền however hoặc because: The room is tiny. ____, it has a wonderful view.","However"],
 ["Điền so hoặc because: Please speak quietly ____ the baby is asleep.","because"],
 ["Viết lại CẢ CÂU, nối bằng so: The bridge was closed. We took another road.","The bridge was closed, so we took another road."],
 ["Viết lại CẢ CÂU, nối bằng although (bắt đầu bằng Although): My cousin is young. She cooks very well.","Although my cousin is young, she cooks very well."]
]);
kcAdd("ADJ",[
 ["Điền dạng đúng: Please carry the glass ____ (careful).","carefully"],
 ["Điền dạng đúng: The final question is surprisingly ____ (easy).","easy"],
 ["Điền dạng đúng: That mechanic works very ____ (quick).","quickly"],
 ["Điền dạng đúng: Your new jacket looks ____ (beautiful).","beautiful"],
 ["Điền dạng đúng của good: My cousin plays chess very ____.","well"],
 ["Điền dạng đúng: These instructions are ____ (clear).","clear"],
 ["Điền dạng đúng: The children waited ____ (patient) outside.","patiently"],
 ["Điền dạng đúng: The music sounds ____ (wonderful).","wonderful"],
 ["Điền dạng đúng: Please close the drawer ____ (quiet).","quietly"],
 ["Sửa một từ: The team played bad yesterday.","badly"]
]);
kcAdd("HOW",[
 ["Điền many hoặc much: How ____ flour do we need for these cakes?","much"],
 ["Điền many hoặc much: How ____ batteries are in the box?","many"],
 ["Điền many hoặc much: How ____ traffic is there near the bridge?","much"],
 ["Điền many hoặc much: How ____ slices of bread would you like?","many"],
 ["Điền many hoặc much: How ____ homework have you got tonight?","much"],
 ["Điền many hoặc much: How ____ pieces of advice did she give you?","many"],
 ["Điền many hoặc much: How ____ luggage can we take on the coach?","much"],
 ["Điền many hoặc much: How ____ teeth does a baby usually have at birth?","many"],
 ["Điền many hoặc much: How ____ money is left in your purse?","much"],
 ["Điền many hoặc much: How ____ cartons of milk should I buy?","many"]
]);
kcAdd("SUP",[
 ["Điền dạng đúng: This is the ____ (narrow) street in our village.",["narrowest","most narrow"]],
 ["Điền dạng đúng: Of the four bags, this one is the ____ (heavy).","heaviest"],
 ["Điền dạng đúng: That is the ____ (expensive) camera in the shop.","most expensive"],
 ["Điền dạng đúng: Friday is our ____ (busy) day of the week.","busiest"],
 ["Điền dạng đúng: This is the ____ (good) seat in the theatre.","best"],
 ["Điền dạng đúng: It was the ____ (bad) storm of the year.","worst"],
 ["Điền dạng đúng: Which is the ____ (large) ocean in the world?","largest"],
 ["Điền dạng đúng: That was the ____ (interesting) part of the tour.","most interesting"],
 ["Điền dạng đúng: The blue tent is the ____ (small) of the three.","smallest"],
 ["Viết lại bắt đầu bằng This puzzle: No other puzzle in this book is more difficult than this puzzle.","This puzzle is the most difficult puzzle in this book."]
]);
kcAdd("DBL",[
 ["Hoàn thành bằng dạng của cold: As winter approaches, the nights get ____.","colder and colder"],
 ["Hoàn thành bằng dạng của crowded: More tourists arrive each day. The beach becomes ____.","more and more crowded"],
 ["Điền dạng đúng: The ____ (hard) you practise, the better you play.","harder"],
 ["Điền dạng đúng: The earlier we leave, the ____ (little) traffic we meet.","less"],
 ["Hoàn thành bằng dạng của expensive: Ticket prices keep rising. Tickets are becoming ____.","more and more expensive"],
 ["Điền dạng đúng: The ____ (much) you read, the more words you learn.","more"],
 ["Hoàn thành bằng dạng của dark: The sun is setting. The sky is getting ____.","darker and darker"],
 ["Điền dạng đúng: The faster you run, the ____ (tired) you feel.","more tired"],
 ["Hoàn thành bằng dạng của confident: With each presentation, the speaker becomes ____.","more and more confident"],
 ["Điền dạng đúng: The ____ (few) mistakes you make, the higher your score is.","fewer"]
]);
kcAdd("RWC",[
 ["Viết lại dùng expensive, bắt đầu bằng The scooter: The bicycle is cheaper than the scooter.","The scooter is more expensive than the bicycle."],
 ["Viết lại dùng as ... as, bắt đầu bằng The red rope: The red rope is shorter than the blue rope.",["The red rope is not as long as the blue rope.","The red rope isn't as long as the blue rope."]],
 ["Viết lại dùng quiet, bắt đầu bằng The village: The town is noisier than the village.","The village is quieter than the town."],
 ["Viết lại dùng as ... as, bắt đầu bằng The armchair: The sofa is more comfortable than the armchair.",["The armchair is not as comfortable as the sofa.","The armchair isn't as comfortable as the sofa."]],
 ["Viết lại dùng old, bắt đầu bằng The stone bridge: The wooden bridge is newer than the stone bridge.","The stone bridge is older than the wooden bridge."],
 ["Viết lại dùng as ... as, bắt đầu bằng The test: The test is easier than the homework.",["The test is not as difficult as the homework.","The test isn't as difficult as the homework.","The test is not as hard as the homework.","The test isn't as hard as the homework."]],
 ["Viết lại dùng high, bắt đầu bằng The north tower: The south tower is lower than the north tower.","The north tower is higher than the south tower."],
 ["Viết lại dùng less, bắt đầu bằng The documentary: The comedy is more exciting than the documentary.","The documentary is less exciting than the comedy."],
 ["Viết lại dùng light, bắt đầu bằng The orange suitcase: The green suitcase is heavier than the orange suitcase.","The orange suitcase is lighter than the green suitcase."],
 ["Viết lại dùng as ... as, bắt đầu bằng The local train: The express train is faster than the local train.",["The local train is not as fast as the express train.","The local train isn't as fast as the express train."]]
]);
kcAdd("WF4",[
 ["Điền dạng đúng: These factories cause air ____ (pollute).","pollution"],
 ["Điền dạng đúng: This narrow lane is very ____ (noise) at night.","noisy"],
 ["Điền dạng đúng: The river is badly ____ (pollute).","polluted"],
 ["Điền dạng đúng: The bus service is very ____ (convenience) for us.","convenient"],
 ["Điền dạng đúng: This castle is a ____ (history) building.","historic"],
 ["Điền dạng đúng: The town is ____ (fame) for its silk.","famous"],
 ["Điền dạng đúng: Living near a station is a great ____ (convenient).","convenience"],
 ["Điền dạng đúng: I ____ (like) this road because it is always crowded. (nghĩa: không thích)","dislike"],
 ["Điền dạng đúng: Closing the bridge is ____ (convenient) for people who use it every day. (nghĩa: bất tiện)","inconvenient"],
 ["Điền dạng đúng: The ____ (noisy) from the traffic keeps me awake.","noise"]
]);
kcAdd("PHV",[
 ["Điền một từ: The doctor told him to cut down ____ sugary drinks.","on"],
 ["Điền một từ: We do not need to dress ____ for this picnic; casual clothes are fine.","up"],
 ["Điền hai từ: The runners jog slowly to ____ their muscles before the race.","warm up"],
 ["Điền hai từ: Please ____ your helmet before entering the classroom.","take off"],
 ["Điền một từ: The path ends here. We need to turn ____ and go back.",["around","round"]],
 ["Điền một từ: He likes to show ____ by telling everyone how expensive his watch is.","off"],
 ["Điền một từ: Walking on rough stones can wear ____ your shoes.","out"],
 ["Điền một từ: What time did you get ____ last night? — I arrived home at nine.","in"],
 ["Điền hai từ ở quá khứ: Someone ____ through an upstairs window and stole the paintings.","broke in"],
 ["Điền hai từ ở quá khứ: The aircraft ____ from the island just before the storm arrived.","took off"]
]);
