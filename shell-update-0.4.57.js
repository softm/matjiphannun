// softm/hannun-map-web@e5b3226cd6622755eb79250c46e4aa5a9777dbf9 src/shell-update.mjs · 0.4.57
;(function(){
// One watcher per page. No registration, storage or DOM access on import.
function watchShellUpdates(win,{staticPage=false,canReload=()=>true}={}){
  const doc=win.document,nav=win.navigator
  const sw=staticPage?null:nav.serviceWorker
  const scope=new URL('./',win.location.href)
  const original=win.location.href
  const stamp=Date.parse(doc.lastModified)
  let controller=sw?.controller,used=false,pending=false,done=false,checking=false,last=-Infinity
  const off=[]
  function listen(target,name,fn){
    target?.addEventListener(name,fn,true)
    off.push(()=>target?.removeEventListener(name,fn,true))
  }
  // After interaction, leave the map, edits and history intact until natural navigation.
  for(const name of ['pointerdown','wheel','touchstart','keydown','input','change','submit']){
    listen(win,name,()=>{used=true})
  }
  function visible(){return !doc.hidden&&nav.onLine!==false}
  function apply(){
    if(done||!pending||!visible()||used||original!==win.location.href)return
    if(win.location.search||win.location.hash||win.scrollY>0||doc.querySelector('dialog[open],[aria-modal="true"],[contenteditable="true"]:focus')||!canReload())return
    const key='hn-shell-reload:'+scope.pathname
    try{
      const prior=Number(win.sessionStorage.getItem(key))
      if(prior&&Math.abs(Date.now()-prior)<60000)return
      win.sessionStorage.setItem(key,String(Date.now()))
    }catch{return} // Automatic activation still works when storage is disabled.
    done=true
    win.location.reload()
  }
  function changed(){
    const next=sw.controller
    if(next&&controller&&controller!==next&&new URL(next.scriptURL).pathname===scope.pathname+'sw.js')pending=true
    controller=next
    apply()
  }
  async function check(){
    if(done||!visible())return
    apply()
    if(done||checking||Date.now()-last<60000)return
    checking=true
    last=Date.now()
    try{
      if(staticPage){
        const response=await win.fetch(new URL('index.html',scope),{method:'HEAD',cache:'no-store',redirect:'error',credentials:'omit'})
        const latest=Date.parse(response.headers.get('last-modified'))
        if(response.ok&&latest>stamp)pending=true
      }else if(sw){
        const reg=await sw.getRegistration(scope.href)
        if(!done&&reg?.scope===scope.href&&!reg.installing&&reg.active)await reg.update()
      }
    }catch{last=-Infinity}finally{checking=false}
    apply()
  }
  listen(sw,'controllerchange',changed)
  listen(doc,'visibilitychange',check)
  listen(win,'pageshow',check)
  listen(win,'online',check)
  const timer=win.setInterval(check,15*60*1000)
  check()
  return ()=>{done=true;win.clearInterval(timer);for(const remove of off)remove()}
}
watchShellUpdates(window)
})()
