<template>
  <div class="app-container">
    <el-form :model="queryParams" ref="queryRef" :inline="true" v-show="showSearch">
      <el-form-item label="标题" prop="title">
        <el-input v-model="queryParams.title" placeholder="请输入标题" clearable style="width: 200px" @keyup.enter="handleQuery" />
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select v-model="queryParams.status" placeholder="请选择状态" clearable style="width: 200px">
          <el-option v-for="dict in fy_shelf_status" :key="dict.value" :label="dict.label" :value="dict.value" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
        <el-button icon="Refresh" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5">
        <el-button type="primary" plain icon="Plus" @click="handleAdd" v-hasPermi="['feiying:story:add']">新增</el-button>
      </el-col>
      <el-col :span="1.5" class="m-hide">
        <el-button type="success" plain icon="Edit" :disabled="single" @click="handleUpdate" v-hasPermi="['feiying:story:edit']">修改</el-button>
      </el-col>
      <el-col :span="1.5" class="m-hide">
        <el-button type="danger" plain icon="Delete" :disabled="multiple" @click="handleDelete" v-hasPermi="['feiying:story:remove']">删除</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button type="warning" plain icon="Download" @click="handleExport" v-hasPermi="['feiying:story:export']">导出</el-button>
      </el-col>
      <right-toolbar v-model:showSearch="showSearch" @queryTable="getList"></right-toolbar>
    </el-row>

    <el-table v-mobile-cards v-loading="loading" :data="dataList" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="55" align="center" />
      <el-table-column class-name="m-hide" label="内容ID" align="center" prop="storyId" width="90" />
      <el-table-column class-name="m-title" label="标题" align="center" prop="title" />
      <el-table-column label="副标题" align="center" prop="meta" />
      <el-table-column class-name="m-thumb" label="封面图" align="center" prop="image" width="110">
        <template #default="scope"><MediaThumb :model-value="scope.row.image" /></template>
      </el-table-column>
      <el-table-column class-name="m-hide" label="显示顺序" align="center" prop="orderNum" />
      <el-table-column class-name="m-status" label="状态" align="center" prop="status">
        <template #default="scope">
          <dict-tag :options="fy_shelf_status" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column label="操作" width="160" align="center" class-name="small-padding fixed-width">
        <template #default="scope">
          <el-button link type="primary" icon="Edit" @click="handleUpdate(scope.row)" v-hasPermi="['feiying:story:edit']">修改</el-button>
          <el-button link type="primary" icon="Delete" @click="handleDelete(scope.row)" v-hasPermi="['feiying:story:remove']">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <pagination
      v-show="total > 0"
      :total="total"
      v-model:page="queryParams.pageNum"
      v-model:limit="queryParams.pageSize"
      @pagination="getList"
    />

    <el-dialog :title="title" v-model="open" :close-on-click-modal="!videoUploading" :close-on-press-escape="!videoUploading" :show-close="!videoUploading" width="600px" append-to-body>
      <el-form ref="formRef" :model="form" :rules="rules" label-width="110px">
        <el-form-item label="标题" prop="title">
          <el-input v-model="form.title" placeholder="请输入标题" />
        </el-form-item>
        <el-form-item label="副标题" prop="meta">
          <el-input v-model="form.meta" placeholder="请输入副标题" />
        </el-form-item>
        <el-form-item label="封面图" prop="image">
          <MediaUpload v-model="form.image" />
        </el-form-item>
        <el-form-item label="内容视频" prop="video">
          <VideoUpload v-model="form.video" :disabled="submitting" @uploading="videoUploading = $event" />
        </el-form-item>
        <el-form-item label="正文" prop="content">
          <el-input v-model="form.content" type="textarea" :rows="8" maxlength="20000" show-word-limit placeholder="请输入正文，保留段落换行" />
        </el-form-item>
        <el-form-item label="显示顺序" prop="orderNum">
          <el-input-number v-model="form.orderNum" controls-position="right" :min="0" />
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="form.status">
            <el-radio v-for="dict in fy_shelf_status" :key="dict.value" :value="dict.value">{{ dict.label }}</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="form.remark" type="textarea" :rows="3" placeholder="请输入备注" />
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button type="primary" :loading="submitting" :disabled="submitting || videoUploading" @click="submitForm">确 定</el-button>
          <el-button :disabled="videoUploading" @click="cancel">取 消</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup name="Story">
import VideoUpload from '@/components/VideoUpload/index.vue'
const videoUploading = ref(false)
import { listStory, getStory, addStory, updateStory, delStory } from '@/api/feiying/story'

const { proxy } = getCurrentInstance()
const { fy_shelf_status } = proxy.useDict('fy_shelf_status')

const dataList = ref([])
const open = ref(false)
const loading = ref(true)
const showSearch = ref(true)
const ids = ref([])
const single = ref(true)
const multiple = ref(true)
const total = ref(0)
const title = ref('')


const data = reactive({
  form: {},
  queryParams: {
    pageNum: 1,
    pageSize: 10,
      title: undefined,
      status: undefined,
  },
  rules: {
      title: [{ required: true, message: '标题不能为空', trigger: 'blur' }],
  }
})

const { queryParams, form, rules } = toRefs(data)

/** 查询种草内容列表 */
function getList() {
  loading.value = true
  listStory(queryParams.value).then(response => {
    dataList.value = response.rows
    total.value = response.total
  }).catch(() => {
    dataList.value = []
    total.value = 0
  }).finally(() => {
    loading.value = false
  })
}

function cancel() {
  open.value = false
  reset()
}

function reset() {
  form.value = {
    storyId: undefined,
    title: undefined,
    meta: undefined,
    content: '',
    image: undefined,
    video: '',
    orderNum: 0,
    status: '0',
    remark: undefined,
  }

  proxy.resetForm('formRef')
}

function handleQuery() {
  queryParams.value.pageNum = 1
  getList()
}

function resetQuery() {
  proxy.resetForm('queryRef')
  handleQuery()
}

function handleSelectionChange(selection) {
  ids.value = selection.map(item => item.storyId)
  single.value = selection.length != 1
  multiple.value = !selection.length
}

function handleAdd() {
  reset()
  open.value = true
  title.value = '添加种草内容'
}

function handleUpdate(row) {
  reset()
  const id = row.storyId || ids.value
  getStory(id).then(response => {
    form.value = response.data

    open.value = true
    title.value = '修改种草内容'
  }).catch(() => {})
}

const submitting = ref(false)
async function submitForm() {
  if (submitting.value || videoUploading.value) return
  submitting.value = true
  try {
    if (!await proxy.$refs['formRef'].validate().catch(() => false)) return
    if (form.value.storyId != undefined) {
        await updateStory(form.value).then(() => {
          proxy.$modal.msgSuccess('修改成功')
          open.value = false
          getList()
        })
      } else {
        await addStory(form.value).then(() => {
          proxy.$modal.msgSuccess('新增成功')
          open.value = false
          getList()
        })
      }
  } catch {
    // The request interceptor displays the error; keep the form for retry.
  } finally {
    submitting.value = false
  }
}

function handleDelete(row) {
  const targetIds = row.storyId || ids.value
  proxy.$modal.confirm('是否确认删除种草内容编号为"' + targetIds + '"的数据项？').then(function() {
    return delStory(targetIds)
  }).then(() => {
    getList()
    proxy.$modal.msgSuccess('删除成功')
  }).catch(() => {})
}

function handleExport() {
  proxy.download('feiying/story/export', {
    ...queryParams.value
  }, `story_${new Date().getTime()}.xlsx`)
}

getList()
</script>
