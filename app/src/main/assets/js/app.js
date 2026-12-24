(function(){
var N=window.Native,app=document.getElementById("app"),A={cur:0,users:[]},S;
function fresh(name){return {name:name||"",warm:false,part:{},st:{},weak:{},at:null,free:false}}
try{var raw=N?N.load():localStorage.getItem("iqrae"),old=raw?JSON.parse(raw):null;
  if(old&&old.users)A=old;else if(old){var u=fresh(old.name);u.warm=old.warm;u.weak=old.weak||{};(old.done||[]).forEach(function(i){u.part[i]=3});A.users=[u]}}catch(e){}
if(!A.users.length)A.users=[fresh()];S=A.users[A.cur]||A.users[A.cur=0];
function save(){var j=JSON.stringify(A);try{N?N.save(j):localStorage.setItem("iqrae",j)}catch(e){}}
function part(i){return S.part[i]||0}
function done(){return LETTERS.filter(function(l){return part(l.id)>=3})}
// The learning path: 28 letters in 6 stations; every station ends with a review
var STOPS=[4,9,14,19,23,27],PATH=[];LETTERS.forEach(function(l){PATH.push({l:l.id});var k=STOPS.indexOf(l.id);if(k>=0)PATH.push({s:k})});
function complete(n){return n.l!==undefined?part(n.l)>=3:!!S.st[n.s]}
function here(){for(var i=0;i<PATH.length;i++)if(!complete(PATH[i]))return i;return PATH.length}
var I={ // interface icons, 24x24
 home:'<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>',ear:'<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
 next:'<path d="M14 5 7 12l7 7" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>',
 redo:'<path d="M6 9a7 7 0 1 1-1 5M5 4v5h5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
 pen:'<path d="m4 20 1-5L16 4l4 4L9 19z"/>',ok:'<path d="m5 13 5 5 9-11" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>',
 close:'<path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/>',
 swap:'<circle cx="12" cy="7.5" r="3.6"/><path d="M5 19c.4-4 3-5.8 7-5.8s6.6 1.8 7 5.8z"/><path d="M2 9V5h4M2 5l3 3M22 9V5h-4M22 5l-3 3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
 plus:'<path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>',flag:'<path d="M6 3v18M6 4h12l-3 4 3 4H6" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',star:'<path d="m12 3 2.7 5.7 6.300.8-4.6 4.3 1.2 6.200-5.600-3.100L6.4 20l1.200-6.200L3 9.500l6.300-.8z"/>',
 help:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 3.5-7 8-7s8 2 8 7z"/>',mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
 stop:'<rect x="6" y="6" width="12" height="12" rx="2"/>',bin:'<path d="M5 7h14l-1 14H6zM9 4h6v2H9z"/>',play:'<path d="M8 5v14l11-7z"/>'};
function ic(n){return '<svg class="ic" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">'+I[n]+'</svg>'}
function pic(n){return '<svg class="pic" viewBox="0 0 128 128" aria-hidden="true">'+ICONS[n]+'</svg>'}
function el(h){var d=document.createElement("div");d.innerHTML=h.trim();return d.firstChild}
function $(s,r){return (r||app).querySelector(s)}
function shuffle(a){a=a.slice();for(var i=a.length;i>1;){var j=Math.random()*i--|0,t=a[i];a[i]=a[j];a[j]=t}return a}
function tap(e,f){e.addEventListener("click",f)}
var view=0,back=null,replay=[],GOOD=["p_good1","p_good2","p_good3"];
function later(ms,f){var v=view;setTimeout(function(){if(v===view)f()},ms)}
function good(){return Voice.say(GOOD[Math.random()*3|0])}
function ask(){replay=[].slice.call(arguments);return Voice.say(replay)}
window.onBack=function(){if(back){back();return true}Voice.stop();return false};

// ---------- frame used by every screen except home
function frame(n,total,onHome){
  view++;Voice.stop();back=onHome;
  app.innerHTML='<div class="scr"><header><button class="round" id="hm" aria-label="الرئيسية">'+ic("home")+'</button><div class="dots">'+Array.from({length:total},function(_,i){return '<i class="'+(i<n?"on":i===n?"now":"")+'"></i>'}).join("")+'</div><button class="round ear" id="ear" aria-label="استمع">'+ic("ear")+'</button></header><main id="m"></main><footer><div id="tools"></div><button class="go" id="nx" aria-label="التالي" hidden>'+ic("next")+'</button></footer></div>';
  tap($("#hm"),onHome);tap($("#ear"),function(){Voice.say(replay)});return $("#m")}
function ready(f){var b=$("#nx");b.hidden=false;b.onclick=f}
function tool(icon,label,f){var b=el('<button class="round" aria-label="'+label+'">'+ic(icon)+'</button>');tap(b,f);$("#tools").appendChild(b);return b}
function stamp(){var t=el('<div class="stamp">'+ic("ok")+'</div>');$("#m").appendChild(t);setTimeout(function(){t.remove()},1100)}

// ---------- home: the learning path
function open(n){n.l!==undefined?lesson(n.l,part(n.l)>=3?0:part(n.l)):station(n.s)}
function home(){
  view++;Voice.stop();back=null;var h=here(),cur=PATH[h],GAP=150,W=PATH.length*GAP+260;
  function face(n){return n.l!==undefined?LETTERS[n.l].c:ic("flag")}
  app.innerHTML='<div class="home"><aside><div class="top"><button class="round shut" id="cl" aria-label="إغلاق التطبيق">'+ic("close")+'</button><h1>اقرأ</h1></div><button class="start" id="st" aria-label="أكمل الطريق"><b>'+(cur?face(cur):ic("star"))+'</b></button>'+
    '<div class="names"><button class="card" id="nm" aria-label="كتابة اسمي">'+ic("pen")+'<span class="nm"></span></button><button class="card sw" id="sw" aria-label="تبديل الاسم">'+ic("swap")+'</button></div>'+
    '<div class="low"><button class="round ear" id="ear" aria-label="استمع">'+ic("ear")+'</button><button class="round" id="rv" aria-label="مراجعة">'+ic("redo")+'</button><button class="round dim" id="hp" aria-label="للمساعد">'+ic("help")+'</button></div></aside><section class="road"><div class="land" style="width:'+W+'px"></div></section></div>';
  $(".nm").textContent=S.name;
  var land=$(".land"),H=land.clientHeight||600,mid=H/2,amp=Math.max(40,H/2-120),pts=PATH.map(function(_,i){return [W-150-i*GAP,mid+Math.sin(i*.9)*amp]});pts.push([W-150-PATH.length*GAP,mid]);
  function way(k){var d="M"+pts[0];for(var i=1;i<=k;i++){var p=pts[i-1],q=pts[i],m=(p[0]+q[0])/2;d+=" C"+m+" "+p[1]+" "+m+" "+q[1]+" "+q}return d}
  var svg='<svg width="'+W+'" height="'+H+'" aria-hidden="true"><path class="w1" d="'+way(PATH.length)+'"/>'+(h?'<path class="w2" d="'+way(h)+'"/>':"")+'<path class="w3" d="'+way(PATH.length)+'"/></svg>';
  land.innerHTML=svg+PATH.map(function(n,i){var ok=complete(n),lock=i>h&&!S.free&&!(n.l!==undefined&&part(n.l)),p=n.l!==undefined?part(n.l):0,C=2*Math.PI*47;
    var ring=n.l!==undefined?'<svg class="ring" viewBox="0 0 100 100">'+[0,1,2].map(function(k){return '<circle cx="50" cy="50" r="47" pathLength="'+C+'" stroke-dasharray="'+(C/3-9)+" "+C+'" transform="rotate('+(-84+k*120)+' 50 50)" class="'+(k<p?"on":"")+'"/>'}).join("")+'</svg>':"";
    return '<button class="node'+(n.s!==undefined?" stop":"")+(ok?" done":i===h?" now":lock?" lock":"")+'" data-i="'+i+'" style="left:'+pts[i][0]+'px;top:'+pts[i][1]+'px">'+ring+'<span>'+face(n)+'</span></button>'}).join("")+'<div class="node goal'+(h>=PATH.length?" done":"")+'" style="left:'+pts[PATH.length][0]+'px;top:'+pts[PATH.length][1]+'px">'+ic("star")+'</div>';
  var road=$(".road"),x=pts[Math.min(h,PATH.length)][0];road.scrollLeft=x-W+road.clientWidth/2; // rtl: 0 is the right edge
  $("#rv").disabled=done().length<2;
  tap($("#cl"),function(){Voice.stop();N&&N.exit?N.exit():window.close()});
  tap($("#st"),function(){cur?open(cur):review(10)});tap($("#ear"),function(){Voice.say(replay)});tap($("#nm"),nameScreen);tap($("#sw"),who);tap($("#rv"),function(){review(8)});
  land.querySelectorAll("button.node").forEach(function(t){tap(t,function(){t.classList.contains("lock")?Voice.say("p_path"):open(PATH[+t.dataset.i])})});
  var hp=$("#hp"),tm;hp.addEventListener("pointerdown",function(){hp.classList.add("hold");tm=setTimeout(helper,900)});["pointerup","pointerleave","pointercancel"].forEach(function(e){hp.addEventListener(e,function(){clearTimeout(tm);hp.classList.remove("hold")})});
  hp.addEventListener("contextmenu",function(e){e.preventDefault()});
  ask("p_path");
}
// ---------- first launch: tap, then two warm-up lines
function welcome(){
  view++;back=null;app.innerHTML='<div class="welcome"><button class="start" id="st" aria-label="ابدأ">'+ic("next")+'</button><button class="round ear" id="ear" aria-label="استمع">'+ic("ear")+'</button></div>';
  tap($("#st"),function(){warm(0)});tap($("#ear"),function(){Voice.say(replay)});ask("p_welcome")}
function warm(i){
  var m=frame(i,2,function(){S.warm=true;save();home()}),p=[],k;
  if(!i)for(k=0;k<=40;k++)p.push([2-k*.05,-.5]);else for(k=0;k<=60;k++)p.push([2-k/30,-.5-.28*Math.sin(k/60*Math.PI*3)]);
  var ys=p.map(function(a){return a[1]}),h=el('<div class="board"></div>');m.appendChild(h);
  var pad=new Pad(h,{mode:"guide",letter:"",strokes:{s:[p],d:[],b:[0,Math.min.apply(0,ys)-.1,2,Math.max.apply(0,ys)+.1]},onOk:function(){stamp();good().then(function(ok){ok&&(i?end():warm(1))});ready(i?end:function(){warm(1)})},onMiss:function(){Voice.say("p_again")}});
  function end(){S.warm=true;save();home()}
  app._pad=pad;ask(i?"p_warm_curve":"p_warm_line");pad.demo()}

// ---------- building blocks
function hl(word,c){ // colour the lesson's letter inside a word
  var o="",a=Array.from(word.normalize("NFC")),same={"أ":"ا","إ":"ا","آ":"ا"};
  for(var i=0;i<a.length;i++){var t=a[i];while(i+1<a.length&&/[\u064b-\u0652]/.test(a[i+1]))t+=a[++i];o+=(same[t[0]]||t[0])===c?"<em>"+t+"</em>":t}return o}
function choose(m,o){ // o: prompt ids, options [{html,a,ok}], cls, done, weakId
  m.innerHTML='<div class="opts '+o.cls+'"></div>';var box=m.firstChild,over=false;
  (o.keep?o.options:shuffle(o.options)).forEach(function(q){var b=el('<button class="opt">'+q.html+'</button>');b.dataset.ok=q.ok?1:0;box.appendChild(b);
    tap(b,function(){if(over||b.classList.contains("off"))return;
      if(q.ok){over=true;b.classList.add("yes");if(!box.dataset.miss&&S.weak[o.weakId]){S.weak[o.weakId]--;save()}
        Voice.say(q.a,GOOD[Math.random()*3|0]).then(function(ok){ok&&o.done()});ready(o.done)}
      else{b.classList.add("off");if(!box.dataset.miss){box.dataset.miss=1;S.weak[o.weakId]=Math.min(5,(S.weak[o.weakId]||0)+2);save()}
        Voice.say.apply(null,[q.a,"p_again"].concat(o.prompt))}})});
  ask.apply(null,o.prompt)}
function letterQuiz(m,l,pool,done){
  var w=shuffle(pool.filter(function(x){return x.id!==l.id})).slice(0,2);
  while(w.length<2){var x=LETTERS[Math.random()*28|0];if(x.id!==l.id&&w.indexOf(x)<0)w.push(x)}
  choose(m,{cls:"big",prompt:["p_pick_letter",l.a],weakId:l.id,done:done,options:[l].concat(w).map(function(x){return {html:x.c,a:x.a,ok:x===l}})})}
function rounds(n,run,done){var i=0,v=view;(function step(){if(v!==view)return;if(i>=n)return done();var fired=false;$("#nx").hidden=true;run(i++,function(){if(!fired){fired=true;step()}})})()}
function writing(m,o,prompt,done,modal){
  m.innerHTML=o.pic?'<div class="copy"><button class="face mini">'+pic(o.pic.icon)+'</button><div class="board"></div></div>':'<div class="board"></div>';
  var h=$(".board",m),miss=0;if(o.pic)tap($(".mini",m),function(){Voice.say(o.pic.a)});
  o.onOk=function(){stamp();good().then(function(ok){if(ok&&o.auto)done()});ready(done)};
  o.onMiss=function(r){miss++;if(miss>=3)ready(done); // never trap the learner
    if(o.mode==="free"){pad.locked=true;Voice.say(!r.dotsOk&&r.miss<.2?"p_dots":"p_again");later(900,function(){pad.showGhost();pad.locked=false})}
    else Voice.say(r.dots&&r.dots.length&&r.cover>.85?"p_dots":"p_again")};
  var pad=new Pad(h,o);app._pad=pad;tool("redo","امسح",function(){pad.clear()});
  if(o.mode==="guide")tool("pen","شاهد",function(){pad.demo()});
  ask.apply(null,prompt);return pad}

// ---------- lesson: three parts of about ten minutes: hear it, write it, read it
function bare(w){return w.normalize("NFD").replace(/[\u064b-\u0652]/g,"").normalize("NFC")}
function samePic(p,q){return p.icon===q.icon||bare(p.w)===bare(q.w)}
function strangers(p,n,ok){var o=[];shuffle(LETTERS).some(function(x){var c=x.pics.concat(x.pos).filter(function(q){return !samePic(p,q)&&!o.some(function(r){return samePic(r,q)})&&(!ok||ok(q))});if(c.length)o.push(c[Math.random()*c.length|0]);return o.length>=n});return o}
function matchPic(m,p,id,done){ // read the word, find its picture
  m.innerHTML='<div class="match"><div class="read small">'+p.w+'</div><div class="slot"></div></div>';
  choose($(".slot",m),{cls:"pics",prompt:["p_match_pic"],weakId:id,done:done,options:[p].concat(strangers(p,2)).map(function(q,j){return {html:pic(q.icon),a:q.a,ok:!j}})})}
function matchWord(m,p,id,done){ // look at the picture, find its word
  m.innerHTML='<div class="match"><button class="face mini">'+pic(p.icon)+'</button><div class="slot"></div></div>';tap($(".mini",m),function(){Voice.say(p.a)});
  choose($(".slot",m),{cls:"words",prompt:["p_match_word",p.a],weakId:id,done:done,options:[p].concat(strangers(p,2)).map(function(q,j){return {html:q.w,a:q.a,ok:!j}})})}
function boxes(on){return '<span class="posi">'+[0,1,2].map(function(i){return '<i class="'+(i===on?"on":"")+'"></i>'}).join("")+'</span>'}
function lesson(id,pt){
  var l=LETTERS[id],known=LETTERS.filter(function(x){return x.id<id||part(x.id)>=3}),Z="\u0640",steps=[];
  var G=STROKES[l.c],ALL=Object.keys(STROKES).map(function(k){return STROKES[k]});
  var mids=l.pos.filter(function(p){return p.p==="m"}),fins=l.pos.filter(function(p){return p.p==="f"}),trio=[[l.pics[0],0],[mids[0],1],[fins[0],2]],all=l.pics.concat(l.pos);
  function wordStep(p){steps.push(function(m,go){writing(m,{mode:"guide",text:bare(p.w),pic:p},["p_write_pic",p.a],go)})}
  if(pt===0){
    steps.push(function(m,go){ // listen
      var p=l.pics[0];m.innerHTML='<div class="duo"><button class="face" id="a">'+l.c+'</button><button class="face" id="b">'+pic(p.icon)+'<span class="word">'+hl(p.w,l.c)+'</span></button></div>';
      function lit(x){x.classList.add("lit");setTimeout(function(){x.classList.remove("lit")},900)}
      tap($("#a"),function(){lit(this);Voice.say(l.a)});tap($("#b"),function(){lit(this);Voice.say(p.a)});
      ask("p_listen",l.a,p.a,l.a);later(2500,function(){ready(go)})});
    steps.push(function(m,go){ // picture that starts with the letter
      var ps=shuffle(l.pics).slice(0,2);rounds(ps.length,function(i,done){
        var others=strangers(ps[i],2,function(q){var c=bare(q.w)[0];return ({"أ":"ا","إ":"ا"}[c]||c)!==l.c});
        choose(m,{cls:"pics",prompt:["p_pick_picture",l.a],weakId:id,done:done,options:[ps[i]].concat(others).map(function(p,j){return {html:pic(p.icon),a:p.a,ok:!j}})})},go)});
    steps.push(function(m,go){letterQuiz(m,l,known,go)});
    steps.push(function(m,go){ // shapes by position
      var f=l.join?[[l.c+Z,0],[Z+l.c+Z,1],[Z+l.c,2]]:[[l.c,0],[Z+l.c,2]];
      m.innerHTML='<div class="opts big">'+f.map(function(x){return '<button class="opt">'+x[0]+boxes(x[1])+'</button>'}).join("")+'</div>';
      m.querySelectorAll(".opt").forEach(function(b){tap(b,function(){b.classList.add("yes");Voice.say(l.a)})});ask("p_shapes");later(2500,function(){ready(go)})});
    [0,1].forEach(function(k){steps.push(function(m,go){ // the same letter at the start, in the middle, at the end of three pictured words
      var t=[[l.pics[k]||l.pics[0],0],[mids[k]||mids[0],1],[fins[k]||fins[0],2]];
      m.innerHTML='<div class="opts trio">'+t.map(function(x){return '<button class="opt">'+pic(x[0].icon)+'<span class="word">'+hl(x[0].w,l.c)+'</span>'+boxes(x[1])+'</button>'}).join("")+'</div>';
      m.querySelectorAll(".opt").forEach(function(b,i){tap(b,function(){b.classList.add("yes");Voice.say(t[i][0].a)})});
      ask.apply(null,(k?[]:["p_positions"]).concat(t.map(function(x){return x[0].a})));later(3000,function(){ready(go)})})});
    steps.push(function(m,go){ // where is the letter?
      function only(p,k){return Array.from(bare(p.w)).every(function(c,i,a){c={"أ":"ا","إ":"ا"}[c]||c;return c!==l.c||(i===0?0:i===a.length-1?2:1)===k})} // the letter must be in one place only
      var q=shuffle([[l.pics,0],[mids,1],[fins,2]].map(function(x){var c=x[0].filter(function(p){return only(p,x[1])});return c.length?[c[c.length-1],x[1]]:null}).filter(Boolean));rounds(q.length,function(i,done){var p=q[i][0];
        m.innerHTML='<div class="match"><button class="face mini">'+pic(p.icon)+'<span class="word">'+p.w+'</span></button><div class="slot"></div></div>';tap($(".mini",m),function(){Voice.say(p.a)});
        choose($(".slot",m),{cls:"where",keep:1,prompt:["p_where",l.a,p.a],weakId:id,done:done,options:[0,1,2].map(function(k){return {html:'<b>'+l.c+'</b>'+boxes(k),a:p.a,ok:k===q[i][1]}})})},go)});
  }else if(pt===1){
    steps.push(function(m,go){var p=writing(m,{mode:"guide",letter:l.c,strokes:G},["p_watch"],go);p.demo(function(){ask("p_trace")})});
    steps.push(function(m,go){writing(m,{mode:"free",letter:l.c,strokes:G,all:ALL},["p_alone"],go)});
    (l.join?[l.c+Z,Z+l.c+Z,Z+l.c]:[Z+l.c]).forEach(function(t){steps.push(function(m,go){writing(m,{mode:"guide",text:t},["p_forms"],go)})});
    trio.forEach(function(x){wordStep(x[0])});
    if(l.pics[1])wordStep(l.pics[1]);
  }else{
    steps.push(function(m,go){ // syllables
      m.innerHTML='<div class="opts syl">'+l.syl.map(function(s){return '<button class="opt">'+s.t+'</button>'}).join("")+'</div>';
      m.querySelectorAll(".opt").forEach(function(b,i){tap(b,function(){b.classList.add("yes");Voice.say(l.syl[i].a)})});ask("p_syllables");later(3000,function(){ready(go)})});
    steps.push(function(m,go){var sets=[l.syl.slice(0,3)];if(l.syl.length>3)sets.push(l.syl.slice(3));
      rounds(sets.length,function(i,done){var s=sets[i],r=s[Math.random()*3|0];choose(m,{cls:"big",keep:1,prompt:["p_pick_syllable",r.a],weakId:id,done:done,options:s.map(function(x){return {html:x.t,a:x.a,ok:x===r}})})},go)});
    steps.push(function(m,go){var q=shuffle(all).slice(0,2);rounds(q.length,function(i,done){matchWord(m,q[i],id,done)},go)});
    steps.push(function(m,go){var q=shuffle(all).slice(0,2);rounds(q.length,function(i,done){matchPic(m,q[i],id,done)},go)});
    l.words.forEach(function(w){
      steps.push(function(m,go){m.innerHTML='<button class="read">'+hl(w.w,l.c)+'</button>';tap(m.firstChild,function(){m.firstChild.classList.add("yes");Voice.say(w.a);ready(go)});ask("p_read_word");later(9000,function(){ready(go)})});
      steps.push(function(m,go){writing(m,{mode:"guide",text:bare(w.w)},["p_write_word",w.a],go)})});
    if(mids[1])wordStep(mids[1]);if(fins[1])wordStep(fins[1]);
    if(id>=2)steps.push(function(m,go){var q=pickReview(3,known.filter(function(x){return x!==l}));rounds(q.length,function(i,done){letterQuiz(m,q[i],known,done)},go)});
  }
  var at=S.at&&S.at[0]===id&&S.at[1]===pt&&S.at[2]<steps.length?S.at[2]:0; // carry on where the learner stopped
  run(steps,at,function(i){S.at=[id,pt,i];save()},function(){
    S.at=null;S.part[id]=Math.max(part(id),pt+1);save();
    medal(l.c,pt,pt<2?"p_part":"p_done",pt<2?function(){lesson(id,pt+1)}:home)})}
function run(steps,i,mark,end){if(i>=steps.length)return end();mark(i);var m=frame(i,steps.length,home),gone=false;app.dataset.step=i;steps[i](m,function(){if(!gone){gone=true;run(steps,i+1,mark,end)}})}
function medal(face,pt,say,go){var m=frame(1,1,home);
  m.innerHTML='<div class="fin"><div class="medal">'+face+ic("ok")+'</div><div class="stars">'+[0,1,2].map(function(i){return '<i class="'+(i<=pt?"on":"")+'">'+ic("star")+'</i>'}).join("")+'</div></div>';ask(say);ready(go)}
function station(k){ // end of a station: a mixed review of its letters
  var from=k?STOPS[k-1]+1:0,ls=LETTERS.slice(from,STOPS[k]+1),pool=[];ls.forEach(function(l){l.pics.concat(l.pos).forEach(function(p){if(!pool.some(function(q){return samePic(p,q)}))pool.push(p)})});pool=shuffle(pool);
  var steps=[];shuffle(ls).slice(0,4).forEach(function(l){steps.push(function(m,go){letterQuiz(m,l,LETTERS.slice(0,STOPS[k]+1),go)})});
  steps.push(function(m,go){matchPic(m,pool[0],from,go)},function(m,go){matchWord(m,pool[1],from,go)},function(m,go){matchPic(m,pool[2],from,go)},function(m,go){matchWord(m,pool[3],from,go)},function(m,go){writing(m,{mode:"guide",text:bare(pool[4].w),pic:pool[4]},["p_write_pic",pool[4].a],go)});
  run(steps,0,function(){},function(){S.st[k]=1;save();medal(ic("flag"),2,"p_station",home)})}
function pickReview(n,pool){ // letters that caused trouble come first
  return shuffle(pool).sort(function(a,b){return (S.weak[b.id]||0)-(S.weak[a.id]||0)}).slice(0,n)}
function review(n){
  var pool=done(),q=pickReview(n,pool),m=frame(0,q.length,home),ds=app.querySelectorAll(".dots i");
  rounds(q.length,function(i,done){ds.forEach(function(d,j){d.className=j<i?"on":j===i?"now":""});letterQuiz(m,q[i],pool,done)},home)}
// ---------- names: write mine, switch learner, change a name
function nameScreen(){if(!S.name)return editName(A.cur,nameScreen);writing(frame(0,1,home),{mode:"guide",text:S.name},["p_write_name"],home)}
function editName(i,then){
  var u=A.users[i],m=frame(0,1,function(){if(u&&!u.name&&A.users.length>1&&i!==A.cur)A.users.splice(i,1);home()});
  m.innerHTML='<div class="form"><label for="ni">الاسم</label><input id="ni" autocomplete="off" maxlength="24" dir="rtl"><div class="row"><button class="txt" id="sv">حفظ</button>'+(A.users.length>1&&i!==A.cur?'<button class="txt warn" id="rm">حذف</button>':"")+'</div></div>';
  $("#ni").value=u.name;tap($("#sv"),function(){var v=$("#ni").value.trim();if(v){u.name=v;save();then()}});
  if($("#rm"))tap($("#rm"),function(){var b=$("#rm");if(!b.dataset.a){b.dataset.a=1;b.textContent="تأكيد الحذف؟";return}A.users.splice(i,1);if(A.cur>i)A.cur--;S=A.users[A.cur];save();who()});
  ask("p_no_name")}
function who(){
  var m=frame(0,1,home);m.classList.add("scroll");
  m.innerHTML='<div class="people">'+A.users.map(function(u,i){var n=0;for(var k in u.part)if(u.part[k]>=3)n++;return '<div class="person'+(i===A.cur?" on":"")+'"><button class="pick" data-i="'+i+'"><b></b><span>'+ic("star")+n+' / 28</span></button><button class="round sm" data-e="'+i+'" aria-label="تغيير الاسم">'+ic("pen")+'</button></div>'}).join("")+'<button class="person add" id="ad" aria-label="إضافة متعلّم">'+ic("plus")+'</button></div>';
  m.querySelectorAll(".pick").forEach(function(b){var i=+b.dataset.i;$("b",b).textContent=A.users[i].name||"؟";tap(b,function(){A.cur=i;S=A.users[i];save();S.warm?home():welcome()})});
  m.querySelectorAll("[data-e]").forEach(function(b){tap(b,function(){editName(+b.dataset.e,who)})});
  tap($("#ad"),function(){A.users.push(fresh());editName(A.users.length-1,who)});ask("p_who")}
// ---------- helper screen (for someone who reads)
function helper(){
  view++;Voice.stop();back=home;var weak=LETTERS.filter(function(l){return S.weak[l.id]>1}).map(function(l){return l.c}).join("، ");
  app.innerHTML='<div class="helper"><header><button class="round" id="hm" aria-label="الرئيسية">'+ic("home")+'</button><h2>للمُساعِد</h2></header><section><h3>التقدّم</h3><p>أكمل المتعلّم <b>'+done().length+'</b> من 28 حرفًا.'+(weak?' حروف تحتاج مراجعة: <b>'+weak+'</b>':'')+'</p></section>'+
   '<section><h3>المتعلّمون</h3><button class="txt" id="sw">تبديل الاسم أو تغييره</button></section>'+
   '<section><h3>مسار التعلّم</h3><p>تُفتح الحروف بالترتيب. يمكنك فتحها كلها إن كان المتعلّم يعرف بعضها.</p><button class="txt" id="fr"></button></section>'+
   '<section><h3>الأصوات</h3><p>يمكنك تسجيل أي عبارة بصوتك أو بلهجتك، فيستعملها التطبيق بدل الصوت الأصلي. المس الميكروفون للبدء، ثم المسه مرة أخرى للتوقف.</p><div class="tabs"></div><div class="list"></div></section>'+
   '<section><h3>البدء من جديد</h3><button class="txt warn" id="rs">مسح التقدّم</button></section></div>';
  tap($("#hm"),home);tap($("#sw"),who);function fr(){$("#fr").textContent=S.free?"إعادة قفل الدروس":"فتح كل الدروس"}fr();tap($("#fr"),function(){S.free=!S.free;save();fr()});
  tap($("#rs"),function(){var b=$("#rs");if(!b.dataset.a){b.dataset.a=1;b.textContent="المس مرة ثانية للتأكيد";setTimeout(function(){if(b.isConnected){delete b.dataset.a;b.textContent="مسح التقدّم"}},4000);return}S.part={};S.st={};S.at=null;S.weak={};save();b.textContent="تم المسح"});
  var groups=[["التعليمات",/^p_/],["أسماء الحروف",/^l\d\d$/],["المقاطع",/^l\d\d_/],["الكلمات",/^w_/]],recId=null;
  function list(re){$(".list").innerHTML="";Object.keys(CLIPS).filter(function(k){return re.test(k)}).forEach(function(k){
    var r=el('<div class="clip"><span></span><button class="round sm" data-x="p" aria-label="استماع">'+ic("play")+'</button><button class="round sm" data-x="r" aria-label="تسجيل">'+ic("mic")+'</button><button class="round sm" data-x="d" aria-label="حذف التسجيل">'+ic("bin")+'</button></div>'),rec=$("[data-x=r]",r),del=$("[data-x=d]",r);
    $("span",r).textContent=CLIPS[k];function st(){del.style.visibility=N&&N.hasRec(k)?"visible":"hidden"}st();
    tap($("[data-x=p]",r),function(){if(!recId)Voice.say(k)});tap(del,function(){N.delRec(k);st()});
    tap(rec,function(){if(!N)return;if(recId===k){N.stopRec();recId=null;rec.classList.remove("live");rec.innerHTML=ic("mic");st();return}if(recId)return;Voice.stop();if(N.startRec(k)){recId=k;rec.classList.add("live");rec.innerHTML=ic("stop")}});
    $(".list").appendChild(r)})}
  back=function(){if(recId&&N)N.stopRec();recId=null;home()};$("#hm").onclick=function(){if(recId&&N)N.stopRec()};
  groups.forEach(function(x,i){var b=el('<button class="txt tab">'+x[0]+'</button>');tap(b,function(){if(recId)return;app.querySelectorAll(".tab").forEach(function(t){t.classList.toggle("on",t===b)});list(x[1])});$(".tabs").appendChild(b);if(!i)b.click()})}
window.__t={lesson:lesson,station:station,home:home,helper:helper,who:who,name:nameScreen,review:review}; // used by tools/test_ui.py
document.fonts.load('200px Naskh','ابجد').then(function(){S.warm||done().length?home():welcome()},home);
})();
