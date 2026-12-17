<template>
  <section ref="root" class="booking-settings" v-loading="loading">
    <div class="booking-settings__heading">
      <div><h3>自驾 / 拼车报名</h3></div>
      <el-button v-if="canManage && trips.length" :disabled="disabled || dirty || contractUploading" @click="createTrip">新增团期</el-button>
    </div>
    <el-alert v-if="!canManage" title="请有“团期与会员运营”权限的管理员配置自驾和拼车报名。" type="info" :closable="false" />
    <template v-else>
      <el-alert v-if="error && !departureConflict" :title="error" type="error" :closable="false" show-icon />
      <p v-if="seriesNotice" role="status">{{ seriesNotice }}</p>
      <el-alert v-if="departureConflict" :title="conflictText" type="warning" :closable="false" show-icon>
        <el-button v-if="originalTrip && !draft.additional_periods?.length" link type="primary" :disabled="disabled" @click="restoreOriginalDates">恢复本期原时间</el-button>
        <el-button v-else-if="!draft.id && !draft.additional_periods?.length" link type="primary" :disabled="disabled" @click="openExistingDeparture">打开已有团期</el-button>
      </el-alert>
      <el-button v-if="loadFailed" link type="primary" @click="load()">重新加载报名设置</el-button>
      <div v-if="trips.length" class="booking-settings__trip-picker">
        <label for="booking-trip-choice">选择要修改的团期</label>
        <el-select id="booking-trip-choice" ref="tripPicker" v-model="selectedId" filterable fit-input-width
          aria-label="选择要修改的团期" :disabled="disabled || dirty || contractUploading || loading || loadFailed" @change="selectTrip">
          <el-option v-for="trip in orderedTrips" :key="trip.id" :value="trip.id" :label="tripLabel(trip)" />
          <el-option v-if="!draft.id" :value="0" label="新增团期" />
        </el-select>
        <div v-if="dirty" class="booking-settings__pending">
          <span>本期有修改，发布后可切换团期。</span>
          <el-button link :disabled="disabled || contractUploading" @click="discardChanges">放弃团期修改</el-button>
        </div>
      </div>
      <div v-if="!trips.length && !enabled" class="booking-settings__empty">
        <p>尚未配置双方式报名。设置团期后，客户报名时可选择自驾或拼车。</p>
        <el-button type="primary" plain :disabled="disabled || loading || loadFailed" @click="createTrip">设置自驾 / 拼车</el-button>
      </div>
      <el-alert v-if="locked" :title="contractEditable ? '本期价格和订单规则已锁定。集合点仍可修改，改完后点“发布到小程序”。' : '本期已关闭，集合点仅供查看。'" type="info" :closable="false" />
      <el-button v-if="draft.id && ['OPEN','FORMED'].includes(draft.status)" type="primary" plain :disabled="disabled || dirty || loading || contractUploading" @click="enrollmentEditor.open(draft.id)">调整报名人数</el-button>
      <TripReferralRateButton v-if="draft.id" :trip="draft" :disabled="disabled || dirty || loading || contractUploading" @refresh="reloadEnrollment" />
      <TripEnrollmentEditor ref="enrollmentEditor" @saved="reloadEnrollment" />
      <div v-if="enabled && !draft.id && trips.length" class="booking-settings__copy">
        <p>新团期可沿用已有团期的价格、集合点、经纬度、领队、名额、合同和退订规则。</p>
        <div class="booking-settings__selector">
          <span>复制来源</span>
          <el-select v-model="copyFromId" :disabled="formDisabled" aria-label="复制来源团期">
            <el-option v-for="trip in trips" :key="trip.id" :value="trip.id" :label="`#${trip.id} · ${dateText(trip.start_at)} · ${states[trip.status] || trip.status}`" />
          </el-select>
          <el-button :disabled="formDisabled || !copyFromId" @click="copyTripSettings">复制此团期设置</el-button>
        </div>
        <p>复制会替换当前新团期的上述设置，保留已填写的出发、结束、报名截止时间和批量日期；原团期与已有订单不变。</p>
        <p v-if="copyNotice" role="status">{{ copyNotice }}</p>
      </div>
      <!-- Element Plus initializes the numeric input aria-disabled only on mount. -->
      <div v-if="enabled" class="booking-settings__modes">
        <div v-for="mode in modes" :key="mode.key" class="booking-settings__mode">
          <h4>{{ mode.label }}</h4>
          <label :for="`booking-${mode.key}-price`">成人价格（元 / 人）</label>
          <el-input-number :key="String(formDisabled)" :id="`booking-${mode.key}-price`" v-model="draft[mode.price]" :disabled="formDisabled" :min="0" :max="1000000" :precision="2" controls-position="right" />
          <template v-if="draft.quota_mode === 'SPLIT'">
            <label :for="`booking-${mode.key}-capacity`">{{ mode.label }}名额（人）</label>
            <el-input-number :key="String(formDisabled)" :id="`booking-${mode.key}-capacity`" v-model="draft[mode.capacity]" :disabled="formDisabled" :min="0" :max="10000" :precision="0" controls-position="right" />
            <small v-if="draft[mode.capacity] === 0">暂不开放{{ mode.label }}报名</small>
          </template>
        </div>
      </div>
      <template v-if="enabled">
        <div ref="datesEditor" class="booking-settings__dates">
          <label>出发时间<el-date-picker v-model="draft.start_at" :disabled="formDisabled" type="datetime" value-format="YYYY-MM-DD HH:mm:ss" placeholder="请选择出发时间" /></label>
          <label>计划结束时间<el-date-picker v-model="draft.end_at" :disabled="formDisabled" type="datetime" value-format="YYYY-MM-DD HH:mm:ss" placeholder="请选择结束时间" /></label>
          <div v-if="draft.status === 'COMPLETED' && draft.actual_end_at">实际结束时间（领队提交）<div>{{ dateText(draft.actual_end_at) }}</div></div>
          <label>报名截止时间<el-date-picker v-model="draft.deadline" :disabled="formDisabled" type="datetime" value-format="YYYY-MM-DD HH:mm:ss" placeholder="请选择截止时间" /></label>
          <label>负责领队<el-select v-model="draft.leader_id" :disabled="formDisabled" placeholder="选择已认证领队" filterable><el-option v-for="leader in leaders" :key="leader.member_id" :value="leader.member_id" :label="leader.name" /></el-select>
            <span v-if="!leaders.length && !loading" class="booking-settings__muted">暂无已认证领队。请管理员在“团期与会员运营 → 领队认证”核验并通过申请，再刷新领队列表。当前内容可以先保存草稿。</span>
            <span v-if="leaderRefreshError" class="booking-settings__leader-error" role="alert">{{ leaderRefreshError }}</span>
            <el-button link type="primary" :loading="refreshingLeaders" :disabled="disabled || loading || contractUploading" @click="refreshLeaders">刷新领队列表</el-button>
          </label>
        </div>
        <div class="booking-settings__children">
          <p class="booking-settings__child-price">统一儿童价格：{{ childPrice }} 元 / 人（自驾、拼车相同）</p>
          <p>儿童收费：按出发当天年龄，未满 {{ draft.child_age }} 周岁，统一按自驾、拼车中最高成人价的 50% 收费；满 {{ draft.child_age }} 周岁按所选方式成人价。儿童计入报名人数与成团人数。</p>
          <el-button v-if="!standardChildRule" link type="primary" :disabled="formDisabled" @click="applyStandardChildRule">调整为未满 12 周岁半价</el-button>
        </div>
        <div class="booking-settings__quota">
          <h4>报名人数与成团</h4>
          <label>最低自动成团人数（人）<el-input-number :key="String(formDisabled)" id="booking-min-people" v-model="draft.min_people" :disabled="formDisabled" :min="1" :max="10000" :precision="0" controls-position="right" /></label>
          <p>按已付款的实际参加人数自动成团，自驾、拼车和儿童合并计算。</p>
          <span>封顶人数设置</span>
          <el-radio-group v-model="draft.quota_mode" :disabled="formDisabled">
            <el-radio value="SPLIT">自驾、拼车分别限额</el-radio>
            <el-radio value="SHARED">共用总人数上限</el-radio>
          </el-radio-group>
          <label v-if="draft.quota_mode === 'SHARED'">封顶人数（人）<el-input-number :key="String(formDisabled)" id="booking-capacity" v-model="draft.capacity" :disabled="formDisabled" :min="1" :max="10000" :precision="0" controls-position="right" /></label>
          <p v-else>封顶人数：{{ totalCapacity }} 人（自驾与拼车名额之和）。达到上限后停止新增报名。</p>
          <el-checkbox v-model="draft.manual_allowed" :disabled="formDisabled">允许领队手动成团</el-checkbox>
          <p>开启后，已有付款报名时，负责领队可填写原因提前成团；报名仍受封顶人数限制。</p>
        </div>
        <GatherLocationEditor ref="locationEditor" :key="draft.id || 'new'" v-model="draft" v-model:coordinate-paste="coordinatePaste" :disabled="contractTextDisabled || !!(locked && restoredState)" />
        <div v-if="!draft.id" class="booking-settings__series">
          <h4>批量安排后续团期</h4>
          <p>先核对上面的出发、结束时间和报名截止时间，再选择一种方式生成日期。价格等设置共用；发布后自动显示最近可报名的一期。</p>
          <p>生成时沿用首期的出发、结束时刻，以及提前多久截止报名。例如首期提前 2 天截止，后续每期也提前 2 天截止。</p>
          <div class="booking-settings__series-actions">
            <el-input-number v-model="seriesCount" :disabled="formDisabled" :min="2" :max="104" :precision="0" aria-label="每周团期期数" />
            <el-button :disabled="formDisabled" @click="generateWeekly">按周生成（含首期）</el-button>
          </div>
          <el-input v-model="seriesText" :disabled="formDisabled" type="textarea" :rows="3" placeholder="也可粘贴预告日期，每行一期，例如：2026年11月13日–11月15日" />
          <div class="booking-settings__series-actions">
            <el-button :disabled="formDisabled || !scheduleText" @click="seriesText=scheduleText">填入本路线团期预告</el-button>
            <el-button :disabled="formDisabled || !seriesText.trim()" @click="generateFromText">从日期生成团期</el-button>
          </div>
          <p v-if="draft.additional_periods?.length">将发布 {{ draft.additional_periods.length + 1 }} 期。首期日期见上方；以下日期均为北京时间，可逐项调整或移除。</p>
          <div v-for="(period,index) in draft.additional_periods || []" :key="index" class="booking-settings__series-row">
            <span>第 {{ index + 2 }} 期</span>
            <label>出发<el-date-picker v-model="period.start_at" :disabled="formDisabled" type="datetime" value-format="YYYY-MM-DD HH:mm:ss" /></label>
            <label>结束<el-date-picker v-model="period.end_at" :disabled="formDisabled" type="datetime" value-format="YYYY-MM-DD HH:mm:ss" /></label>
            <label>报名截止<el-date-picker v-model="period.deadline" :disabled="formDisabled" type="datetime" value-format="YYYY-MM-DD HH:mm:ss" /></label>
            <el-button link type="danger" :disabled="formDisabled" @click="draft.additional_periods.splice(index,1)">移除</el-button>
          </div>
          <p>生成日期只修改当前草稿。核对后点“发布到小程序”一次发布所有期次；保存草稿不会开放报名。预告文字本身仍只作展示。</p>
        </div>
        <div class="booking-settings__quota">
          <h4>取消报名与退款</h4>
          <label>退款计费方式<el-select v-model="draft.refund_fee_mode" :disabled="formDisabled"><el-option label="按自然日分档（0% / 40% / 60% / 100%）" value="CALENDAR_DAYS_V1"/><el-option label="固定扣费比例" value="FIXED"/></el-select></label>
          <p v-if="draft.refund_fee_mode === 'CALENDAR_DAYS_V1'">{{ calendarRefundPolicy }}</p>
          <el-checkbox v-model="draft.cancel_enabled" :disabled="formDisabled">允许客户单独取消报名</el-checkbox>
          <label v-if="draft.refund_fee_mode !== 'CALENDAR_DAYS_V1'">取消截止（出发前小时）<el-input-number v-model="draft.cancel_before_hours" :disabled="formDisabled" :min="0" :max="8760" :precision="0" /></label>
          <el-checkbox v-model="draft.refund_enabled" :disabled="formDisabled">开放自助退款申请</el-checkbox>
          <label v-if="draft.refund_fee_mode !== 'CALENDAR_DAYS_V1'">退款截止（出发前小时）<el-input-number v-model="draft.refund_before_hours" :disabled="formDisabled" :min="0" :max="8760" :precision="0" /></label>
          <label>退款处理时限（小时）<el-input-number v-model="draft.refund_sla_hours" :disabled="formDisabled" :min="1" :max="8760" :precision="0" /></label>
          <label v-if="draft.refund_fee_mode !== 'CALENDAR_DAYS_V1'">退款手续费（%）<el-input-number v-model="refundFeePercent" :disabled="formDisabled" :min="0" :max="100" :precision="2" /></label>
          <el-input v-if="draft.refund_fee_mode !== 'CALENDAR_DAYS_V1'" v-model="draft.refund_policy" :disabled="formDisabled" type="textarea" maxlength="2000" placeholder="填写正式取消与退款规则，保存后固定到新订单" />
          <p>客户先取消参加，再单独申请退款。自然日分档以成功取消时间确定扣费；固定比例按两个截止时间分别校验。已有报名保留原规则。</p>
        </div>
        <TripContractEditor :key="draft.id || 'new'" v-model="draft" :disabled="formDisabled" :text-disabled="contractTextDisabled" @uploading="setContractUploading" />
        <p class="booking-settings__muted">“保存草稿”可保留未填完的团期设置；“发布到小程序”才会应用这些修改。</p>
      </template>
    </template>
  </section>
