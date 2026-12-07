from playwright.sync_api import sync_playwright
URL="file://"+__import__("os").path.abspath(__import__("os").path.join(__import__("os").path.dirname(__file__),"..","anh6-on-hk1.html"))+""
def solve(pg):
    n=0
    while pg.locator("#chk").count() and n<120:
        it=pg.evaluate("BYID[S.kd.cur]")
        if it["t"]=="mcq": pg.locator(f'.opt[data-v="{it["ans"]}"]').click()
        elif it["t"]=="txt":
            a=it["ans"][0]
            if it.get("pre"): pass
            pg.fill("#ti",a)
        else:
            tl=pg.evaluate("curOpts.order"); s=it["ans"][0]; used=set()
            while s:
                for k,w in enumerate(tl):
                    if k not in used and (s.startswith(w+" ") or s==w): pg.locator(f'.tile[data-k="{k}"]').click();used.add(k);s=s[len(w):].lstrip();break
                else: break
        pg.click("#chk"); n+=1
    return n
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={"width":390,"height":800}); errs=[]
    pg.on("pageerror",lambda e:errs.append(str(e))); pg.on("dialog",lambda d:d.accept())
    # normal student
    pg.goto(URL); pg.evaluate("localStorage.clear()"); pg.goto(URL)
    pg.select_option("#cd","A6-02"); pg.click("text=Vào học"); pg.evaluate("S.onboarded=true;save();home()"); pg.click(".stop button.pri")
    n=solve(pg); res=pg.evaluate("Object.keys(S.kd.res)")
    print("normal steps",n,"clc asked?",any(k in res for k in ["ASAS","DBL","RWC","PHV","CONJ"]),"kps",len(res))
    pg.click("text=Về trang chủ xem"); print("clc card shown?", pg.locator("text=Bộ nâng cao").count())
    # CLC student via link
    pg.evaluate("localStorage.clear()"); pg.goto(URL+"?clc=1")
    pg.select_option("#cd","A6-01"); pg.click("text=Vào học"); pg.evaluate("S.onboarded=true;save();home()"); pg.click(".stop button.pri")
    n=solve(pg); res=pg.evaluate("Object.fromEntries(Object.entries(S.kd.res).map(([k,r])=>[k,r.status]))")
    print("clc steps",n,"clc kps",{k:res.get(k) for k in ["ASAS","DBL","RWC","PHV","CONJ"]},"all vung",all(v=="VUNG" for v in res.values()))
    pg.screenshot(path="clcres.png",full_page=True)
    # late unlock: normal finished, then open ?clc=1
    pg.evaluate("localStorage.clear()"); pg.goto(URL)
    pg.select_option("#cd","A6-03"); pg.click("text=Vào học"); pg.evaluate("S.onboarded=true;save();home()"); pg.click(".stop button.pri"); solve(pg)
    pg.goto(URL+"?clc=1"); print("late card", pg.locator("text=Làm bộ nâng cao").count())
    pg.click("text=Làm bộ nâng cao"); n=solve(pg); print("late clc steps",n, pg.evaluate("S.kd.done"))
    data=pg.evaluate("JSON.stringify(S)")
    pg.goto(URL); pg.click("text=Chị xem"); pg.fill("#imp",data); pg.click("text=Thêm dữ liệu")
    print("teacher CLC rows", pg.locator("td:has-text('So sánh bằng')").count())
    b.close()
print("errors",errs)
