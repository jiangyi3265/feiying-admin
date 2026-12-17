<template>
  <el-drawer v-model="visible" title="调整报名人数" size="min(560px, 100vw)" append-to-body :close-on-click-modal="!saving" :close-on-press-escape="!saving" :show-close="!saving">
    <div v-loading="loading">
      <el-alert v-if="error" :title="error" type="error" :closable="false" show-icon />
      <template v-if="trip">
        <h3>{{ trip.title }}</h3><p>{{ time(trip.start_at) }} 出发 · {{ trip.status === 'FORMED' ? '已成团' : '招募中' }}</p>
        <p>已付款 {{ trip.paid_people }} 人，待付款占用 {{ Number(trip.reserved_people) - Number(trip.paid_people) }} 人。</p>
        <p>报名截止：{{ time(trip.deadline) }}</p>
        <el-alert v-if="!trip.can_edit" :title="trip.blocked_reason" type="warning" :closable="false" />
        <el-form v-else label-position="top" @submit.prevent="save">
          <el-form-item label="最低自动成团人数（人）"><el-input-number v-model="form.min_people" aria-label="最低自动成团人数" :min="1" :max="10000" :precision="0" :disabled="saving" /></el-form-item>
          <template v-if="trip.quota_mode === 'SPLIT'">
            <el-form-item label="自驾人数上限（人）"><el-input-number v-model="form.drive_capacity" aria-label="自驾人数上限" :min="Number(trip.drive_reserved)" :max="10000" :precision="0" :disabled="saving" /><span class="hint">已占用 {{ trip.drive_reserved }} 人</span></el-form-item>
            <el-form-item label="拼车人数上限（人）"><el-input-number v-model="form.ride_capacity" aria-label="拼车人数上限" :min="Number(trip.ride_reserved)" :max="10000" :precision="0" :disabled="saving" /><span class="hint">已占用 {{ trip.ride_reserved }} 人</span></el-form-item>
            <p>总人数上限：{{ capacity }} 人</p>
          </template>
          <el-form-item v-else label="总人数上限（人）"><el-input-number v-model="form.capacity" aria-label="总人数上限" :min="Math.max(1, Number(trip.reserved_people))" :max="10000" :precision="0" :disabled="saving" /></el-form-item>
          <p class="hint">达到成团人数后仍可报名，达到人数上限或报名截止后才停止报名。例如：20 人成团、30 人上限，成团后可继续报到 30 人。</p>
          <el-alert v-if="trip.status === 'FORMED'" title="本团已成团，调整人数后仍保留已成团状态。" type="info" :closable="false" />
          <el-alert v-else-if="form.min_people <= trip.paid_people" title="已付款人数达到修改后的门槛，保存后将立即自动成团。" type="warning" :closable="false" />
          <el-form-item label="调整原因（必填）"><el-input v-model="form.reason" aria-label="调整原因" type="textarea" :rows="2" maxlength="200" :disabled="saving" placeholder="例如：增加名额，继续接受报名" /></el-form-item>
          <p class="hint">点击“保存并生效”直接更新这一个团期。已有客户的价格、退款规则和合同不变。</p>
        </el-form>
      </template>
    </div>
    <template #footer><el-button :disabled="saving" @click="visible=false">关闭</el-button><el-button v-if="trip?.can_edit" type="primary" :loading="saving" :disabled="loading || !valid" @click="save">保存并生效</el-button><el-button v-else :loading="loading" @click="reload">重新加载</el-button></template>
  </el-drawer>
</template>
<script setup>
import { computed, ref } from 'vue'
import { ElMessage } from 'element-plus'
import request from '@/utils/request'
const emit=defineEmits(['saved'])
const visible=ref(false),loading=ref(false),saving=ref(false),error=ref(''),trip=ref(null),form=ref({})
let id=0,sequence=0
const time=value=>String(value||'').replace('T',' ').slice(0,16)
const capacity=computed(()=>trip.value?.quota_mode==='SPLIT'?Number(form.value.drive_capacity)+Number(form.value.ride_capacity):form.value.capacity)
const valid=computed(()=>Number.isInteger(form.value.min_people)&&form.value.min_people>=1&&Number.isInteger(capacity.value)&&capacity.value>=Math.max(form.value.min_people,Number(trip.value?.reserved_people||0))&&capacity.value<=10000&&form.value.reason?.trim().length>=2)
const endpoint=()=>`/feiying/operations/trips/${id}/enrollment`
async function open(tripId){if(saving.value)return;id=tripId;visible.value=true;trip.value=null;await reload()}
async function reload(){const seq=++sequence;loading.value=true;error.value='';try{const result=await request({url:endpoint()});if(seq!==sequence)return;trip.value=result.data;form.value={min_people:Number(trip.value.min_people),capacity:Number(trip.value.capacity),drive_capacity:Number(trip.value.drive_capacity||0),ride_capacity:Number(trip.value.ride_capacity||0),reason:''}}catch(e){if(seq===sequence){trip.value=null;error.value=e.message||'加载失败，请重试'}}finally{if(seq===sequence)loading.value=false}}
async function save(){if(saving.value||loading.value||!valid.value||!trip.value?.can_edit)return;saving.value=true;error.value='';try{const body={version:trip.value.version,min_people:form.value.min_people,reason:form.value.reason.trim(),...(trip.value.quota_mode==='SPLIT'?{drive_capacity:form.value.drive_capacity,ride_capacity:form.value.ride_capacity}:{capacity:form.value.capacity})};await request({url:endpoint(),method:'post',data:body});visible.value=false;ElMessage.success('报名人数已更新，小程序重新进入该团期即可查看');emit('saved',id)}catch(e){const message=e.message||'保存未确认';await reload();error.value=message+'。请核对最新人数后再操作。'}finally{saving.value=false}}
defineExpose({open})
</script>
<style scoped>
h3{font-size:18px;line-height:1.6;margin-top:0}p{line-height:1.7}.hint{color:var(--el-text-color-secondary);font-size:13px;line-height:1.7;margin-left:0}.el-form{margin-top:20px}.el-alert{margin:16px 0}.el-form-item .hint{margin-left:12px}
</style>
