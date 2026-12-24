// Checks the handwriting judge with simulated writing. Run: node tools/test_judge.js
var fs=require("fs"),vm=require("vm"),J=require("../app/src/main/assets/js/judge.js"),c={};
vm.runInNewContext(fs.readFileSync(__dirname+"/../app/src/main/assets/js/strokes.js","utf8"),c);var S=c.STROKES,K=Object.keys(S),seed=7;
function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647*2-1}
function big(l){return {s:S[l].s.map(function(s){return s.map(function(p){return [p[0]*400+100,p[1]*400+500]})}),d:S[l].d.map(function(p){return [p[0]*400+100,p[1]*400+500]})}}
function hand(l,a,dash){var g=big(l),ph=rnd()*3,sx=1+rnd()*.18,sy=1+rnd()*.18,k=.6+Math.abs(rnd())*.5,sh=rnd()*.1; // wobble, stretch, slant, size
  function f(p,i){var x=p[0]+a*Math.sin(i/6+ph)*14+rnd()*a*3,y=p[1]+a*Math.cos(i/7+ph)*14+rnd()*a*3;return [(x*sx+y*sh)*k+60,y*sy*k+30]}
  var o=g.s.map(function(s){return s.map(f)});
  if(dash&&g.d.length>1)o.push(g.d.map(function(p,i){return f(p,0)}));else g.d.forEach(function(p){var q=f(p,0);o.push([q,[q[0]+3,q[1]+2]])});return o}
var ALL={};K.forEach(function(l){ALL[l]=big(l)});var OA=K.map(function(l){return ALL[l]});
var bad=0,N=40,rej={},acc={};
K.forEach(function(l){var n=0;for(var i=0;i<N;i++)if(!J.free(hand(l,1,i%2),ALL[l],OA).ok)n++;if(n)rej[l]=n;});
K.forEach(function(w){K.forEach(function(t){if(w===t)return;var n=0;for(var i=0;i<10;i++)if(J.free(hand(w,.6,0),ALL[t],OA).ok)n++;if(n)acc[w+">"+t]=n})});
var r=0;K.forEach(function(l){var g=big(l),t=J.flat(g.s);if(!J.trace(g.s.concat(g.d.map(function(p){return [p]})),t,34,g.d).ok)r++;if(g.d.length&&J.trace(g.s,t,34,g.d).ok)r++;if(J.trace([g.s[0].slice(0,Math.floor(g.s[0].length*.6))],t,34,g.d).ok)r++});
console.log("good writing rejected (of "+N+"):",rej);console.log("wrong letter accepted (of 10):",acc);console.log("tracing errors:",r);
var tot=0;for(var k in rej)tot+=rej[k];process.exitCode=(tot/(N*28)>.05||r)?1:0;
