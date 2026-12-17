<template>
  <div class="app-container signup-overview">
    <template v-if="!selected">
      <el-form :inline="true" @submit.prevent="searchActivities">
        <el-form-item label="活动名称">
          <el-input v-model="query.activityName" placeholder="输入关键词，如：三江源" maxlength="200" clearable @keyup.enter="searchActivities" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" icon="Search" @click="searchActivities">搜索</el-button>
          <el-button icon="Refresh" @click="resetActivities">重置</el-button>
        </el-form-item>
      </el-form>
      <p class="signup-hint">只显示有报名记录的活动，同一活动的不同出发团期分开显示。待付款、取消和退款记录也保留，方便核对。</p>
      <el-alert v-if="error" :title="error" type="error" :closable="false" show-icon />
      <el-table v-mobile-cards v-loading="loading" :data="activities" :empty-text="error ? '加载失败，请点击重试' : query.activityName.trim() ? '没有找到符合关键词的已报名活动' : '暂无有报名记录的活动'">
        <el-table-column type="index" label="序号" width="70" :index="i => (query.pageNum - 1) * query.pageSize + i + 1" />
        <el-table-column prop="title" label="活动名称" min-width="260" class-name="m-title" show-overflow-tooltip />
        <el-table-column label="出发团期" min-width="200"><template #default="{ row }">{{ period(row) }}</template></el-table-column>
        <el-table-column prop="booking_count" label="报名记录（笔）" min-width="130" align="center" />
        <el-table-column prop="paid_people" label="已付款人数" min-width="120" align="center" />
        <el-table-column label="最近报名时间" min-width="180"><template #default="{ row }">{{ timeText(row.last_signup_at) }}</template></el-table-column>
        <el-table-column label="操作" width="125" fixed="right"><template #default="{ row }"><el-button link type="primary" @click="openActivity(row)">查看报名</el-button></template></el-table-column>
      </el-table>
      <el-button v-if="error" class="retry" @click="loadActivities">重试</el-button>
      <pagination v-show="total > 0" :total="total" v-model:page="query.pageNum" v-model:limit="query.pageSize" @pagination="loadActivities" />
    </template>
    <template v-else>
      <div class="signup-heading">
        <el-button icon="ArrowLeft" @click="backToActivities">返回活动列表</el-button>
        <div><h3>{{ selected.title }}</h3><p>{{ period(selected) }}</p></div>
      </div>
      <LegacySignups v-if="selected.source === 'LEGACY'" :key="selected.group_id" :activity-id="Number(selected.activity_id)" />
      <template v-else>
        <el-form :inline="true" @submit.prevent="searchBookings">
          <el-form-item label="查找报名"><el-input v-model="bookingQuery.search" placeholder="联系人、手机号或报名单号" maxlength="200" clearable @keyup.enter="searchBookings" /></el-form-item>
          <el-form-item><el-button type="primary" icon="Search" @click="searchBookings">搜索</el-button><el-button icon="Refresh" @click="resetBookings">重置</el-button></el-form-item>
        </el-form>
        <el-alert v-if="error" :title="error" type="error" :closable="false" show-icon />
        <el-table v-mobile-cards v-loading="loading" :data="bookings" :empty-text="error ? '加载失败，请点击重试' : '没有找到符合条件的报名记录'">
          <el-table-column type="index" label="序号" width="70" :index="i => (bookingQuery.pageNum - 1) * bookingQuery.pageSize + i + 1" />
          <el-table-column prop="booking_no" label="报名单号" min-width="210" show-overflow-tooltip />
          <el-table-column prop="contact_name" label="联系人" min-width="110" class-name="m-title" />
          <el-table-column prop="phone" label="联系电话" min-width="140"><template #default="{ row }"><a class="fy-tel" :href="'tel:' + row.phone">{{ row.phone }}</a></template></el-table-column>
          <el-table-column prop="people" label="参加人数" width="100" align="center" />
          <el-table-column label="出行方式" width="100"><template #default="{ row }">{{ row.mode === 'DRIVE' ? '自驾' : row.mode === 'RIDE' ? '拼车' : row.mode }}</template></el-table-column>
          <el-table-column label="报名金额（元）" min-width="140" align="right"><template #default="{ row }">{{ (Number(row.total_cents) / 100).toFixed(2) }}</template></el-table-column>
          <el-table-column label="报名状态" width="115" class-name="m-status"><template #default="{ row }"><el-tag :type="statusType(row.status)">{{ statuses[row.status] || row.status }}</el-tag></template></el-table-column>
          <el-table-column label="报名时间" min-width="180"><template #default="{ row }">{{ timeText(row.create_time) }}</template></el-table-column>
          <el-table-column label="退款操作" width="140" fixed="right"><template #default="{ row }">
            <el-button v-if="row.status !== 'UNPAID'" v-hasPermi="['feiying:operations:manage']" link type="primary" @click="refundPanel.open(row.id)">{{ ['PAID','CANCELLED'].includes(row.status) ? '管理员退款' : '退款详情' }}</el-button>
            <span v-else class="signup-hint">未付款，无需退款</span>
          </template></el-table-column>
        </el-table>
        <el-button v-if="error" class="retry" @click="loadBookings">重试</el-button>
        <pagination v-show="bookingTotal > 0" :total="bookingTotal" v-model:page="bookingQuery.pageNum" v-model:limit="bookingQuery.pageSize" @pagination="loadBookings" />
      </template>
    </template>
    <AdminRefund ref="refundPanel" @updated="refreshCurrentBookings" />
  </div>
