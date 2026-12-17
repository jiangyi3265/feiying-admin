// The browser key is public and domain restricted. The security code stays in
// the server's /_AMapService proxy; never add it to this file or a VITE_* value.
let sdkPromise

export async function loadAmap() {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 12000)
  let config
  try {
    const response = await fetch('/map-config.json', { cache: 'no-store', signal: controller.signal })
    if (!response.ok) throw new Error('地图配置读取失败，请稍后重试。')
    config = await response.json()
  } catch {
    throw new Error('地图配置读取失败，请检查网络后重试。')
  } finally { clearTimeout(timer) }
  if (!config.enabled || !/^[a-f0-9]{32}$/i.test(config.jsKey || '')) {
    const error = new Error('地图搜索尚未开通，请联系管理员完成高德地图配置。已有定位仍可查看和保存。')
    error.code = 'MAP_NOT_CONFIGURED'
    throw error
  }
  if (!sdkPromise) {
    sdkPromise = new Promise((resolve, reject) => {
      window._AMapSecurityConfig = { serviceHost: `${window.location.origin}/_AMapService` }
      const script = document.createElement('script')
      const callback = `feiyingAmapReady${Date.now()}`
      const timeout = setTimeout(() => fail(), 15000)
      function fail() {
        clearTimeout(timeout)
        script.remove()
        // A script may finish after timeout; do not let it invoke stale UI work.
        window[callback] = () => { delete window[callback] }
        reject(new Error('高德地图加载失败，请检查网络后重试。'))
      }
      window[callback] = () => {
        clearTimeout(timeout)
        delete window[callback]
        if (!window.AMap?.PlaceSearch || !window.AMap?.Geocoder) {
          reject(new Error('地图搜索组件加载失败，请刷新页面重试。'))
          return
        }
        resolve(window.AMap)
      }
      script.onerror = fail
      const params = new URLSearchParams({ v: '2.0', key: config.jsKey, callback, plugin: 'AMap.PlaceSearch,AMap.Geocoder,AMap.Scale,AMap.ToolBar' })
      script.src = `https://webapi.amap.com/maps?${params}`
      document.head.appendChild(script)
    }).catch(error => { sdkPromise = undefined; throw error })
  }
  return sdkPromise
}

export function amapServiceCall(service, method, value) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('查询超时，请检查网络后重试。')), 12000)
    service[method](value, (status, result) => {
      clearTimeout(timer)
      if (status === 'complete') resolve(result)
      else if (status === 'no_data') resolve(null)
      else reject(new Error('地图查询失败，请稍后重试；持续失败请联系管理员检查地图配置。'))
    })
  })
}
