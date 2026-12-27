// No location request, navigation or DOM access until explicitly invoked.
export function locationGuidance(error, ua = '') {
  const app = /KAKAOTALK/i.test(ua) ? '카카오톡' : /NAVER\(/i.test(ua) ? '네이버'
    : /Instagram/i.test(ua) ? 'Instagram' : /Twitter|TwitterAndroid|\bXApp\b/i.test(ua) ? 'X'
    : /FBAN|FBAV/i.test(ua) ? 'Facebook' : /; wv\)|WebView/i.test(ua) ? '앱' : ''
  const reason = error?.reason || ({1:'denied',2:'unavailable',3:'timeout'})[error?.code] || 'unknown'
  const message = ({
    denied:'위치 권한이 차단되었습니다. 기기와 브라우저의 위치 권한을 확인해 주세요.',
    policy:'이 화면에서는 위치 접근이 제한됩니다.',
    unsupported:'이 화면은 위치 확인을 지원하지 않습니다.',
    insecure:'보안 연결(HTTPS)에서 다시 시도해 주세요.',
    timeout:'위치 확인 시간이 초과되었습니다. 잠시 후 다시 시도해 주세요.',
    unavailable:'위치 신호를 찾지 못했습니다. 기기의 위치 기능을 확인해 주세요.'
  })[reason] || '현재 위치를 확인하지 못했습니다.'
  const browser = /iPhone|iPad|iPod/i.test(ua) ? 'Safari' : /Android/i.test(ua) ? 'Chrome' : '기본 브라우저'
  return {app,reason,message,browser,help:(app ? app+' 내부에서는 위치 확인이 제한될 수 있습니다. ' : '')+
    '메뉴에서 외부 브라우저로 열거나 링크를 복사해 '+browser+'에 붙여 넣어 주세요.'}
}

export function showLocationHelp(error, {retry, env = globalThis} = {}) {
  const doc = env.document
  if (!doc?.body || error?.name === 'AbortError' || doc.querySelector('[data-hannun-location-help]')) return false
  const ua = env.navigator?.userAgent || ''
  const info = locationGuidance(error,ua)
  const dialog = doc.createElement('dialog')
  if (typeof dialog.showModal !== 'function') {
    env.alert?.(info.message+' '+info.help)
    return false
  }
  dialog.dataset.hannunLocationHelp = '0.4.55'
  dialog.setAttribute('aria-label','현재 위치 도움말')
  dialog.style.cssText = 'position:fixed;inset:0;margin:auto;width:min(360px,90vw);max-height:80vh;max-height:80dvh;overflow:auto;box-sizing:border-box;padding:20px;border:0;border-radius:18px;background:white;color:#173e39;box-shadow:0 8px 44px #0004;font:16px/1.5 system-ui;word-break:keep-all'
  function add(tag,label) {
    const el = doc.createElement(tag)
    el.textContent = label
    dialog.append(el)
    return el
  }
  function action(label,run) {
    const el = add('button',label)
    el.type = 'button'
    el.style.cssText = 'display:block;width:100%;min-height:44px;padding:8px;margin:8px 0 0;border:0;border-radius:10px;color:#064c45;background:#e6f5f1;font:600 15px system-ui;cursor:pointer'
    el.onclick = run
    return el
  }
  add('strong','현재 위치 확인 안내')
  add('p',info.message)
  add('p',info.help)
  dialog.addEventListener('close',()=>dialog.remove(),{once:true})
  if (typeof retry === 'function') action('현재 위치 다시 시도',()=>{dialog.close();dialog.remove();retry()})
  const url = env.location?.href
  if (/^https?:\/\//i.test(url)) {
    if (/Android/i.test(ua) && info.app && /^https:\/\//i.test(url) && !url.includes('#')) {
      action('Chrome에서 열기',()=>{
        env.location.href = 'intent://'+url.slice(8)+'#Intent;scheme=https;package=com.android.chrome;end'
      })
    }
    const copy = action('링크 복사',async()=>{
      try {
        await env.navigator.clipboard.writeText(url)
        copy.textContent = '링크를 복사했습니다'
      } catch {
        const input = dialog.querySelector('input') || add('input','')
        input.setAttribute('aria-label','복사할 주소')
        input.style.width = '100%'
        input.readOnly = true
        input.value = url
        input.focus()
        input.select()
        copy.textContent = '선택한 주소를 길게 눌러 복사하세요'
      }
    })
    copy.setAttribute('aria-live','polite')
  }
  action('닫기',()=>dialog.close())
  doc.body.append(dialog)
  dialog.showModal()
  return true
}