</template>
<script setup name="Signup">
import { listSignupActivities, listTripSignups } from '@/api/feiying/signup'
import LegacySignups from './LegacySignups.vue'
import AdminRefund from './AdminRefund.vue'
const refundPanel = ref(null)
const activities = ref([]), bookings = ref([]), selected = ref(null)
const loading = ref(false), error = ref(''), total = ref(0), bookingTotal = ref(0)
const query = reactive({ activityName: '', pageNum: 1, pageSize: 10 })
const bookingQuery = reactive({ search: '', pageNum: 1, pageSize: 10 })
const statuses = { UNPAID: '待付款', PAID: '已付款', COMPLETED: '已完成', CANCELLED: '已取消', REFUNDING: '退款中', REFUNDED: '已退款' }
let requestId = 0
const timeText = value => value ? String(value).replace('T', ' ').slice(0, 19) : '—'
const period = row => row.source === 'LEGACY' ? '历史报名（未分团期）' : `${timeText(row.start_at).slice(0, 10)} 至 ${timeText(row.end_at).slice(0, 10)}`
const statusType = status => ['PAID', 'COMPLETED'].includes(status) ? 'success' : ['UNPAID', 'REFUNDING'].includes(status) ? 'warning' : 'info'
async function loadActivities() {
  const id = ++requestId
  loading.value = true; error.value = ''
  try {
    const { data } = await listSignupActivities({ ...query, activityName: query.activityName.trim() })
    if (id !== requestId) return
    activities.value = data.rows; total.value = data.total
  } catch (e) {
    if (id !== requestId) return
    activities.value = []; total.value = 0; error.value = e.message || '活动列表加载失败，请重试'
  } finally { if (id === requestId) loading.value = false }
}
function searchActivities() { query.pageNum = 1; loadActivities() }
function resetActivities() { query.activityName = ''; searchActivities() }
function openActivity(row) {
  ++requestId; loading.value = false; error.value = ''; selected.value = row
  bookingQuery.search = ''; bookingQuery.pageNum = 1; bookings.value = []; bookingTotal.value = 0
  if (row.source === 'TRIP') loadBookings()
}
function backToActivities() { selected.value = null; loadActivities() }
async function loadBookings() {
  const id = ++requestId
  loading.value = true; error.value = ''
  try {
    const { data } = await listTripSignups(selected.value.group_id, { ...bookingQuery, search: bookingQuery.search.trim() })
    if (id !== requestId) return
    bookings.value = data.rows; bookingTotal.value = data.total
  } catch (e) {
    if (id !== requestId) return
    bookings.value = []; bookingTotal.value = 0; error.value = e.message || '报名记录加载失败，请重试'
  } finally { if (id === requestId) loading.value = false }
}
function searchBookings() { bookingQuery.pageNum = 1; loadBookings() }
function resetBookings() { bookingQuery.search = ''; searchBookings() }
function refreshCurrentBookings() { if (selected.value?.source === 'TRIP') loadBookings() }
onBeforeUnmount(() => { ++requestId })
loadActivities()
</script>
<style scoped>
.signup-hint { margin: 0 0 16px; color: var(--el-text-color-secondary); font-size: 13px; line-height: 1.7; }
.signup-heading { display: flex; align-items: flex-start; gap: 20px; margin-bottom: 20px; }
.signup-heading h3 { margin: 0; font-size: 18px; line-height: 1.5; }
.signup-heading p { margin: 6px 0 0; color: var(--el-text-color-secondary); }
.signup-overview :deep(.signup-heading + .app-container) { padding: 0; }
.retry { margin-top: 16px; }
@media (max-width: 767px) { .signup-heading { flex-direction: column; gap: 12px; } }
</style>
