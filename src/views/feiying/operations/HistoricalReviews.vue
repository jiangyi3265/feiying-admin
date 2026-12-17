<template>
  <section class="history-manager" aria-label="历史评价导入">
    <div class="history-heading">
      <div><h3>历史客户评价</h3><p>导入已获授权的往期反馈，展示来源和出行时间。不计入平台评分、评价数量及出行人次。</p></div>
      <el-button type="primary" :disabled="busy" @click="edit()">导入历史评价</el-button>
    </div>
    <el-alert v-if="error" :title="error" type="error" :closable="false" show-icon />
    <el-form v-if="form" ref="editor" :model="form" :rules="rules" label-position="top" class="history-form" :disabled="busy">
      <h4>{{ form.id ? '编辑历史评价' : '导入历史评价' }}</h4>
      <p>按客户原文录入，使用已获授权的称呼；不要填写手机号、身份证号等个人资料。编辑后需要重新发布。</p>
      <div class="history-grid">
        <el-form-item label="关联路线" prop="activity_id" class="history-wide">
          <el-select v-model="form.activity_id" filterable placeholder="选择对应路线" :loading="catalogLoading" aria-label="关联路线">
            <el-option v-for="a in activities" :key="a.activity_id" :value="a.activity_id" :label="a.title" />
          </el-select>
        </el-form-item>
        <el-form-item label="客户展示称呼" prop="display_name"><el-input v-model="form.display_name" maxlength="40" placeholder="例如：匿名车友" /></el-form-item>
        <el-form-item label="评价来源（公开展示）" prop="source_name"><el-input v-model="form.source_name" maxlength="100" placeholder="例如：微信回访、行程反馈问卷" /></el-form-item>
        <el-form-item label="出行日期（公开展示）" prop="travel_date"><el-date-picker v-model="form.travel_date" value-format="YYYY-MM-DD" type="date" :disabled-date="futureDate" placeholder="选择实际出行日期" /></el-form-item>
        <el-form-item label="取得展示授权日期（仅后台）" prop="authorized_on"><el-date-picker v-model="form.authorized_on" value-format="YYYY-MM-DD" type="date" :disabled-date="futureDate" placeholder="选择授权日期" /></el-form-item>
        <el-form-item label="评价原文" prop="content" class="history-wide"><el-input v-model="form.content" type="textarea" :rows="5" maxlength="2000" show-word-limit placeholder="粘贴客户原文，不改写客户意见" /></el-form-item>
        <el-form-item label="授权记录（仅后台）" prop="authorization_note" class="history-wide"><el-input v-model="form.authorization_note" type="textarea" :rows="2" maxlength="1000" show-word-limit placeholder="记录授权方式、凭证编号或留存位置，便于后续核对" /></el-form-item>
        <el-form-item prop="authorization_confirmed" class="history-wide"><el-checkbox v-model="form.authorization_confirmed">我已取得客户对本次评价原文、称呼和来源的公开展示授权，并留存授权凭证。</el-checkbox></el-form-item>
      </div>
      <div class="history-preview" aria-label="客户展示预览">
        <span class="history-label">历史客户评价 · 展示预览</span>
        <strong>{{form.display_name || '匿名车友'}}</strong>
        <div>出行：{{form.travel_date || '待填写'}} · 来源：{{form.source_name || '待填写'}}</div>
        <p>{{form.content || '评价原文将在这里展示'}}</p>
        <small>由平台整理发布，已获客户展示授权；不计入平台评分。</small>
      </div>
      <div class="history-buttons"><el-button type="primary" :loading="busy" @click="save">保存待发布</el-button><el-button :disabled="busy" @click="form=null">取消</el-button></div>
    </el-form>
    <div class="history-list-heading"><span>已导入 {{rows.length}} 条</span><el-button :loading="loading" :disabled="busy" @click="load">刷新历史评价</el-button></div>
    <el-table :data="rows" v-loading="loading" empty-text="暂无历史评价，取得客户授权后可导入" class="history-table">
      <el-table-column label="路线与评价" min-width="280"><template #default="{row}"><strong>{{row.title}}</strong><p class="history-excerpt">{{row.content}}</p><span>{{row.display_name}} · {{row.source_name}} · 出行 {{dateOnly(row.travel_date)}}</span></template></el-table-column>
      <el-table-column label="展示状态" width="120"><template #default="{row}"><el-tag :type="row.visible?'success':'info'">{{!row.authorization_confirmed?'授权已撤回':row.visible?'已发布':'待发布'}}</el-tag></template></el-table-column>
      <el-table-column label="操作" min-width="220"><template #default="{row}">
        <el-button link :disabled="busy" @click="edit(row)">查看 / 编辑</el-button>
        <el-button v-if="!row.visible&&row.authorization_confirmed" link type="primary" :disabled="busy" @click="act(row,'publish')">发布展示</el-button>
        <el-button v-if="row.visible" link :disabled="busy" @click="act(row,'hide')">隐藏</el-button>
        <el-button v-if="row.authorization_confirmed" link type="danger" :disabled="busy" @click="act(row,'withdraw')">撤回授权</el-button>
      </template></el-table-column>
    </el-table>
  </section>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import request from '@/utils/request'
