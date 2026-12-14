"""Sinh file seed cho T-027 từ dữ liệu bài giấy 13/12 và kế hoạch tuần 14–20/12.
Chạy: python3 build_seed.py  → seed/*.json
"""
import json, uuid, os

OUT = os.path.join(os.path.dirname(__file__), 'seed')
NS = uuid.UUID('6f1c2a4e-0b7d-4c55-9a51-3d2f6a0e8b11')
APP = 'anh6-hk1'
def uid(*parts): return str(uuid.uuid5(NS, ':'.join(map(str, parts))))
def dump(name, obj):
    with open(os.path.join(OUT, name), 'w', encoding='utf-8') as f:
        json.dump(obj, f, ensure_ascii=False, indent=1)

# ---------------- danh mục mục kiến thức ----------------
# kind: rule = quy tắc (đọc lý thuyết là sửa được) · structure = cấu trúc câu (đúng khi điền, sai khi tự viết)
#       reasoning = cần suy luận nghĩa (chị dạy trực tiếp) · phon = ngữ âm · vocab = từ vựng, từ loại
# scope: hk1 = trong đề HK1 · hk1_plus = founder thêm cho cả 4 em · clc = chỉ em CLC
KPS = [
 ('AAS','a / an / some với danh từ đếm được và không đếm được','rule','hk1'),
 ('ADJ','Tính từ hay trạng từ','rule','hk1'),
 ('ADV','Trạng từ tần suất: vị trí trong câu','structure','hk1'),
 ('ART','Mạo từ the (chỉ luyện trên giấy)','rule','hk1'),
 ('ASAS','So sánh bằng: as … as / not as … as','structure','clc'),
 ('BE','Dùng be hay do','structure','hk1'),
 ('COMP1','So sánh hơn: tính từ ngắn và chính tả','rule','hk1'),
 ('COMP2','So sánh hơn: tính từ dài và bất quy tắc','rule','hk1'),
 ('CONJ','Từ nối: although, because, so, however','reasoning','clc'),
 ('DBL','So sánh kép: càng ngày càng / càng … càng','structure','clc'),
 ('DIR1','Hỏi đường','structure','hk1'),
 ('DIR2','Chỉ đường','reasoning','hk1'),
 ('DO','Hiện tại đơn: phủ định và câu hỏi (do/does)','structure','hk1'),
 ('FREQ','Hỏi và nói về tần suất (How often, once, twice…)','rule','hk1'),
 ('HOW','How many / How much','rule','hk1'),
 ('ING','Chính tả V-ing','rule','hk1'),
 ('INT','Bổ nghĩa cho so sánh hơn: much, far, slightly, considerably','rule','hk1_plus'),
 ('LESS','So sánh kém: less / the least','rule','hk1_plus'),
 ('MODV','Sau must / should / will: động từ nguyên mẫu','rule','hk1'),
 ('MUST','must / mustn\'t (nghĩa)','rule','hk1'),
 ('PCF','Hiện tại tiếp diễn: khẳng định, phủ định, câu hỏi','structure','hk1'),
 ('PHV','Phrasal verbs Unit 4','reasoning','clc'),
 ('PLUR1','Danh từ số nhiều có quy tắc','rule','hk1'),
 ('PLUR2','Danh từ số nhiều bất quy tắc','rule','hk1'),
 ('PODD','Phát âm: chọn từ có phần gạch chân khác','phon','hk1'),
 ('PREP1','Giới từ vị trí: between, next to, opposite, behind, in front of','reasoning','hk1'),
 ('PREP2','in / on / at theo cụm chỉ nơi chốn','rule','hk1'),
 ('PRS','Phát âm đuôi -s/-es','phon','hk1'),
 ('PSPC','Hiện tại đơn hay tiếp diễn','reasoning','hk1'),
 ('RWC','Biến đổi câu so sánh','structure','clc'),
 ('SHOULD','should / shouldn\'t (nghĩa)','rule','hk1'),
 ('SOME','some / any','rule','hk1'),
 ('STR','Trọng âm từ 2 âm tiết','phon','hk1'),
 ('SUP','So sánh nhất','rule','hk1_plus'),
 ('SVA','Chia động từ theo đúng chủ ngữ','structure','hk1'),
 ('THERE','There is / There are','rule','hk1'),
 ('V3','Hiện tại đơn: động từ theo chủ ngữ (-s/-es, has)','rule','hk1'),
 ('VOCR','Từ vựng (bộ luyện)','vocab','hk1'),
 ('WF4','Từ loại của từ Unit 4','vocab','hk1'),
 ('WFX','Từ loại (bộ luyện)','vocab','hk1'),
 ('WILL','will / won\'t','rule','hk1'),
]
dump('kps.json', [dict(app=APP, code=c, name=n, kind=k, scope=s, sort=i) for i,(c,n,k,s) in enumerate(KPS)])
KP = {c for c,*_ in KPS}

