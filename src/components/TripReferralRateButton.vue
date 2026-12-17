<template>
  <el-button v-if="trip.can_adjust_referral" link type="primary" :disabled="disabled || busy" @click.stop="edit">
    调整邀请佣金
  </el-button>
</template>

<script setup>
import { ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import request from '@/utils/request'

const props = defineProps({ trip: { type: Object, required: true }, disabled: Boolean })
const emit = defineEmits(['refresh'])
const busy = ref(false)

async function edit() {
  if (busy.value || props.disabled) return
  busy.value = true
  const trip = props.trip
  try {
    const { value } = await ElMessageBox.prompt(
      '按所分享活动的实付报名费计算。新比例从下一笔报名起生效，填 0 可关闭新报名的邀请佣金。',
      `团期 #${trip.id} · 邀请佣金比例（%）`,
      {
        inputValue: String(Number(trip.referral_bps ?? 0) / 100),
        inputValidator: value => (/^\d{1,3}(\.\d{1,2})?$/.test(String(value).trim()) && Number(value) <= 100)
          || '请输入 0 至 100 之间的百分比，最多两位小数',
        confirmButtonText: '保存比例',
        cancelButtonText: '取消',
      },
    )
    await request({
      url: `/feiying/operations/trips/${trip.id}/referral-rate`,
      method: 'post',
      data: { version: trip.version, referral_bps: Math.round(Number(value) * 100) },
    })
    ElMessage.success('邀请佣金比例已保存')
    emit('refresh', trip.id)
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') emit('refresh', trip.id)
  } finally {
    busy.value = false
  }
}
</script>
