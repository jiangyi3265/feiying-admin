<template>
  <section ref="root" class="gather-editor" tabindex="-1" aria-label="集合点定位">
    <div class="gather-editor__heading">
      <div><h4>集合点定位</h4><p>填写当前团期的集合地点和高德经纬度，客户可在活动详情点击导航。</p></div>
    </div>
      <div class="gather-editor__grid">
        <label>导航地点名称<el-input :model-value="modelValue.gather_name" :disabled="disabled" maxlength="200" placeholder="如：集合酒店东门停车场" @update:model-value="update('gather_name', $event)" /></label>
        <label>详细地址 / 集合说明<el-input :model-value="modelValue.gather_address" :disabled="disabled" maxlength="500" placeholder="填写省市、街道门牌及入口说明" @update:model-value="update('gather_address', $event)" /></label>
        <label>经度（第一段数字）<el-input :model-value="modelValue.gather_lng" :disabled="disabled" inputmode="decimal" placeholder="示例：116.397428" @update:model-value="update('gather_lng', $event)" /></label>
        <label>纬度（第二段数字）<el-input :model-value="modelValue.gather_lat" :disabled="disabled" inputmode="decimal" placeholder="示例：39.909230" @update:model-value="update('gather_lat', $event)" /></label>
      </div>
      <p class="gather-editor__tip">使用高德坐标（GCJ-02），经度在前、纬度在后。示例仅说明格式，请填写实际集合点。</p>
      <div v-if="!disabled" class="gather-editor__paste">
        <el-input v-model="paste" aria-label="粘贴整组坐标" placeholder="也可粘贴整组坐标：经度,纬度" @input="error = ''" @keyup.enter.stop.prevent="applyCoordinates" />
        <el-button @click="applyCoordinates">填入经纬度</el-button>
      </div>
      <p v-if="!disabled && pasteMatchesPoint" class="gather-editor__tip">粘贴内容与上方经纬度一致，可直接保存，无需重复填入。</p>
      <p v-if="error" class="gather-editor__error" role="alert">{{ error }}</p>
      <div class="gather-editor__status" role="status">
        <el-tag :type="point ? 'success' : hasCoordinates ? 'warning' : 'info'">{{ point ? '坐标已填写' : hasCoordinates ? '坐标待补全 / 检查' : '尚未填写坐标' }}</el-tag>
        <span>{{ point ? '请核对地图标记后保存，格式正确不代表地点正确。' : '经纬度均留空时，客户暂时无法精确导航。' }}</span>
      </div>
      <div class="gather-editor__preview">
        <el-link v-if="previewUrl" :href="previewUrl" target="_blank" rel="noopener noreferrer" type="primary">在高德地图核对位置 ↗</el-link>
        <el-button v-if="!disabled && hasCoordinates" link @click="clearCoordinates">清除坐标</el-button>
      </div>
      <details class="gather-editor__guide" open>
        <summary>不会填？查看坐标获取与填写教程</summary>
        <ol>
          <li><strong>打开取点工具。</strong><el-link href="https://lbs.amap.com/tools/picker" target="_blank" rel="noopener noreferrer" type="primary">打开高德坐标拾取器 ↗</el-link>，在新页面搜索“城市 + 酒店 / 停车场名称”。</li>
          <li><strong>选中实际集合入口。</strong>放大地图，点击酒店门口或停车场入口，核对标记。不要只取城市或景区中心。</li>
          <li><strong>复制完整坐标。</strong>复制页面的“坐标获取结果”，按“经度,纬度”顺序填写，也可整组粘贴后点“填入经纬度”。</li>
          <li><strong>补充地点详情。</strong>名称写清具体入口，详细地址填写省市、街道门牌及集合说明。修改文字不会改变坐标。</li>
          <li><strong>核对、保存并测试。</strong>点击上方“在高德地图核对位置”，确认标记正确，再保存表单。活动草稿需要点击“发布到小程序”后才生效。发布后在小程序活动详情选择该团期，点击集合点导航。</li>
        </ol>
        <div class="gather-editor__example">
          <strong>填写示例（仅说明格式）</strong>
          <p>复制到 <code>116.397428,39.909230</code> 时：经度填 <code>116.397428</code>，纬度填 <code>39.909230</code>。不用填写括号、“东经 / 北纬”或度数符号。</p>
        </div>
        <p class="gather-editor__precision"><strong>取点精度：</strong>高德当前对游客和未认证账号只显示小数点后 2 位，无法准确确认集合入口。请按取点页面提示登录并完成开发者认证，或让领队提供完整高德坐标；保留复制出的全部小数位，不要四舍五入，也不要自行补零。</p>
        <p>请勿直接混填百度坐标或 GPS 原始坐标。新增团期可沿用原团期定位，集合点有变化时再修改；手机能否选择高德导航，以微信和手机实际支持情况为准。</p>
      </details>
    <p class="gather-editor__tip">填写后请保存表单；活动草稿中的定位会在发布后生效。</p>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue'
