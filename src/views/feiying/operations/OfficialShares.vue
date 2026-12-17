<template>
  <section class="official-manager" aria-label="官方分享管理">
    <div class="official-heading"><div><h3>官方分享</h3><p>选路线、上传自己的照片和文案，发布后在小程序“评价”页标注为官方分享。</p></div><el-button type="primary" :disabled="locked" @click="edit()">新增官方分享</el-button></div>
    <el-alert v-if="error" :title="error" type="error" :closable="false" show-icon />
    <el-form v-if="form" ref="editor" :model="form" :rules="rules" :disabled="busy" label-position="top" class="official-form">
      <h4>{{ form.id ? '编辑官方分享' : '新增官方分享' }}</h4>
      <el-form-item label="分享路线" prop="activity_id"><el-select v-model="form.activity_id" filterable placeholder="选择路线" :loading="catalogLoading" aria-label="分享路线"><el-option v-for="a in activities" :key="a.activity_id" :value="a.activity_id" :label="a.title" /></el-select></el-form-item>
      <el-form-item label="分享标题（选填）"><el-input v-model="form.heading" maxlength="60" show-word-limit placeholder="例如：秋季自驾沿途风景" /></el-form-item>
      <el-form-item label="分享内容" prop="content"><el-input v-model="form.content" type="textarea" :rows="5" maxlength="2000" show-word-limit placeholder="介绍沿途风景、行程亮点，或分享带队见闻" /></el-form-item>
      <el-form-item label="分享照片（选填）"><GalleryUpload v-model="form.images" standalone :limit="9" :disabled="busy" @uploading="uploading=$event" /></el-form-item>
      <p class="official-note">公开展示身份：寰球户外生态 · 官方分享。不计入客户评分、评价数量或出行人次。</p>
      <p v-if="form.visible" class="official-note">“发布修改”会更新手机内容；“保存草稿”会将这条分享转为未发布。</p>
      <div class="official-buttons"><el-button type="primary" :disabled="uploading" :loading="busy" @click="save(true)">{{form.id?'发布修改':'发布分享'}}</el-button><el-button :disabled="locked" @click="save(false)">保存草稿</el-button><el-button :disabled="locked" @click="form=null">取消</el-button></div>
    </el-form>
    <div class="official-list-heading"><span>最近 {{rows.length}} 条分享</span><el-button :loading="loading" :disabled="locked" @click="load">刷新官方分享</el-button></div>
    <el-table :data="rows" v-loading="loading" empty-text="暂无官方分享，点击上方按钮添加图文" class="official-table">
      <el-table-column label="路线与内容" min-width="280"><template #default="{row}"><strong>{{row.title}}</strong><p v-if="row.heading" class="official-item-heading">{{row.heading}}</p><p class="official-excerpt">{{row.content}}</p><span>{{row.images.length}} 张照片 · {{String(row.update_time||'').slice(0,10)}}</span></template></el-table-column>
      <el-table-column label="状态" width="100"><template #default="{row}"><el-tag :type="row.visible?'success':'info'">{{row.visible?'已发布':'未发布'}}</el-tag></template></el-table-column>
      <el-table-column label="操作" min-width="190"><template #default="{row}"><el-button link :disabled="locked" @click="edit(row)">编辑</el-button><el-button v-if="!row.visible" link type="primary" :disabled="locked" @click="act(row,'publish')">发布</el-button><el-button v-else link :disabled="locked" @click="act(row,'hide')">隐藏</el-button></template></el-table-column>
    </el-table>
  </section>
</template>
<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import request from '@/utils/request'
import GalleryUpload from '@/components/GalleryUpload/index.vue'
const rows=ref([]),activities=ref([]),form=ref(null),editor=ref(null),loading=ref(false),busy=ref(false),uploading=ref(false),catalogLoading=ref(false),error=ref('')
const locked=computed(()=>busy.value||uploading.value)
const api=(path,data)=>request({url:'/feiying/operations/official-shares'+path,method:data?'post':'get',data})
const rules={activity_id:[{required:true,message:'请选择分享路线',trigger:'change'}],content:[{required:true,whitespace:true,message:'请填写分享内容',trigger:'blur'}]}
let catalogSequence=0
async function load(){loading.value=true;error.value='';try{rows.value=(await api('/list')).data||[]}catch(e){error.value=e.message||'官方分享加载失败，请重试'}finally{loading.value=false}}
async function edit(row){
  if(locked.value)return
  error.value='';form.value=row?{...row,images:[...(row.images||[])]}:{request_key:crypto.randomUUID(),activity_id:null,heading:'',content:'',images:[]}
  const seq=++catalogSequence;catalogLoading.value=true
  try{const result=await request({url:'/feiying/operations/catalog'});if(seq===catalogSequence)activities.value=result.data.activities||[]}catch(e){if(seq===catalogSequence)error.value=e.message||'路线加载失败，请重试'}finally{if(seq===catalogSequence)catalogLoading.value=false}
}
async function save(publish){
  if(locked.value||!await editor.value.validate().catch(()=>false))return
  busy.value=true;error.value=''
  try{await api('/save',{...form.value,publish});form.value=null;ElMessage.success(publish?'官方分享已发布':'草稿已保存');await load()}catch(e){error.value=e.message||'保存失败，填写内容已保留'}finally{busy.value=false}
}
async function act(row,action){
  if(locked.value)return
  busy.value=true;error.value=''
  try{await api('/'+row.id+'/action',{action,revision:row.revision});if(form.value?.id===row.id)form.value=null;ElMessage.success(action==='publish'?'官方分享已发布':'已隐藏，手机端不再展示');await load()}catch(e){error.value=e.message||'操作未完成，请刷新后重试'}finally{busy.value=false}
}
onMounted(load)
</script>
<style scoped>
.official-manager{margin:0 0 32px;padding-bottom:28px;border-bottom:1px solid #e6e0d7;color:#1b2733}.official-heading,.official-list-heading{display:flex;align-items:center;justify-content:space-between;gap:16px}.official-heading h3{font-size:19px;margin:0}.official-manager p{font-size:14px;line-height:1.7;color:#606b75;max-width:70ch}.official-form{background:#f7f6f2;border:1px solid #e6e0d7;padding:24px;margin:20px 0;border-radius:8px}.official-form h4{font-size:17px;margin:0 0 20px}.official-form .el-select{width:100%}.official-note{font-size:13px!important}.official-buttons{display:flex;gap:12px;flex-wrap:wrap}.official-buttons .el-button{margin:0;min-height:44px}.official-list-heading{font-size:14px;margin:18px 0 12px}.official-excerpt{white-space:pre-wrap;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;margin:6px 0}.official-item-heading{font-weight:600;margin:8px 0}.official-table span{font-size:13px}@media(max-width:700px){.official-heading{flex-direction:column;align-items:flex-start}.official-form{padding:16px}.official-heading>.el-button{min-height:44px}.official-table{max-width:100%;overflow:auto}}
</style>
