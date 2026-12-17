<template>
  <section class="map-picker" aria-label="高德地图选点" :aria-busy="loading || searching || resolving">
    <p class="map-picker__hint">输入城市和酒店、停车场名称，选中结果后确认。也可以点击地图微调到集合入口。</p>
    <div class="map-picker__search">
      <el-input v-model="keyword" aria-label="搜索集合地点" placeholder="如：银川 火车站东广场停车场" maxlength="100" :disabled="loading || disabled || unavailable" clearable @input="invalidateSearch" @keyup.enter.stop.prevent="search" />
      <el-button type="primary" :loading="searching" :disabled="loading || disabled || unavailable || !keyword.trim()" @click="search">搜索地点</el-button>
    </div>
    <div v-if="loading" class="map-picker__loading" role="status">正在加载高德地图…</div>
    <div v-if="error" class="map-picker__error" role="alert">
      <span>{{ error }}</span>
      <el-button v-if="unavailable" link type="primary" :disabled="disabled" @click="initialize">重新加载</el-button>
    </div>
    <div v-show="!loading && !unavailable" class="map-picker__workspace">
      <div class="map-picker__results" v-if="searched || searching">
        <p v-if="searching" role="status">正在搜索…</p>
        <p v-else-if="!results.length" role="status">没有找到可定位的地点，请补充城市、道路或酒店全名再搜索。</p>
        <ul v-else aria-label="地点搜索结果">
          <li v-for="(place, i) in results" :key="`${place.longitude},${place.latitude},${i}`">
            <button type="button" :disabled="disabled" :aria-pressed="candidate?.longitude === place.longitude && candidate?.latitude === place.latitude" @click="choose(place)">
              <strong>{{ place.name }}</strong><span>{{ place.address || '请在地图中核对具体位置' }}</span>
            </button>
          </li>
        </ul>
        <p v-if="results.length" class="map-picker__hint">显示前 10 个地点，可补充关键词缩小范围。</p>
      </div>
      <div ref="canvas" class="map-picker__canvas" aria-label="集合点地图，点击可选择位置" />
    </div>
    <div v-if="candidate && !unavailable" class="map-picker__selection">
      <div class="map-picker__fields">
        <label>选中地点<el-input v-model="candidate.name" :disabled="disabled || resolving" maxlength="200" placeholder="请填写具体入口名称" /></label>
        <label>地址 / 集合说明<el-input v-model="candidate.address" :disabled="disabled || resolving" maxlength="500" placeholder="可补充东门、停车场入口等说明" /></label>
      </div>
      <div class="map-picker__actions">
        <span role="status">{{ resolving ? '正在获取地址…' : '确认地图标记就是集合点后，使用此位置。' }}</span>
        <el-button type="primary" :disabled="disabled || resolving || loading || !candidate.name.trim()" @click="confirm">使用此位置</el-button>
      </div>
    </div>
    <el-button class="map-picker__cancel" :disabled="disabled" @click="emit('cancel')">取消选点</el-button>
  </section>
</template>

<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { loadAmap, amapServiceCall } from '@/utils/amapPicker'
import { amapPlace, mapPoint } from '@/utils/mapLocation'

const props = defineProps({ initial: { type: Object, default: () => ({}) }, disabled: Boolean })
const emit = defineEmits(['select', 'cancel'])
const keyword = ref(props.initial.name || props.initial.address || '')
const canvas = ref(null), loading = ref(false), unavailable = ref(false), error = ref('')
const searching = ref(false), searched = ref(false), resolving = ref(false), results = ref([]), candidate = ref(null)
let map, marker, AMap, placeSearch, geocoder, alive = true, loadSequence = 0, searchSequence = 0, pointSequence = 0

