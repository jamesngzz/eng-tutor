from playwright.sync_api import sync_playwright
URL="file://"+__import__("os").path.abspath(__import__("os").path.join(__import__("os").path.dirname(__file__),"..","anh6-on-hk1.html"))+""
def answer(pg,it,correct=True):
    if it["t"] in("mcq","err"):
        if correct: pg.locator(f'.opt[data-v="{it["ans"]}"]').first.click()
        else:
            en=pg.locator(".opt:not([disabled])")
            for j in range(en.count()):
                if en.nth(j).get_attribute("data-v")!=it["ans"]: en.nth(j).click(); break
    elif it["t"]=="txt": pg.fill("#ti", it["ans"][0] if correct else "zzz")
    else:
        if pg.locator("#slot .tile").count(): pg.click("text=Xếp lại")
        tl=pg.evaluate("curOpts.order"); s=it["ans"][0]; used=set()
        if correct:
            while s:
                for k,w in enumerate(tl):
                    if k not in used and (s.startswith(w+" ") or s==w): pg.locator(f'.tile[data-k="{k}"]').click();used.add(k);s=s[len(w):].lstrip();break
                else: break
        else:
            for k in reversed(range(len(tl))): pg.locator(f'.tile[data-k="{k}"]').click()
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={"width":390,"height":844}); errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e))); pg.on("dialog",lambda d:d.accept())
    pg.goto(URL); pg.evaluate("localStorage.clear()"); pg.goto(URL)
    pg.select_option("#cd","A6-04"); pg.click("text=Vào học")
    pg.screenshot(path="o1.png"); pg.fill("#nk","Meo"); pg.click("button:has-text('Tiếp')")
    pg.screenshot(path="o2.png"); pg.click("button:has-text('Tiếp')"); pg.click("text=Em hiểu rồi")
    pg.screenshot(path="home0.png",full_page=True)
    # diag: wrong on a few KPs
    bad={"SUP","WILL","LESS","PREP2"}
    n=0
    pg.click(".stop button.pri")
    while pg.locator("#chk").count() and n<80:
        it=pg.evaluate("BYID[S.kd.cur]") if pg.evaluate("!!(S.kd&&S.kd.cur)") else None
        if it is None: pg.click("button:has-text('Bắt đầu')"); continue
        w=it["s"] in bad
        answer(pg,it,not w); pg.click("#chk")
        if w and it["t"]!="mcq" and pg.locator("button:has-text('Em giữ nguyên')").count(): pg.click("button:has-text('Em giữ nguyên')")
        n+=1
    pg.wait_for_timeout(600); pg.screenshot(path="kdres2.png")
    pg.click("text=Về trang chủ xem"); pg.wait_for_timeout(300)
    print("stars",pg.evaluate("stars()"),"predict",pg.evaluate("predict(S)"),"notes",pg.evaluate("Object.keys(S.notes)"))
    pg.screenshot(path="home1.png",full_page=True)
    # gifts
    pg.click("text=Đổi quà"); pg.screenshot(path="gifts.png",full_page=True)
    pg.click("button.gift:has-text('Sổ còng')"); pg.wait_for_timeout(200); pg.screenshot(path="giftd.png")
    pg.click("button:has-text('Xin đổi quà')"); pg.wait_for_timeout(300)
    print("after redeem stars",pg.evaluate("stars()"),pg.evaluate("S.redeem"))
    pg.click("text=Về trang chủ")
    # set R_COMP with gloss + wrong answers for notes
    pg.click("text=Chọn dạng đề"); pg.screenshot(path="menu.png",full_page=True)
    pg.click("button.sk:has-text('Đọc hiểu')")
    k=0
    while k<40:
        if pg.locator("text=Xong bộ").count(): break
        it=pg.evaluate("PR.it")
        if k==0 and pg.locator("text=Em không biết nghĩa 1 từ").count():
            pg.click("text=Em không biết nghĩa 1 từ"); pg.locator(".wchip").first.click(); pg.screenshot(path="gloss.png",full_page=True)
        if k==1:
            answer(pg,it,False); pg.click("#chk"); pg.wait_for_timeout(500); pg.screenshot(path="fly.png")
            answer(pg,it,True); pg.click("#chk")
        else:
            answer(pg,it,True); pg.click("#chk")
        pg.locator("#act button.pri").click(); k+=1
    pg.wait_for_timeout(400); pg.screenshot(path="setdone.png")
    print("set screen", pg.locator("text=Xong bộ").count(), "stars",pg.evaluate("stars()"),"words",pg.evaluate("S.words.length"),"sets",pg.evaluate("S.sets"))
    pg.click("text=Về trang chủ"); pg.click("text=Kiến thức em hay sai"); pg.screenshot(path="notes.png",full_page=True)
    pg.click("text=Về trang chủ"); pg.click("text=Sổ từ mới"); pg.click("text=Về trang chủ")
    pg.click("text=Lịch sử sao"); pg.screenshot(path="hist.png",full_page=True); pg.click("text=Về trang chủ")
    # theory + KP practice
    pg.click("text=Luyện kiến thức"); pg.click("text=Xem lý thuyết"); pg.wait_for_timeout(200); pg.screenshot(path="theory.png"); pg.click(".sheet button.big")
    data=pg.evaluate("JSON.stringify(S)")
    pg.click("text=Tạm nghỉ"); pg.click("text=Chị xem"); pg.fill("#imp",data); pg.click("text=Thêm dữ liệu")
    print("teacher stars line", pg.locator("text=Sao: trên lớp").count(), pg.locator("text=Xin đổi").count())
    pg.screenshot(path="teacher3.png",full_page=True)
    b.close()
print("errors",errs)
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={"width":390,"height":844}); errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e))); pg.on("dialog",lambda d:d.accept())
    pg.goto(URL); pg.evaluate("localStorage.clear()"); pg.goto(URL)
    print("options", pg.locator("#cd option").all_inner_texts())
    pg.select_option("#cd","A6-03"); pg.click("text=Vào học"); pg.evaluate("S.onboarded=true;save();home()")
    print("hello", pg.inner_text(".hello"), "stars", pg.evaluate("stars()"))
    pg.click("text=Đổi quà"); pg.click("text=+ Thêm quà mới")
    pg.fill("#gl1","https://shopee.vn/G%E1%BA%A5u-B%C3%B4ng-Kuromi-2-M%C3%A0u-Size-25cm-i.138765551.40622251609?x=1"); pg.dispatch_event("#gl1","change")
    pg.fill("#gl3","85000"); pg.screenshot(path="addgift.png")
    print("name auto", pg.input_value("#gl2"), pg.inner_text("#gl4"))
    pg.click("text=Lưu vào danh sách"); pg.wait_for_timeout(300)
    print("myGifts", pg.evaluate("S.myGifts.map(g=>[g.name,g.price,g.stars])"))
    pg.click("button.gift:has-text('Kuromi')"); pg.wait_for_timeout(200); pg.screenshot(path="giftc.png")
    print("chị text", pg.locator("text=Chị").count()>=0, "diag rule", pg.evaluate("STAR_RULES.diag"))
    b.close()
print("errors2",errs)
