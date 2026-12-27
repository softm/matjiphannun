// Data-driven dependent filter options and viewport fitting, independent of SDK.
export function dependentOptions(rows, choices, classify, {allLabel='전체'}={}){
  const counts=new Map()
  for(const row of rows){const key=classify(row);counts.set(key,(counts.get(key)||0)+1)}
  return [{value:'',label:allLabel,count:rows.length},...choices.filter(([key])=>key&&counts.get(key)>0).map(([value,label])=>({value,label,count:counts.get(value)}))]
}
export function fitPointView(points,{width=640,height=480,padding=90,minZoom=4,maxZoom=12}={}){
  const valid=points.filter(p=>p&&Number.isFinite(p.lat)&&Number.isFinite(p.lng)&&Math.abs(p.lat)<=85&&Math.abs(p.lng)<=180)
  if(!valid.length)return null
  const project=p=>({x:(p.lng+180)/360,y:(1-Math.asinh(Math.tan(p.lat*Math.PI/180))/Math.PI)/2})
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity
  for(const p of valid){const {x,y}=project(p);left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y)}
  const w=Math.max(64,width-padding),h=Math.max(64,height-padding)
  const zoom=Math.max(minZoom,Math.min(maxZoom,Math.floor(Math.log2(Math.min(w/Math.max(1e-10,(right-left)*256),h/Math.max(1e-10,(bottom-top)*256))))))
  return {center:{lng:(left+right)/2*360-180,lat:Math.atan(Math.sinh(Math.PI*(1-top-bottom)))*180/Math.PI},zoom}
}

// Explicit current-location action centers a neighborhood without zooming out.
export function currentLocationView(point,currentZoom=0,{minZoom=13,maxZoom=17}={}){
  if(!point||!Number.isFinite(point.lat)||!Number.isFinite(point.lng)||Math.abs(point.lat)>85||Math.abs(point.lng)>180)return null
  return {center:{lat:point.lat,lng:point.lng},zoom:Math.min(maxZoom,Math.max(minZoom,Number.isFinite(currentZoom)?currentZoom:0))}
}

// Request only after an explicit search change, never on map idle or marker redraw.
export function createResultFit(host, apply, options = {}) {
  let observer, pending
  function cancel() {
    observer?.disconnect()
    observer = pending = undefined
  }
  function flush() {
    if (!pending) return
    const width = host.clientWidth, height = host.clientHeight
    if (!width || !height) {
      if (!observer && typeof ResizeObserver === 'function') {
        observer = new ResizeObserver(flush)
        observer.observe(host)
      }
      return
    }
    const view = fitPointView(pending, {padding: 100, maxZoom: 15, ...options, width, height})
    cancel()
    if (view) apply(view)
  }
  function request(points) {
    cancel()
    if (!points.length) return
    pending = points
    flush()
  }
  return {request, cancel, flush}
}