async function initialize() {
  const sequence = ++loadSequence
  loading.value = true; unavailable.value = false; error.value = ''
  try {
    AMap = await loadAmap()
    if (!alive || sequence !== loadSequence) return
    loading.value = false
    await nextTick()
    if (!alive || sequence !== loadSequence) return
    map?.destroy()
    const point = mapPoint(props.initial.latitude, props.initial.longitude)
    map = new AMap.Map(canvas.value, { viewMode: '2D', zoom: point ? 16 : 4, center: point ? [point.longitude, point.latitude] : [104, 35], keyboardEnable: false })
    map.addControl(new AMap.Scale()); map.addControl(new AMap.ToolBar())
    placeSearch = new AMap.PlaceSearch({ city: '全国', pageSize: 10, pageIndex: 1, extensions: 'all' })
    geocoder = new AMap.Geocoder({ extensions: 'all', radius: 100 })
    map.on('click', event => pickPoint(event.lnglat))
    if (point) choose({ ...point, name: props.initial.name || '集合点', address: props.initial.address || '' })
  } catch (e) {
    if (alive && sequence === loadSequence) { unavailable.value = true; error.value = e.message || '地图加载失败，请重试。' }
  } finally { if (alive && sequence === loadSequence) loading.value = false }
}
function invalidateSearch() { ++searchSequence; searching.value = false; searched.value = false; results.value = [] }
async function search() {
  if (props.disabled || !keyword.value.trim() || !placeSearch || unavailable.value) return
  const sequence = ++searchSequence
  searching.value = true; searched.value = false; results.value = []; error.value = ''
  try {
    const result = await amapServiceCall(placeSearch, 'search', keyword.value.trim())
    if (!alive || sequence !== searchSequence || props.disabled) return
    results.value = (result?.poiList?.pois || []).map(amapPlace).filter(Boolean)
    searched.value = true
  } catch (e) { if (alive && sequence === searchSequence) error.value = e.message }
  finally { if (alive && sequence === searchSequence) searching.value = false }
}
function showMarker(point) {
  if (!marker) { marker = new AMap.Marker({ position: [point.longitude, point.latitude], draggable: false }); map.add(marker) }
  else marker.setPosition([point.longitude, point.latitude])
  map.setZoomAndCenter(17, [point.longitude, point.latitude])
}
function choose(place) {
  if (props.disabled) return
  ++pointSequence; resolving.value = false; error.value = ''; candidate.value = { ...place }
  showMarker(place)
}
async function pickPoint(location) {
  if (props.disabled) return
  const point = mapPoint(location?.lat, location?.lng)
  if (!point) return
  const sequence = ++pointSequence
  candidate.value = { ...point, name: '', address: '' }; showMarker(point)
  resolving.value = true; error.value = ''
  try {
    const result = await amapServiceCall(geocoder, 'getAddress', [point.longitude, point.latitude])
    if (!alive || sequence !== pointSequence || props.disabled) return
    const address = result?.regeocode?.formattedAddress || ''
    candidate.value = { ...point, name: '', address: address.slice(0, 500) }
    if (!address) error.value = '已选中地图位置，未查询到详细地址，请补充地点名称和集合说明。'
  } catch {
    if (alive && sequence === pointSequence) error.value = '位置已选中，地址查询失败。可手动补充名称和地址，或重新选点。'
  } finally { if (alive && sequence === pointSequence) resolving.value = false }
}
function confirm() {
  if (props.disabled || resolving.value || !candidate.value?.name.trim()) return
  emit('select', { ...candidate.value, name: candidate.value.name.trim(), address: candidate.value.address.trim() })
}
watch(() => props.disabled, disabled => {
  if (disabled) { ++searchSequence; ++pointSequence; searching.value = false; resolving.value = false }
})
onMounted(initialize)
onBeforeUnmount(() => { alive = false; ++loadSequence; ++searchSequence; ++pointSequence; map?.destroy() })
</script>

<style scoped>
.map-picker { margin: 16px 0; }
.map-picker__hint, .map-picker__actions > span { font-size: 13px; color: var(--el-text-color-regular); line-height: 1.6; }
.map-picker__hint { margin: 0 0 12px; }
.map-picker__search { display: flex; gap: 10px; margin-bottom: 14px; }
.map-picker__loading { padding: 30px 16px; background: var(--el-fill-color-light); color: var(--el-text-color-regular); }
.map-picker__error { margin: 12px 0; display: flex; align-items: center; gap: 12px; flex-wrap: wrap; font-size: 14px; color: var(--el-color-danger); line-height: 1.7; }
.map-picker__workspace { display: flex; gap: 16px; }
.map-picker__canvas { flex: 1; min-width: 0; height: 360px; background: var(--el-fill-color-light); border: 1px solid var(--el-border-color); }
.map-picker__results { width: 260px; flex-shrink: 0; max-height: 360px; overflow-y: auto; }
ul { list-style: none; padding: 0; margin: 0; }
li + li { border-top: 1px solid var(--el-border-color-light); }
li button { display: flex; flex-direction: column; gap: 6px; width: 100%; min-height: 64px; padding: 12px; text-align: left; border: 0; background: var(--el-bg-color); color: var(--el-text-color-primary); cursor: pointer; font: inherit; }
li button:hover, li button[aria-pressed=true] { background: var(--el-color-primary-light-9); }
li button:focus-visible { outline: 2px solid var(--el-color-primary); outline-offset: -2px; }
li button:disabled { cursor: not-allowed; opacity: .6; }
li button span { font-size: 12px; line-height: 1.6; color: var(--el-text-color-regular); }
.map-picker__selection { margin-top: 16px; }
.map-picker__fields { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.map-picker__fields label { display: flex; flex-direction: column; gap: 8px; font-size: 14px; min-width: 0; }
.map-picker__actions { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-top: 14px; }
.map-picker__cancel { margin-top: 14px; }
@media(max-width:700px) { .map-picker__workspace { flex-direction: column-reverse; } .map-picker__canvas { flex: auto; height: 280px; } .map-picker__results { width: 100%; max-height: 220px; } .map-picker__fields { grid-template-columns: 1fr; } .map-picker__actions { align-items: flex-start; flex-direction: column; } }
</style>
