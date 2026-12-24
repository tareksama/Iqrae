"""Plays through the whole app in Chromium at Galaxy Tab S6 Lite size (2000x1200 at density 1.5).
Run: python3 tools/test_ui.py [screenshot dir]"""
import sys,os,json
from playwright.sync_api import sync_playwright
root=os.path.abspath(os.path.join(os.path.dirname(__file__),"../app/src/main/assets/index.html")); out=sys.argv[1] if len(sys.argv)>1 else None
FAKE="""(()=>{var rec={};window.heard=[];window.Native={play(i,t){heard.push(i);if(!CLIPS[i])throw Error('no clip '+i);setTimeout(()=>clipEnd(t),15)},stop(){},startRec(i){rec[i]=1;return true},stopRec(){},hasRec(i){return !!rec[i]},delRec(i){delete rec[i]},save(j){localStorage.x=j},load(){return localStorage.x||''}}})()"""
def draw(pg):
    """Write what the pad expects, with real pointer events."""
    s=pg.evaluate("""()=>{var g=app_()._pad.guide(),r=document.querySelector('.pad').getBoundingClientRect(),o=g.paths.map(s=>s.filter((_,i)=>i%3==0||i==s.length-1)).concat(g.dots.map(d=>[d]));
      if(!g.paths.length){var rows={};g.tgt.forEach(p=>(rows[p[1]]=rows[p[1]]||[]).push(p));o=[];Object.values(rows).filter((_,i)=>i%2==0).forEach(q=>{var c=[q[0]];for(var i=1;i<=q.length;i++){if(i==q.length||q[i][0]-q[i-1][0]>12){c.push(q[i-1]);o.push(c);if(i<q.length)c=[q[i]]}}})}
      return o.map(s=>s.map(p=>[p[0]+r.left,p[1]+r.top]))}""")
    for st in s:
        pg.mouse.move(*st[0]); pg.mouse.down()
        for p in st[1:]: pg.mouse.move(*p)
        pg.mouse.up()
def play(pg,shots=False,wrong=False):
    n=0;last=None
    for _ in range(400):
        if pg.query_selector(".fin"): return n
        if pg.query_selector(".home"): return n
        step=pg.evaluate("document.getElementById('app').dataset.step")
        if shots and step!=last: pg.wait_for_timeout(500); pg.screenshot(path=f"{out}/step{int(step):02d}.png"); 
        if step!=last: n+=1; last=step
        if pg.query_selector(".pad"):
            pg.wait_for_timeout(100)
            if step=="4": 
                if shots: pg.screenshot(path=f"{out}/demo.png")
                pg.wait_for_function("document.querySelector('#nx')&&heard.indexOf('p_trace')>=0",timeout=30000); pg.wait_for_timeout(100)
            draw(pg)
            if shots: pg.wait_for_timeout(500); pg.screenshot(path=f"{out}/drawn{step}.png")
            pg.wait_for_selector("#nx:not([hidden])",timeout=9000)
        elif pg.query_selector(".opt[data-ok]"):
            if wrong and pg.query_selector(".opt[data-ok='0']:not(.off)"): pg.click(".opt[data-ok='0']:not(.off)"); pg.wait_for_timeout(60)
            o=pg.query_selector(".opt[data-ok='1']:not(.yes)")
            if o: o.click()
            pg.wait_for_timeout(120); continue
        elif pg.query_selector(".read"): pg.click(".read")
        pg.wait_for_selector("#nx:not([hidden])",timeout=9000); pg.click("#nx"); pg.wait_for_timeout(40)
    raise Exception("stuck")
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport=dict(width=1333,height=776),device_scale_factor=1); c.add_init_script(FAKE.replace("CLIPS[i]","window.CLIPS&&!CLIPS[i]").replace("if(!window","if(window")+";window.app_=()=>document.getElementById('app')")
    pg=c.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e))); pg.on("console",lambda m:m.type=="error" and errs.append(m.text))
    pg.goto("file://"+root); pg.wait_for_selector(".welcome"); 
    if out: pg.screenshot(path=out+"/welcome.png")
    pg.click("#st")
    for i in range(2):
        pg.wait_for_timeout(300); pg.wait_for_selector(".pad"); pg.wait_for_timeout(3600)
        if out: pg.screenshot(path=f"{out}/warm{i}.png")
        draw(pg); pg.wait_for_timeout(1400)
    pg.wait_for_selector(".home",timeout=9000)
    if out: pg.screenshot(path=out+"/home0.png")
    res=[]
    which=range(28) if not os.environ.get("QUICK") else [0,1,17]
    for i in which:
        pg.evaluate(f"__t.lesson({i},0)"); pg.evaluate("heard.length=0"); n=play(pg,shots=bool(out) and i==1,wrong=i%3==0); res.append(n)
        assert pg.query_selector(".fin"),i
        if out and i==1: pg.wait_for_timeout(300); pg.screenshot(path=out+"/fin.png")
        pg.wait_for_selector("#nx:not([hidden])"); pg.click("#nx"); pg.wait_for_selector(".home")
    print("lessons finished, steps:",res)
    st=json.loads(pg.evaluate("localStorage.x")); print("saved:",len(st["done"]),"weak",st["weak"]); pg.reload(); pg.wait_for_selector(".home"); assert len(pg.query_selector_all(".tile.done"))==len(res)
    pg.click("#rv"); play(pg); print("review ok")
    pg.click("#nm"); pg.fill("#ni","فاطمة"); pg.click("#sv"); pg.wait_for_timeout(300); draw(pg); pg.wait_for_timeout(500)
    if out: pg.screenshot(path=out+"/name.png")
    pg.wait_for_selector("#nx:not([hidden])",timeout=9000); assert pg.evaluate("onBack()")
    if out: pg.screenshot(path=out+"/home1.png")
    pg.evaluate("__t.helper()"); pg.click("[data-x=r]"); pg.click("[data-x=r]"); assert pg.query_selector("[data-x=d]").evaluate("e=>e.style.visibility")=="visible"
    if out: pg.screenshot(path=out+"/helper.png")
    # free writing: a wrong letter must not pass, and the way forward opens after 3 tries
    pg.evaluate("__t.lesson(4,5)"); pg.wait_for_selector(".pad")
    for i in range(3):
        pg.mouse.move(400,300); pg.mouse.down(); pg.mouse.move(700,300); pg.mouse.up(); pg.wait_for_timeout(3200); print("try",i+1,"next shown:",bool(pg.query_selector("#nx:not([hidden])")))
    pg.set_viewport_size(dict(width=800,height=1309))
    for nme,js in [("p_home","__t.home()"),("p_listen","__t.lesson(1,0)"),("p_pics","__t.lesson(1,1)"),("p_trace","__t.lesson(6,6)"),("p_syl","__t.lesson(1,7)")]:
        pg.evaluate(js); pg.wait_for_timeout(400)
        if out: pg.screenshot(path=f"{out}/{nme}.png")
    print("errors:",errs); b.close(); sys.exit(1 if errs else 0)
