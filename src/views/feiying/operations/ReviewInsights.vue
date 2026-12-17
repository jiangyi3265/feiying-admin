<template>
  <section class="review-insights" aria-label="行程服务反馈汇总">
    <div class="insights-heading"><div><h3>行程服务反馈</h3><p>按路线和领队查看已完成行程的真实评分，结合客户原文复盘。</p></div><el-button :loading="loading" @click="load">刷新评分</el-button></div>
    <div class="insights-filters"><el-select v-model="activityId" filterable aria-label="反馈路线" @change="load"><el-option :value="0" label="全部路线"/><el-option v-for="a in activities" :key="a.activity_id" :value="a.activity_id" :label="a.title"/></el-select><el-select v-model="leaderId" filterable aria-label="反馈领队" @change="load"><el-option :value="0" label="全部领队"/><el-option v-for="l in leaders" :key="l.leader_id" :value="l.leader_id" :label="l.name||'未登记姓名的领队'"/></el-select></div>
    <el-alert v-if="error" :title="error" type="error" :closable="false" show-icon/>
    <div v-if="data" v-loading="loading">
      <div class="insights-scores"><div><span>真实评分条数</span><strong>{{data.summary.review_count}}</strong></div><div v-for="f in fields" :key="f.key"><span>{{f.label}}</span><strong>{{score(data.summary[f.key])}}</strong></div></div>
      <p class="insights-note">统计全部符合条件的真实评分。隐藏文字不改变评分；历史导入评价不参与统计。</p>
      <h4>团期与领队复盘</h4>
      <el-table :data="data.trips" empty-text="暂无已完成行程的真实评价" class="insights-table">
        <el-table-column label="路线 / 出行日期" min-width="240"><template #default="{row}"><span>{{row.title}}</span><small>{{date(row.start_at)}} · 团期 #{{row.trip_id}}</small></template></el-table-column>
        <el-table-column label="领队" min-width="100"><template #default="{row}">{{row.leader_name||'未登记'}}</template></el-table-column>
        <el-table-column prop="review_count" label="评分条数" width="90"/>
        <el-table-column v-for="f in fields" :key="f.key" :label="f.label" width="115"><template #default="{row}">{{score(row[f.key])}}</template></el-table-column>
      </el-table>
      <p class="insights-note">按出行时间展示最近 100 个有评价的团期。</p>
      <h4>建议优先回访</h4><p class="insights-note">以下反馈至少一项不超过 3 分，可结合原文与领队复盘，展示最近 100 条。</p>
      <el-table :data="data.follow_up" empty-text="当前筛选下暂无需优先回访的低分反馈" class="insights-table">
        <el-table-column label="路线与领队" min-width="220"><template #default="{row}">{{row.title}}<small>{{date(row.start_at)}} · {{row.leader_name||'未登记领队'}} · 团期 #{{row.trip_id}}</small></template></el-table-column>
        <el-table-column label="客户原文" min-width="280"><template #default="{row}"><p class="insights-content">{{row.content||'未填写文字，请结合评分复盘'}}</p><small>{{row.deleted?'文字已删除展示':row.visible?'文字公开展示中':'文字已隐藏'}}</small></template></el-table-column>
        <el-table-column label="体验 / 服务 / 专业" width="150"><template #default="{row}">{{row.experience_score}} / {{row.service_score}} / {{row.skill_score}}</template></el-table-column>
      </el-table>
    </div>
  </section>
</template>
<script setup>
import {ref,onMounted,onBeforeUnmount} from 'vue'
import request from '@/utils/request'
const data=ref(null),activityId=ref(0),leaderId=ref(0),loading=ref(false),error=ref(''),activities=ref([]),leaders=ref([])
const fields=[{key:'rating',label:'综合评分'},{key:'experience_score',label:'行程体验'},{key:'service_score',label:'领队服务'},{key:'skill_score',label:'领队专业度'}]
const score=n=>n==null?'暂无评分':Number(n).toFixed(2),date=v=>String(v||'').slice(0,10)
let sequence=0
async function load(){const seq=++sequence;loading.value=true;error.value='';data.value=null;try{const r=await request({url:'/feiying/operations/review-insights',params:{activityId:activityId.value,leaderId:leaderId.value}});if(seq!==sequence)return;data.value=r.data;activities.value=r.data.activities;leaders.value=r.data.leaders}catch(e){if(seq===sequence)error.value=e.message||'评分汇总加载失败，请重试'}finally{if(seq===sequence)loading.value=false}}
onMounted(load);onBeforeUnmount(()=>{sequence++})
</script>
<style scoped>
.review-insights{margin-bottom:32px;padding-bottom:28px;border-bottom:1px solid #e6e0d7;color:#1b2733}.insights-heading{display:flex;align-items:center;justify-content:space-between;gap:16px}.insights-heading h3{font-size:19px;margin:0}.review-insights p{font-size:14px;line-height:1.7;color:#606b75}.insights-filters{display:flex;gap:12px;margin:16px 0}.insights-filters .el-select{width:280px;max-width:100%}.insights-scores{display:flex;flex-wrap:wrap;gap:24px;padding:20px 0;border-bottom:1px solid #e6e0d7}.insights-scores>div{min-width:100px;display:flex;flex-direction:column;gap:8px}.insights-scores span{font-size:13px;color:#606b75}.insights-scores strong{font-size:22px;font-weight:650}.review-insights h4{font-size:16px;margin:24px 0 12px}.review-insights .insights-note{font-size:12px;color:#69766f}.insights-table small{display:block;margin-top:5px;color:#69766f;line-height:1.65}.review-insights .insights-content{white-space:pre-wrap;margin:0;color:#1b2733;overflow-wrap:anywhere}@media(max-width:600px){.insights-filters{flex-direction:column}.insights-filters .el-select{width:100%}.insights-heading{align-items:flex-start}.insights-scores{gap:20px}}
</style>