</template>

<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { ElMessageBox } from 'element-plus'
import { applyDraftChanges, tripDraftFields } from '@/utils/activityDraft'
import { periodsFromText, weeklyPeriods, validatePeriods } from '@/utils/tripSeries'
import TripContractEditor from './TripContractEditor.vue'
import TripEnrollmentEditor from '../operations/TripEnrollmentEditor.vue'
import GatherLocationEditor from './GatherLocationEditor.vue'
import TripReferralRateButton from '@/components/TripReferralRateButton.vue'
import { mapPoint } from '@/utils/mapLocation'
import request from '@/utils/request'
import { checkPermi } from '@/utils/permission'
import { defaults, states, calendarRefundPolicy } from '../operations/schema'

const props = defineProps({ activityId: Number, gatherPlace: String, scheduleText: String, disabled: Boolean })
const seriesCount = ref(12), seriesText = ref('')
const seriesNotice = ref('')
const enrollmentEditor=ref(null)
function reloadEnrollment(id) { return load(id) }
function applyPeriods(rows) { Object.assign(draft.value, rows[0], { additional_periods: rows.slice(1) }); error.value = '' }
function prepareNewPeriods(rows, fromSchedule = false) {
  error.value = ''
  if (!rows.length) { seriesNotice.value = '所选日期都已排期，无需再次生成。'; return false }
  if (fromSchedule) createTrip()
  applyPeriods(rows)
  seriesNotice.value = `已准备 ${rows.length} 个新团期，已有团期已跳过。`
  return true
}
function generateWeekly() {
  try {
    const starts = new Set(trips.value.map(trip => departureKey(trip.start_at)))
    prepareNewPeriods(weeklyPeriods(draft.value, seriesCount.value).filter(row => !starts.has(departureKey(row.start_at))))
  } catch (e) { error.value=e.message; revealError() }
}
function forecastPeriods(text) {
  const existingDates = new Set(trips.value.map(trip => dateText(trip.start_at).slice(0, 10)))
  return periodsFromText(text, draft.value, Date.now(), existingDates)
}
function generateFromText() { try { prepareNewPeriods(forecastPeriods(seriesText.value)) } catch (e) { error.value=e.message; revealError() } }
const emit = defineEmits(['uploading', 'draft-change'])
const contractUploading = ref(false)
function setContractUploading(value) { contractUploading.value = value; emit('uploading', value) }
const root = ref(null), locationEditor = ref(null), datesEditor = ref(null), tripPicker = ref(null)
const canManage = computed(() => checkPermi(['feiying:operations:manage']))
const trips = ref([]), leaders = ref([]), loading = ref(false), loadFailed = ref(false), error = ref('')
const orderedTrips = computed(() => [...trips.value].sort((a, b) => {
  if (Boolean(a.can_book) !== Boolean(b.can_book)) return a.can_book ? -1 : 1
  const byDeparture = String(a.start_at).localeCompare(String(b.start_at)) || Number(a.id) - Number(b.id)
  return a.can_book ? byDeparture : -byDeparture
}))
const refreshingLeaders = ref(false), leaderRefreshError = ref('')
const enabled = ref(false), selectedId = ref(0), baseline = ref(''), draft = ref(emptyDraft())
const copyFromId = ref(0), copyNotice = ref('')
const draftBaseline = ref('{}')
const coordinatePaste = ref('')
const restoredState = ref(null)
const locked = computed(() => !!draft.value.id && (draft.value.status !== 'OPEN' || Number(draft.value.booking_count) > 0))
const contractEditable = computed(() => !draft.value.id || ['OPEN', 'FORMED'].includes(draft.value.status))
function contractDraft() { return { contractOnly: true, values: { id: draft.value.id, version: draft.value.version, contract_text: draft.value.contract_text || '' } } }
const gatherFields = ['gather_name', 'gather_address', 'gather_lat', 'gather_lng']
const gatherChanged = computed(() => {
  const original = JSON.parse(baseline.value || '{}')
  return gatherFields.some(key => String(original[key] ?? '') !== String(draft.value[key] ?? '')) || !!coordinatePaste.value
})
function lockedDraft() {
  if (!gatherChanged.value) return contractDraft()
  const values = { id: draft.value.id, version: draft.value.version }
  for (const key of gatherFields) values[key] = draft.value[key] ?? null
  if ((draft.value.contract_text || '') !== (JSON.parse(baseline.value || '{}').contract_text || '')) values.contract_text = draft.value.contract_text || ''
  return { gatherOnly: true, values, coordinatePaste: coordinatePaste.value }
}
const localDraft = computed(() => {
  if (restoredState.value && (locked.value || loadFailed.value)) return restoredState.value
  if (!dirty.value || loading.value || loadFailed.value) return null
  if (locked.value) return lockedDraft()
  return { values: JSON.parse(JSON.stringify(draft.value)), coordinatePaste: coordinatePaste.value, copyFromId: copyFromId.value }
})
let requestSequence = 0
const modes = [{ key: 'drive', label: '自驾', price: 'drive_price', capacity: 'drive_capacity' }, { key: 'ride', label: '拼车', price: 'ride_price', capacity: 'ride_capacity' }]
const dirty = computed(() => !!restoredState.value || (enabled.value && (locked.value ? contractEditable.value && (gatherChanged.value || (draft.value.contract_text || '') !== (JSON.parse(baseline.value || '{}').contract_text || '')) : JSON.stringify(draft.value) !== baseline.value || !!coordinatePaste.value)))
watch(localDraft, value => emit('draft-change', value), { deep: true })
const formDisabled = computed(() => props.disabled || contractUploading.value || loading.value || loadFailed.value || !enabled.value || locked.value)
const contractTextDisabled = computed(() => props.disabled || contractUploading.value || loading.value || loadFailed.value || !canManage.value || !enabled.value || !contractEditable.value)
const totalCapacity = computed(() => draft.value.quota_mode === 'SPLIT' ? Number(draft.value.drive_capacity || 0) + Number(draft.value.ride_capacity || 0) : Number(draft.value.capacity || 0))
const refundFeePercent=computed({get:()=>Number(draft.value.refund_fee_bps||0)/100,set:value=>{draft.value.refund_fee_bps=Math.round(Number(value)*100)}})
const standardChildRule = computed(() => draft.value.child_age === 12)
function applyStandardChildRule() { draft.value.child_age = 12; draft.value.child_bps = 5000 }
const childPrice = computed(() => {
  const prices = [draft.value.drive_price, draft.value.ride_price]
  if (prices.some(price => typeof price !== 'number' || !Number.isFinite(price))) return '—'
  return (Math.round(Math.max(...prices.map(price => Math.round(price * 100))) / 2) / 100).toFixed(2)
})
function emptyDraft() { return { ...defaults.trips, drive_price: undefined, ride_price: undefined, quota_mode: 'SPLIT', drive_capacity: undefined, ride_capacity: undefined } }
function dateText(value) { return String(value || '').replace('T', ' ').slice(0, 16) }
function departureKey(value) {
  const text = String(value || '').replace('T', ' ').slice(0, 19)
  return text.length === 16 ? text + ':00' : text
}
const originalTrip = computed(() => trips.value.find(trip => String(trip.id) === String(draft.value.id)))
const departureConflict = computed(() => {
  if (!enabled.value || !dirty.value || locked.value) return null
  const periods = draft.value.additional_periods || []
  const startUnchanged = originalTrip.value && departureKey(originalTrip.value.start_at) === departureKey(draft.value.start_at)
  const starts = new Set((startUnchanged ? periods : [draft.value, ...periods])
    .map(row => departureKey(row.start_at)).filter(Boolean))
  return trips.value.find(trip => trip !== originalTrip.value && starts.has(departureKey(trip.start_at)))
})
const conflictText = computed(() => departureConflict.value
  ? `${dateText(departureConflict.value.start_at)} 已有团期。请换一个出发时间，或保留已有团期。` : '')
