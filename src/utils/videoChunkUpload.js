/** Upload small authenticated parts so a long video does not depend on one long-lived POST. */
export function uploadVideoInChunks(options) {
  let active, stopped = false, uploadId
  const base = options.action + '/chunks'
  const post = (endpoint, body, progress, timeout = 90000) => new Promise((resolve, reject) => {
    if (stopped) { reject(new Error('上传已取消')); return }
    const xhr = new XMLHttpRequest()
    active = xhr
    xhr.open('POST', base + endpoint)
    xhr.timeout = timeout
    for (const [key, value] of Object.entries(options.headers || {})) xhr.setRequestHeader(key, value)
    if (progress) xhr.upload.onprogress = e => { if (e.lengthComputable) progress(e.loaded / e.total) }
    const failure = (status, message) => Object.assign(new Error(JSON.stringify({ msg: message })), { status })
    xhr.onload = () => {
      let result
      try { result = JSON.parse(xhr.responseText) } catch {}
      if (xhr.status >= 200 && xhr.status < 300 && result?.code === 200) resolve(result)
      else reject(failure(result?.code || xhr.status, result?.msg || '视频上传失败，请重试'))
    }
    xhr.onerror = () => reject(failure(0, '网络连接中断，请检查网络后重新选择视频'))
    xhr.ontimeout = () => reject(failure(408, '视频分段传输超时，请检查网络后重试'))
    xhr.onabort = () => reject(failure(0, '上传已取消'))
    xhr.send(body)
  })
  const fields = values => { const form = new FormData(); for (const [k, v] of Object.entries(values)) form.append(k, v); return form }
  async function retry(endpoint, body, progress, timeout) {
    for (let attempt = 0; ; attempt++) {
      try { return await post(endpoint, body, progress, timeout) }
      catch (e) {
        if (stopped || attempt >= 2 || ![0, 408, 429, 500, 502, 503, 504].includes(e.status)) throw e
        await new Promise(resolve => setTimeout(resolve, (attempt + 1) * 1000))
      }
    }
  }
  // Return an abort handle, not a Promise: el-upload otherwise invokes success twice.
  ;(async () => {
    try {
      const file = options.file
      const started = await post('/start', fields({ name: file.name, size: file.size }))
      uploadId = started.uploadId
      const chunkSize = started.chunkSize
      if (!uploadId || !Number.isInteger(chunkSize) || chunkSize <= 0 || chunkSize > 16 * 1024 * 1024) throw new Error('上传参数无效')
      for (let offset = 0, index = 0; offset < file.size; offset += chunkSize, index++) {
        const chunk = file.slice(offset, Math.min(offset + chunkSize, file.size))
        const body = fields({ uploadId, index })
        body.append('file', chunk, 'part.bin')
        await retry('/part', body, ratio => options.onProgress({ percent: 99 * (offset + ratio * chunk.size) / file.size }))
      }
      options.onProgress({ percent: 99 })
      const result = await retry('/complete', fields({ uploadId }), null, 180000)
      if (!stopped) options.onSuccess(result)
    } catch (error) {
      if (uploadId && !stopped) await post('/cancel', fields({ uploadId })).catch(() => {})
      if (!stopped) options.onError(error)
    }
  })()
  return { abort() { stopped = true; active?.abort() } }
}
