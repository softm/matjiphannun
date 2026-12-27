// Viewport history only. Never subscribe to GPS or treat a fallback as a user fix.
export const cityHall = Object.freeze({lat:37.5663,lng:126.9779,zoom:12,label:'기본 지역 · 서울시청'})
const regions = [
 ['서울특별시',37.5663,126.9779],['부산광역시',35.1796,129.0756],['대구광역시',35.8714,128.6014],
 ['인천광역시',37.4563,126.7052],['광주광역시',35.1595,126.8526],['대전광역시',36.3504,127.3845],
 ['울산광역시',35.5384,129.3114],['세종특별자치시',36.4801,127.289],['경기도 · 수원',37.2636,127.0286],
 ['강원특별자치도 · 춘천',37.8813,127.7298],['충청북도 · 청주',36.6424,127.489],
 ['충청남도 · 홍성',36.6013,126.6608],['전북특별자치도 · 전주',35.8242,127.148],
 ['전라남도 · 무안',34.9905,126.4817],['경상북도 · 안동',36.5684,128.7294],
 ['경상남도 · 창원',35.228,128.681],['제주특별자치도 · 제주',33.4996,126.5312]
]
const valid = p => Number.isFinite(p?.lat) && p.lat>=33 && p.lat<=39 && Number.isFinite(p.lng) && p.lng>=124 && p.lng<=132
const zoomOf = z => Number.isFinite(z) ? Math.max(6,Math.min(19,Math.round(z))) : 12
export function createRegionFallback({site,host,read,move,choices,retry,help,enabled=()=>true,env=globalThis}){
 if(!site || typeof move!=='function')throw new TypeError('site and move required')
 const key='hannun:region:v1:'+site
 const doc=env.document
 let bar,dialog,revision=0,timer,start,disposed=false,memory,observer,tracking=false
 function recent(){
  let p=memory
  try{p=p||JSON.parse(env.localStorage.getItem(key))}catch{}
  const age=Date.now()-p?.at
  if(!valid(p)||!(age>=0&&age<=2592000000))return null
  return {lat:p.lat,lng:p.lng,zoom:zoomOf(p.zoom),label:'최근 탐색 지역'+(typeof p.name==='string'&&p.name?' · '+p.name.slice(0,30):'')}
 }
 function remember(p){
  if(disposed||!valid(p))return false
  memory={lat:+p.lat.toFixed(3),lng:+p.lng.toFixed(3),zoom:zoomOf(p.zoom),at:Date.now(),name:String(p.name||'').slice(0,30)}
  try{env.localStorage.setItem(key,JSON.stringify(memory))}catch{}
  return true
 }
 function element(tag,label,css=''){
  const e=doc.createElement(tag)
  e.style.cssText=css
  if(label)e.textContent=label
  return e
 }
 function button(parent,label,click){
  const e=element('button',label,'border:0;background:#e4f4ef;color:#104e46;padding:7px 10px;border-radius:10px;min-height:40px;cursor:pointer;font:600 14px system-ui;white-space:nowrap')
  e.type='button';e.onclick=click;parent.append(e);return e
 }
 function open(){
  if(disposed||!doc?.body||dialog?.open)return
  const d=element('dialog','','margin:auto;box-sizing:border-box;width:min(370px,92vw);max-height:82vh;max-height:82dvh;border:0;border-radius:18px;background:white;color:#143c35;padding:20px;box-shadow:0 12px 48px #0004;overflow:auto;font:16px/1.5 system-ui')
  dialog=d;d.dataset.hannunRegion='picker';d.setAttribute('aria-label','지역 선택')
  d.append(element('strong','지역 선택','display:block;font-size:20px;margin-bottom:14px'))
  const extras=(choices?.()||[]).filter(p=>valid(p)&&p.name)
  const items=[...regions.map(([name,lat,lng])=>({name,lat,lng,zoom:12})),...extras]
  const style='display:block;width:100%;box-sizing:border-box;min-height:46px;margin:8px 0;padding:8px;background:white;color:#163c38;border:1px solid #a8c5bf;border-radius:9px;font:16px system-ui'
  const search=element('input','',style),select=element('select','',style)
  search.type='search';search.placeholder='지역명 검색';search.setAttribute('aria-label','지역명 검색')
  select.setAttribute('aria-label','이동할 지역')
  d.append(search,select)
  const row=element('div','','display:flex;gap:8px;margin-top:16px;justify-content:flex-end')
  d.append(row)
  button(row,'취소',()=>d.close())
  const apply=button(row,'이 지역으로 이동',()=>{
   const point=items[Number(select.value)]
   if(!point||!select.options.length)return
   clearTimeout(timer);cancel();remember(point);move({...point,label:'선택 지역 · '+point.name},'choice')
  })
  function update(){
   select.replaceChildren()
   items.forEach((item,i)=>{if(item.name.includes(search.value.trim())){const o=element('option',item.name);o.value=String(i);select.append(o)}})
   apply.disabled=!select.options.length;apply.textContent=apply.disabled?'검색 결과 없음':'이 지역으로 이동'
  }
  search.oninput=update;update()
  d.onclose=()=>{d.remove();if(dialog===d)dialog=null}
  doc.body.append(d);d.showModal()
 }
 function place(){
  if(!bar||!host)return
  const r=host.getBoundingClientRect()
  const top=Math.max(0,r.top),bottom=Math.min(r.bottom,env.innerHeight)
  bar.hidden=bottom-top<115||r.width<130||!host.getClientRects().length||env.getComputedStyle(host).visibility==='hidden'
  bar.style.display=bar.hidden?'none':'flex'
  bar.style.left=(r.left+r.width/2)+'px'
  bar.style.top=(top+Math.max(8,(bottom-top)*0.32))+'px'
  bar.style.maxWidth=Math.min(r.width-12,env.innerWidth-12)+'px'
 }
 function hide(){
  bar?.remove();bar=null;observer?.disconnect()
  env.removeEventListener?.('resize',place);env.removeEventListener?.('scroll',place,true)
 }
 function notice(label){
  hide()
  if(!doc?.body||disposed)return
  bar=element('div','','position:fixed;z-index:196;transform:translateX(-50%);align-items:center;gap:4px;flex-wrap:wrap;justify-content:center;background:#fff;color:#17483e;box-shadow:0 3px 16px #0003;border:1px solid #c6ddd6;padding:5px;border-radius:14px;box-sizing:border-box;width:max-content;max-width:94vw;top:22%;left:50%;display:flex;font:600 13px system-ui')
  bar.dataset.hannunRegion='notice'
  const title=element('span',label,'padding:3px 6px;overflow-wrap:anywhere')
  title.setAttribute('role','status');bar.append(title)
  button(bar,'지역 선택',open)
  if(retry)button(bar,'재시도',()=>{cancel();retry()})
  if(help)button(bar,'도움말',help)
  button(bar,'×',hide).setAttribute('aria-label','지역 안내 닫기')
  const parent=host?.closest?.('dialog[open]')||doc.body
  parent.append(bar)
  if(host){
   if(env.ResizeObserver){observer=new env.ResizeObserver(place);observer.observe(host)}
   env.addEventListener('resize',place);env.addEventListener('scroll',place,true);place()
  }
 }
 function cancel(){revision++;hide();if(dialog?.open)dialog.close()}
 function restore(token=revision,override){
  if(disposed||token!==revision||!enabled())return null
  const p=valid(override)?override:recent()||cityHall
  clearTimeout(timer);cancel();move({...p},'fallback');notice(p.label);return p
 }
 function saveLater(){
  if(!enabled())return
  cancel();clearTimeout(timer)
  timer=setTimeout(()=>{if(!disposed&&enabled())remember(read?.())},550)
 }
 function down(e){if(!e.target?.closest?.('button,input,select,a')){start=[e.clientX,e.clientY];revision++}}
 function up(e){if(start&&Math.hypot(start[0]-e.clientX,start[1]-e.clientY)>5)saveLater();start=null}
 function bind(on){
  if(!host?.addEventListener||!read||tracking===on)return
  tracking=on
  for(const [name,fn] of [['pointerdown',down],['pointerup',up],['pointercancel',up],['wheel',saveLater]]){
   host[on?'addEventListener':'removeEventListener'](name,fn,{passive:true,capture:true})
  }
 }
 bind(true)
 return {remember,recent,restore,open,notice,cancel,begin(){cancel();return revision},destroy(){disposed=true;clearTimeout(timer);cancel();bind(false)}}
}