const rows=ref([]), activities=ref([]), form=ref(null), editor=ref(null), loading=ref(false), busy=ref(false), catalogLoading=ref(false), error=ref('')
const api=(path,data)=>request({url:'/feiying/operations/historical-reviews'+path,method:data?'post':'get',data})
const dateOnly=value=>String(value||'').slice(0,10)
const beijingToday=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())
const futureDate=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`>beijingToday()
const required=message=>({required:true,message,trigger:'blur'})
const rules={activity_id:[required('请选择关联路线')],display_name:[required('请填写客户展示称呼')],source_name:[required('请填写评价来源')],travel_date:[required('请选择出行日期')],authorized_on:[required('请选择授权日期')],content:[required('请填写评价原文')],authorization_note:[required('请记录授权凭证的留存方式'),{min:2,message:'授权记录至少填写2个字',trigger:'blur'}],authorization_confirmed:[{validator:(_,v,done)=>v===true?done():done(new Error('请先取得并确认客户展示授权')),trigger:'change'}]}
async function load(){loading.value=true;error.value='';try{rows.value=(await api('/list')).data||[]}catch(e){error.value=e.message||'历史评价加载失败，请重试'}finally{loading.value=false}}
async function edit(row){
  error.value='';form.value=row?{...row,travel_date:dateOnly(row.travel_date),authorized_on:dateOnly(row.authorized_on),authorization_confirmed:false}:{import_key:crypto.randomUUID(),activity_id:null,display_name:'匿名车友',source_name:'',travel_date:'',authorized_on:'',content:'',authorization_note:'',authorization_confirmed:false}
  catalogLoading.value=true
  try{activities.value=(await request({url:'/feiying/operations/catalog'})).data.activities||[]}catch(e){error.value=e.message||'路线加载失败'}finally{catalogLoading.value=false}
}
async function save(){
  if(busy.value||!await editor.value.validate().catch(()=>false))return
  busy.value=true;error.value=''
  try{await api('/save',{...form.value});form.value=null;ElMessage.success('已保存，预览确认后可发布展示');await load()}catch(e){error.value=e.message||'保存失败，填写内容已保留'}finally{busy.value=false}
}
async function act(row,action){
  if(busy.value)return
  busy.value=true;error.value=''
  try{
    const labels={publish:'发布历史评价',hide:'隐藏历史评价',withdraw:'撤回客户授权'}
    const prompt=action==='publish'?'确认已核对原文、来源、出行时间及客户授权。填写发布说明：':action==='withdraw'?'撤回后立即停止公开展示，重新发布须重新取得授权。请填写原因：':'请填写隐藏原因：'
    const {value}=await ElMessageBox.prompt(prompt,labels[action],{inputValidator:v=>String(v||'').trim().length>=2&&String(v||'').length<=500||'请填写2至500个字'})
    await api('/'+row.id+'/action',{action,reason:value.trim(),revision:row.revision});ElMessage.success('操作成功');if(form.value?.id===row.id)form.value=null;await load()
  }catch(e){if(e!=='cancel'&&e!=='close')error.value=e.message||'操作未完成，请刷新后重试'}finally{busy.value=false}
}
onMounted(load)
</script>

<style scoped>
.history-manager{margin-bottom:32px;padding-bottom:28px;border-bottom:1px solid #e6e0d7;color:#1b2733}.history-heading,.history-list-heading{display:flex;justify-content:space-between;align-items:center;gap:16px}.history-heading h3{font-size:19px;margin:0}.history-manager p{font-size:14px;line-height:1.7;color:#606b75}.history-heading>div{max-width:70ch}.history-form{margin:20px 0;padding:24px;background:#f7f6f2;border:1px solid #e6e0d7;border-radius:8px}.history-form h4{margin:0;font-size:17px}.history-grid{display:grid;grid-template-columns:1fr 1fr;gap:0 24px}.history-wide{grid-column:1/-1}.history-form .el-select,.history-form :deep(.el-date-editor){width:100%}.history-form :deep(.el-checkbox){height:auto;white-space:normal;align-items:flex-start;line-height:1.6}.history-form :deep(.el-checkbox__label){white-space:normal;line-height:1.6}.history-form :deep(.el-checkbox__input){margin-top:4px}.history-preview{padding:20px 0;border-top:1px solid #e6e0d7;overflow-wrap:anywhere}.history-preview strong,.history-label{display:block;margin-bottom:8px}.history-label{font-size:12px;color:#606b75}.history-preview>div,.history-preview>small{font-size:13px;color:#606b75}.history-preview p{white-space:pre-wrap;max-width:70ch;color:#1b2733}.history-list-heading{margin:20px 0 12px;font-size:14px}.history-excerpt{white-space:pre-wrap;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;margin:6px 0}.history-table span{font-size:13px}.history-buttons{display:flex;gap:12px}.history-buttons .el-button{margin:0;min-height:44px}@media(max-width:700px){.history-heading{align-items:flex-start;flex-direction:column}.history-grid{grid-template-columns:1fr}.history-form{padding:16px}.history-heading>.el-button{min-height:44px}.history-table{width:100%;overflow:auto}}
</style>
