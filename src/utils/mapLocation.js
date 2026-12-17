function coordinate(value, bound) {
  if ((typeof value !== 'number' && typeof value !== 'string') || String(value).trim() === '') return null
  const number = Number(value)
  return Number.isFinite(number) && Math.abs(number) <= bound ? number : null
}

export function mapPoint(latitude, longitude) {
  const lat = coordinate(latitude, 90), lng = coordinate(longitude, 180)
  return lat !== null && lng !== null ? { latitude: lat, longitude: lng } : null
}

export function parseAmapCoordinates(value) {
  const parts = String(value).trim().split(/[,，\s]+/)
  return parts.length === 2 ? mapPoint(parts[1], parts[0]) : null
}

// Normalize SDK results before putting them in a form. Never choose the first
// search match automatically: the operator must confirm the actual entrance.
export function amapPlace(poi) {
  const point = mapPoint(poi?.location?.lat, poi?.location?.lng)
  if (!point || typeof poi.name !== 'string' || !poi.name.trim()) return null
  const address = [poi.pname, poi.cityname, poi.adname, poi.address]
    .filter(value => typeof value === 'string' && value.trim())
    .filter((value, i, parts) => i === 0 || value !== parts[i - 1]).join('')
  return { ...point, name: poi.name.trim().slice(0, 200), address: address.slice(0, 500) }
}

export function amapNavigationUrl(name, latitude, longitude) {
  const point = mapPoint(latitude, longitude)
  return point ? `https://uri.amap.com/navigation?to=${point.longitude},${point.latitude},${encodeURIComponent(name || '目的地')}&mode=car&src=feiying&callnative=1` : ''
}
