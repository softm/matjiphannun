// No DOM access on import. Resolve links only inside a direct user gesture.
export function linkActionPolicy(env=globalThis){
 const nav=env.navigator||{}, ua=nav.userAgent||''
 const native=typeof env.HannunTextShare?.postMessage==='function'
 const mobile=native||nav.userAgentData?.mobile===true||/Android|iPhone|iPad|iPod|Mobile|AdMobNative\/1/i.test(ua)||
   (/Macintosh/i.test(ua)&&nav.maxTouchPoints>1)
 const available=native||typeof nav.share==='function'
 return {primary:mobile&&available?'share':'copy',available,native}
}

export function bindLinkActions({share,copy,input,status,resolve,onResult}){
 const win=share.ownerDocument.defaultView
 const {primary,available}=linkActionPolicy(win)
 const first=primary==='share'?share:copy, second=first===share?copy:share
 if(first.previousElementSibling===second)second.before(first)
 for(const b of [share,copy]){
   b.type='button'
   b.dataset.linkAction=b===share?'share':'copy'
   b.dataset.primary=String(b===first)
   b.style.cssText+=';min-height:44px;padding:10px 14px;border-radius:10px;border:1px solid #157663;font-weight:700;white-space:nowrap;'+
     (b===first?'background:#086653;color:white':'background:white;color:#075747')
 }
 if(!available){
   share.disabled=true
   share.title='이 브라우저에서는 기기 공유창을 지원하지 않습니다. 링크 복사를 이용하세요.'
   share.style.opacity='.58'
   if(status)status.textContent=share.title
 }
 let busy=false
 async function run(button){
   if(busy||button.disabled)return
   const mode=button===share?'share':'copy'
   let data
   try{
     data=resolve()
     if(!data||!/^https?:$/.test(new URL(data.url).protocol))throw Error()
   }catch{
     if(status)status.textContent='공유할 수 없는 링크입니다. 만료 또는 중단 여부를 확인하세요.'
     return
   }
   const {url,title}=data
   busy=true
   const disabled=[share.disabled,copy.disabled]
   share.disabled=copy.disabled=true
   let result
   try{
     if(mode==='copy'){await win.navigator.clipboard.writeText(url);result='copied'}
     else if(linkActionPolicy(win).native){win.HannunTextShare.postMessage(JSON.stringify({title,url}));result='shared'}
     else{await win.navigator.share({title,url});result='shared'}
   }catch(e){
     result=e?.name==='AbortError'?'cancelled':'failed'
     if(result==='failed'&&mode==='copy'&&input){
       input.value=url;input.hidden=false;input.focus();input.select()
     }
   }finally{
     busy=false
     share.disabled=disabled[0];copy.disabled=disabled[1]
   }
   const message={shared:'기기 공유창에 링크를 전달했습니다.',copied:'링크를 복사했습니다.',cancelled:'공유를 취소했습니다.',
     failed:mode==='copy'?'링크를 길게 누르거나 선택해 복사해 주세요.':'공유창을 열 수 없습니다. 링크 복사를 이용하세요.'}[result]
   if(status)status.textContent=message
   onResult?.(result,message)
 }
 share.onclick=()=>run(share)
 copy.onclick=()=>run(copy)
 return first
}

export function openLinkActions(doc,{url,title,onResult}){
 const prev=doc.activeElement,d=doc.createElement('dialog')
 d.setAttribute('aria-label','링크 공유')
 d.dataset.linkActions=''
 d.style.cssText='box-sizing:border-box;width:min(390px,calc(100vw - 28px));max-height:90vh;overflow:auto;border:1px solid #c9ddd7;border-radius:18px;background:white;color:#173e36;padding:20px;box-shadow:0 12px 56px #08251f40'
 d.innerHTML='<header style="display:flex;align-items:center;justify-content:space-between"><strong style="font-size:18px">링크 공유</strong><button type="button" style="min-height:40px;background:white;border:0;color:#36554f;padding:8px">닫기</button></header><p style="overflow-wrap:anywhere;margin:10px 0 14px"></p><input readonly aria-label="공유 링크" style="box-sizing:border-box;width:100%;border:1px solid #ccdeda;border-radius:8px;padding:11px;font-size:16px"><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:16px"><button type="button" data-share>링크 공유</button><button type="button" data-copy>링크 복사</button></div><p role="status" style="font-size:14px;margin:12px 0 0"></p>'
 d.querySelector('p').textContent=title||''
 const input=d.querySelector('input')
 input.value=url;input.onclick=()=>input.select()
 d.querySelector('header button').onclick=()=>d.close()
 d.onclose=()=>{d.remove();if(prev?.isConnected)prev.focus({preventScroll:true})}
 const primary=bindLinkActions({share:d.querySelector('[data-share]'),copy:d.querySelector('[data-copy]'),input,status:d.querySelector('[role=status]'),resolve:()=>({url,title}),onResult})
 doc.body.append(d);d.showModal();primary.focus({preventScroll:true})
 return d
}
