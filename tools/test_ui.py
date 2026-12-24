"""Plays through the whole app in Chromium at Galaxy Tab S6 Lite size (2000x1200 at density 1.5).
Run: python3 tools/test_ui.py [screenshot dir]      QUICK=1 tests three letters only"""
import sys,os,json
from playwright.sync_api import sync_playwright
root=os.path.abspath(os.path.join(os.path.dirname(__file__),"../app/src/main/assets/index.html")); out=sys.argv[1] if len(sys.argv)>1 else None
FAKE="""(()=>{var rec={},st=window.setTimeout;window.setTimeout=(f,t)=>st(f,(t||0)/5);window.heard=[];window.exited=0;window.Native={play(i,t){heard.push(i);if(window.CLIPS&&!CLIPS[i])throw Error('no clip '+i);st(()=>clipEnd(t),4)},stop(){},startRec(i){rec[i]=1;return true},stopRec(){},hasRec(i){return !!rec[i]},delRec(i){delete rec[i]},exit(){exited=1},save(j){localStorage.x=j},load(){return localStorage.x||''}}})()"""
OPEN="#nx:not([hidden])"
def draw(pg,wob=0):
    """Write along the route like a hand: real pointer events, optionally off by a few pixels."""
    s=pg.evaluate("""w=>{var p=document.getElementById('app')._pad,g=p.guide(),r=document.querySelector('.pad').getBoundingClientRect();
      return g.paths.map(s=>s.filter((_,i)=>i%2==0||i==s.length-1)).concat(g.dots.map(d=>[d])).map((s,k)=>s.map((p,i)=>[p[0]+r.left+w*Math.sin(i/4+k),p[1]+r.top+w*Math.cos(i/5+k)]))}""",wob)
    for st in s:
        pg.mouse.move(*st[0]); pg.mouse.down()
        for p in st[1:]: pg.mouse.move(*p)
        pg.mouse.up()
def play(pg,tag=None,wrong=False):
    """Until the medal of a part (or home). Returns the number of steps."""
    n=0;last=None
    for _ in range(300):
        if pg.query_selector(".fin") or pg.query_selector(".home"): return n
        step=pg.evaluate("document.getElementById('app').dataset.step")
        if step!=last:
            n+=1; last=step
            if tag: pg.wait_for_timeout(250); pg.screenshot(path=f"{out}/{tag}_{int(step):02d}.png")
        if pg.query_selector(".pad"):
            pg.wait_for_timeout(60); draw(pg,7)
            if tag: pg.screenshot(path=f"{out}/{tag}_{int(step):02d}w.png")
            pg.wait_for_selector(OPEN,timeout=4000)
            assert pg.query_selector(".stamp") or pg.evaluate("document.getElementById('app')._pad.isDone()"),("not accepted",step)
        elif pg.query_selector(".opt[data-ok]"):
            w=pg.query_selector(".opt[data-ok='0']:not(.off)")
            if wrong and w and not pg.query_selector(".opt.yes"): w.click(); pg.wait_for_timeout(20)
            try: pg.click(".opt[data-ok='1']:not(.yes)",timeout=300)
            except Exception: pass
            pg.wait_for_timeout(50); continue
        elif pg.query_selector("button.read"): pg.click("button.read")
        pg.wait_for_selector(OPEN,timeout=4000)
        if pg.evaluate("document.getElementById('app').dataset.step")==step and pg.query_selector(OPEN): pg.click(OPEN,timeout=2000)
        pg.wait_for_timeout(20)
    raise Exception("stuck")