# ---------------- mã lỗi (nhóm theo A2 của system-design: K C A P B T) ----------------
ERR = [
 ('BE_DO','Nhầm be với do / dùng cả hai','K'), ('SVA','Động từ không chia theo chủ ngữ thật','K'),
 ('ADV_POS','Sai vị trí trạng từ tần suất','K'), ('TENSE','Sai thì','K'), ('DO_BARE','Sau do/does không dùng động từ nguyên mẫu','K'),
 ('QFORM','Câu hỏi thiếu trợ động từ hoặc sai trật tự','K'),
 ('PREP_POS','Sai giới từ vị trí (góc nhìn)','K'), ('PREP_COLLOC','Sai giới từ đi kèm (near to, in/on/at)','K'),
 ('DIR_VERB','Sai động từ chỉ đường (go past, go along)','K'), ('DIR_LOGIC','Lộ trình không khớp bản đồ','C'),
 ('ADJ_ADV','Nhầm tính từ / trạng từ','K'),
 ('CONJ_REL','Chọn sai từ nối theo quan hệ ý','K'), ('CONJ_PUNCT','Sai dấu câu với although/however','K'), ('CONJ_STRUCT','Câu nối thiếu vế hoặc thiếu câu','C'),
 ('PHV_PART','Đúng động từ, sai tiểu từ (off/out/on)','K'), ('PHV_FORM','Đúng cụm, sai dạng động từ','K'), ('PHV_UNKNOWN','Không biết cụm động từ','K'),
 ('CMP_STRUCT','Sai cấu trúc so sánh (more and more, never … a more …)','K'), ('INT_FAR','Nhầm far (nhấn mạnh) với farther','K'), ('LESS_SUP','Không dùng được less / the least','K'),
 ('WF_PREFIX','Sai tiền tố phủ định','K'), ('WF_CLASS','Sai loại từ','K'), ('ART','Thiếu hoặc sai mạo từ','K'),
 ('VOCAB','Dùng sai từ','K'), ('SPELL','Sai chính tả','A'),
 ('NO_ERROR_FIX','Sửa câu vốn đúng thành sai','B'), ('TASK','Không làm đúng yêu cầu đề','B'), ('OFF_TASK','Lạc đề','B'),
 ('AVOID','Né cấu trúc đề yêu cầu, đổi sang cách nói khác','C'), ('INCOMPLETE','Nhận ra lỗi nhưng không viết lại','C'),
 ('BLANK','Bỏ trống','T'),
]
dump('error_codes.json', [dict(code=c, name=n, a2=g) for c,n,g in ERR])

# ---------------- buổi 13/12 ----------------
SID = 'anh6-2026-12-13'
rows = json.load(open(os.path.join(os.path.dirname(__file__), 'paper_rows_raw.json'), encoding='utf-8'))
OFF = {'P1': 0, 'P3': 30, 'P5': 110}
CONFLICT = {('A6-01','P3','c','5'), ('A6-03','P1','','3'), ('A6-03','P3','b','10b'), ('A6-02','P3','B','7')}
AVOID = {('A6-01','P1','','4'), ('A6-01','P1','','7'), ('A6-01','P3','b','5'), ('A6-02','P1','','4'), ('A6-02','P3','C','7')}
items, answers = [], []
for r in rows:
    k = (r['student'], r['sheet'], r['section'], r['item'])
    iid = 'p2612-%s-%s%s%s' % (r['student'][-2:], r['sheet'], r['section'], r['item'].zfill(2))
    tv = r['sheet'] == 'P3'
    mode = 'paper_check' if r['sheet']=='P1' else 'paper_exit' if r['sheet']=='P5' else ('paper_free' if r['type']=='free' else 'paper_practice')
    assert r['kp'] in KP, r['kp']
    items.append(dict(id=iid, session_id=SID, student_code=r['student'], sheet=r['sheet'], section=r['section'] or None,
                      no=r['item'], minute_offset=OFF[r['sheet']], mode=mode, theory_visible=tv, kp=r['kp'],
                      type=r['type'], prompt=None, answer_key=r['key'] or None))
    errs = [e for e in (r['error'] or '').split(';') if e]
    if k in AVOID and 'AVOID' not in errs: errs.append('AVOID')
    answers.append(dict(item_id=iid, student_code=r['student'], response=r['response'] or None, verdict=r['verdict'],
                        error_codes=errs, teacher_mark=r['teacher'] if r['teacher']!='-' else None,
                        self_fix=bool(r['self_fix']), conf=r['conf'], mark_conflict=k in CONFLICT,
                        note=r['note'] or None, photo=r['photo']))
