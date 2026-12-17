<template>
  <div class="app-container">
    <el-form :model="queryParams" ref="queryRef" :inline="true" v-show="showSearch">
      <el-form-item label="分类名称" prop="label">
        <el-input v-model="queryParams.label" placeholder="请输入分类名称" clearable style="width: 200px" @keyup.enter="handleQuery" />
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
        <el-button type="primary" plain icon="Plus" @click="handleAdd" v-hasPermi="['feiying:productCategory:add']">新增</el-button>
      </el-col>
      <el-col :span="1.5" class="m-hide">
        <el-button type="success" plain icon="Edit" :disabled="single" @click="handleUpdate" v-hasPermi="['feiying:productCategory:edit']">修改</el-button>
      </el-col>
      <el-col :span="1.5" class="m-hide">
        <el-button type="danger" plain icon="Delete" :disabled="multiple" @click="handleDelete" v-hasPermi="['feiying:productCategory:remove']">删除</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button type="warning" plain icon="Download" @click="handleExport" v-hasPermi="['feiying:productCategory:export']">导出</el-button>
      </el-col>
      <right-toolbar v-model:showSearch="showSearch" @queryTable="getList"></right-toolbar>
    </el-row>

    <el-table v-mobile-cards v-loading="loading" :data="dataList" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="55" align="center" />
      <el-table-column class-name="m-hide" label="分类ID" align="center" prop="categoryId" width="90" />
      <el-table-column class-name="m-title" label="分类名称" align="center" prop="label" />
      <el-table-column label="图标字符" align="center" prop="icon" />
      <el-table-column class-name="m-hide" label="显示顺序" align="center" prop="orderNum" />
      <el-table-column class-name="m-status" label="状态" align="center" prop="status">
        <template #default="scope">
          <dict-tag :options="fy_shelf_status" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column label="操作" width="160" align="center" class-name="small-padding fixed-width">
        <template #default="scope">
          <el-button link type="primary" icon="Edit" @click="handleUpdate(scope.row)" v-hasPermi="['feiying:productCategory:edit']">修改</el-button>
          <el-button link type="primary" icon="Delete" @click="handleDelete(scope.row)" v-hasPermi="['feiying:productCategory:remove']">删除</el-button>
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

    <el-dialog :title="title" v-model="open" width="500px" append-to-body>
      <el-alert v-if="saveError" :title="saveError" type="error" :closable="false" show-icon class="mb16" />
      <el-form ref="formRef" :model="form" :rules="rules" label-width="110px">
        <el-form-item label="分类名称" prop="label">
          <el-input v-model.trim="form.label" maxlength="30" show-word-limit placeholder="请输入分类名称" :disabled="submitting" />
          <div class="category-help">必填，例如“露营装备”；保存后可在商品编辑中选择。</div>
        </el-form-item>
        <el-form-item label="图标（选填）" prop="icon">
          <el-input v-model="form.icon" maxlength="10" show-word-limit placeholder="可留空" :disabled="submitting" />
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

<script setup name="ProductCategory">
import { listProductCategory, getProductCategory, addProductCategory, updateProductCategory, delProductCategory } from '@/api/feiying/productCategory'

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
const saveError = ref('')


const data = reactive({
  form: {},
  queryParams: {
    pageNum: 1,
    pageSize: 10,
      label: undefined,
      status: undefined,
  },
  rules: {
      label: [{ required: true, whitespace: true, message: '请填写分类名称，图标可以留空', trigger: 'blur' }],
  }
})

const { queryParams, form, rules } = toRefs(data)

/** 查询商品分类列表 */
function getList() {
  loading.value = true
  listProductCategory(queryParams.value).then(response => {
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
  saveError.value = ''
  form.value = {
    categoryId: undefined,
    label: undefined,
    icon: undefined,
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
  ids.value = selection.map(item => item.categoryId)
  single.value = selection.length != 1
  multiple.value = !selection.length
}

function handleAdd() {
  reset()
  open.value = true
  title.value = '添加商品分类'
}

function handleUpdate(row) {
  reset()
  const id = row.categoryId || ids.value
  getProductCategory(id).then(response => {
    form.value = response.data

    open.value = true
    title.value = '修改商品分类'
  }).catch(() => {})
}

const submitting = ref(false)
async function submitForm() {
  if (submitting.value) return
  saveError.value = ''
  submitting.value = true
  try {
    if (!await proxy.$refs['formRef'].validate().catch(() => false)) {
      saveError.value = '尚未保存：请填写分类名称，例如“露营装备”。图标可以留空。'
      proxy.$refs['formRef'].scrollToField('label')
      return
    }
    const payload = { ...form.value, label: form.value.label.trim(), icon: form.value.icon?.trim() || '' }
    if (form.value.categoryId != undefined) {
        await updateProductCategory(payload).then(() => {
          proxy.$modal.msgSuccess('修改成功')
          open.value = false
          getList()
        })
      } else {
        await addProductCategory(payload).then(() => {
          proxy.$modal.msgSuccess('新增成功')
          open.value = false
          getList()
        })
      }
  } catch (error) {
    const message = error?.response?.data?.msg || error?.message || (typeof error === 'string' ? error : '')
    saveError.value = `保存未完成：${message || '请检查网络后重试'}。已填写的内容仍保留。`
  } finally {
    submitting.value = false
  }
}

function handleDelete(row) {
  const targetIds = row.categoryId || ids.value
  proxy.$modal.confirm('是否确认删除商品分类编号为"' + targetIds + '"的数据项？').then(function() {
    return delProductCategory(targetIds)
  }).then(() => {
    getList()
    proxy.$modal.msgSuccess('删除成功')
  }).catch(() => {})
}

function handleExport() {
  proxy.download('feiying/productCategory/export', {
    ...queryParams.value
  }, `productCategory_${new Date().getTime()}.xlsx`)
}

getList()
</script>

<style scoped>
.category-help { width: 100%; color: #606266; font-size: 12px; line-height: 1.6; margin-top: 4px; }
</style>
