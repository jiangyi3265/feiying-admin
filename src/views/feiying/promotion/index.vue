<template>
  <div class="app-container">
    <el-form :model="queryParams" ref="queryRef" :inline="true" v-show="showSearch">
      <el-form-item label="客户昵称" prop="customerName">
        <el-input v-model="queryParams.customerName" placeholder="请输入客户昵称" clearable style="width: 200px" @keyup.enter="handleQuery" />
      </el-form-item>
      <el-form-item label="活动名称" prop="activityName">
        <el-input v-model="queryParams.activityName" placeholder="请输入活动名称" clearable style="width: 200px" @keyup.enter="handleQuery" />
      </el-form-item>
      <el-form-item label="结算状态" prop="settleStatus">
        <el-select v-model="queryParams.settleStatus" placeholder="请选择结算状态" clearable style="width: 200px">
          <el-option v-for="dict in fy_settle_status" :key="dict.value" :label="dict.label" :value="dict.value" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
        <el-button icon="Refresh" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5">
        <el-button type="primary" plain icon="Plus" @click="handleAdd" v-hasPermi="['feiying:promotion:add']">新增</el-button>
      </el-col>
      <el-col :span="1.5" class="m-hide">
        <el-button type="success" plain icon="Edit" :disabled="single" @click="handleUpdate" v-hasPermi="['feiying:promotion:edit']">修改</el-button>
      </el-col>
      <el-col :span="1.5" class="m-hide">
        <el-button type="danger" plain icon="Delete" :disabled="multiple" @click="handleDelete" v-hasPermi="['feiying:promotion:remove']">删除</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button type="warning" plain icon="Download" @click="handleExport" v-hasPermi="['feiying:promotion:export']">导出</el-button>
      </el-col>
      <right-toolbar v-model:showSearch="showSearch" @queryTable="getList"></right-toolbar>
    </el-row>

    <el-table v-mobile-cards v-loading="loading" :data="dataList" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="55" align="center" />
      <el-table-column class-name="m-hide" label="客户ID" align="center" prop="customerId" width="90" />
      <el-table-column label="推广会员ID" align="center" prop="memberId" />
      <el-table-column class-name="m-title" label="客户昵称" align="center" prop="customerName" />
      <el-table-column label="活动名称" align="center" prop="activityName" />
      <el-table-column class-name="m-thumb" label="展示图" align="center" prop="image" width="110">
        <template #default="scope"><MediaThumb :model-value="scope.row.image" /></template>
      </el-table-column>
      <el-table-column label="佣金" align="center" prop="commission" />
      <el-table-column class-name="m-status" label="结算状态" align="center" prop="settleStatus">
        <template #default="scope">
          <dict-tag :options="fy_settle_status" :value="scope.row.settleStatus" />
        </template>
      </el-table-column>
      <el-table-column label="操作" width="160" align="center" class-name="small-padding fixed-width">
        <template #default="scope">
          <el-button link type="primary" icon="Edit" @click="handleUpdate(scope.row)" v-hasPermi="['feiying:promotion:edit']">修改</el-button>
          <el-button link type="primary" icon="Delete" @click="handleDelete(scope.row)" v-hasPermi="['feiying:promotion:remove']">删除</el-button>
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
        <el-form-item label="推广会员ID" prop="memberId">
          <el-input-number v-model="form.memberId" controls-position="right" :min="0" />
        </el-form-item>
        <el-form-item label="客户昵称" prop="customerName">
          <el-input v-model="form.customerName" placeholder="请输入客户昵称" />
        </el-form-item>
        <el-form-item label="活动ID" prop="activityId">
          <el-input-number v-model="form.activityId" controls-position="right" :min="0" />
        </el-form-item>
        <el-form-item label="活动名称" prop="activityName">
          <el-input v-model="form.activityName" placeholder="请输入活动名称" />
        </el-form-item>
        <el-form-item label="展示图" prop="image">
          <MediaUpload v-model="form.image" />
        </el-form-item>
        <el-form-item label="佣金" prop="commission">
          <el-input-number v-model="form.commission" controls-position="right" :min="0" :precision="2" :step="10" />
        </el-form-item>
        <el-form-item label="结算状态" prop="settleStatus">
          <el-select v-model="form.settleStatus" placeholder="请选择结算状态" style="width: 100%">
            <el-option v-for="dict in fy_settle_status" :key="dict.value" :label="dict.label" :value="dict.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="form.remark" type="textarea" :rows="3" placeholder="请输入备注" />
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

<script setup name="Promotion">
import { listPromotion, getPromotion, addPromotion, updatePromotion, delPromotion } from '@/api/feiying/promotion'

const { proxy } = getCurrentInstance()
const { fy_settle_status } = proxy.useDict('fy_settle_status')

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
      customerName: undefined,
      activityName: undefined,
      settleStatus: undefined,
  },
  rules: {
      memberId: [{ required: true, message: '推广会员ID不能为空', trigger: 'blur' }],
      customerName: [{ required: true, message: '客户昵称不能为空', trigger: 'blur' }],
  }
})

const { queryParams, form, rules } = toRefs(data)

/** 查询推广客户列表 */
function getList() {
  loading.value = true
  listPromotion(queryParams.value).then(response => {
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
    customerId: undefined,
    memberId: undefined,
    customerName: undefined,
    activityId: 0,
    activityName: undefined,
    image: undefined,
    commission: 0,
    settleStatus: '待结算',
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
  ids.value = selection.map(item => item.customerId)
  single.value = selection.length != 1
  multiple.value = !selection.length
}

function handleAdd() {
  reset()
  open.value = true
  title.value = '添加推广客户'
}

function handleUpdate(row) {
  reset()
  const id = row.customerId || ids.value
  getPromotion(id).then(response => {
    form.value = response.data

    open.value = true
    title.value = '修改推广客户'
  }).catch(() => {})
}

const submitting = ref(false)
async function submitForm() {
  if (submitting.value) return
  submitting.value = true
  try {
    if (!await proxy.$refs['formRef'].validate().catch(() => false)) return
    if (form.value.customerId != undefined) {
        await updatePromotion(form.value).then(() => {
          proxy.$modal.msgSuccess('修改成功')
          open.value = false
          getList()
        })
      } else {
        await addPromotion(form.value).then(() => {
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
  const targetIds = row.customerId || ids.value
  proxy.$modal.confirm('是否确认删除推广客户编号为"' + targetIds + '"的数据项？').then(function() {
    return delPromotion(targetIds)
  }).then(() => {
    getList()
    proxy.$modal.msgSuccess('删除成功')
  }).catch(() => {})
}

function handleExport() {
  proxy.download('feiying/promotion/export', {
    ...queryParams.value
  }, `promotion_${new Date().getTime()}.xlsx`)
}

getList()
</script>
