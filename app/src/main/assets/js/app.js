(function(){
var N=window.Native,app=document.getElementById("app"),S={done:[],weak:{},name:"",warm:false};
try{var raw=N?N.load():localStorage.getItem("iqrae");if(raw)Object.assign(S,JSON.parse(raw))}catch(e){}
function save(){var j=JSON.stringify(S);try{N?N.save(j):localStorage.setItem("iqrae",j)}catch(e){}}
var I={ // interface icons, 24x24
 home:'<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>',ear:'<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
 next:'<path d="M14 5 7 12l7 7" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>',
 redo:'<path d="M6 9a7 7 0 1 1-1 5M5 4v5h5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
 pen:'<path d="m4 20 1-5L16 4l4 4L9 19z"/>',ok:'<path d="m5 13 5 5 9-11" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>',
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

// ---------- home
function next(){for(var i=0;i<LETTERS.length;i++)if(S.done.indexOf(i)<0)return i;return -1}
function home(){
  view++;Voice.stop();back=null;var n=next();
  app.innerHTML='<div class="home"><aside><h1>اقرأ</h1><button class="start" id="st" aria-label="ابدأ الدرس"><b>'+(n<0?"★":LETTERS[n].c)+'</b></button><div class="pair"><button class="card" id="nm" aria-label="اسمي">'+ic("pen")+'<span class="nm"></span></button><button class="card" id="rv" aria-label="مراجعة">'+ic("redo")+'</button></div><div class="low"><button class="round ear" id="ear" aria-label="استمع">'+ic("ear")+'</button><button class="round dim" id="hp" aria-label="للمساعد">'+ic("help")+'</button></div></aside><section class="grid">'+
    LETTERS.map(function(l){var d=S.done.indexOf(l.id)>=0;return '<button class="tile'+(d?" done":l.id===n?" now":"")+'" data-i="'+l.id+'">'+l.c+(d?ic("ok"):"")+'</button>'}).join("")+'</section></div>';
  $(".nm").textContent=S.name||"";
  $("#rv").disabled=S.done.length<3;
  tap($("#st"),function(){n<0?review(10):lesson(n,0)});tap($("#ear"),function(){Voice.say(replay)});tap($("#nm"),nameScreen);tap($("#rv"),function(){review(8)});
  app.querySelectorAll(".tile").forEach(function(t){tap(t,function(){lesson(+t.dataset.i,0)})});
  var h=$("#hp"),tm;h.addEventListener("pointerdown",function(){h.classList.add("hold");tm=setTimeout(helper,900)});["pointerup","pointerleave","pointercancel"].forEach(function(e){h.addEventListener(e,function(){clearTimeout(tm);h.classList.remove("hold")})});
  h.addEventListener("contextmenu",function(e){e.preventDefault()});
  ask("p_home");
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
  shuffle(o.options).forEach(function(q){var b=el('<button class="opt">'+q.html+'</button>');b.dataset.ok=q.ok?1:0;box.appendChild(b);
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
  m.innerHTML="";var h=el('<div class="board"></div>'),miss=0;m.appendChild(h);
  o.onOk=function(){stamp();good().then(function(ok){if(ok&&o.auto)done()});ready(done)};
  o.onMiss=function(r){miss++;if(miss>=3)ready(done); // never trap the learner
    if(o.mode==="free"){pad.locked=true;Voice.say(!r.dotsOk&&r.miss<.2?"p_dots":"p_again");later(900,function(){pad.showGhost();pad.locked=false})}
    else Voice.say(r.dots&&r.dots.length&&r.cover>.85?"p_dots":"p_again")};
  var pad=new Pad(h,o);app._pad=pad;tool("redo","امسح",function(){pad.clear()});
  if(o.strokes&&o.mode==="guide")tool("pen","شاهد",function(){pad.demo()});
  ask.apply(null,prompt);return pad}

// ---------- lesson
function lesson(id,at){
  var l=LETTERS[id],known=LETTERS.filter(function(x){return x.id<id||S.done.indexOf(x.id)>=0}),Z="\u0640",steps=[];
  var G=STROKES[l.c],ALL=Object.keys(STROKES).map(function(k){return STROKES[k]});
  steps.push(function(m,go){ // listen
    var p=l.pics[0];m.innerHTML='<div class="duo"><button class="face" id="a">'+l.c+'</button><button class="face" id="b">'+pic(p.icon)+'<span class="word">'+hl(p.w,l.c)+'</span></button></div>';
    function lit(x){x.classList.add("lit");setTimeout(function(){x.classList.remove("lit")},900)}
    tap($("#a"),function(){lit(this);Voice.say(l.a)});tap($("#b"),function(){lit(this);Voice.say(p.a)});
    ask("p_listen",l.a,p.a,l.a);later(2500,function(){ready(go)})});
  steps.push(function(m,go){ // picture that starts with the letter
    var ps=shuffle(l.pics).slice(0,2);rounds(ps.length,function(i,done){
      var others=shuffle(LETTERS.filter(function(x){return x!==l})).slice(0,2).map(function(x){return x.pics[Math.random()*x.pics.length|0]});
      choose(m,{cls:"pics",prompt:["p_pick_picture",l.a],weakId:id,done:done,options:[ps[i]].concat(others).map(function(p,j){return {html:pic(p.icon),a:p.a,ok:!j}})})},go)});
  steps.push(function(m,go){letterQuiz(m,l,known,go)});
  steps.push(function(m,go){ // shapes by position; boxes show start / middle / end
    var f=l.join?[[l.c+Z,0],[Z+l.c+Z,1],[Z+l.c,2]]:[[l.c,0],[Z+l.c,2]];
    m.innerHTML='<div class="opts big">'+f.map(function(x){return '<button class="opt">'+x[0]+'<span class="posi">'+[0,1,2].map(function(i){return '<i class="'+(i===x[1]?"on":"")+'"></i>'}).join("")+'</span></button>'}).join("")+'</div>';
    m.querySelectorAll(".opt").forEach(function(b){tap(b,function(){b.classList.add("yes");Voice.say(l.a)})});ask("p_shapes");later(2500,function(){ready(go)})});
  steps.push(function(m,go){ // watch, then trace
    var p=writing(m,{mode:"guide",letter:l.c,strokes:G},["p_watch"],go);p.demo(function(){ask("p_trace")})});
  steps.push(function(m,go){writing(m,{mode:"free",letter:l.c,strokes:G,all:ALL},["p_alone"],go)});
  steps.push(function(m,go){var t=l.join?l.c+Z+"  "+Z+l.c+Z+"  "+Z+l.c:l.c+"   "+Z+l.c;writing(m,{mode:"mask",text:t},["p_forms"],go)});
  steps.push(function(m,go){ // syllables
    m.innerHTML='<div class="opts syl">'+l.syl.map(function(s){return '<button class="opt">'+s.t+'</button>'}).join("")+'</div>';
    m.querySelectorAll(".opt").forEach(function(b,i){tap(b,function(){b.classList.add("yes");Voice.say(l.syl[i].a)})});ask("p_syllables");later(3000,function(){ready(go)})});
  steps.push(function(m,go){var sets=[l.syl.slice(0,3)];if(l.syl.length>3)sets.push(l.syl.slice(3));
    rounds(sets.length,function(i,done){var s=sets[i],r=s[Math.random()*3|0];choose(m,{cls:"big",prompt:["p_pick_syllable",r.a],weakId:id,done:done,options:s.map(function(x){return {html:x.t,a:x.a,ok:x===r}})})},go)});
  l.words.forEach(function(w){
    steps.push(function(m,go){m.innerHTML='<button class="read">'+hl(w.w,l.c)+'</button>';tap(m.firstChild,function(){m.firstChild.classList.add("yes");Voice.say(w.a);ready(go)});ask("p_read_word");later(9000,function(){ready(go)})})});
  if(l.words.length)steps.push(function(m,go){writing(m,{mode:"mask",text:l.words[l.words.length-1].w.normalize("NFD").replace(/[\u064b-\u0652]/g,"").normalize("NFC")},["p_write_word"],go)});
  if(id>=2)steps.push(function(m,go){var q=pickReview(3,known.filter(function(x){return x!==l}));rounds(q.length,function(i,done){letterQuiz(m,q[i],known,done)},go)});
  function run(i){
    if(i>=steps.length)return finish(l);
    var m=frame(i,steps.length,home),gone=false;app.dataset.step=i;steps[i](m,function(){if(!gone){gone=true;run(i+1)}})}
  run(at||0)}
function finish(l){
  if(S.done.indexOf(l.id)<0)S.done.push(l.id);save();var m=frame(1,1,home);
  m.innerHTML='<div class="fin"><div class="medal">'+l.c+ic("ok")+'</div></div>';ask("p_done");ready(home)}
function pickReview(n,pool){ // letters that caused trouble come first
  return shuffle(pool).sort(function(a,b){return (S.weak[b.id]||0)-(S.weak[a.id]||0)}).slice(0,n)}
function review(n){
  var pool=LETTERS.filter(function(x){return S.done.indexOf(x.id)>=0}),q=pickReview(n,pool),m=frame(0,q.length,home),ds=app.querySelectorAll(".dots i");
  rounds(q.length,function(i,done){ds.forEach(function(d,j){d.className=j<i?"on":j===i?"now":""});letterQuiz(m,q[i],pool,done)},home)}
// ---------- my name
function nameScreen(){
  if(!S.name){var m=frame(0,1,home);m.innerHTML='<div class="form"><label for="ni">الاسم</label><input id="ni" autocomplete="off" maxlength="24" dir="rtl"><button class="txt" id="sv">حفظ</button></div>';
    tap($("#sv"),function(){var v=$("#ni").value.trim();if(v){S.name=v;save();nameScreen()}});ask("p_no_name");return}
  writing(frame(0,1,home),{mode:"mask",text:S.name},["p_write_name"],home)}
// ---------- helper screen (for someone who reads)
function helper(){
  view++;Voice.stop();back=home;var weak=LETTERS.filter(function(l){return S.weak[l.id]>1}).map(function(l){return l.c}).join("، ");
  app.innerHTML='<div class="helper"><header><button class="round" id="hm" aria-label="الرئيسية">'+ic("home")+'</button><h2>للمُساعِد</h2></header><section><h3>التقدّم</h3><p>أكمل المتعلّم <b>'+S.done.length+'</b> من 28 حرفًا.'+(weak?' حروف تحتاج مراجعة: <b>'+weak+'</b>':'')+'</p></section>'+
   '<section><h3>اسم المتعلّم</h3><div class="row"><input id="ni" maxlength="24" dir="rtl" autocomplete="off"><button class="txt" id="sv">حفظ</button></div></section>'+
   '<section><h3>الأصوات</h3><p>يمكنك تسجيل أي عبارة بصوتك أو بلهجتك، فيستعملها التطبيق بدل الصوت الأصلي. المس الميكروفون للبدء، ثم المسه مرة أخرى للتوقف.</p><div class="tabs"></div><div class="list"></div></section>'+
   '<section><h3>البدء من جديد</h3><button class="txt warn" id="rs">مسح التقدّم</button></section></div>';
  tap($("#hm"),home);$("#ni").value=S.name;tap($("#sv"),function(){S.name=$("#ni").value.trim();save();$("#sv").textContent="تم الحفظ"});
  tap($("#rs"),function(){var b=$("#rs");if(!b.dataset.a){b.dataset.a=1;b.textContent="المس مرة ثانية للتأكيد";setTimeout(function(){if(b.isConnected){delete b.dataset.a;b.textContent="مسح التقدّم"}},4000);return}S.done=[];S.weak={};S.warm=false;save();b.textContent="تم المسح"});
  var groups=[["التعليمات",/^p_/],["أسماء الحروف",/^l\d\d$/],["المقاطع",/^l\d\d_/],["الكلمات",/^w_/]],recId=null;
  function list(re){$(".list").innerHTML="";Object.keys(CLIPS).filter(function(k){return re.test(k)}).forEach(function(k){
    var r=el('<div class="clip"><span></span><button class="round sm" data-x="p" aria-label="استماع">'+ic("play")+'</button><button class="round sm" data-x="r" aria-label="تسجيل">'+ic("mic")+'</button><button class="round sm" data-x="d" aria-label="حذف التسجيل">'+ic("bin")+'</button></div>'),rec=$("[data-x=r]",r),del=$("[data-x=d]",r);
    $("span",r).textContent=CLIPS[k];function st(){del.style.visibility=N&&N.hasRec(k)?"visible":"hidden"}st();
    tap($("[data-x=p]",r),function(){if(!recId)Voice.say(k)});tap(del,function(){N.delRec(k);st()});
    tap(rec,function(){if(!N)return;if(recId===k){N.stopRec();recId=null;rec.classList.remove("live");rec.innerHTML=ic("mic");st();return}if(recId)return;Voice.stop();if(N.startRec(k)){recId=k;rec.classList.add("live");rec.innerHTML=ic("stop")}});
    $(".list").appendChild(r)})}
  back=function(){if(recId&&N)N.stopRec();recId=null;home()};$("#hm").onclick=function(){if(recId&&N)N.stopRec()};
  groups.forEach(function(x,i){var b=el('<button class="txt tab">'+x[0]+'</button>');tap(b,function(){if(recId)return;app.querySelectorAll(".tab").forEach(function(t){t.classList.toggle("on",t===b)});list(x[1])});$(".tabs").appendChild(b);if(!i)b.click()})}
window.__t={lesson:lesson,home:home,helper:helper,S:S,name:nameScreen,review:review}; // used by tools/test_ui.py
document.fonts.load('200px Naskh','ابجد').then(function(){S.warm||S.done.length?home():welcome()},home);
})();