codes = {e for e,*_ in ERR}
for a in answers:
    for e in a['error_codes']: assert e in codes, e
dump('paper_2026-12-13.json', dict(
    session=dict(id=SID, app=APP, held_on='2026-12-13', starts_at='2026-12-13T08:00:00+07:00',
                 title='Buổi 13/12: kiểm tra, so sánh, phiếu riêng',
                 plan_url='https://claude.ai/artifact/5ER2vuLYwjM1rMBV65ANp3',
                 note='Giờ bắt đầu là ước lượng; chỉ dùng để xếp thứ tự P1 → P3 → P5.'),
    items=items, answers=answers))

# ---------------- kế hoạch tuần 14–20/12 ----------------
START, CHECK, END = '2026-12-15', '2026-12-20', '2026-12-19'
P = []
def plan(code, kp, action, detail, reason, evidence=()):
    pid = uid('plan', '2026-w51', code, kp or '-', action)
    P.append(dict(id=pid, app=APP, student_code=code, kp=kp, action=action, detail=detail, reason=reason,
                  evidence=list(evidence), start_on=START, check_on=CHECK, created_by='claude'))
    return pid
def ev(code, *ids): return ['p2612-%s-%s' % (code[-2:], i) for i in ids]

# A6-01
plan('A6-01','PHV','reteach','Dạy nghĩa tiểu từ: off = rời khỏi, out = hết / ra ngoài; 6 cặp câu đúng–sai','Sai off/out 3 lần, kể cả khi có lý thuyết', ev('A6-01','P102','P3a08','P3a9b'))
plan('A6-01','RWC','reteach','"never … a more … than": chị làm mẫu, em làm tiếp, bớt dần gợi ý','Hai lần né bằng "any … like … before"', ev('A6-01','P107','P3b05'))
plan('A6-01','INT','reteach','far more khác farther; the least','Sai cả hai câu ở kiểm tra đầu buổi', ev('A6-01','P104','P105'))
plan('A6-01','DBL','web_practice','Luyện so sánh kép, chú ý "more and more" và vị trí danh từ','3/6 khi có lý thuyết', ev('A6-01','P3b01','P3b02','P3b07'))
plan('A6-01','WF4','maintain','Giữ, kiểm lại bằng câu tự đặt','11/14 nhưng câu tự đặt tự chế "unpeaceful"', ev('A6-01','P3c10'))
# A6-02
plan('A6-02','PREP1','reteach','behind / in front of / opposite khi đổi góc nhìn: dùng đồ trên bàn, cho em đổi chỗ ngồi','Sai 4 câu, cả khi có lý thuyết', ev('A6-02','P102','P3C1a','P3C1b','P3C03'))
plan('A6-02','BE','reteach','Tìm chủ ngữ thật: gạch bỏ cụm "in our flat" rồi mới chọn is/are','"the rooms in our flat is", "Do the village far"', ev('A6-02','P3A2a','P3A2c','P103'))
plan('A6-02','DIR2','web_practice','Chỉ đường: go past, on your left/right','go past đúng khi có lý thuyết, sai ở câu tự sửa', ev('A6-02','P108','P3C07'))
plan('A6-02', None,'attitude','Khen việc làm hết 3 khối; giữ bài về nhà dưới 15 phút','Bỏ web sau bài dò nhưng làm hết bài trên lớp')
# A6-03
plan('A6-03','ADV','reteach','"is usually + tính từ", "doesn\'t usually + động từ"; không bao giờ "is usually be"','Lặp "is … be" 3 lần', ev('A6-03','P101','P3a03','P3a07'))
plan('A6-03','CONJ','reteach','although và however: quan hệ ý trước, dấu câu sau','Đảo although/however, câu thiếu vế', ev('A6-03','P106','P3c01','P3c04','P3c10a','P3c10b'))
plan('A6-03','ADJ','maintain','Giữ: tính từ sau look/smell/taste','11/14 khi có lý thuyết; phiếu cuối đúng', ev('A6-03','P501','P502'))
plan('A6-03', None,'attitude','Nói chuyện riêng 5 phút; luật: câu bỏ trống hoặc đùa thì không được sao; câu "không có lỗi" phải nói được vì sao','Đùa trong bài kiểm tra, bỏ trống 3 câu, sửa câu đúng thành sai 2 lần', ev('A6-03','P102','P3a09','P3b09'))
# A6-04 (chưa có bài giấy, theo dữ liệu web 07–13/12)
plan('A6-04','LESS','reteach','less ngược nghĩa với more; the least','Web: đúng ngay 54%, viết "more expensive" thay "less expensive"')
plan('A6-04','BE','web_practice','be hay do, trạng từ với be ("is usually")','Web: BE 70%, "usually be", "Does" thay "Is"')
plan('A6-04','INT','web_practice','much / far / considerably + so sánh hơn','Web: 64%')
# cả lớp
for c in ['A6-01','A6-02','A6-03','A6-04']:
    plan(c,'ART','reteach','5 phút chung: thiếu "the" (the city, the suburbs, the countryside)','Lỗi hay gặp nhất trên web (viết câu)')

