<template>
  <div class="gallery-upload">
    <p class="gallery-upload__hint">{{ standalone ? `最多添加 ${limit} 张图片，按下方顺序展示，点击图片可预览。` : `主封面自动作为第一张。这里可补充 ${limit} 张图片，按下方顺序展示，点击图片可预览。` }}</p>
    <ol v-if="images.length" class="gallery-upload__list">
      <li v-for="(path, index) in images" :key="path" class="gallery-upload__item">
        <el-image v-if="resolveMedia(path).url" :src="resolveMedia(path).url" fit="cover" :preview-src-list="previewUrls" :initial-index="previewUrls.indexOf(resolveMedia(path).url)" preview-teleported class="gallery-upload__image">
          <template #error><span>图片暂时无法加载</span></template>
        </el-image>
        <div v-else class="gallery-upload__image">{{ resolveMedia(path).kind === 'bundled' ? '小程序内置图' : '图片地址无法识别' }}</div>
        <div class="gallery-upload__tools">
          <span class="gallery-upload__number">{{ index + (standalone ? 1 : 2) }}</span>
          <el-button link :disabled="locked || index === 0" :aria-label="`将第${index + (standalone ? 1 : 2)}张图片前移`" @click="move(index, -1)">前移</el-button>
          <el-button link :disabled="locked || index === images.length - 1" :aria-label="`将第${index + (standalone ? 1 : 2)}张图片后移`" @click="move(index, 1)">后移</el-button>
          <el-button link type="danger" :disabled="locked" :aria-label="`删除第${index + (standalone ? 1 : 2)}张图片`" @click="remove(index)">删除</el-button>
        </div>
      </li>
    </ol>
    <input ref="picker" type="file" multiple accept="image/png,image/jpeg" hidden @change="selectFiles" />
    <el-button :disabled="locked || images.length >= limit" :loading="uploading" @click="picker?.click()">
      {{ uploading ? `正在上传 ${uploadPosition}/${uploadTotal}` : `添加图片（${images.length}/${limit}）` }}
    </el-button>
    <p class="gallery-upload__hint">支持 JPG、JPEG、PNG，大图会自动压缩。全部上传完成后，请保存表单。</p>
  </div>
</template>

<script setup>
import { computed, ref, watch, onBeforeUnmount } from 'vue'
import { getToken } from '@/utils/auth'
import { resolveMedia } from '@/utils/media'
import { compressImage } from '@/utils/imageCompress'
import modal from '@/plugins/modal'

const props = defineProps({ modelValue: { type: Array, default: () => [] }, disabled: Boolean, standalone: Boolean, limit: { type: Number, default: 8 } })
const emit = defineEmits(['update:modelValue', 'uploading'])
const limit = computed(() => props.limit)
const picker = ref()
const images = ref([])
const uploading = ref(false)
const uploadPosition = ref(0)
const uploadTotal = ref(0)
const locked = computed(() => props.disabled || uploading.value)
const previewUrls = computed(() => images.value.map(path => resolveMedia(path).url).filter(Boolean))
let controller
let disposed = false
watch(() => props.modelValue, value => { images.value = [...(value || [])] }, { immediate: true })
function publish(value) { images.value = value; emit('update:modelValue', [...value]) }
function move(index, direction) {
  if (locked.value || index + direction < 0 || index + direction >= images.value.length) return
  const next = [...images.value]; [next[index], next[index + direction]] = [next[index + direction], next[index]]
  publish(next)
}
function remove(index) { if (!locked.value) publish(images.value.filter((_, i) => i !== index)) }
async function selectFiles(event) {
  const files = Array.from(event.target.files || [])
  event.target.value = ''
  if (locked.value || !files.length) return
  if (files.length + images.value.length > limit.value) { modal.msgError(`还可添加 ${limit.value - images.value.length} 张图片，请重新选择`); return }
  if (files.some(file => !/\.(png|jpe?g)$/i.test(file.name))) { modal.msgError('请选择 JPG、JPEG 或 PNG 图片'); return }
  uploading.value = true; emit('uploading', true)
  uploadTotal.value = files.length
  controller = new AbortController()
  try {
    for (let i = 0; i < files.length; i++) {
      uploadPosition.value = i + 1
      let file = files[i]
      try { file = await compressImage(file) } catch { /* Validate original file if compression is unavailable. */ }
      if (disposed) return
      // 与后端 FileUploadUtils.IMAGE_MAX_SIZE 一致
      if (!file.size || file.size >= 20 * 1024 * 1024) throw new Error(`“${files[i].name}”压缩后仍超过20MB或内容为空，请换一张`)
      const body = new FormData(); body.append('file', file)
      const response = await fetch(import.meta.env.VITE_APP_BASE_API + '/common/upload', {
        method: 'POST', headers: { Authorization: 'Bearer ' + getToken() }, body, signal: controller.signal,
      })
      if (response.status === 401) throw new Error('登录已过期，请重新登录后上传')
      if (response.status === 413) throw new Error('图片超过服务器上传限制，请压缩后重试')
      const data = await response.json()
      if (!response.ok || data.code !== 200 || !data.fileName) throw new Error(data.msg || '图片上传失败')
      publish([...images.value, data.fileName])
    }
    modal.msgSuccess(props.standalone ? '图片已上传，请保存或发布分享' : '轮播图片已上传，请保存表单')
  } catch (error) {
    if (!disposed) modal.msgError((error.message || '上传失败，请检查网络') + '。已成功上传的图片会保留，请补传剩余图片')
  } finally {
    uploading.value = false; emit('uploading', false)
  }
}
onBeforeUnmount(() => { disposed = true; controller?.abort() })
</script>

<style scoped>
.gallery-upload { width: 100%; line-height: 1.5; }
.gallery-upload__hint { margin: 0 0 10px; color: var(--el-text-color-secondary); font-size: 12px; }
.gallery-upload__hint:last-child { margin-top: 10px; }
.gallery-upload__list { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 12px; padding: 0; margin: 0 0 12px; list-style: none; }
.gallery-upload__item { overflow: hidden; border: 1px solid var(--el-border-color); border-radius: 6px; }
.gallery-upload__image { display: flex; width: 100%; height: 125px; align-items: center; justify-content: center; color: var(--el-text-color-secondary); }
.gallery-upload__tools { display: flex; align-items: center; justify-content: space-between; gap: 4px; padding: 4px 8px; }
.gallery-upload__tools .el-button { margin: 0; min-height: 36px; }
.gallery-upload__number { color: var(--el-text-color-secondary); font-size: 12px; }
@media (max-width: 600px) {
  .gallery-upload__list { grid-template-columns: 1fr; }
  .gallery-upload__image { height: 160px; }
  .gallery-upload__tools .el-button { min-height: 44px; padding: 0 8px; }
}
</style>
