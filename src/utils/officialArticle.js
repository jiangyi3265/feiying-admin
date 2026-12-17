/** Mini-program runtimes do not all provide the browser URL constructor. */
export function normalizeOfficialArticleUrl(value) {
  if (typeof value !== 'string') return ''
  const url = value.trim().replace(/&amp;/g, '&')
  if (!url || url.length > 2048 || /[^\x21-\x7e]|[<>"'\\]|%(?![0-9a-f]{2})/i.test(url)) return ''
  const match = /^https:\/\/mp\.weixin\.qq\.com(\/s(?:\/[A-Za-z0-9_-]+)?)(?:\?([^#]*))?(?:#[^#]*)?$/.exec(url)
  if (!match) return ''
  if (match[1] === '/s' && !['__biz', 'mid', 'idx', 'sn'].every(key => new RegExp(`(?:^|&)${key}=[^&]+`).test(match[2] || ''))) return ''
  return url
}

