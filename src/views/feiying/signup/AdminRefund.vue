<template>
  <el-drawer v-model="visible" title="管理员退款" size="min(560px, 100vw)" :close-on-click-modal="!submitting" :close-on-press-escape="!submitting" :show-close="!submitting" :before-close="closeDrawer">
    <div v-loading="loading" class="refund-panel" aria-live="polite">
      <el-alert v-if="error" :title="error" type="error" :closable="false" show-icon />
      <template v-if="detail">
        <h3>{{ detail.title }}</h3>
        <el-descriptions :column="1" border>
          <el-descriptions-item label="出发时间">{{ timeText(detail.start_at) }}</el-descriptions-item>
          <el-descriptions-item label="报名单号"><span class="order-number">{{ detail.booking_no }}</span></el-descriptions-item>
          <el-descriptions-item label="联系人">{{ detail.contact_name }} · {{ detail.phone }}</el-descriptions-item>
          <el-descriptions-item label="参加人数">{{ detail.people }} 人</el-descriptions-item>
          <el-descriptions-item label="实付金额">¥{{ money(detail.paid_cents) }}</el-descriptions-item>
          <el-descriptions-item label="退款去向">{{ detail.refund_destination }}</el-descriptions-item>
        </el-descriptions>
        <template v-if="detail.refund">
          <el-alert :title="refundTitle" :type="detail.refund.status === 'SUCCESS' ? 'success' : ['PENDING','PROCESSING'].includes(detail.refund.status) ? 'info' : 'warning'" :closable="false" show-icon />
          <p class="refund-amount">退款金额 <strong>¥{{ money(detail.refund.amount_cents) }}</strong></p>
          <p class="refund-note">退款单号：<span class="order-number">{{ detail.refund.refund_no }}</span></p>
          <p v-if="detail.refund.error_message" class="refund-note">{{ detail.refund.error_message }}</p>
          <p class="refund-note">{{ detail.refund.status === 'SUCCESS' ? '系统已核实退款成功，请客户在原付款账户查看退款记录。' : '请刷新查看结果。已有退款记录，请勿重复发起。' }}</p>
        </template>
        <el-alert v-else-if="!detail.can_refund" :title="detail.blocked_reason" type="warning" :closable="false" show-icon />
        <template v-else>
          <p class="refund-amount">本次全额退款 <strong>¥{{ money(detail.refund_cents) }}</strong></p>
          <p class="refund-note">不扣手续费。提交后取消本次报名并释放名额，退款退回原付款账户。此操作不受客户自助退款开关限制。</p>
          <el-form label-position="top" @submit.prevent>
            <el-form-item label="退款原因（必填）">
              <el-input v-model="reason" type="textarea" :rows="3" maxlength="80" show-word-limit :disabled="phase === 'confirm' || submitting" placeholder="例如：客户报错活动，经确认全额退款" aria-label="退款原因" />
            </el-form-item>
          </el-form>
          <el-alert v-if="phase === 'confirm'" :title="`请再次核对：将向这笔订单的原付款账户退回 ¥${money(detail.refund_cents)}。确认提交后不能撤销。`" type="warning" :closable="false" show-icon />
        </template>
      </template>
      <el-empty v-else-if="!loading && !error" description="请选择一笔报名订单" />
    </div>
    <template #footer>
      <div class="refund-footer">
        <template v-if="detail?.can_refund && !detail?.refund">
          <el-button :disabled="loading || submitting" @click="phase === 'confirm' ? phase = 'edit' : visible = false">{{ phase === 'confirm' ? '返回修改' : '取消' }}</el-button>
          <el-button v-if="phase === 'edit'" type="primary" :disabled="loading || reason.trim().length < 2" @click="phase = 'confirm'">核对退款</el-button>
          <el-button v-else type="danger" :loading="submitting" :disabled="loading || submitting" @click="submit">确认退回 ¥{{ money(detail.refund_cents) }}</el-button>
        </template>
        <template v-else>
          <el-button :disabled="submitting" @click="visible = false">关闭</el-button>
          <el-button type="primary" :loading="loading" :disabled="submitting" @click="refresh">{{ detail?.refund ? '刷新退款结果' : '重新核对' }}</el-button>
        </template>
      </div>
    </template>
  </el-drawer>
</template>
<script setup>
import { previewAdminRefund, submitAdminRefund } from '@/api/feiying/signup'
const emit = defineEmits(['updated'])
const visible = ref(false), loading = ref(false), submitting = ref(false), detail = ref(null)
const error = ref(''), reason = ref(''), phase = ref('edit')
let bookingId = 0, request = 0
const money = cents => (Number(cents || 0) / 100).toFixed(2)
const timeText = value => value ? String(value).replace('T', ' ').slice(0, 16) : '—'
const refundTitle = computed(() => ({ SUCCESS: '退款成功', PENDING: '退款已登记，等待渠道处理', PROCESSING: '退款处理中，尚未确认到账', CLOSED: '退款已关闭，请联系财务核对', ABNORMAL: '退款出现异常，请联系财务核对' }[detail.value?.refund?.status] || '请核对退款处理结果'))
async function open(id) {
  if (submitting.value) return
  bookingId = id; detail.value = null; reason.value = ''; phase.value = 'edit'; error.value = ''; visible.value = true
  await refresh()
}
async function refresh() {
  const seq = ++request, id = bookingId
  loading.value = true; error.value = ''; phase.value = 'edit'
  try {
    const result = await previewAdminRefund(id)
    if (seq !== request) return
    detail.value = result.data
    if (detail.value.refund) emit('updated')
  } catch (e) { if (seq === request) { detail.value = null; error.value = e.message || '订单加载失败，请重新核对' } }
  finally { if (seq === request) loading.value = false }
}
async function submit() {
  if (submitting.value || loading.value || phase.value !== 'confirm' || !detail.value?.can_refund || reason.value.trim().length < 2) return
  submitting.value = true; error.value = ''
  try {
    const { data } = await submitAdminRefund(bookingId, { booking_no: detail.value.booking_no, expected_version: detail.value.version, expected_amount_cents: detail.value.refund_cents, reason: reason.value.trim(), confirmed: true })
    detail.value = data; phase.value = 'edit'; emit('updated')
  } catch (e) {
    const message = e.message || '提交结果暂未确认'
    await refresh()
    if (!detail.value?.refund) error.value = `${message}。请重新核对订单后再操作。`
  } finally { submitting.value = false }
}
function closeDrawer(done) { if (!submitting.value) { ++request; loading.value = false; done() } }
onBeforeUnmount(() => { ++request })
defineExpose({ open })
</script>
<style scoped>
.refund-panel { min-height: 220px; }
.refund-panel h3 { margin: 0 0 18px; font-size: 18px; line-height: 1.6; }
.refund-panel :deep(.el-alert) { margin: 18px 0; }
.refund-panel :deep(.el-descriptions__label) { white-space: nowrap; }
.order-number { overflow-wrap: anywhere; }
.refund-amount { display: flex; align-items: baseline; justify-content: space-between; gap: 16px; margin: 24px 0 12px; font-size: 16px; }
.refund-amount strong { font-size: 26px; color: var(--el-color-danger); font-variant-numeric: tabular-nums; }
.refund-note { color: var(--el-text-color-secondary); font-size: 14px; line-height: 1.75; margin: 12px 0 20px; overflow-wrap: anywhere; }
.refund-footer { display: flex; justify-content: flex-end; gap: 12px; }
.refund-footer :deep(.el-button + .el-button) { margin-left: 0; }
@media (max-width: 600px) { .refund-footer > .el-button { flex: 1; } }
</style>