# bài giao: mỗi em 1 nhiệm vụ web + 1 bài viết giấy mỗi ngày 15–19/12
A = []
WEB = {'A6-01':['PHV','DBL','RWC','INT','LESS'], 'A6-02':['PREP1','BE','DO','DIR2'],
       'A6-03':['ADV','BE','CONJ','ADJ'], 'A6-04':['LESS','INT','SUP','BE','ADV','PODD']}
PAPER = {
 'A6-01':'Viết 3 câu về Giáng sinh hoặc nơi em sống: 1 câu "The …er …, the …er …"; 1 câu có far more hoặc the least; 1 câu có một phrasal verb (wear out, take off, cut down on…).',
 'A6-02':'Viết 3 câu: 1 câu tả vị trí 2 đồ vật trong phòng em (behind / in front of / opposite / between); 1 câu có chủ ngữ dài với is/are (The books on my desk …); 1 câu chỉ đường từ nhà em đến một chỗ gần đó (go past, on your left/right).',
 'A6-03':'Viết đủ 3 câu, không chỉ gạch chân: 1 câu be + trạng từ tần suất (is often …); 1 câu doesn\'t usually + động từ; 1 câu nối hai ý bằng although hoặc However (đúng dấu câu). Chủ đề Giáng sinh.',
 'A6-04':'Viết 3 câu: 1 câu có less hoặc the least; 1 câu much/far + so sánh hơn; 1 câu be + trạng từ tần suất (is usually …). Nhớ "the" trước city, suburbs, countryside.',
}
for c in WEB:
    A.append(dict(id=uid('asg','2026-w51',c,'web'), app=APP, student_code=c, channel='web', kps=WEB[c],
                  spec=dict(minutes=10, max_items=12, input='typed', new_only=True, finish_prompt=PAPER[c]),
                  start_on=START, end_on=END))
    A.append(dict(id=uid('asg','2026-w51',c,'paper'), app=APP, student_code=c, channel='paper', kps=[],
                  spec=dict(sentences=3, prompt=PAPER[c], send='Chụp gửi Zalo trước 21:00'),
                  start_on=START, end_on=END))
OBS = [
 ('A6-01','strategy','Khi không chắc thì né cấu trúc (uncrowded, any … like … before) thay vì thử'),
 ('A6-02','motivation','Làm hết 3 khối trên lớp, khác hẳn trên web (bỏ sau bài dò)'),
 ('A6-02','interest','Tự đổi câu tự đặt sang Giáng sinh'),
 ('A6-03','attitude','Đùa trong bài kiểm tra ("I don\'t have brother, ok?"), bỏ trống 3 câu, bỏ dở phiếu cuối'),
 ('A6-03','interest','Tự đổi câu tự đặt sang Giáng sinh (ông già Noel, bánh gừng)'),
]
dump('plan_2026-w51.json', dict(plan_items=P, assignments=A,
     observations=[dict(id=uid('obs',SID,c,i), app=APP, student_code=c, session_id=SID, kind=k, text=t, created_by='claude')
                   for i,(c,k,t) in enumerate(OBS)]))
print(len(items), 'items ·', len(P), 'plan ·', len(A), 'assignments')
