<template>
  <div class="app-container">
    <el-form :model="queryParams" ref="queryRef" :inline="true" v-show="showSearch">
      <el-form-item label="推荐标题" prop="title">
        <el-input v-model="queryParams.title" placeholder="请输入推荐标题" clearable style="width: 200px" @keyup.enter="handleQuery" />
      </el-form-item>
      <el-form-item label="优先级" prop="priority">
        <el-select v-model="queryParams.priority" placeholder="请选择优先级" clearable style="width: 200px">
          <el-option v-for="dict in fy_priority" :key="dict.value" :label="dict.label" :value="dict.value" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
        <el-button icon="Refresh" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5">
        <el-button type="primary" plain icon="Plus" @click="handleAdd" v-hasPermi="['feiying:recommend:add']">新增</el-button>
      </el-col>
      <el-col :span="1.5" class="m-hide">
        <el-button type="success" plain icon="Edit" :disabled="single" @click="handleUpdate" v-hasPermi="['feiying:recommend:edit']">修改</el-button>
      </el-col>
      <el-col :span="1.5" class="m-hide">
        <el-button type="danger" plain icon="Delete" :disabled="multiple" @click="handleDelete" v-hasPermi="['feiying:recommend:remove']">删除</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button type="warning" plain icon="Download" @click="handleExport" v-hasPermi="['feiying:recommend:export']">导出</el-button>
      </el-col>
      <right-toolbar v-model:showSearch="showSearch" @queryTable="getList"></right-toolbar>
    </el-row>

    <el-table v-mobile-cards v-loading="loading" :data="dataList" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="55" align="center" />
      <el-table-column class-name="m-hide" label="推荐ID" align="center" prop="recommendId" width="90" />
      <el-table-column class-name="m-title" label="推荐标题" align="center" prop="title" />
      <el-table-column label="推荐说明" align="center" prop="description" show-overflow-tooltip />
      <el-table-column class-name="m-thumb" label="配图" align="center" prop="image" width="110">
        <template #default="scope"><MediaThumb :model-value="scope.row.image" /></template>
      </el-table-column>
      <el-table-column label="优先级" align="center" prop="priority">
        <template #default="scope">
          <dict-tag :options="fy_priority" :value="scope.row.priority" />
        </template>
      </el-table-column>
      <el-table-column label="关联商品ID" align="center" prop="productId" />
      <el-table-column class-name="m-hide" label="显示顺序" align="center" prop="orderNum" />
      <el-table-column class-name="m-status" label="状态" align="center" prop="status">
        <template #default="scope">
          <dict-tag :options="fy_shelf_status" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column label="操作" width="160" align="center" class-name="small-padding fixed-width">
        <template #default="scope">
          <el-button link type="primary" icon="Edit" @click="handleUpdate(scope.row)" v-hasPermi="['feiying:recommend:edit']">修改</el-button>
          <el-button link type="primary" icon="Delete" @click="handleDelete(scope.row)" v-hasPermi="['feiying:recommend:remove']">删除</el-button>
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

    <el-dialog :title="title" v-model="open" width="600px" append-to-body>
      <el-form ref="formRef" :model="form" :rules="rules" label-width="110px">
        <el-form-item label="推荐标题" prop="title">
          <el-input v-model="form.title" placeholder="请输入推荐标题" />
        </el-form-item>
        <el-form-item label="推荐说明" prop="description">
          <el-input v-model="form.description" type="textarea" :rows="3" placeholder="请输入推荐说明" />
        </el-form-item>
        <el-form-item label="车型关键词"><el-input v-model="form.modelKeywords" maxlength="500" placeholder="多个关键词用逗号分隔，匹配任一个；留空适用全部车型" /></el-form-item>
        <el-form-item label="已有装备条件"><el-input v-model="form.requiredConfigs" maxlength="500" placeholder="逗号分隔，须全部具备；与车辆档案装备名称一致" /></el-form-item>
        <el-form-item label="缺少装备条件"><el-input v-model="form.missingConfigs" maxlength="500" placeholder="逗号分隔，任一未具备时推荐；留空不限制" /></el-form-item>
        <el-form-item label="配图" prop="image">
          <MediaUpload v-model="form.image" />
        </el-form-item>
        <el-form-item label="优先级" prop="priority">
          <el-select v-model="form.priority" placeholder="请选择优先级" style="width: 100%">
            <el-option v-for="dict in fy_priority" :key="dict.value" :label="dict.label" :value="dict.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="关联商品ID" prop="productId">
          <el-input-number v-model="form.productId" controls-position="right" :min="0" />
        </el-form-item>
        <el-form-item label="显示顺序" prop="orderNum">
          <el-input-number v-model="form.orderNum" controls-position="right" :min="0" />
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="form.status">
            <el-radio v-for="dict in fy_shelf_status" :key="dict.value" :value="dict.value">{{ dict.label }}</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <div class="dialog-footer">
          <el-button type="primary" :loading="submitting" :disabled="submitting" @click="submitForm">确 定</el-button>
          <el-button @click="cancel">取 消</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup name="Recommend">
import { listRecommend, getRecommend, addRecommend, updateRecommend, delRecommend } from '@/api/feiying/recommend'

const { proxy } = getCurrentInstance()
const { fy_priority, fy_shelf_status } = proxy.useDict('fy_priority', 'fy_shelf_status')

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
      priority: undefined,
  },
  rules: {
      title: [{ required: true, message: '推荐标题不能为空', trigger: 'blur' }],
  }
})

const { queryParams, form, rules } = toRefs(data)

/** 查询改装推荐列表 */
function getList() {
  loading.value = true
  listRecommend(queryParams.value).then(response => {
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
    modelKeywords: '', requiredConfigs: '', missingConfigs: '',
    recommendId: undefined,
    title: undefined,
    description: undefined,
    image: undefined,
    priority: '中优先级',
    productId: 0,
    orderNum: 0,
    status: '0',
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
  ids.value = selection.map(item => item.recommendId)
  single.value = selection.length != 1
  multiple.value = !selection.length
}

function handleAdd() {
  reset()
  open.value = true
  title.value = '添加改装推荐'
}

function handleUpdate(row) {
  reset()
  const id = row.recommendId || ids.value
  getRecommend(id).then(response => {
    form.value = response.data

    open.value = true
    title.value = '修改改装推荐'
  }).catch(() => {})
}

const submitting = ref(false)
async function submitForm() {
  if (submitting.value) return
  submitting.value = true
  try {
    if (!await proxy.$refs['formRef'].validate().catch(() => false)) return
    if (form.value.recommendId != undefined) {
        await updateRecommend(form.value).then(() => {
          proxy.$modal.msgSuccess('修改成功')
          open.value = false
          getList()
        })
      } else {
        await addRecommend(form.value).then(() => {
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
  const targetIds = row.recommendId || ids.value
  proxy.$modal.confirm('是否确认删除改装推荐编号为"' + targetIds + '"的数据项？').then(function() {
    return delRecommend(targetIds)
  }).then(() => {
    getList()
    proxy.$modal.msgSuccess('删除成功')
  }).catch(() => {})
}

function handleExport() {
  proxy.download('feiying/recommend/export', {
    ...queryParams.value
  }, `recommend_${new Date().getTime()}.xlsx`)
}

getList()
</script>
