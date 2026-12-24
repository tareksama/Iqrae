// Writing surface. mode: "guide" (write along the route), "free" (no guide)
function Pad(host,o){
  var cv=document.createElement("canvas"),g=cv.getContext("2d"),me=this,ink=[],cur=null,W,H,em,ox,oy,tgt=[],dots=[],R,timer,anim=0,demoT=-1,missed=[],done=false,penAt=0,paths=[],nextStart=null;
  cv.className="pad";host.appendChild(cv);var FONT="Naskh";
  function P(p){return [ox+p[0]*em,oy+p[1]*em]}
  function layout(){
    var r=host.getBoundingClientRect(),d=window.devicePixelRatio||1;W=r.width;H=r.height;cv.width=W*d;cv.height=H*d;cv.style.width=W+"px";cv.style.height=H+"px";g.setTransform(d,0,0,d,0,0);
    var b;
    if(o.strokes)b=[0,0,1,1],b=o.strokes.b;
    else{g.font="200px "+FONT;g.textAlign="left";g.direction="rtl";var m=g.measureText(o.text);b=[-m.actualBoundingBoxLeft/200,-m.actualBoundingBoxAscent/200,m.actualBoundingBoxRight/200,m.actualBoundingBoxDescent/200]}
    var bw=b[2]-b[0],bh=b[3]-b[1];em=Math.min(W*.8/bw,H*.72/bh);ox=(W-bw*em)/2-b[0]*em;oy=(H-bh*em)/2-b[1]*em;
    if(o.strokes){paths=o.strokes.s.map(function(s){return s.map(P)});tgt=Judge.flat(paths);dots=o.strokes.d.map(P);R=Math.max(24,em*.08)}
    else{ // a word: find its centre line from the very pixels that are shown
      var k=Math.min(1,150/em),c=document.createElement("canvas");c.width=Math.ceil(W*k);c.height=Math.ceil(H*k);var q=c.getContext("2d");q.scale(k,k);glyph(q,"#000");
      var a=q.getImageData(0,0,c.width,c.height).data,on=new Uint8Array(c.width*c.height);for(var i=0;i<on.length;i++)on[i]=a[i*4+3]>127?1:0;
      var r=Route.find({w:c.width,h:c.height,on:on},em*k,o.text,STROKES),up=function(p){return [p[0]/k,p[1]/k]};paths=r.s.map(function(s){return s.map(up)});dots=r.d.map(up);tgt=Judge.flat(paths);R=Math.max(22,em*.08)}
    hint();draw();
  }
  function hint(){ // where the pen should go next: the first piece not yet written
    var p=Judge.flat(Judge.dense(ink,R/3));nextStart=null;
    paths.some(function(s){var i=s.findIndex(function(t){return !Judge.near(t,p,R)}),left=s.filter(function(t){return !Judge.near(t,p,R)}).length;if(left>Math.max(1,s.length*.1)){nextStart=s[i];return true}});
    if(!nextStart)nextStart=dots.filter(function(t){return !Judge.near(t,p,R*1.1)})[0]||null}
  function snap(s){ // settle a finished stroke exactly onto the route; ink that is far away stays where it was written
    var raw=Judge.dense([s.slice()],3)[0];s.length=0;raw.forEach(function(p){s.push(p)}); // even spacing, so smoothing cannot cut corners
    var lim=R*1.35,segs=paths.concat(dots.map(function(d){return [d,d]})),q=s.map(function(p){var best=lim*lim,t=null;segs.forEach(function(r){for(var i=1;i<r.length;i++){var a=r[i-1],vx=r[i][0]-a[0],vy=r[i][1]-a[1],l=vx*vx+vy*vy,u=l?Math.max(0,Math.min(1,((p[0]-a[0])*vx+(p[1]-a[1])*vy)/l)):0,x=a[0]+vx*u,y=a[1]+vy*u,d=(p[0]-x)*(p[0]-x)+(p[1]-y)*(p[1]-y);if(d<best){best=d;t=[x,y]}}});return t||p});
    for(var n=0;n<3;n++)q=q.map(function(p,i){return i&&i<q.length-1?[(q[i-1][0]+2*p[0]+q[i+1][0])/4,(q[i-1][1]+2*p[1]+q[i+1][1])/4]:p});s.fit=q;s.t=Date.now()}
  function glyph(q,color){q.font=em+"px "+FONT;q.textAlign="left";q.textBaseline="alphabetic";q.direction="rtl";q.fillStyle=color;q.fillText(o.strokes?o.letter:o.text,ox,oy)}
  function line(q,pts,w,color){q.strokeStyle=color;q.fillStyle=color;q.lineWidth=w;q.lineCap=q.lineJoin="round";q.beginPath();
    if(pts.length<2||Math.hypot(pts[0][0]-pts[pts.length-1][0],pts[0][1]-pts[pts.length-1][1])<2&&pts.length<5){q.arc(pts[0][0],pts[0][1],w*.62,0,7);q.fill();return}
    q.moveTo(pts[0][0],pts[0][1]);for(var i=1;i<pts.length-1;i++)q.quadraticCurveTo(pts[i][0],pts[i][1],(pts[i][0]+pts[i+1][0])/2,(pts[i][1]+pts[i+1][1])/2);var e=pts[pts.length-1];q.lineTo(e[0],e[1]);q.stroke()}
  function draw(){
    g.clearRect(0,0,W,H);
    if(o.letter||o.text){g.strokeStyle="#c9d8d5";g.lineWidth=2;g.setLineDash([10,10]);g.beginPath();g.moveTo(24,oy);g.lineTo(W-24,oy);g.stroke();g.setLineDash([])}
    if(o.mode!=="free"||me.ghost)glyph(g,done?"#bfe3cd":"#d3dfdd");
    if(o.strokes&&!o.letter)paths.forEach(function(s){line(g,s,46,done?"#bfe3cd":"#d3dfdd")});
    var iw=Math.max(12,Math.min(26,em*.055));
    if(o.mode==="guide"&&!done){g.strokeStyle="#fff";g.lineWidth=Math.max(3,em*.012);g.lineCap="round";g.setLineDash([1,Math.max(9,em*.04)]);paths.forEach(function(s){g.beginPath();s.forEach(function(p,i){i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])});g.stroke()});g.setLineDash([])}
    ink.forEach(function(s){var u=s;if(s.fit){var f=Math.min(1,(Date.now()-s.t)/260);f=f*(2-f);u=s.map(function(p,i){return [p[0]+(s.fit[i][0]-p[0])*f,p[1]+(s.fit[i][1]-p[1])*f]})}line(g,u,iw,done?"#17864a":"#12332f")});
    missed.forEach(function(p){g.fillStyle="rgba(232,120,20,.8)";g.beginPath();g.arc(p[0],p[1],Math.max(5,iw*.4),0,7);g.fill()});
    if(o.mode==="guide"&&!done&&demoT<0&&!cur){var s=nextStart;if(s){var k=9+5*Math.sin(Date.now()/220);g.fillStyle="rgba(23,163,74,.28)";g.beginPath();g.arc(s[0],s[1],16+k,0,7);g.fill();g.fillStyle="#17a34a";g.beginPath();g.arc(s[0],s[1],13,0,7);g.fill()}}
    if(demoT>=0){var n=demoT,tip=null;
      paths.forEach(function(s){if(n<=0)return;var u=s.slice(0,Math.ceil(n));line(g,u,iw,"#0b6e5f");tip=u[u.length-1];n-=s.length+8});
      dots.forEach(function(p){if(n<=0)return;line(g,[p],iw*1.3,"#0b6e5f");tip=p;n-=16});
      if(tip){g.save();g.translate(tip[0],tip[1]);g.rotate(.62);g.fillStyle="#e8a317";g.fillRect(-9,-118,18,92);g.fillStyle="#12332f";g.beginPath();g.moveTo(-9,-26);g.lineTo(0,0);g.lineTo(9,-26);g.fill();g.restore()}
      if(n>18){demoT=-1;var f=me.onDemo;me.onDemo=null;f&&f()}}
  }
  function loop(){if(!cv.isConnected){return}if(demoT>=0)demoT+=o.strokes?.42:.6;if(demoT>=0||(o.mode==="guide"&&!done))draw();anim=requestAnimationFrame(loop)}
  function pos(e){var r=cv.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
  cv.addEventListener("pointerdown",function(e){
    if(done||me.locked)return;
    if(demoT>=0){demoT=-1;var f=me.onDemo;me.onDemo=null;f&&f()} // starting to write ends the demonstration
    if(e.pointerType==="pen")penAt=Date.now();else if(e.pointerType==="touch"&&Date.now()-penAt<4000)return; // resting palm
    if(cur)return;clearTimeout(timer);missed=[];me.ghost=false;cur=[pos(e)];cur.id=e.pointerId;ink.push(cur);try{cv.setPointerCapture(e.pointerId)}catch(x){}draw();e.preventDefault()});
  cv.addEventListener("pointermove",function(e){if(!cur||e.pointerId!==cur.id)return;if(e.pointerType==="pen")penAt=Date.now();
    var l=e.getCoalescedEvents?e.getCoalescedEvents():[];if(!l.length)l=[e];l.forEach(function(v){var p=pos(v),q=cur[cur.length-1];if(Math.hypot(p[0]-q[0],p[1]-q[1])>1.5)cur.push(p)});draw()});
  function up(e){if(!cur||e.pointerId!==cur.id)return;if(o.mode==="guide")snap(cur);cur=null;hint();
    if(o.mode==="free"){timer=setTimeout(judge,2000)}
    else{var r=res();if(r.ok)timer=setTimeout(finish,350);else timer=setTimeout(judge,3800)}}
  cv.addEventListener("pointerup",up);cv.addEventListener("pointercancel",function(e){if(cur&&e.pointerId===cur.id){ink.pop();cur=null;draw()}});
  function res(){return Judge.trace(ink,tgt,R,dots)}
  function finish(){done=true;missed=[];ink.forEach(function(s){s.t=0});draw();o.onOk&&o.onOk()}
  function judge(){
    if(!cv.isConnected||cur||done)return;var r=o.mode==="free"?freeJudge():res();if(r.ok)return finish();
    if(o.mode==="free"){o.onMiss&&o.onMiss(r);return}
    if(r.stray>.35){ink=[];missed=[];hint();draw()}else{missed=r.missed.concat(r.dots);hint();draw()}
    o.onMiss&&o.onMiss(r)}
  function freeJudge(){var me_=null,A=(o.all||[]).map(function(t){var h={s:t.s.map(function(s){return s.map(P)}),d:t.d.map(P)};if(t===o.strokes)me_=h;return h});return Judge.free(ink,me_||{s:paths,d:dots},A)}
  this.clear=function(){clearTimeout(timer);ink=[];cur=null;missed=[];done=false;me.ghost=false;hint();draw()};
  this.demo=function(cb){me.clear();me.onDemo=cb;demoT=0};
  this.showGhost=function(){me.clear();me.ghost=true;draw()};
  this.isDone=function(){return done};this.guide=function(){return {paths:paths,dots:dots,R:R,ink:ink}};
  var ro=new ResizeObserver(function(){if(!cv.isConnected)return ro.disconnect();var r=host.getBoundingClientRect();if(Math.abs(r.width-W)>2||Math.abs(r.height-H)>2){me.clear();layout()}});
  layout();ro.observe(host);loop();
}
