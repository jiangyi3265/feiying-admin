/**
 * 上传前在浏览器里压缩图片。
 *
 * 运营常在野外用手机现场拍照上传：原图 3~10MB，而后端限制 5MB、2000 万像素，
 * 野外移动网络也传不动大图。这里把长边缩到 1920px、转成 JPEG，
 * 一张手机照片通常压到几百 KB，画质对封面和现场图足够。
 *
 * 注意两点：
 * 1. 输出文件名必须改成 .jpg。后端按图片内容校验格式与扩展名是否一致，
 *    PNG 转成 JPEG 却沿用 .png 会直接 400（项目里踩过这个坑）。
 * 2. 用 <img> 解码而不是 createImageBitmap：各浏览器都已按 EXIF 方向绘制 <img>，
 *    手机竖拍的照片不会被转成横的。
 */

/** 长边上限；1920 足够手机端全屏查看，也远低于后端的像素上限 */
const MAX_EDGE = 1920
const JPEG_QUALITY = 0.82
/** 本来就小的图原样上传，不做无意义的重新编码 */
const SMALL_ENOUGH = 1024 * 1024

const COMPRESSIBLE = ['image/jpeg', 'image/png', 'image/webp']

function decode(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('图片无法解码'))
    }
    img.src = url
  })
}

/**
 * @param {File} file 用户选择或拍摄的原始文件
 * @returns {Promise<File>} 压缩后的 JPEG；无需压缩或无法处理时返回原文件，交给后端校验
 */
export async function compressImage(file) {
  if (!file || !COMPRESSIBLE.includes(file.type)) return file

  let img
  try {
    img = await decode(file)
  } catch (error) {
    return file
  }

  const width = img.naturalWidth
  const height = img.naturalHeight
  const longEdge = Math.max(width, height)
  if (!longEdge) return file
  if (file.size <= SMALL_ENOUGH && longEdge <= MAX_EDGE) return file

  const scale = Math.min(1, MAX_EDGE / longEdge)
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(width * scale)
  canvas.height = Math.round(height * scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) return file
  // JPEG 没有透明通道，透明底的 PNG 铺白底，否则会变成黑底
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)

  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY))
  if (!blob) return file
  // 没缩尺寸、重新编码后反而更大（原图本来就压得很狠），就用原图
  if (scale === 1 && blob.size >= file.size) return file

  const base = file.name.replace(/\.[^.]+$/, '') || 'photo'
  return new File([blob], `${base}.jpg`, { type: 'image/jpeg', lastModified: Date.now() })
}