function restoreOriginalDates() {
  for (const field of ['start_at', 'end_at', 'deadline']) draft.value[field] = originalTrip.value[field]
  error.value = ''
}
async function openExistingDeparture() {
  const existing = departureConflict.value
  if (!existing) return
  try {
    await ElMessageBox.confirm('将收起这份新增团期设置，打开已有团期。你编辑的路线图文会保留。', '打开已有团期', { confirmButtonText: '打开已有团期', cancelButtonText: '继续编辑' })
  } catch { return }
  selectTrip(existing.id)
}
function tripLabel(trip) {
  const start = dateText(trip.start_at)
  const end = dateText(trip.actual_end_at || trip.end_at)
  const endDay = start.slice(0, 10) === end.slice(0, 10) ? '当天' : end.slice(start.slice(0, 4) === end.slice(0, 4) ? 5 : 0, 10)
  const status = trip.can_book ? '' : ` · ${trip.can_book === false && trip.status === 'OPEN' ? '不可报名' : states[trip.status] || trip.status}`
  return `${start} 出发 · ${endDay}结束 · #${trip.id}${status}`
}
function openTripPicker() {
  root.value?.scrollIntoView({ block: 'start' })
  if (!loading.value && !dirty.value && !props.disabled) tripPicker.value?.focus()
}
function assignDraft(value) { draft.value = value; baseline.value = JSON.stringify(value); draftBaseline.value = baseline.value; coordinatePaste.value = ''; restoredState.value = null }
function editableTrip(trip) {
  const next = { ...defaults.trips, ...trip, refund_fee_mode: trip.refund_fee_mode || 'FIXED', refund_enabled: !!trip.refund_enabled, cancel_enabled: !!trip.cancel_enabled, refund_policy: trip.refund_policy || '', quota_mode: trip.quota_mode || 'SHARED', child_age: trip.child_age ?? 12, child_bps: 5000, drive_price: Number(trip.drive_cents) / 100, ride_price: Number(trip.ride_cents) / 100, manual_allowed: !!trip.manual_allowed }
  try { next.support = JSON.parse(trip.support_json || '[]') } catch { next.support = [] }
  return next
}
function selectTrip(id) {
  const trip = trips.value.find(item => item.id === id)
  if (!trip) return
  seriesNotice.value = ''
  selectedId.value = trip.id
  assignDraft(editableTrip(trip)); copyFromId.value = trip.id; copyNotice.value = ''; enabled.value = true; error.value = ''
}
function copiedSettings(source) {
  return Object.fromEntries([...new Set([...Object.keys(defaults.trips), ...tripDraftFields])]
    .filter(key => source[key] !== undefined && !['id','version','status','activity_id'].includes(key))
    .map(key => [key, JSON.parse(JSON.stringify(source[key]))]))
}
function createTrip() {
  seriesNotice.value = ''
  const source = draft.value.id ? draft.value : null
  const copied = source ? copiedSettings(source) : {}
  copyFromId.value = source?.id || trips.value[0]?.id || 0
  copyNotice.value = source ? '已沿用价格和报名设置，请填写新团期时间。' : ''
  selectedId.value = 0; restoredState.value = null
  draft.value = { ...emptyDraft(), gather_name: props.gatherPlace || '', ...copied, start_at: null, end_at: null, deadline: null, additional_periods: [] }
  baseline.value = ''; draftBaseline.value = JSON.stringify(draft.value); coordinatePaste.value = ''; enabled.value = true; error.value = ''
  seriesText.value = props.scheduleText || ''
}
function copyTripSettings() {
  if (formDisabled.value || draft.value.id) return
  const source = trips.value.find(item => item.id === copyFromId.value)
  if (!source) return
  const dates = Object.fromEntries(['start_at','end_at','deadline','additional_periods'].map(key => [key, draft.value[key]]))
  draft.value = { ...emptyDraft(), ...copiedSettings(editableTrip(source)), ...dates }
  restoredState.value = null; coordinatePaste.value = ''; error.value = ''
  copyNotice.value = '已复制团期设置，当前日期保持不变。请核对后保存。'
}
async function generateFromSchedule() {
  await ready
  if (props.disabled || contractUploading.value || loading.value) return
  if (!canManage.value || loadFailed.value) { revealError(); return }
  if (dirty.value) {
    error.value = '当前已有未发布的团期修改，已为你保留。请在下方新团期的“批量安排后续团期”中填入预告并生成；不要重复新增。'
    revealError(); return
  }
  if (!draft.value.id) {
    error.value = '请先配置一期完整的价格、名额、集合点和出发、结束、报名截止时间，再在“批量安排后续团期”中生成后续日期。'
    revealError(); return
  }
  try {
    // Parse before replacing the form so an invalid preview cannot discard settings.
    if (!prepareNewPeriods(forecastPeriods(props.scheduleText), true)) { revealError(); return }
    await nextTick()
    datesEditor.value?.scrollIntoView({ block: 'center', behavior: 'auto' })
  } catch (e) { error.value = e.message; revealError() }
}
async function openLocation() {
  if (!canManage.value || loading.value || loadFailed.value) { root.value?.scrollIntoView({ block: 'center' }); return }
  if (!enabled.value) createTrip()
  if (!formDisabled.value && !draft.value.gather_name) draft.value.gather_name = props.gatherPlace || ''
  await nextTick(); locationEditor.value?.reveal()
}
async function load(preferredId = selectedId.value) {
  const sequence = ++requestSequence
  if (!canManage.value) return
  const pending = localDraft.value || restoredState.value
  loading.value = true; error.value = ''; loadFailed.value = false
  try {
    const [catalog, response] = await Promise.all([
      request({ url: '/feiying/operations/catalog' }),
      props.activityId ? request({ url: `/feiying/operations/trips/by-activity/${props.activityId}` }) : Promise.resolve({ data: [] }),
    ])
    if (sequence !== requestSequence) return
    leaders.value = catalog.data.leaders || []; trips.value = response.data || []
    if (pending) await restoreDraft(pending)
    else if (trips.value.length) {
      const preferred = trips.value.find(trip => trip.id === preferredId)
      selectTrip(preferred?.id || orderedTrips.value[0].id)
    } else { selectedId.value = 0; enabled.value = false; assignDraft(emptyDraft()) }
  } catch (e) { if (sequence === requestSequence) { error.value = '报名设置加载失败，请重试后再保存。'; loadFailed.value = true } }
  finally { if (sequence === requestSequence) loading.value = false }
}
async function refreshLeaders() {
  if (refreshingLeaders.value || loading.value || !canManage.value) return
  refreshingLeaders.value = true; leaderRefreshError.value = ''
  try {
    const catalog = await request({ url: '/feiying/operations/catalog' })
    // Refresh choices only: keep the current trip, dates, prices and unsaved draft intact.
    leaders.value = catalog.data.leaders || []
  } catch (e) { leaderRefreshError.value = '领队列表刷新失败，请重试；已填写的团期内容仍保留。' }
  finally { refreshingLeaders.value = false }
}
function validate() {
  if (!canManage.value) return true
  if (contractUploading.value) { error.value = '请等待合同上传完成后保存。'; return false }
  if (loading.value || loadFailed.value) { error.value = '请先完成报名设置加载。'; return false }
  if (departureConflict.value) { error.value = conflictText.value; return false }
  if (restoredState.value && locked.value) { error.value = '这份旧草稿含有已锁定的报名设置。请先核对草稿，点“放弃团期修改”后可单独修改集合点。'; return false }
  if (locationEditor.value && !locationEditor.value.validate()) { error.value = locationEditor.value.error || '请检查集合点定位。'; return false }
  if (locked.value) {
    if (dirty.value && !contractEditable.value) { error.value = '该团期已结束或关闭，不能修改协议补充说明。'; return false }
    error.value = ''; return true
  }
  if (!enabled.value || locked.value || !dirty.value) return true
  const d = draft.value
  const timestamp = value => new Date(String(value || '').replace(' ', 'T').slice(0,19)+'+08:00').getTime()
  const start = timestamp(d.start_at), end = timestamp(d.end_at), deadline = timestamp(d.deadline)
  const validInteger = value => Number.isInteger(value) && value >= 0 && value <= 10000
  const hasCoordinates = [d.gather_lat, d.gather_lng].some(value => value != null && String(value).trim() !== '')
  if (hasCoordinates && (!mapPoint(d.gather_lat, d.gather_lng) || !d.gather_name?.trim())) error.value = '集合点定位需要名称和一对有效经纬度，请检查定位设置。'
  else if (!d.leader_id) error.value = leaders.value.length ? '请选择负责领队。' : '暂无已认证领队。请管理员完成领队认证审核后刷新列表；当前内容可先保存草稿。'
  else if (modes.some(mode => typeof d[mode.price] !== 'number' || !Number.isFinite(d[mode.price]) || d[mode.price] < 0)) error.value = '请分别填写自驾和拼车的单人价格。'
  else if (d.quota_mode === 'SPLIT' && modes.some(mode => !validInteger(d[mode.capacity]))) error.value = '请分别填写自驾和拼车的人数名额，0 表示不开放该方式。'
  else if (!validInteger(totalCapacity.value) || totalCapacity.value < 1 || !validInteger(d.min_people) || d.min_people < 1 || d.min_people > totalCapacity.value) error.value = '总人数上限须为 1–10000 人，且不少于最低成团人数。'
  else if ([start, end, deadline].some(value => !Number.isFinite(value)) || end <= start || deadline > start) error.value = '请填写完整时间，结束时间须晚于出发，报名截止不得晚于出发。'
  else if (!d.id && deadline <= Date.now()) error.value = '新团期报名截止时间须晚于当前时间。'
  else {
    if (d.additional_periods?.length) {
      try { validatePeriods([d, ...d.additional_periods]) } catch(e) { error.value=e.message; return false }
    }
    error.value = ''; return true
  }
  return false
}
async function validateForPublish() {
  await ready
  if (props.activityId && canManage.value && dirty.value && !loadFailed.value) {
    // A colleague or the forecast job may have created a departure since this page opened.
    // Refresh only the choices; retain all unsaved inputs in the current form.
    try {
      const { data } = await request({ url: `/feiying/operations/trips/by-activity/${props.activityId}` })
      if (!Array.isArray(data)) throw new Error()
      trips.value = data
    } catch {
      error.value = '暂时无法核对已有团期，请稍后再发布。'
      return false
    }
  }
  return validate()
}
function getPayload() {
  if (!dirty.value || !canManage.value) return null
  if (!validate()) throw new Error(error.value)
  if (locked.value) {
    const data = lockedDraft()
    return { ...data.values, update_scope: data.gatherOnly ? 'GATHER_LOCATION' : 'CONTRACT_TEXT' }
  }
  const payload = { ...draft.value, capacity: totalCapacity.value, drive_cents: Math.round(draft.value.drive_price * 100), ride_cents: Math.round(draft.value.ride_price * 100) }
  delete payload.drive_price; delete payload.ride_price
  return payload
}
function revealError() { root.value?.scrollIntoView({ block: 'start', behavior: 'auto' }) }
const ready = load()
async function restoreDraft(value) {
  await ready
  if (!value) return
  if (value.contractOnly || value.gatherOnly) {
    if (!canManage.value || loadFailed.value) throw new Error('暂时无法恢复协议补充说明，草稿仍保留，请重新加载。')
    const current = trips.value.find(item => item.id === value.values?.id)
    if (!current || !['OPEN', 'FORMED'].includes(current.status)) throw new Error('草稿对应的团期已结束或不存在，草稿仍保留。')
    selectedId.value = current.id; selectTrip(current.id)
    draft.value.version = value.values.version
    if (value.contractOnly || Object.hasOwn(value.values, 'contract_text')) draft.value.contract_text = value.values.contract_text || ''
    if (value.gatherOnly) {
      for (const key of gatherFields) draft.value[key] = value.values[key]
      coordinatePaste.value = value.coordinatePaste || ''
    }
    return
  }
  if (value.values) {
    restoredState.value = JSON.parse(JSON.stringify(value))
    draft.value = JSON.parse(JSON.stringify(value.values))
    coordinatePaste.value = value.coordinatePaste || ''
    selectedId.value = draft.value.id || 0
    copyFromId.value = trips.value.some(item => item.id === value.copyFromId) ? value.copyFromId : trips.value.find(item => item.id === draft.value.id)?.id || trips.value[0]?.id || 0
    copyNotice.value = ''
    enabled.value = true
    // Keep the saved version so publication cannot overwrite a concurrent trip edit.
    const current = trips.value.find(item => item.id === draft.value.id)
    if (draft.value.id && (!current || current.status !== 'OPEN' || Number(current.booking_count) > 0)) {
      draft.value.status = current?.status || 'MISSING'
      draft.value.booking_count = current?.booking_count || 0
    }
    return
  }
  if (!canManage.value || loadFailed.value || loading.value) throw new Error('暂时无法恢复团期设置，请确认权限并重新加载。草稿仍保留。')
  if (value.tripId) {
    const trip = trips.value.find(item => item.id === value.tripId)
    if (!trip || trip.status !== 'OPEN' || Number(trip.booking_count) > 0) {
      throw new Error('草稿对应的团期已锁定或不存在，无法恢复团期修改。草稿仍保留，请核对团期。')
    }
    selectedId.value = trip.id; selectTrip(trip.id)
  } else createTrip()
  draft.value = applyDraftChanges(draft.value, value.changes, tripDraftFields)
  coordinatePaste.value = typeof value.coordinatePaste === 'string' ? value.coordinatePaste : ''
}
async function discardChanges() { restoredState.value = null; enabled.value = false; coordinatePaste.value = ''; await load() }

