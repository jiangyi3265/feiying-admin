<template>
  <section ref="rootRef" class="footprint-editor" aria-label="活动足迹管理">
    <header><h2>足迹管理 · {{ activity.title }}</h2><el-button :disabled="saving" @click="$emit('close')">关闭足迹</el-button></header>
    <el-form ref="formRef" :model="form" :rules="rules" label-width="80px" :disabled="saving">
      <el-form-item label="足迹标题" prop="title"><el-input v-model="form.title" maxlength="80" show-word-limit placeholder="填写沿途记录标题" /></el-form-item>
      <el-form-item label="记录正文" prop="content"><el-input v-model="form.content" type="textarea" :rows="4" maxlength="2000" show-word-limit placeholder="填写现场情况、路线见闻或活动记录" /></el-form-item>
      <el-form-item label="现场图片"><MediaUpload v-model="form.image" :disabled="saving" /></el-form-item>
      <el-form-item label="发布状态"><el-radio-group v-model="form.status"><el-radio value="1">草稿</el-radio><el-radio value="0">已发布</el-radio></el-radio-group></el-form-item>
      <el-form-item><el-button type="primary" :loading="saving" @click="save">{{ form.footprintId ? '保存修改' : '保存足迹' }}</el-button><el-button :disabled="saving" @click="reset">取消编辑</el-button></el-form-item>
    </el-form>
    <el-alert v-if="error" :title="error" type="error" :closable="false" show-icon />
    <el-button v-if="error" @click="load">重新加载足迹</el-button>
    <el-table v-mobile-cards v-loading="loading" :data="items" empty-text="暂无足迹，请在上方填写记录">
      <el-table-column class-name="m-title" label="标题" prop="title" min-width="200" show-overflow-tooltip />
      <el-table-column label="记录时间" prop="recordedAt" width="165" />
      <el-table-column class-name="m-status" label="状态" width="90"><template #default="{ row }"><el-tag :type="row.status === '0' ? 'success' : 'info'">{{ row.status === '0' ? '已发布' : '草稿' }}</el-tag></template></el-table-column>
      <el-table-column label="操作" width="150"><template #default="{ row }"><el-button link type="primary" :disabled="saving" @click="edit(row)">编辑足迹</el-button><el-button link type="danger" :disabled="saving" @click="remove(row)">删除</el-button></template></el-table-column>
    </el-table>
    <pagination v-show="total > 0" :total="total" v-model:page="pageNum" v-model:limit="pageSize" :page-sizes="[5, 10, 20]" @pagination="load" />
  </section>
</template>

<script setup>
import { ref, getCurrentInstance, onMounted } from 'vue'
import { listFootprints, createFootprint, updateFootprint, deleteFootprint } from '@/api/feiying/footprint'
const props = defineProps({ activity: { type: Object, required: true } })
defineEmits(['close'])
const { proxy } = getCurrentInstance()
const rootRef = ref(), formRef = ref(), form = ref({}), items = ref([]), total = ref(0), pageNum = ref(1), pageSize = ref(10)
const loading = ref(false), saving = ref(false), error = ref('')
const rules = { title: [{ required: true, whitespace: true, message: '请填写标题', trigger: 'blur' }], content: [{ required: true, whitespace: true, message: '请填写正文', trigger: 'blur' }] }
function reset() { form.value = { title: '', content: '', image: '', status: '1', requestId: crypto.randomUUID() }; formRef.value?.clearValidate() }
function edit(row) { form.value = { ...row }; formRef.value?.clearValidate(); reveal(formRef.value?.$el) }

/**
 * 编辑器渲染在活动列表上方。手机上点第几张卡片的"足迹"或"编辑足迹"，
 * 表单都在屏幕外，看起来像没反应，所以要把它滚进视野。
 */
function reveal(el) {
  if (!el) return
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
}
async function load() {
  loading.value = true; error.value = ''
  try { const { data } = await listFootprints(props.activity.activityId, { pageNum: pageNum.value, pageSize: pageSize.value }); items.value = data.items; total.value = data.total }
  catch (e) { items.value = []; error.value = e.message || '足迹加载失败，请重试' }
  finally { loading.value = false }
}
async function save() {
  if (saving.value || !await formRef.value.validate().catch(() => false)) return
  saving.value = true
  try {
    if (form.value.footprintId) await updateFootprint(props.activity.activityId, form.value.footprintId, form.value)
    else await createFootprint(props.activity.activityId, form.value)
    proxy.$modal.msgSuccess('足迹已保存'); reset(); pageNum.value = 1; await load()
  } catch (e) { error.value = e.message || '保存失败，输入已保留' }
  finally { saving.value = false }
}
async function remove(row) {
  try { await proxy.$modal.confirm('删除后用户端将不再显示该足迹，是否继续？') } catch { return }
  if (saving.value) return
  saving.value = true
  try { await deleteFootprint(props.activity.activityId, row.footprintId, row.version); if (form.value.footprintId === row.footprintId) reset(); pageNum.value = 1; await load(); proxy.$modal.msgSuccess('已删除') }
  catch (e) { error.value = e.message || '删除失败，请重新加载' }
  finally { saving.value = false }
}
reset(); onMounted(() => { reveal(rootRef.value); load() })
</script>

<style scoped lang="scss">
.footprint-editor { margin: 16px 0 24px; padding: 20px; border: 1px solid var(--el-border-color); border-radius: 4px; }
header { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: 20px; }
h2 { margin: 0; font-size: 18px; overflow-wrap: anywhere; }
.el-form { max-width: 760px; }
</style>
