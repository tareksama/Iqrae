// One voice at a time. On the tablet, Native plays the family/teacher recording if there is one, else the built-in clip.
var Voice=(function(){
  var token=0,wait=null,el=null,N=window.Native;
  function one(id){return new Promise(function(res){
    var t=++token;wait={t:t,res:res};
    if(N)N.play(id,t);
    else{el=new Audio("audio/"+id+".m4a");el.onended=el.onerror=function(){clipEnd(t)};el.play().catch(function(){clipEnd(t)})}
  })}
  window.clipEnd=function(t){if(wait&&wait.t===t){var r=wait.res;wait=null;r(true)}};
  function stop(){token++;if(wait){var r=wait.res;wait=null;r(false)}if(N)N.stop();else if(el)el.pause()}
  // resolves true if everything was heard, false if something else interrupted it
  function say(){var ids=[].concat.apply([],arguments);stop();var p=Promise.resolve(true);
    ids.forEach(function(id){p=p.then(function(ok){return ok&&one(id)})});return p}
  return {say:say,stop:stop}
})();