defineExpose({ validate, validateForPublish, getPayload, dirty, localDraft, openLocation, openTripPicker, generateFromSchedule, error, revealError, restoreDraft, ready })
</script>

<style scoped>
.booking-settings { width: 100%; margin-bottom: 20px; color: #303133; }
.booking-settings__heading { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: 16px; }
h3, h4, p { margin: 0; }
h3 { font-size: 17px; } h4 { margin-bottom: 14px; font-size: 16px; }
.booking-settings__heading p, .booking-settings__muted, .booking-settings__empty p { margin-top: 6px; color: #606266; font-size: 13px; line-height: 1.6; }
.booking-settings__empty { margin: 14px 0; } .booking-settings__empty .el-button { margin-top: 12px; }
.booking-settings__selector { display: flex; align-items: center; gap: 12px; margin-bottom: 18px; flex-wrap: wrap; }
.booking-settings__selector .el-select { width: 280px; }
.booking-settings__trip-picker { position: sticky; top: 0; z-index: 4; display: flex; align-items: center; flex-wrap: wrap; gap: 8px 12px; padding: 10px 12px; margin-bottom: 14px; background: var(--el-bg-color); border: 1px solid var(--el-border-color); border-left: 3px solid var(--el-color-primary); border-radius: 4px; }
.booking-settings__trip-picker > label { font-size: 14px; font-weight: 600; }
.booking-settings__trip-picker .el-select { flex: 1 1 260px; min-width: 0; }
.booking-settings__pending { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 8px; width: 100%; color: var(--el-text-color-secondary); font-size: 13px; }
.booking-settings__dates { margin-bottom: 18px; }
.booking-settings__copy { padding: 14px 16px; margin-bottom: 18px; background: #f5f7fa; border: 1px solid #dcdfe6; border-radius: 6px; }
.booking-settings__copy p { color: #606266; font-size: 13px; line-height: 1.7; }
.booking-settings__copy .booking-settings__selector { margin: 12px 0; }
.booking-settings__copy [role="status"] { margin-top: 8px; color: #32764b; }
.booking-settings__modes { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin: 18px 0; padding: 20px; background: #f5f7fa; border: 1px solid #dcdfe6; border-radius: 6px; }
.booking-settings__mode { min-width: 0; } .booking-settings__mode label { display: block; margin: 14px 0 8px; font-size: 14px; }
.booking-settings__mode small { display: block; margin-top: 8px; color: #606266; }
.booking-settings__child-price { margin-top: 10px; font-size: 13px; color: #606266; }
.booking-settings__children { margin-bottom: 22px; font-size: 13px; line-height: 1.6; color: #606266; }
.booking-settings__quota { display: flex; flex-direction: column; gap: 10px; margin-bottom: 20px; font-size: 14px; }
.booking-settings__quota p { color: #606266; line-height: 1.6; } .booking-settings__quota label { display: flex; align-items: center; gap: 16px; }
.booking-settings__dates { display: grid; grid-template-columns: 1fr 1fr; gap: 18px 24px; }
.booking-settings__dates > label { display: flex; flex-direction: column; gap: 8px; font-size: 14px; min-width: 0; }
.booking-settings__dates > label > .el-button { align-self: flex-start; }
.booking-settings__leader-error { color: var(--el-color-danger); font-size: 13px; line-height: 1.6; }
.booking-settings :deep(.el-input-number), .booking-settings__dates :deep(.el-select), .booking-settings__dates :deep(.el-date-editor) { width: 100%; min-width: 0; }
.booking-settings__quota .el-input-number { max-width: 180px; }
.booking-settings__manual { justify-content: center; }
.booking-settings__series { margin: 24px 0; padding: 18px; border: 1px solid #dcdfe6; border-radius: 6px; }
.booking-settings__series p { font-size: 13px; line-height: 1.7; color: #606266; margin: 10px 0; }
.booking-settings__series-actions { display: flex; gap: 12px; flex-wrap: wrap; margin: 12px 0; }
.booking-settings__series-actions :deep(.el-input-number) { width: 140px; }
.booking-settings__series-row { display: grid; grid-template-columns: 64px repeat(3,minmax(0,1fr)) 48px; gap: 12px; align-items: center; padding: 12px 0; border-bottom: 1px solid #ebeef5; }
.booking-settings__series-row label { min-width: 0; font-size: 13px; }
.booking-settings__series-row :deep(.el-date-editor) { width: 100%; }
@media(max-width: 900px) { .booking-settings__series-row { grid-template-columns: 1fr; } }
@media(max-width: 600px) { .booking-settings__modes { padding: 14px; gap: 14px; } .booking-settings__dates { grid-template-columns: 1fr; } .booking-settings__heading { align-items: flex-start; } }
</style>
