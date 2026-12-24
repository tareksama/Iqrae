// Handwriting checks. Pure geometry, no DOM, so it can be tested in Node (tools/test_judge.js).
var Judge=(function(){
  function near(p,pts,r){r*=r;for(var i=0;i<pts.length;i++){var a=p[0]-pts[i][0],b=p[1]-pts[i][1];if(a*a+b*b<=r)return true}return false}
  function dense(strokes,step){ // resample ink so that fast strokes have no gaps
    return strokes.map(function(s){var o=[s[0]];for(var i=1;i<s.length;i++){var a=s[i-1],b=s[i],d=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(d/step);
      for(var j=1;j<=n;j++)o.push([a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n])}return o})}
  function flat(s){return [].concat.apply([],s)}
  function box(p){var x=p.map(function(a){return a[0]}),y=p.map(function(a){return a[1]});return [Math.min.apply(0,x),Math.min.apply(0,y),Math.max.apply(0,x),Math.max.apply(0,y)]}
  // Tracing over a guide. target: points that must be covered; r: tolerance; must: dots, each one required.
  function trace(ink,target,r,must){
    if(!ink.length)return {ok:false,cover:0,stray:0,missed:target,dots:must||[]};
    var p=flat(dense(ink,r/3)),missed=target.filter(function(t){return !near(t,p,r)});
    var all=target.concat(must||[]),stray=p.filter(function(q){return !near(q,all,r*1.25)}).length/p.length;
    var dots=(must||[]).filter(function(t){return !near(t,p,r*1.1)}),cover=1-missed.length/target.length;
    return {ok:cover>=.92&&stray<=.12&&!dots.length,cover:cover,stray:stray,missed:missed,dots:dots}
  }
  // Writing without a guide: ink is moved and scaled onto the letter, then compared both ways.
  function free(ink,g,others){
    var pts=flat(dense(ink,2)),all=flat(g.s).concat(g.d);if(pts.length<3)return {ok:false,err:9};
    var a=box(pts),b=box(all),bw=b[2]-b[0],bh=b[3]-b[1],aw=Math.max(a[2]-a[0],1),ah=Math.max(a[3]-a[1],1);
    var narrow=bw<.25*bh, k=narrow?bh/ah:Math.sqrt((bw/aw)*(bh/ah));
    var kx=narrow?k:Math.min(Math.max(bw/aw,k/1.45),k*1.45),ky=narrow?k:Math.min(Math.max(bh/ah,k/1.45),k*1.45);
    var cx=(a[0]+a[2])/2,cy=(a[1]+a[3])/2,dx=(b[0]+b[2])/2,dy=(b[1]+b[3])/2,size=Math.max(bw,bh);
    var q=dense(ink,1).map(function(s){return s.map(function(p){return [(p[0]-cx)*kx+dx,(p[1]-cy)*ky+dy]})}),Q=flat(q);
    var body=flat(g.s),miss=body.filter(function(t){return !near(t,Q,size*.12)}).length/body.length;
    var stray=Q.filter(function(t){return !near(t,all,size*.13)}).length/Q.length;
    // dots: short separate marks. People often join two dots into a dash, or three into a tick.
    var marks=q.filter(function(s){var c=box(s);return Math.max(c[2]-c[0],c[3]-c[1])<size*.3});
    var strokes=q.length-marks.length,nd=g.d.length,okDots;
    var extra=g.s.length>1&&g.s[1].length<12?1:0; // the small mark inside kaf
    if(!nd)okDots=marks.length<=extra;
    else if(!marks.length)okDots=false;
    else{
      var c=flat(marks),mx=0,my=0,ox=0,oy=0;c.forEach(function(p){mx+=p[0]/c.length;my+=p[1]/c.length});g.d.forEach(function(p){ox+=p[0]/nd;oy+=p[1]/nd});
      var w=box(c),span=Math.max(w[2]-w[0],w[3]-w[1])/size,count=marks.length;
      if(count===1&&span>.1)count=nd===1?(span>.2?2:1):nd; // a dash stands for two or three dots
      okDots=Math.hypot(mx-ox,my-oy)<size*.24&&count===nd;
    }
    function gap(A,B){var t=0;A.forEach(function(p){var m=1e9;for(var i=0;i<B.length;i++){var u=p[0]-B[i][0],v=p[1]-B[i][1],d=u*u+v*v;if(d<m)m=d}t+=Math.sqrt(m)});return t/A.length/size}
    var bodyInk=flat(q.filter(function(s){return marks.indexOf(s)<0})),err=bodyInk.length?gap(body,bodyInk)+gap(bodyInk,body)+Math.abs(Math.log(kx/ky))*.1:9;
    var ok=miss<=.18&&stray<=.18&&okDots&&strokes>0,like=null;
    // reject only when the ink is clearly closer to a different letter
    if(ok&&others)others.forEach(function(h){if(h===g)return;var r=free(ink,h);if(r.ok&&r.err<err*.6){ok=false;like=h}});
    return {ok:ok,miss:miss,stray:stray,dotsOk:okDots,err:err,like:like}
  }
  return {trace:trace,free:free,dense:dense,flat:flat,near:near,box:box}
})();
if(typeof module!=="undefined")module.exports=Judge;