def shot(pg,n):
    if out: pg.wait_for_timeout(350); pg.screenshot(path=f"{out}/{n}.png")
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport=dict(width=1333,height=776),device_scale_factor=1.5 if out else 1); c.add_init_script(FAKE)
    pg=c.new_page(); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e))); pg.on("console",lambda m:m.type=="error" and errs.append(m.text))
    pg.goto("file://"+root); pg.wait_for_selector(".welcome"); pg.click("#st")
    for i in range(2): pg.wait_for_selector(".pad"); pg.wait_for_timeout(150); draw(pg); pg.wait_for_timeout(500)
    pg.wait_for_selector(".home",timeout=9000); shot(pg,"home0")
    pg.click(".node.lock >> nth=0"); assert pg.query_selector(".home"),"locked letters stay locked"
    res=[];quick=os.environ.get("QUICK"); stop=5 if quick else 34; i=0
    while i<stop:   # follow the path exactly as a learner does: the big round button
        letter=pg.inner_text(".node.now span"); pg.click("#st"); st=not letter.strip(); r=[]
        for part in range(1 if st else 3):
            r.append(play(pg,f"L{i}p{part}" if out and i in(1,5) else None,wrong=i%4==0)); assert pg.query_selector(".fin"),(i,part)
            if part==1: shot(pg,f"medal{i}")
            pg.wait_for_selector(OPEN); pg.click(OPEN)
        pg.wait_for_selector(".home"); res.append((letter.strip() or "station",r)); i+=1
        if i==2 and out: shot(pg,"home2")
    print("path:",res); assert pg.evaluate("heard.every(i=>CLIPS[i])")
    if not quick: assert pg.query_selector(".goal.done"); print("reached the end of the path")
    n=len(pg.query_selector_all("button.node.done")); pg.reload(); pg.wait_for_selector(".home"); assert len(pg.query_selector_all("button.node.done"))==n; print("progress kept:",n)
    # stop in the middle of a lesson, come back to the same step
    pg.evaluate("__t.lesson(4,0)"); pg.wait_for_selector(OPEN); pg.click(OPEN); pg.wait_for_timeout(50); pg.click("#hm"); pg.evaluate("__t.lesson(4,0)"); assert pg.evaluate("document.getElementById('app').dataset.step")=="1"; pg.click("#hm")
    # names
    pg.click("#nm"); pg.fill("#ni","فاطمة"); shot(pg,"nameform"); pg.click("#sv"); pg.wait_for_selector(".pad"); pg.wait_for_timeout(100); draw(pg,8); pg.wait_for_selector(OPEN); shot(pg,"name"); pg.click("#hm")
    pg.click("#sw"); pg.click("#ad"); pg.fill("#ni","يوسف"); pg.click("#sv"); pg.wait_for_selector(".people"); shot(pg,"who")
    pg.click(".pick >> nth=1"); pg.wait_for_selector(".welcome"); assert pg.evaluate("onBack()")==False
    pg.evaluate("__t.who()"); pg.click(".pick >> nth=0"); pg.wait_for_selector(".home"); assert len(pg.query_selector_all("button.node.done"))==n
    pg.click("#sw"); pg.click("[data-e='0']"); pg.fill("#ni","فاطمة الزهراء"); pg.click("#sv"); assert "الزهراء" in pg.inner_text(".people"); pg.click("#hm"); shot(pg,"home3")
    # writing the wrong thing over a word is not accepted
    pg.evaluate("__t.lesson(1,1)"); pg.wait_for_selector(".pad"); pg.mouse.move(300,300); pg.mouse.down(); pg.mouse.move(1000,350,steps=20); pg.mouse.up(); pg.wait_for_timeout(1200); assert not pg.evaluate("document.getElementById('app')._pad.isDone()")
    pg.evaluate("__t.helper()"); shot(pg,"helper"); pg.click("[data-x=r]"); pg.click("[data-x=r]"); pg.click("#hm")
    pg.click("#cl"); assert pg.evaluate("exited")==1; print("names, resume, close ok")
    pg.set_viewport_size(dict(width=800,height=1309))
    for nme,js in [("p_home","__t.home()"),("p_trio","__t.lesson(5,0)"),("p_who","__t.who()")]: pg.evaluate(js); shot(pg,nme)
    for k in (4,6): pg.evaluate(f"var a=JSON.parse(localStorage.x);a.users[0].at=[5,0,{k}];a.users[0].part[5]=0;localStorage.x=JSON.stringify(a)"); pg.reload(); pg.wait_for_selector(".home"); pg.evaluate("__t.lesson(5,0)"); shot(pg,f"p_step{k}")
    print("errors:",errs); b.close(); sys.exit(1 if errs else 0)
