import random
from playwright.sync_api import sync_playwright
URL="file://"+__import__("os").path.abspath(__import__("os").path.join(__import__("os").path.dirname(__file__),"..","anh6-on-hk1.html"))+""
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={"width":390,"height":844})
    pg.on("pageerror",lambda e:errs.append(str(e))); pg.on("dialog",lambda d:d.accept())
    pg.goto(URL)
    r=pg.evaluate("""()=>{const bad=[];
     for(const it of ITEMS){
       const key=it.t==='txt'||it.t==='ord'?it.ans[0]:it.ans;
       if(!grade(it,key).ok)bad.push(it.id+' key rejected');
       if(it.kind==='kp'&&it.t==='txt'){
         for(const [pt,c] of it.pats){const g=grade(it,pt); if(g.ok)bad.push(it.id+' pattern accepted '+pt); else if(g.cause!==c)bad.push(it.id+' cause mismatch '+pt+' -> '+g.cause);}
       }}
     const kpCount={};ITEMS.filter(i=>i.kind==='kp').forEach(i=>kpCount[i.s]=(kpCount[i.s]||0)+1);
     const t=[grade(BYID['COMP1-05'],'bigger than').ok, grade(BYID['WILL-04'],'it will stop').ok, grade(BYID['WILL-04'],"it'll stop").ok,
       grade(BYID['DO-04'],"doesnt drink").ok, grade(BYID['PLUR1-01'],'shelvez').typo, grade(BYID['PREP2-01'],'in').cause,
       grade(BYID['ADV-03'],'Do you go often').cause, grade(BYID['ADV-03'],'do you often go to the cinema').ok, grade(BYID['PCF-01'],'you are doing').cause,
       grade(BYID['FREQ-04'],'How often').ok, grade(BYID['THERE-02'],'are there').ok, grade(BYID['DIR1-05'],'Could you tell me the way to the museum ?').ok];
     return {n:ITEMS.length,kp:Object.keys(KPS).length,bad,kpCount,t};}""")
    print(r)
    profiles={
      "A6-01":{"PREP2":"W","PRS":"W","SUP":"W","STR":"W"}, "A6-02":{"SVA":"W","ING":"F"},
      "A6-03":{"HOW":"W","PREP2":"W","PCF":"F","DIR2":"W","PLUR2":"F"}, "A6-04":{"WILL":"W","ADJ":"F","INT":"F","LESS":"W"}}
    for code,prof in profiles.items():
        pg.evaluate("localStorage.clear()"); pg.goto(URL)
        pg.select_option("#cd",code); pg.click("text=Vào học"); pg.click("button:has-text('Tiếp')"); pg.click("button:has-text('Tiếp')"); pg.click("text=Em hiểu rồi"); pg.click("button:has-text('Bắt đầu')")
        steps=0
        while pg.locator("#chk").count() and steps<80:
            it=pg.evaluate("BYID[S.kd.cur]"); kp=it["s"]; mode=prof.get(kp,"R")
            def put(correct):
                if it["t"]=="mcq":
                    opts=pg.locator(".opt")
                    if correct: pg.locator(f'.opt[data-v="{it["ans"]}"]').click()
                    else:
                        for j in range(opts.count()):
                            if opts.nth(j).get_attribute("data-v")!=it["ans"]: opts.nth(j).click(); break
                elif it["t"]=="txt": pg.fill("#ti", it["ans"][0] if correct else (it["pats"][0][0] if it["pats"] else "qqq"))
                else:
                    if pg.locator("#slot .tile").count(): pg.click("text=Xếp lại")
                    tl=pg.evaluate("curOpts.order")
                    if correct:
                        s=it["ans"][0]; used=set(); order=[]
                        while s:
                            for k,w in enumerate(tl):
                                if k not in used and (s.startswith(w+" ") or s==w): order.append(k);used.add(k);s=s[len(w):].lstrip();break
                            else: break
                        for k in order: pg.locator(f'.tile[data-k="{k}"]').click()
                    else:
                        for k in range(len(tl)): pg.locator(f'.tile[data-k="{k}"]').click()
                        if pg.evaluate("isCorrect(BYID[S.kd.cur],sel)"):
                            pg.click("text=Xếp lại"); [pg.locator(f'.tile[data-k="{k}"]').click() for k in reversed(range(len(tl)))]
                pg.click("#chk")
            stage=pg.evaluate("kdStage")
            if stage==2:
                print("STUCK at",it["id"],pg.evaluate("sel")); put(True); continue
            if mode=="R": put(True)
            elif mode=="F":
                put(False)
                if it["t"]!="mcq": put(True)
            else:
                put(False)
                if it["t"]!="mcq": pg.click("button:has-text('Em giữ nguyên')")
            steps+=1
        res=pg.evaluate("Object.fromEntries(Object.entries(S.kd.res).map(([k,r])=>[k,r.status+':'+r.probes.map(p=>p.out).join('')]))")
        nonv={k:v for k,v in res.items() if not v.startswith("VUNG")}
        print(code,"steps",steps,"done",pg.evaluate("S.kd.done"),"non-vung",nonv, "probesPerKP<=2", all(len(v.split(':')[1])<=2 for v in res.values()))
        if code=="A6-03": pg.screenshot(path="/home/claude/tests/kdres.png",full_page=True)
        pg.click("text=Về trang chủ xem")
        # Bước 2 luyện kiến thức
        pg.click("text=Luyện kiến thức")
        for i in range(25):
            if pg.locator("#chk").count()==0: break
            it=pg.evaluate("PR.it")
            if it["t"]=="txt": pg.fill("#ti", it["ans"][0] if random.random()<0.8 else "zzz")
            elif it["t"]=="ord":
                tl=pg.evaluate("curOpts.order"); s=it["ans"][0]; used=set()
                while s:
                    for k,w in enumerate(tl):
                        if k not in used and (s.startswith(w+" ") or s==w): pg.locator(f'.tile[data-k="{k}"]').click();used.add(k);s=s[len(w):].lstrip();break
                    else: break
            pg.click("#chk")
            if pg.locator(".codes button").count() and pg.locator("#chk").count()==0:
                pg.locator(".codes button").first.click()
            elif pg.locator("#chk").count():
                pg.fill("#ti", it["ans"][0]) if it["t"]=="txt" else None
                pg.click("#chk")
                if pg.locator(".codes button").count(): pg.locator(".codes button").first.click()
            btn=pg.locator("#act button.pri")
            if btn.count(): btn.click()
        if code=="A6-02": pg.screenshot(path="/home/claude/tests/kprac.png",full_page=True)
        # Bước 3
        pg.goto(URL); pg.click("text=Chọn dạng đề"); pg.click("text=Để máy chọn")
        for i in range(10):
            it=pg.evaluate("PR.it")
            if it["t"] in("mcq","err"): pg.locator(f'.opt[data-v="{it["ans"]}"]').first.click()
            elif it["t"]=="txt": pg.fill("#ti",it["ans"][0])
            else:
                tl=pg.evaluate("curOpts.order"); s=it["ans"][0]; used=set()
                while s:
                    for k,w in enumerate(tl):
                        if k not in used and (s.startswith(w+" ") or s==w): pg.locator(f'.tile[data-k="{k}"]').click();used.add(k);s=s[len(w):].lstrip();break
                    else: break
            pg.click("#chk"); pg.locator("#act button.pri").click()
        data=pg.evaluate("JSON.stringify(S)")
        pg.goto(URL); pg.click("text=Chị xem"); pg.fill("#imp",data); pg.click("text=Thêm dữ liệu")
    pg.screenshot(path="/home/claude/tests/teacher2.png",full_page=True)
    b.close()
print("JS errors",errs)
