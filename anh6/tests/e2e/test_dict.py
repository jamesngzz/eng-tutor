"""e2e TỪ ĐIỂN (dict.js + dictionary.js) trên Supabase local + build/local/index.html.
Tra từ trong câu luyện tập → nghĩa đúng trong DICT → lưu vào Sổ từ mới → event word_lookup; ôn từ (thẻ lật);
không tra được trong bài dò; không lộ đáp án/lựa chọn. Bỏ qua nếu Supabase local không chạy."""
import pytest

from test_online import chi, site, browser, page, login, onboard, synced  # noqa: F401 (fixture)


def force_item(pg, item_id):
    """Cho nextPrac luôn chọn đúng câu item_id (chỉ trong test)."""
    pg.evaluate("""id=>{if(!window.__pick0)window.__pick0=pickItem;window.pickItem=sk=>BYID[id]&&BYID[id].s===sk?BYID[id]:__pick0(sk);}""", item_id)
    sk = pg.evaluate("id=>BYID[id].s", item_id)
    pg.evaluate(f"startSet('{sk}')")
    assert pg.evaluate("PR.it.id") == item_id


def word(pg, text):
    return pg.locator("#ic .dw", has_text=text).filter(has_text=text).first


def tappable(pg):
    return pg.evaluate("[...document.querySelectorAll('#ic .dw')].map(x=>x.textContent.toLowerCase())")


def start(page, site, chi):
    code, pw = chi.new_student()
    pg = page()
    login(pg, site, code, pw)
    onboard(pg)
    return code, pg


def test_lookup_save_wordbook_review(page, site, chi):
    code, pg = start(page, site, chi)
    force_item(pg, "VOC-01")  # We use a ____ to find the right direction when we go hiking.
    assert pg.locator("#dictTg").get_attribute("aria-pressed") == "false"   # 10/12: nút "Em gặp từ mới", mặc định tắt
    pg.click("#dictTg")
    # lựa chọn A–D không chạm được
    assert pg.locator("#ic .opts .dw").count() == 0
    assert not {"compass", "calculator", "sleeping", "cream"} & set(tappable(pg))

    # từ lẻ: nghĩa từ DICT.common
    word(pg, "find").click()
    pop = pg.locator("#dpop")
    exp = pg.evaluate("DICT.common.find[0]")
    assert exp in pop.inner_text() and "động từ" in pop.inner_text()
    pop.locator(".dp-save").first.click()
    assert "Đã lưu" in pop.inner_text()
    w = pg.evaluate("S.words.find(x=>x.w==='find')")
    assert w["m"] == exp and w["src"] == "dict" and w["item"] == "VOC-01" and "find the right direction" in w["ex"]
    # chạm lại: hiện "Đã lưu", không lưu trùng
    pg.keyboard.press("Escape")
    assert pg.locator("#dpop").count() == 0
    word(pg, "find").click()
    assert pg.locator("#dpop .dp-save.done").count() == 1
    pg.mouse.click(5, 5)  # 10/12: khung từ mới bên phải không đóng khi chạm ngoài; đóng bằng ×
    assert pg.locator("#dpop").count() == 1
    pg.click("#dpop .dp-x")
    assert pg.locator("#dpop").count() == 0

    # cụm theo ngữ cảnh: "the right direction" = đúng hướng (không phải "bên phải")
    word(pg, "right").click()
    txt = pg.locator("#dpop").inner_text()
    assert pg.evaluate("DICT.items['VOC-01']['the right direction'][0]") in txt
    assert pg.evaluate("DICT.items['VOC-01']['right'][0]") in txt and "bên phải" not in txt
    pg.locator("#dpop .dp-save").first.click()
    assert pg.evaluate("S.words.length") == 2

    # tắt tra từ: chạm không mở popup
    pg.click("#dictTg")
    word(pg, "hiking").click(force=True)
    assert pg.locator("#dpop").count() == 0
    pg.click("#dictTg")

    synced(pg)
    ev = chi.get(f"events?student_code=eq.{code}&kind=eq.word_lookup&select=payload")
    assert any(e["payload"].get("src") == "dict" and e["payload"].get("word") == "find" and e["payload"].get("item") == "VOC-01" for e in ev)

    # Sổ từ mới + Ôn từ. Gộp 14/12: từ 10/12 (vocab_daily.js) nút ôn trong Sổ từ mới mở bộ "Từ vựng mỗi ngày"
    # (câu trắc nghiệm có đúng sai, có sao như bộ đề), không còn thẻ lật tự chấm → kiểm theo cách mới.
    pg.evaluate("SETST=null;wordsPage()")
    assert sorted(pg.evaluate("[...document.querySelectorAll('.wcard>b')].map(b=>b.textContent)")) == ["find", "the right direction"]
    assert pg.locator("#wrvGo").count() == 1 and "Luyện thêm từ vựng" in pg.inner_text("#wrvGo")   # bản 4: không sao
    pg.click("#wrvGo")
    assert pg.evaluate("SETST&&SETST.sk") == "TUVUNG"
    wq = pg.evaluate("SETST.queue.filter(i=>i.s==='WQ').map(i=>S.words[i.wq].w)")
    assert sorted(wq) == ["find", "the right direction"], wq   # từ đã lưu, đến lượt ôn, đứng đầu bộ
    for _ in range(2):
        assert pg.evaluate("PR.it.s") == "WQ"
        assert pg.evaluate("PR.it.ans") in pg.inner_text("#ic")   # nghĩa đúng nằm trong 4 lựa chọn
        pg.evaluate("()=>{cur.t0=Date.now()-9000;PR.unlockAt=0;sel=PR.it.ans;pracCheck();}")
        assert "Đúng rồi" in pg.inner_text("#fb")
        pg.evaluate("nextPrac()")
    rv = pg.evaluate("S.words.map(w=>w.rv)")
    assert all(r["box"] == 1 and r["n"] == 1 and r["due"] > pg.evaluate("now()") + 20 * 3600 * 1000 for r in rv), rv
    synced(pg)
    wr = chi.get(f"events?student_code=eq.{code}&kind=eq.word_review&select=payload")
    assert len(wr) == 2 and all(e["payload"].get("quiz") is True and e["payload"].get("ok") is True for e in wr), wr


