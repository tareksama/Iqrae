// Finds the pen route of any written word: the exact centre line of its strokes, in writing order (right to left), then the dots.
// Input: bitmap {w,h,on:Uint8Array}, em in pixels. Output, in pixels: {s:[polyline...], d:[dot centres]}
var Route=(function(){
  var DX=[0,1,1,1,0,-1,-1,-1],DY=[-1,-1,0,1,1,1,0,-1];
  function label(b){var L=new Int32Array(b.w*b.h),n=0,out=[];for(var i=0;i<L.length;i++)if(b.on[i]&&!L[i]){n++;var st=[i],px=[];L[i]=n;while(st.length){var p=st.pop();px.push(p);var x=p%b.w,y=p/b.w|0;for(var k=0;k<8;k++){var X=x+DX[k],Y=y+DY[k],q=Y*b.w+X;if(X>=0&&Y>=0&&X<b.w&&Y<b.h&&b.on[q]&&!L[q]){L[q]=n;st.push(q)}}}out.push(px)}return out}
  function thin(a,w,h){ // Zhang-Suen
    var ch=true,del;while(ch){ch=false;for(var s=0;s<2;s++){del=[];for(var y=1;y<h-1;y++)for(var x=1;x<w-1;x++){var i=y*w+x;if(!a[i])continue;var n=[],c=0,t=0;for(var k=0;k<8;k++){n[k]=a[i+DY[k]*w+DX[k]];c+=n[k]}if(c<2||c>6)continue;for(k=0;k<8;k++)if(!n[k]&&n[(k+1)%8])t++;if(t!==1)continue;
      if(s?!(n[0]&&n[2]&&n[6])&&!(n[0]&&n[4]&&n[6]):!(n[0]&&n[2]&&n[4])&&!(n[2]&&n[4]&&n[6]))del.push(i)}
      if(del.length){ch=true;del.forEach(function(i){a[i]=0})}}}
    // remove staircase corners so that every line is one pixel wide
    for(y=1;y<h-1;y++)for(x=1;x<w-1;x++){i=y*w+x;if(!a[i])continue;var N=a[i-w],S=a[i+w],E=a[i+1],W=a[i-1];
      if(N&&E&&!a[i+w-1]&&!S&&!W||N&&W&&!a[i+w+1]&&!S&&!E||S&&E&&!a[i-w-1]&&!N&&!W||S&&W&&!a[i-w+1]&&!N&&!E)a[i]=0}
    return a}
  function graph(a,w){ // nodes = ends and junction clusters, edges = pixel chains
    var P=[],deg={},id={},nodes=[],edges=[];for(var i=0;i<a.length;i++)if(a[i])P.push(i);
    function nb(p){var o=[];for(var k=0;k<8;k++){var q=p+DY[k]*w+DX[k];if(a[q])o.push(q)}return o}
    P.forEach(function(p){deg[p]=nb(p).length});
    P.forEach(function(p){if(deg[p]===2||id[p]!==undefined)return;var n=nodes.length,st=[p],px=[];id[p]=n;while(st.length){var q=st.pop();px.push(q);if(deg[p]>2)nb(q).forEach(function(r){if(deg[r]>2&&id[r]===undefined){id[r]=n;st.push(r)}})}
      var x=0,y=0;px.forEach(function(q){x+=q%w;y+=q/w|0});nodes.push({x:x/px.length,y:y/px.length,px:px})});
    if(!nodes.length&&P.length){var top=P.reduce(function(m,p){return p%w>m%w?p:m});id[top]=0;nodes.push({x:top%w,y:top/w|0,px:[top]})} // closed ring
    var used={};nodes.forEach(function(nd,n){nd.px.forEach(function(p){nb(p).forEach(function(q){if(id[q]===n)return;
      if(id[q]!==undefined){if(n<id[q]&&!used[n+"_"+id[q]]){used[n+"_"+id[q]]=1;edges.push({a:n,b:id[q],p:[[nd.x,nd.y],[nodes[id[q]].x,nodes[id[q]].y]]})}return}
      if(used[q])return;var c=[p,q],prev=p,cur=q;used[q]=1;for(;;){var nx=nb(cur).filter(function(r){return r!==prev&&!used[r]&&!(id[r]===n&&c.length<3)}),end=nx.filter(function(r){return id[r]!==undefined})[0];if(end!==undefined){c.push(end);break}if(!nx.length){end=nb(cur).filter(function(r){return id[r]!==undefined&&r!==prev})[0];if(end!==undefined)c.push(end);break}prev=cur;cur=nx[0];used[cur]=1;c.push(cur)}
      var last=c[c.length-1],e=id[last];if(e===undefined){e=nodes.length;id[last]=e;nodes.push({x:last%w,y:last/w|0,px:[last]})}
      var pts=c.map(function(r){return [r%w,r/w|0]});pts[0]=[nd.x,nd.y];pts[pts.length-1]=[nodes[e].x,nodes[e].y];edges.push({a:n,b:e,p:pts})})})});
    return {n:nodes,e:edges}}
  function len(p){var t=0;for(var i=1;i<p.length;i++)t+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);return t}
  function prune(g,min){ // drop the little forks that thinning leaves at stroke ends, then join what is left
    function at(n){return g.e.filter(function(e){return e.a===n||e.b===n})}
    for(var again=true,guard=0;again&&guard++<40;){again=false;
      var c=g.e.filter(function(e){if(e.a===e.b)return false;var u=at(e.a).length,v=at(e.b).length;return (u===1)!==(v===1)&&(u>2||v>2)&&len(e.p)<min}).sort(function(x,y){return len(x.p)-len(y.p)})[0];
      if(c){g.e.splice(g.e.indexOf(c),1);again=true}
      g.n.forEach(function(_,n){var q=at(n);if(q.length===2&&q[0]!==q[1]&&q[0].a!==q[0].b&&q[1].a!==q[1].b){var x=q[0],y=q[1],p=x.b===n?x.p:x.p.slice().reverse(),r=y.a===n?y.p:y.p.slice().reverse(),s=x.b===n?x.a:x.b,t=y.a===n?y.b:y.a;g.e.splice(g.e.indexOf(x),1);g.e.splice(g.e.indexOf(y),1);g.e.push({a:s,b:t,p:p.concat(r.slice(1))});again=true}})}
    return g}
  function walk(g,em,hook){
    var E=g.e,done=[],out=[];if(!E.length)return out;
    function at(n){return E.filter(function(e){return e.a===n||e.b===n})}
    function dir(e,n){return e.a===n?e.p:e.p.slice().reverse()}
    function reach(e,n){ // how far left this branch leads
      var m=1e9,seen=[e],st=[e.a===n?e.b:e.a];e.p.forEach(function(p){m=Math.min(m,p[0])});while(st.length){var k=st.pop();if(k===n){if(e.a!==e.b&&seen.length>1)return 1e6;continue} // comes back round: a loop, written before moving on
        at(k).forEach(function(f){if(seen.indexOf(f)<0&&done.indexOf(f)<0){seen.push(f);f.p.forEach(function(p){m=Math.min(m,p[0])});st.push(f.a===k?f.b:f.a)}})}return m}
    function back(a,b){ // retrace over finished strokes
      var q=[a],from={};from[a]=null;while(q.length){var k=q.shift();if(k===b)break;done.forEach(function(e){if(e.a!==k&&e.b!==k)return;var o=e.a===k?e.b:e.a;if(from[o]===undefined){from[o]=[k,e];q.push(o)}})}
      var r=[];for(var k2=b;from[k2];k2=from[k2][0])r.unshift(dir(from[k2][1],from[k2][0]));r.forEach(function(p){out=out.concat(p)})}
    var deg=g.n.map(function(_,i){return E.reduce(function(s,e){return s+(e.a===i)+(e.b===i)},0)});
    var best=null,bv=-1e9,ends=deg.some(function(d){return d===1}),right=-1e9;g.n.forEach(function(n,i){if(deg[i])right=Math.max(right,n.x)});E.forEach(function(e){e.p.forEach(function(p){right=Math.max(right,p[0])})});
    g.n.forEach(function(n,i){if(!deg[i])return;var v=n.x-n.y*.25+(deg[i]===1&&n.x>right-em*.42?em:0);if(v>bv){bv=v;best=i}});
    if(hook){var hy=1e9;g.n.forEach(function(n,i){if(deg[i]===1&&n.x>right-em*.58&&n.y<hy){hy=n.y;best=i}})} // ain and jeem start at the tip of their hook
    var pos=best;(function visit(n){for(;;){var o=at(n).filter(function(e){return done.indexOf(e)<0});if(!o.length)return;if(pos!==n){back(pos,n);pos=n}
      var ends_=o.every(function(e){return e.a===e.b||deg[e.a===n?e.b:e.a]===1}),low=function(e){return Math.max.apply(0,e.p.map(function(p){return p[1]}))};
      o.sort(function(x,y){if(ends_&&x.a!==x.b&&y.a!==y.b)return low(x)-low(y); // last letter: the hook or tooth first, the tail last
        var u=x.a===x.b?1e6:reach(x,n),v=y.a===y.b?1e6:reach(y,n);return v-u||len(x.p)-len(y.p)});
      var e=o[0],p=dir(e,n);if(e.a===e.b){var m=p[Math.min(p.length-1,Math.round(p.length*.2))],q=p[Math.max(0,Math.round(p.length*.8))];if(m[1]>q[1])p=p.slice().reverse()} // loops start upwards
      done.push(e);out=out.concat(p);pos=e.a===n?e.b:e.a;visit(pos)}})(best);
    return out}
  function smooth(p,em){
    var q=p.filter(function(a,i){return !i||Math.hypot(a[0]-p[i-1][0],a[1]-p[i-1][1])>.01}),d=[0];for(var i=1;i<q.length;i++)d.push(d[i-1]+Math.hypot(q[i][0]-q[i-1][0],q[i][1]-q[i-1][1]));
    var T=d[d.length-1],st=em*.03,n=Math.max(2,Math.round(T/st)),o=[],j=0;for(i=0;i<=n;i++){var t=T*i/n;while(j<d.length-2&&d[j+1]<t)j++;var f=(t-d[j])/Math.max(1e-6,d[j+1]-d[j]);o.push([q[j][0]+(q[j+1][0]-q[j][0])*f,q[j][1]+(q[j+1][1]-q[j][1])*f])}
    return o.map(function(c,i){if(!i||i===o.length-1)return c;var a=o[i-1],b=o[i+1];return [(a[0]+2*c[0]+b[0])/4,(a[1]+2*c[1]+b[1])/4]})}
  function segments(t){ // connected pieces of a word: first letter, and whether it stands alone
    var o=[],cur=null,open=false;Array.from(t.normalize("NFC")).forEach(function(c){if(/[\u064b-\u0652]/.test(c))return;if(!/[\u0621-\u064a]/.test(c)){open=false;return}
      if(!open||c==="\u0621"){cur={c:c,n:0,k:0};o.push(cur)}cur.n++;if(c==="\u0640"){cur.k=1;if(cur.n===1)cur.c="-"}open=!/[\u0621\u0622\u0623\u0624\u0625\u0627\u0629\u062f\u0630\u0631\u0632\u0648\u0649]/.test(c)});return o}
  function find(b,em,text,known){
    var seg=text?segments(text):[],s=[],d=[];label(b).forEach(function(px){
      if(px.length<em*em*.0008)return;var x0=1e9,x1=0,y0=1e9,y1=0;px.forEach(function(p){var x=p%b.w,y=p/b.w|0;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)});
      var w=x1-x0+1,h=y1-y0+1,fill=px.length/(w*h);
      if(Math.max(w,h)<em*.17&&fill>.4&&Math.abs(w-h)<em*.05){d.push([(x0+x1)/2,(y0+y1)/2]);return}
      if(w<em*.34&&h<em*.17&&w>h*1.5&&fill>.4){d.push([x1-w*.25,(y0+y1)/2],[x0+w*.25,(y0+y1)/2]);return} // two dots that touch
      var W=w+4,a=new Uint8Array(W*(h+4));px.forEach(function(p){a[((p/b.w|0)-y0+2)*W+p%b.w-x0+2]=1});
      s.push({g:prune(graph(thin(a,W,h+4),W),em*.085),dx:x0-1.5,dy:y0-1.5,x:x1,size:Math.max(w,h)})});
    s.sort(function(m,n){return (n.size>em*.3)-(m.size>em*.3)||n.x-m.x});
    var body=s.filter(function(o){return o.size>em*.3}),match=body.length===seg.length,res=[];
    s.forEach(function(o){var i=body.indexOf(o),g=match&&i>=0?seg[i]:null,K=g&&g.n===1&&known&&known[g.c==="\u0623"||g.c==="\u0625"?"\u0627":g.c];
      if(K){ // a letter standing alone: use its hand-made pen order, moved into place
        var pts=[];o.g.e.forEach(function(e){pts=pts.concat(e.p)});var bx=function(q){var X=q.map(function(a){return a[0]}),Y=q.map(function(a){return a[1]});return [Math.min.apply(0,X),Math.min.apply(0,Y),Math.max.apply(0,X),Math.max.apply(0,Y)]};
        if(pts.length){var u=bx(pts),v=bx(K.s[0]),ox=(u[0]+u[2])/2+o.dx-(v[0]+v[2])/2*em,oy=(u[1]+u[3])/2+o.dy-(v[1]+v[3])/2*em;res.push(K.s[0].map(function(q){return [q[0]*em+ox,q[1]*em+oy]}));return}}
      var p=walk(o.g,em,g&&/[\u062c\u062d\u062e\u0639\u063a]/.test(g.c));if(p.length>1)res.push(smooth(p.map(function(q){return [q[0]+o.dx,q[1]+o.dy]}),em))});
    d.sort(function(m,n){return Math.abs(m[0]-n[0])<em*.05?m[1]-n[1]:n[0]-m[0]});
    return {s:res,d:d}}
  return {find:find}
})();
if(typeof module!=="undefined")module.exports=Route;
