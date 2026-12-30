// The host owns business values. This module owns the dialog, focus and draft lifetime.
const styles = `
button[data-hn-filter-entry] {
  display:inline-flex;align-items:center;justify-content:center;gap:6px;flex:none;
  font:600 14px/1.3 system-ui,sans-serif;color:#004c44;background:#d7f7ee;
  border:1px solid #95decf;border-radius:12px;min-height:44px;min-width:44px;
  padding:8px 13px;cursor:pointer;white-space:nowrap;box-sizing:border-box
}
button[data-hn-filter-entry]::before{content:"";width:18px;height:18px;background:currentColor;
 clip-path:polygon(0 12%,100% 12%,100% 23%,57% 60%,57% 95%,43% 84%,43% 60%,0 23%)}
button[data-hn-filter-entry] b{background:#00685c;color:white;min-width:20px;border-radius:16px;line-height:20px}
dialog[data-hn-filter-shell][open],body.care-mobile-filters-open [data-hn-filter-shell]{
 box-sizing:border-box!important;position:fixed!important;inset:0!important;margin:auto!important;
 width:min(460px,calc(100vw - 32px))!important;max-width:100vw!important;height:fit-content!important;
 max-height:90vh!important;max-height:90dvh!important;overflow:auto!important;overscroll-behavior:contain;
 background:white!important;color:#152f37!important;border:0!important;border-radius:20px!important;
 box-shadow:0 15px 54px #102b3933;padding:0 18px!important;text-align:left
}
dialog[data-hn-filter-shell]::backdrop{background:#10293780}
[data-hn-filter-shell] [data-hn-filter-head],[data-hn-filter-shell] [data-hn-filter-foot]{
 display:flex!important;align-items:center;justify-content:space-between;gap:10px;position:sticky!important;
 z-index:5;background:white!important;margin:0!important;min-height:56px;box-sizing:border-box;
}
[data-hn-filter-shell] [data-hn-filter-head]{top:0;border-bottom:1px solid #e1ebe9;font:700 18px system-ui}
[data-hn-filter-head] button{min-width:44px;min-height:44px;border:0;background:transparent;color:#24413f;font-size:16px;cursor:pointer}
[data-hn-filter-shell] [data-hn-filter-foot]{bottom:0;padding:12px 0 calc(12px + env(safe-area-inset-bottom,0px))!important;border-top:1px solid #e1ebe9}
[data-hn-filter-shell] [data-hn-filter-foot] button{
 font:600 15px system-ui;min-height:46px!important;background:#f0f5f5!important;color:#24514e!important;
 border-radius:12px!important;cursor:pointer;border:0!important;padding:8px 14px!important;flex:1
}
[data-hn-filter-shell] [data-hn-filter-foot] button:last-child{background:#00695e!important;color:white!important;flex:2}
.hn-required-fields{padding:16px 0;display:grid;gap:16px}
.hn-required-fields label{display:grid;gap:6px;font:600 14px system-ui}
.hn-required-fields :is(select,input){width:100%;min-width:0;box-sizing:border-box;min-height:44px;
 border:1px solid #c0d3d1;border-radius:10px;font:400 16px system-ui;padding:8px;background:white;color:#173933}
[data-hn-filter-shell] :focus-visible,button[data-hn-filter-entry]:focus-visible{outline:3px solid #08867a;outline-offset:1px}
@media(max-width:1000px){
 dialog[data-hn-filter-shell][open],body.care-mobile-filters-open [data-hn-filter-shell]{
   width:min(100%,560px)!important;margin:auto auto 0!important;border-radius:20px 20px 0 0!important;
   max-height:calc(100dvh - 12px - env(safe-area-inset-top,0px))!important
 }
}
`
function install(doc){
  if(doc.querySelector('style[data-hn-required-filter]'))return
  const node=doc.createElement('style')
  node.dataset.hnRequiredFilter='0.4.64'
  node.textContent=styles
  doc.head.append(node)
}

