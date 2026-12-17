<template>
  <el-dialog v-model="visible" title="核对最新活动" width="min(980px, 96vw)" append-to-body :close-on-click-modal="false">
    <el-alert title="先核对，再发布" type="info" :closable="false" show-icon>
      当前草稿会保留。不冲突的修改自动合并；标有“需选择”的内容，请对照后选择。确认只更新服务器草稿，不会立即发布到小程序。
    </el-alert>
    <p v-if="!comparison?.changes?.length">内容与线上一致，可以更新草稿版本后继续发布。</p>
    <section v-for="change in comparison?.changes || []" :key="change.field" class="compare-field" :data-field="change.field">
      <h3>{{ names[change.field] || change.field }} <el-tag :type="change.mode === 'conflict' ? 'warning' : 'info'">{{ change.mode === 'conflict' ? '需选择' : change.mode === 'live' ? '保留线上更新' : '保留草稿修改' }}</el-tag></h3>
      <p v-if="change.field === 'status'" class="status-warning">线上上架状态已改变。选择草稿后，再次发布会将活动上架；若应保持下架，请关闭核对窗口。</p>
      <div class="compare-columns">
        <div v-for="side in ['draft', 'live']" :key="side">
          <strong>{{ side === 'draft' ? '当前草稿' : '线上最新内容' }}</strong>
          <div class="compare-images" v-if="images(change.field, change[side]).length">
            <el-image v-for="src in images(change.field, change[side])" :key="src" :src="src" :preview-src-list="images(change.field, change[side])" preview-teleported fit="contain" />
          </div>
          <pre>{{ display(change[side]) }}</pre>
        </div>
      </div>
      <el-radio-group v-if="change.mode === 'conflict'" v-model="choices[change.field]">
        <el-radio value="draft">保留草稿内容{{ change.field === 'status' ? '，准备重新上架' : '' }}</el-radio>
        <el-radio v-if="change.field !== 'status'" value="live">使用线上内容</el-radio>
      </el-radio-group>
    </section>
    <template #footer>
      <el-button :disabled="saving" @click="visible = false">暂不处理</el-button>
      <el-button type="primary" :loading="saving" :disabled="unresolved" @click="$emit('confirm', { ...choices })">确认合并到草稿</el-button>
    </template>
  </el-dialog>
</template>
<script setup>
import { computed, reactive, watch } from 'vue'
import { resolveMedia } from '@/utils/media'
const visible = defineModel({ default: false })
const props = defineProps({ comparison: Object, saving: Boolean })
defineEmits(['confirm'])
const choices = reactive({})
watch(() => props.comparison, () => { for (const key of Object.keys(choices)) delete choices[key] })
const unresolved = computed(() => props.comparison?.changes?.some(c => c.mode === 'conflict' && !choices[c.field]))
const names = { title:'活动名称', image:'封面图', galleryImages:'详情轮播图', video:'活动视频', category:'分类', dateText:'团期说明', scheduleText:'行程概览', durationText:'行程天数', location:'地区', gatherPlace:'集合地点', endPlace:'结束地点', waypoints:'沿途地点', routeText:'路线概览', price:'价格', rating:'评分', commentCount:'评价数', recruitStatus:'招募状态', capacity:'名额', isFeatured:'首页推荐', intro:'活动介绍文字', introBlocks:'活动介绍图文', vehicleRequirementsBlocks:'车辆要求', logisticsServicesBlocks:'后勤保障', feeIncludesBlocks:'费用包含', feeExcludesBlocks:'费用不含', officialArticleUrl:'公众号文章', guideQrImage:'路书二维码', riskNotice:'风险提示', orderNum:'显示顺序', status:'上架状态', remark:'备注', itineraries:'每日详细行程', guarantees:'保障说明' }
function display(value) {
  if (value == null || value === '') return '（空）'
  if (Array.isArray(value)) return value.length ? value.map(v => v && typeof v === 'object' ? [v.dayLabel, v.title, v.text, v.description, v.src, v.descriptionBlocks && display(v.descriptionBlocks)].filter(Boolean).join('\n') : String(v)).join('\n\n') : '（空）'
  return typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value)
}
function images(field, value) {
  const values = field === 'image' || field === 'guideQrImage' ? [value] : field === 'galleryImages' ? value || [] : Array.isArray(value) ? value.filter(v => v?.type === 'image').map(v => v.src) : []
  return values.filter(v => typeof v === 'string').map(v => resolveMedia(v).url).filter(Boolean)
}
</script>
<style scoped>
.compare-field { border-bottom: 1px solid #ddd; padding: 12px 0 20px; }
.compare-field h3 { font-size: 15px; display:flex; align-items:center; gap:10px; }
.compare-columns { display:grid; grid-template-columns:1fr 1fr; gap:16px; margin:14px 0; }
.compare-columns > div { min-width:0; padding:12px; background:#f7f8fa; border-radius:6px; }
pre { white-space:pre-wrap; overflow-wrap:anywhere; max-height:240px; overflow:auto; font:inherit; line-height:1.6; }
.compare-images { display:flex; flex-wrap:wrap; gap:8px; margin-top:10px; }
.compare-images .el-image { width:140px; height:100px; }
.status-warning { color:#b55d00; }
@media(max-width:600px){ .compare-columns { grid-template-columns:1fr; } }
</style>