import { amapNavigationUrl, mapPoint, parseAmapCoordinates } from '@/utils/mapLocation'
const props = defineProps({ modelValue: { type: Object, required: true }, disabled: Boolean, coordinatePaste: String })
const emit = defineEmits(['update:modelValue', 'update:coordinatePaste'])
const localPaste = ref(''), error = ref(''), root = ref(null)
const paste = computed({
  get: () => props.coordinatePaste ?? localPaste.value,
  set: value => { localPaste.value = value; emit('update:coordinatePaste', value) }
})
const point = computed(() => mapPoint(props.modelValue.gather_lat, props.modelValue.gather_lng))
const pastedPoint = computed(() => parseAmapCoordinates(paste.value))
const pasteMatchesPoint = computed(() => !!point.value && !!pastedPoint.value
  && point.value.latitude === pastedPoint.value.latitude
  && point.value.longitude === pastedPoint.value.longitude)
const hasCoordinates = computed(() => [props.modelValue.gather_lat, props.modelValue.gather_lng].some(v => v != null && String(v).trim() !== ''))
const previewUrl = computed(() => amapNavigationUrl(props.modelValue.gather_name, props.modelValue.gather_lat, props.modelValue.gather_lng))
function update(key, value) { if (!props.disabled) { error.value = ''; emit('update:modelValue', { ...props.modelValue, [key]: value }) } }
function applyCoordinates() {
  if (props.disabled) return
  const next = parseAmapCoordinates(paste.value)
  if (!next) { error.value = '请粘贴完整的“经度,纬度”，例如 116.397428,39.909230；经度范围为 -180 至 180，纬度为 -90 至 90。'; return }
  error.value = ''; paste.value = ''
  emit('update:modelValue', { ...props.modelValue, gather_lat: next.latitude, gather_lng: next.longitude })
}
function clearCoordinates() {
  if (props.disabled) return
  paste.value = ''; error.value = ''
  emit('update:modelValue', { ...props.modelValue, gather_lat: null, gather_lng: null })
}
function validate() {
  if (props.disabled) return true
  if (paste.value.trim() && !pastedPoint.value) error.value = '粘贴的坐标格式不正确，请填写完整的“经度,纬度”，或清空粘贴框后使用上方坐标。'
  else if (paste.value.trim() && !pasteMatchesPoint.value) error.value = point.value
    ? '粘贴的坐标与上方经纬度不同。请点击“填入经纬度”使用新坐标，或清空粘贴框保留上方坐标。'
    : '已粘贴的坐标尚未填入。请点击“填入经纬度”，将经纬度填入上方。'
  else if (hasCoordinates.value && !point.value) error.value = '请同时填写有效的经度和纬度：经度 -180 至 180，纬度 -90 至 90，请检查是否填反。'
  else if (hasCoordinates.value && !props.modelValue.gather_name?.trim()) error.value = '请填写导航地点名称，如集合酒店东门停车场。'
  else { error.value = ''; return true }
  reveal(); return false
}
function reveal() { root.value?.scrollIntoView({ block: 'center', behavior: 'auto' }); root.value?.focus({ preventScroll: true }) }
defineExpose({ reveal, validate, error })
</script>

<style scoped>
.gather-editor { margin: 24px 0; padding-top: 20px; color: var(--el-text-color-primary); border-top: 1px solid var(--el-border-color); }
.gather-editor:focus-visible { outline: 2px solid var(--el-color-primary); outline-offset: 4px; }
.gather-editor__heading { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; }
h4 { margin: 0 0 8px; font-size: 16px; }
p, .gather-editor__status, .gather-editor__preview, .gather-editor__guide { color: var(--el-text-color-regular); font-size: 13px; line-height: 1.7; }
p { margin: 8px 0 16px; }
.gather-editor__status { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin-top: 16px; }
.gather-editor__grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px 24px; }
.gather-editor__grid > label { display: flex; flex-direction: column; gap: 8px; font-size: 14px; min-width: 0; }
.gather-editor__paste { display: flex; gap: 10px; margin: 12px 0; }
.gather-editor__error { color: var(--el-color-danger); }
.gather-editor__preview { display: flex; align-items: center; gap: 20px; margin: 14px 0; flex-wrap: wrap; }
.gather-editor__preview:empty { display: none; }
.gather-editor__guide { margin-top: 20px; padding: 16px 20px; background: var(--el-fill-color-light); border: 1px solid var(--el-border-color-lighter); border-radius: 6px; }
.gather-editor__guide summary { cursor: pointer; color: var(--el-text-color-primary); font-size: 14px; font-weight: 600; }
.gather-editor__guide ol { margin: 16px 0; padding-left: 22px; }
.gather-editor__guide li { margin: 10px 0; }
.gather-editor__guide :deep(.el-link) { display: inline; font-size: inherit; vertical-align: baseline; }
.gather-editor__example { padding-top: 12px; border-top: 1px solid var(--el-border-color); }
.gather-editor__example p { margin-bottom: 12px; }
.gather-editor__example code { color: var(--el-text-color-primary); overflow-wrap: anywhere; }
.gather-editor__precision { color: var(--el-text-color-primary); }
.gather-editor__guide > p:last-child { margin-bottom: 0; }
.gather-editor__tip { margin-bottom: 0; }
@media(max-width:600px) { .gather-editor__grid { grid-template-columns: 1fr; } .gather-editor__heading { flex-direction: column; margin-bottom: 16px; } .gather-editor__paste { flex-direction: column; align-items: flex-start; } .gather-editor__guide { padding: 14px; } }
</style>
