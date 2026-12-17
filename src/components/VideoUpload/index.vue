<template>
  <div class="video-upload">
    <video v-if="resolved.url" :key="resolved.url" :src="resolved.url" controls playsinline preload="metadata" class="video-upload__preview" @error="previewFailed = true" />
    <p v-if="previewFailed" class="video-upload__error">视频暂时无法播放，请确认网络，或将视频重新导出为 MP4（H.264）后更换。</p>
    <div class="video-upload__actions">
      <el-upload ref="uploadRef" :action="uploadUrl" :headers="headers" :show-file-list="false"
        accept=".mp4,video/mp4" :disabled="disabled || uploading" :before-upload="beforeUpload"
        :http-request="uploadVideoInChunks" :on-progress="onProgress" :on-success="onSuccess" :on-error="onError">
        <el-button :disabled="disabled || uploading" :loading="uploading" type="primary" plain>
          {{ uploading ? '正在上传' : modelValue ? '更换视频' : '选择视频' }}
        </el-button>
      </el-upload>
      <el-button v-if="modelValue" link type="danger" :disabled="disabled || uploading" @click="clear">移除视频</el-button>
    </div>
    <el-progress v-if="uploading" :percentage="progress" :stroke-width="6" />
    <p class="video-upload__tip">支持 MP4，单个不超过 {{ maxVideoLabel }}，不限时长。视频分段上传，网络短暂中断会自动重试。建议导出为 H.264；请保持页面打开，完成并预览后请保存表单。</p>
  </div>
</template>
<script setup>
import { computed, ref, onBeforeUnmount, watch } from 'vue'
import { getToken } from '@/utils/auth'
import { resolveMedia } from '@/utils/media'
import modal from '@/plugins/modal'
import { uploadVideoInChunks } from '@/utils/videoChunkUpload'
const props = defineProps({ modelValue: { type: String, default: '' }, disabled: Boolean })
const emit = defineEmits(['update:modelValue', 'uploading'])
const uploadRef = ref()
const uploading = ref(false)
const progress = ref(0)
const previewFailed = ref(false)
const headers = ref({})
const uploadUrl = import.meta.env.VITE_APP_BASE_API + '/common/upload/video'
const maxVideoMB = 1024
const maxVideoLabel = `1GB（${maxVideoMB}MB）`
const resolved = computed(() => resolveMedia(props.modelValue))
watch(() => props.modelValue, () => { previewFailed.value = false })
function busy(value) { uploading.value = value; emit('uploading', value) }
function beforeUpload(file) {
  if (!/\.mp4$/i.test(file.name)) { modal.msgError('请选择 MP4 视频；MOV、AVI 等格式需先导出为 MP4，不能只改文件名'); return false }
  if (!file.size) { modal.msgError('视频文件为空，请重新选择完整视频'); return false }
  if (file.size > maxVideoMB * 1024 * 1024) { modal.msgError(`当前视频 ${(file.size / 1024 / 1024).toFixed(1)}MB，超过 ${maxVideoLabel} 上限，请压缩后上传（可保留完整时长）`); return false }
  if (uploading.value) return false
  headers.value = { Authorization: 'Bearer ' + getToken() }
  progress.value = 0; busy(true)
  return true
}
function onProgress(event) { progress.value = Math.min(99, Math.round(event.percent || 0)) }
function onSuccess(response) {
  busy(false)
  if (response.code !== 200 || !response.fileName) { modal.msgError(response.msg || '视频上传失败'); return }
  progress.value = 100
  emit('update:modelValue', response.fileName)
  modal.msgSuccess('视频已上传，请预览后保存表单')
}
function onError(error) {
  busy(false)
  let message = '上传失败，请检查网络后重试'
  try { message = JSON.parse(error.message).msg || message } catch {}
  if (error.status === 401) message = '登录已过期，请重新登录后上传'
  if (error.status === 413) message = `服务器拒绝了文件大小，请确认文件不超过 ${maxVideoLabel}；仍失败请联系管理员`
  if (error.status === 408 || error.status === 504) message = '上传超时，请使用稳定网络重试，或压缩视频后上传'
  modal.msgError(message)
}
function clear() { emit('update:modelValue', '') }
onBeforeUnmount(() => { uploadRef.value?.abort(); busy(false) })
</script>
<style scoped>
.video-upload { width: 100%; max-width: 460px; }
.video-upload__preview { display: block; width: 100%; height: 220px; margin-bottom: 12px; background: #0b1d2d; border-radius: 6px; }
.video-upload__actions { display: flex; align-items: center; gap: 16px; margin-bottom: 10px; }
.video-upload__tip { margin: 8px 0 0; color: #606b74; font-size: 12px; line-height: 1.65; }
.video-upload__error { color: #b43d20; font-size: 13px; }
@media (max-width: 600px) { .video-upload__preview { height: 180px; } }
</style>