// Existing apps may retain domain-specific controls and their own draft handlers.
export function attachFilterShell({panel,triggers,header,footer,submit,active=()=>true}){
  const buttons=Array.from(triggers||[]).filter(Boolean)
  if(!panel||!buttons.length||!header||!footer||!submit||!panel.contains(submit))
    throw new TypeError('필터 버튼, 창, 제목, 하단 조회 영역이 필요합니다.')
  const doc=panel.ownerDocument
  install(doc)
  if(!panel.id)panel.id='hn-filter-'+(doc.querySelectorAll('[data-hn-filter-shell]').length+1)
  header.dataset.hnFilterHead=''
  footer.dataset.hnFilterFoot=''
  const sync=()=>{
    const enabled=active()
    panel.toggleAttribute('data-hn-filter-shell',enabled)
    for(const b of buttons){
      b.setAttribute('aria-haspopup','dialog')
      b.setAttribute('aria-controls',panel.id)
      b.setAttribute('aria-expanded',String(enabled&&(panel.open??panel.getAttribute('aria-modal')==='true')))
    }
  }
  const observer=new doc.defaultView.MutationObserver(sync)
  observer.observe(panel,{attributes:true,attributeFilter:['open','data-scope','aria-modal']})
  sync()
  return ()=>{observer.disconnect();panel.removeAttribute('data-hn-filter-shell')
    delete header.dataset.hnFilterHead;delete footer.dataset.hnFilterFoot}
}

export function mountHannunFilter({host,title='필터',fields,read,apply,trigger}={}){
  if(!host?.ownerDocument||!fields?.length||!read||!apply)throw new TypeError('필터 대상과 조건이 필요합니다.')
  const doc=host.ownerDocument
  const el=(name,text)=>{
    const node=doc.createElement(name)
    if(text!==undefined)node.textContent=text
    if(name==='button')node.type='button'
    return node
  }
  const entry=trigger||el('button','필터'),badge=el('b')
  entry.dataset.hnFilterEntry=''
  entry.append(badge)
  if(!trigger)host.append(entry)
  const panel=el('dialog'),header=el('div'),close=el('button','닫기'),body=el('form'),footer=el('div')
  panel.setAttribute('aria-label',title)
  const reset=el('button','초기화'),submit=el('button','조회')
  submit.type='submit'
  submit.dataset.hnSubmit=''
  header.append(el('strong',title),close)
  footer.append(reset,submit)
  const content=el('div')
  content.className='hn-required-fields'
  body.append(content,footer);panel.append(header,body);doc.body.append(panel)
  const detach=attachFilterShell({panel,header,footer,submit,triggers:[entry]})
  const refresh=()=>{
    const values=read()
    const count=fields.filter(f=>String(values[f.key]??'')!==String(f.initial??'')).length
    badge.hidden=!count;badge.textContent=count?String(count):''
    entry.setAttribute('aria-label',count?'필터 '+count+'개 적용됨':'필터')
  }
  function fill(values){
    content.replaceChildren()
    for(const f of fields){
      const label=el('label',f.label)
      const control=el(f.options?'select':'input')
      control.name=f.key
      if(f.options){
        const options=typeof f.options==='function'?f.options():f.options
        for(const [value,text] of options){const option=el('option',text);option.value=value;control.append(option)}
      }else{
        control.type=f.type||'text'
        if(f.min!=null)control.min=f.min
        if(f.placeholder)control.placeholder=f.placeholder
      }
      control.value=values[f.key]??f.initial??''
      label.append(control);content.append(label)
    }
  }
  const open=()=>{if(!panel.open){fill(read());panel.showModal()}}
  entry.addEventListener('click',open)
  close.onclick=()=>panel.close()
  panel.onclose=()=>{if(!panel.open&&entry.isConnected)entry.focus({preventScroll:true})}
  panel.onclick=e=>{
    if(e.target!==panel)return
    const r=panel.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close()
  }
  reset.onclick=()=>fill({})
  body.onsubmit=e=>{
    e.preventDefault()
    if(apply(Object.fromEntries(new doc.defaultView.FormData(body)))===false)return
    panel.close();refresh()
  }
  refresh()
  return {panel,entry,open,refresh,destroy(){
    detach();entry.removeEventListener('click',open);panel.remove();badge.remove()
    if(!trigger)entry.remove()
  }}
}
