/**
 * 飞鹰媒体地址解析。
 *
 * 三端只承认三类图片地址，后台需要按类别区别展示：
 * - uploaded  /profile/upload/...  后台或会员上传，拼接 API 前缀即可预览
 * - external  https://...          外部素材，直接预览
 * - bundled   /static/...          随小程序包发布的素材，后台服务器上没有这个文件，
 *                                  只能给出占位说明，不要当成加载失败的坏图
 */

const baseApi = import.meta.env.VITE_APP_BASE_API

/** 后缀白名单，与后端 MediaPath 保持一致 */
const SUFFIX = /\.(png|jpg|jpeg|webp|gif|bmp|mp4|mov)$/i

/**
 * 上传路径逐段百分号编码。
 *
 * 上传保留原始文件名，中文和空格都很常见，直接当 src 用浏览器不一定能取到。
 * 这些路径来自磁盘文件名，从不是预编码的，整段编码不会二次编码 %。
 */
function encodeUploadPath(path) {
  return path.split('/').map(encodeURIComponent).join('/')
}

export function resolveMedia(path) {
  const value = (path || '').trim()
  if (!value) return { kind: 'empty', url: '', raw: '' }
  if (/^https:\/\//i.test(value)) return { kind: 'external', url: value, raw: value }
  if (value.startsWith('/profile/')) return { kind: 'uploaded', url: baseApi + encodeUploadPath(value), raw: value }
  if (value.startsWith('/static/')) return { kind: 'bundled', url: /^\/static\/images\/[a-z0-9-]+\.jpg$/i.test(value) ? value : '', raw: value }
  return { kind: 'unknown', url: '', raw: value }
}

/** 是否是后端能接受的地址，用于保存前给出提示 */
export function isValidMedia(path) {
  const { kind, raw } = resolveMedia(path)
  if (kind === 'empty') return true
  if (kind === 'unknown') return false
  return kind === 'external' || SUFFIX.test(raw)
}

/** 取文件名，用于随包素材的占位展示 */
export function mediaFileName(path) {
  const value = (path || '').trim()
  const clean = value.split('?')[0]
  return clean.slice(clean.lastIndexOf('/') + 1) || clean
}
