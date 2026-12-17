<template>
  <section class="trip-contract" aria-label="合同协议">
    <h4>合同协议</h4>
    <p>上传本团期的合同 PDF，客户提交报名后可在“团期报名详情 → 活动合同”查看原件、导出及确认阅读。</p>
    <input ref="fileInput" class="trip-contract__input" type="file" accept="application/pdf,.pdf" aria-label="选择合同 PDF" :disabled="disabled || uploading" @change="upload" />
    <div class="trip-contract__actions">
      <el-button type="primary" plain :disabled="disabled || uploading" :loading="uploading" @click="fileInput?.click()">{{ modelValue.contract_file ? '更换合同 PDF' : '上传合同 PDF' }}</el-button>
      <el-button v-if="modelValue.contract_file" :disabled="uploading || downloading" :loading="downloading" @click="download">下载已上传合同</el-button>
      <el-button v-if="modelValue.contract_file && !disabled" link type="danger" :disabled="uploading" @click="remove">移除合同</el-button>
    </div>
    <p v-if="modelValue.contract_file" class="trip-contract__saved">{{ filename || '已配置合同 PDF' }}{{ uploadedNow ? '，请保存表单；活动草稿需发布后才应用到团期。' : '' }}</p>
    <p v-else>支持 PDF，单个不超过 10MB。Word 合同请先导出为 PDF。</p>
    <p v-if="error" class="trip-contract__error" role="alert">{{ error }}</p>
    <label>协议补充说明<el-input :model-value="modelValue.contract_text" :disabled="(textDisabled ?? disabled) || uploading" type="textarea" :rows="4" maxlength="20000" show-word-limit placeholder="填写需在报名合同中一并展示的补充说明（可选）" @update:model-value="updateText" /></label>
    <p v-if="disabled && textDisabled === false">补充说明仍可修改。保存草稿后点击“发布到小程序”，新报名使用新文案；已有订单保留报名时的合同内容。</p>
  </section>
</template>

<script setup>
import { ref } from 'vue'
import request from '@/utils/request'
const props = defineProps({ modelValue: { type: Object, required: true }, disabled: Boolean, textDisabled: { type: Boolean, default: undefined } })
const emit = defineEmits(['update:modelValue', 'uploading'])
const fileInput = ref(null), uploading = ref(false), downloading = ref(false), filename = ref(''), uploadedNow = ref(false), error = ref('')
function updateText(value) { emit('update:modelValue', { ...props.modelValue, contract_text: value }) }
function remove() { emit('update:modelValue', { ...props.modelValue, contract_file: '' }); filename.value = ''; uploadedNow.value = false; error.value = '' }
async function upload(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file || props.disabled || uploading.value) return
  if (!/\.pdf$/i.test(file.name) || file.size < 6 || file.size > 10 * 1024 * 1024) { error.value = '请选择有效 PDF 文件，单个文件不超过 10MB。'; return }
  uploading.value = true; emit('uploading', true); error.value = ''
  try {
    if (await file.slice(0, 5).text() !== '%PDF-') throw new Error('文件内容不是 PDF，请先将合同导出为 PDF。')
    const body = new FormData(); body.append('file', file)
    const response = await request({ url: '/feiying/operations/files', method: 'post', data: body, timeout: 120000, headers: { 'Content-Type': 'multipart/form-data', repeatSubmit: false } })
    if (!response.data?.id) throw new Error('上传未返回合同编号，请重试。')
    emit('update:modelValue', { ...props.modelValue, contract_file: response.data.id })
    filename.value = file.name; uploadedNow.value = true
  } catch (e) { error.value = e.message || '上传失败，原合同仍保留，请重试。' }
  finally { uploading.value = false; emit('uploading', false) }
}
async function download() {
  if (!props.modelValue.contract_file || downloading.value) return
  downloading.value = true; error.value = ''
  try {
    const blob = await request({ url: '/feiying/operations/files/' + encodeURIComponent(props.modelValue.contract_file), responseType: 'blob' })
    if (!blob.type.includes('application/pdf')) throw new Error('合同下载失败，请重试。')
    const url = URL.createObjectURL(blob), link = document.createElement('a')
    link.href = url; link.download = filename.value || '活动合同.pdf'; link.click()
    setTimeout(() => URL.revokeObjectURL(url), 30000)
  } catch (e) { error.value = e.message || '合同下载失败，请重试。' }
  finally { downloading.value = false }
}
</script>

<style scoped>
.trip-contract { margin-top: 24px; padding-top: 20px; border-top: 1px solid var(--el-border-color); }
h4 { margin: 0 0 8px; font-size: 16px; }
p { margin: 8px 0 14px; color: var(--el-text-color-regular); font-size: 13px; line-height: 1.6; }
.trip-contract__input { display: none; }
.trip-contract__actions { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.trip-contract__actions .el-button { margin: 0; }
.trip-contract__saved { color: var(--el-color-success); overflow-wrap: anywhere; }
.trip-contract__error { color: var(--el-color-danger); }
label { display: flex; flex-direction: column; gap: 8px; font-size: 14px; }
</style>