def test_no_lookup_in_diag_and_no_answer_leak(page, site, chi):
    code, pg = start(page, site, chi)
    # bài dò: không có thanh tra từ, không chạm được từ nào
    pg.click("button:has-text('Bắt đầu')")
    assert pg.locator("#chk").count() == 1 and pg.locator("#gs").count() == 1
    assert pg.locator(".dictbar").count() == 0 and pg.locator(".dw").count() == 0
    pg.locator("#app .card").first.click()
    assert pg.locator("#dpop").count() == 0
    pg.evaluate("home()")

    # câu hỏi nghĩa của từ: "gatherings" không tra được (cả trong đoạn văn và nút GLOSS cũ)
    force_item(pg, "R_COMP-04")
    t = tappable(pg)
    assert "gatherings" not in t and "fireworks" in t
    assert pg.locator("text=Em không biết nghĩa 1 từ").count() == 0   # 10/12: nút GLOSS cũ đã bỏ, chỉ còn "Em gặp từ mới"
    # lựa chọn (meetings, presents…) không chạm được
    assert pg.locator("#ic .opts .dw").count() == 0

    # trái nghĩa: "largest"
    force_item(pg, "R_COMP-09")
    assert "largest" not in tappable(pg) and "caves" in tappable(pg)

    # phát âm, từ loại, biển báo: tắt hẳn, có ghi lý do
    for it in ("PRON-01", "WF-01", "SIGN-01", "STR-01"):
        force_item(pg, it)
        assert pg.locator(".dw").count() == 0 and pg.locator(".dict-off").count() == 1, it

    # đáp án nằm sẵn trong đề: "Will you visit…? – Yes, I ____." (đáp án will) → "will" không tra được
    force_item(pg, "WILL-01")
    assert "will" not in tappable(pg) and "visit" in tappable(pg)
    # cụm động từ: động từ trước chỗ trống không tra được (cut ____ ____ sugar)
    force_item(pg, "PHV-01")
    assert "cut" not in tappable(pg) and "sugar" in tappable(pg)
    # phần hướng dẫn tiếng Việt "Điền must hoặc mustn't:" không tra được
    force_item(pg, "MUST-01")
    assert "must" not in tappable(pg) and "mustn't" not in tappable(pg) and "helmet" in tappable(pg)
    # tìm lỗi sai: phần gạch chân A–D không tra được
    force_item(pg, "ERR-02")
    assert pg.locator("#ic .q.err u .dw").count() == 0 and "fridge" in tappable(pg)


def test_new_item_without_entry_uses_common(page, site, chi):
    code, pg = start(page, site, chi)
    # câu mới (agent khác thêm vào content2.js) chưa có mục riêng trong DICT.items: vẫn tra được bằng DICT.common
    pg.evaluate("""()=>{const it={id:'VOC-99',s:'VOC',t:'mcq',q:'The zebra is crossing the street near my school.',opts:['x1','x2','x3','x4'],ans:'x1',ex:''};
      ITEMS.push(it);BYID[it.id]=it;}""")
    force_item(pg, "VOC-99")
    if pg.locator("#dictTg").get_attribute("aria-pressed") == "false":   # 10/12: nút "Em gặp từ mới" mặc định tắt
        pg.click("#dictTg")
    word(pg, "street").click()
    assert pg.evaluate("DICT.common.street[0]") in pg.locator("#dpop").inner_text()
    pg.keyboard.press("Escape")
    word(pg, "zebra").click()
    txt = pg.locator("#dpop").inner_text()
    assert "Chưa có nghĩa — em hỏi chị Trúc nhé" in txt and pg.locator("#dpop .dp-save").count() == 0
    # tên riêng: hiện, không cho lưu
    force_item(pg, "PREP1-01")
    word(pg, "Hoa").click()
    assert "tên riêng" in pg.locator("#dpop").inner_text() and pg.locator("#dpop .dp-save").count() == 0
