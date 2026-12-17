<template>
  <div class="route-editor">
    <p class="route-editor__hint">每一天单独填写，框内可回车换行，补充路程、海拔和住宿。发布后，小程序按天展示并保留换行，无需重复填写途经点。详细图文在下方“每日详细行程”中编辑。</p>
    <div v-for="(row, index) in rows" :key="row.key" class="route-editor__row">
      <span class="route-editor__day">第 {{ index + 1 }} 天</span>
      <el-input v-model="row.summary" type="textarea" :autosize="{ minRows: 2, maxRows: 5 }" :disabled="disabled" :aria-label="`第${index + 1}天行程`" placeholder="如：格尔木集合 → 那棱格勒河 → 营地" @input="publish" />
      <div class="route-editor__actions">
        <el-button link :disabled="disabled || index === 0" :aria-label="`上移第${index + 1}天`" @click="move(index, -1)">上移</el-button>
        <el-button link :disabled="disabled || index === rows.length - 1" :aria-label="`下移第${index + 1}天`" @click="move(index, 1)">下移</el-button>
        <el-button link type="danger" :disabled="disabled" :aria-label="`移除第${index + 1}天`" @click="remove(index)">移除</el-button>
      </div>
    </div>
    <div class="route-editor__footer">
      <el-button plain type="primary" icon="Plus" :disabled="disabled || rows.length >= 30" @click="addDay">添加一天</el-button>
      <span>最多 30 天 · {{ (modelValue || '').length }}/10000 字</span>
    </div>
    <p v-if="error" class="route-editor__error" role="alert">{{ error }}</p>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { parseRouteOverview, serializeRouteOverview } from '@/utils/routeOverview'
const props = defineProps({ modelValue: String, disabled: Boolean })
const emit = defineEmits(['update:modelValue'])
const rows = ref([])
const error = ref('')
let nextKey = 0
watch(() => props.modelValue, value => {
  // Compare with the current rows: closing a dialog resets them, and reopening
  // an unchanged draft must restore them even when its text was emitted before.
  if (value === serializeRouteOverview(rows.value)) return
  rows.value = parseRouteOverview(value).map(row => ({ ...row, key: nextKey++ }))
  error.value = ''
}, { immediate: true })
function publish() {
  emit('update:modelValue', serializeRouteOverview(rows.value))
  error.value = ''
}
function addDay() { rows.value.push({ summary: '', key: nextKey++ }); publish() }
function remove(index) { rows.value.splice(index, 1); publish() }
function move(index, offset) {
  const [row] = rows.value.splice(index, 1)
  rows.value.splice(index + offset, 0, row)
  publish()
}
function validate() {
  error.value = rows.value.some(row => !row.summary.trim()) ? '请填写新增天数的行程，或移除空白行。'
    : (props.modelValue || '').length > 10000 ? '行程速览最多 10000 字，请精简路线要点，详细介绍可放入每日图文。' : ''
  return !error.value
}
defineExpose({ validate, error })
</script>

<style scoped>
.route-editor { width: 100%; min-width: 0; }
.route-editor__hint { margin: 0 0 14px; color: #606b75; font-size: 13px; line-height: 1.7; }
.route-editor__row { display: grid; grid-template-columns: 62px minmax(0, 1fr); gap: 8px 12px; padding: 14px 0; border-top: 1px solid #e5e7eb; }
.route-editor__day { padding-top: 5px; color: #334155; font-weight: 600; white-space: nowrap; }
.route-editor__actions { grid-column: 2; display: flex; justify-content: flex-end; gap: 16px; }
.route-editor__actions .el-button { margin: 0; min-height: 28px; }
.route-editor__footer { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin-top: 8px; }
.route-editor__footer span { color: #69747d; font-size: 12px; }
.route-editor__error { color: #c33; font-size: 13px; line-height: 1.6; margin: 10px 0 0; }
@media (max-width: 600px) { .route-editor__row { grid-template-columns: 1fr; } .route-editor__actions { grid-column: 1; } }
</style>
