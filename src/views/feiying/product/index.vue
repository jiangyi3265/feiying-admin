<template>
  <div class="app-container">
    <el-form :model="queryParams" ref="queryRef" :inline="true" v-show="showSearch">
      <el-form-item label="商品名称" prop="title">
        <el-input v-model="queryParams.title" placeholder="请输入商品名称" clearable style="width: 200px" @keyup.enter="handleQuery" />
      </el-form-item>
      <el-form-item label="分类" prop="category">
        <el-select v-model="queryParams.category" placeholder="请选择分类" clearable style="width: 200px" :loading="categoriesLoading" @visible-change="refreshCategories">
          <el-option v-for="item in categoryOptions" :key="item.categoryId" :label="item.label" :value="item.label" />
        </el-select>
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
        <el-button type="primary" plain icon="Plus" @click="handleAdd" v-hasPermi="['feiying:product:add']">新增</el-button>
      </el-col>
      <el-col :span="1.5" class="m-hide">
        <el-button type="success" plain icon="Edit" :disabled="single" @click="handleUpdate" v-hasPermi="['feiying:product:edit']">修改</el-button>
      </el-col>
      <el-col :span="1.5" class="m-hide">
        <el-button type="danger" plain icon="Delete" :disabled="multiple" @click="handleDelete" v-hasPermi="['feiying:product:remove']">删除</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button type="warning" plain icon="Download" @click="handleExport" v-hasPermi="['feiying:product:export']">导出</el-button>
      </el-col>
      <right-toolbar v-model:showSearch="showSearch" @queryTable="getList"></right-toolbar>
    </el-row>

    <el-table v-mobile-cards v-loading="loading" :data="dataList" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="55" align="center" />
      <el-table-column class-name="m-hide" label="商品ID" align="center" prop="productId" width="90" />
      <el-table-column class-name="m-title" label="商品名称" align="left" prop="title" min-width="200" show-overflow-tooltip />
      <el-table-column class-name="m-thumb" label="商品图" align="center" prop="image" width="110">
        <template #default="scope"><MediaThumb :model-value="scope.row.image" /></template>
      </el-table-column>
      <el-table-column label="分类" align="center" prop="category" min-width="110" show-overflow-tooltip />
      <el-table-column label="规格说明" align="center" prop="spec" min-width="130" show-overflow-tooltip />
      <el-table-column label="价格" align="center" prop="price" width="100" />
      <el-table-column label="角标" align="center" prop="badge" width="90" show-overflow-tooltip />
      <el-table-column class-name="m-hide" label="显示顺序" align="center" prop="orderNum" width="90" />
      <el-table-column class-name="m-status" label="状态" align="center" prop="status" width="85">
        <template #default="scope">
          <dict-tag :options="fy_shelf_status" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column label="操作" width="220" align="center" class-name="small-padding fixed-width">
        <template #default="scope">
          <el-button link type="primary" icon="Edit" @click="handleUpdate(scope.row)" v-hasPermi="['feiying:product:edit']">修改</el-button>
          <el-button link type="primary" @click="stockDialog.show(scope.row.productId)" v-hasPermi="['feiying:product:edit']">库存</el-button>
          <el-button link type="primary" icon="Delete" @click="handleDelete(scope.row)" v-hasPermi="['feiying:product:remove']">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <StockDialog ref="stockDialog" />
    <pagination
      v-show="total > 0"
      :total="total"
      v-model:page="queryParams.pageNum"
      v-model:limit="queryParams.pageSize"
      @pagination="getList"
    />

    <el-dialog :title="title" v-model="open" width="min(820px,95vw)" append-to-body :close-on-click-modal="false" :close-on-press-escape="!contentUploading" :show-close="!contentUploading">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="110px">
        <el-form-item label="商品名称" prop="title">
          <el-input v-model="form.title" placeholder="请输入商品名称" />
        </el-form-item>
        <el-form-item label="商品图" prop="image">
              <MediaUpload v-model="form.image" />
        </el-form-item>
        <el-form-item label="商品轮播图"><GalleryUpload v-model="form.galleryImages" :disabled="submitting || introUploading" @uploading="galleryUploading=$event" /></el-form-item>
        <el-form-item label="商品介绍"><ContentBlocksEditor v-model="form.introBlocks" :disabled="submitting || galleryUploading" @uploading="introUploading=$event" /></el-form-item>
        <el-form-item label="规格参数"><el-input v-model="form.parameters" type="textarea" :rows="4" maxlength="5000" placeholder="材质、尺寸、适用车型、包装清单等，每项一行" /></el-form-item>
        <el-form-item label="购买须知"><el-input v-model="form.purchaseNotice" type="textarea" :rows="4" maxlength="5000" placeholder="配送、安装与售后说明" /></el-form-item>
        <el-form-item label="分类" prop="category">
          <el-select v-model="form.category" placeholder="请选择分类" style="width: 100%" :loading="categoriesLoading" @visible-change="refreshCategories">
            <el-option v-for="item in categoryOptions" :key="item.categoryId" :label="item.label" :value="item.label" />
          </el-select>
        </el-form-item>
        <el-form-item label="规格说明" prop="spec">
          <el-input v-model="form.spec" placeholder="请输入规格说明" />
        </el-form-item>
        <el-form-item label="价格" prop="price">
          <el-input-number v-model="form.price" controls-position="right" :min="0" :precision="2" :step="10" />
        </el-form-item>
        <el-form-item label="角标" prop="badge">
          <el-input v-model="form.badge" placeholder="请输入角标" />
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
          <el-button type="primary" :loading="submitting" :disabled="submitting || contentUploading" @click="submitForm">确 定</el-button>
          <el-button :disabled="contentUploading" @click="cancel">取 消</el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup name="Product">
import GalleryUpload from "@/components/GalleryUpload/index.vue"
import ContentBlocksEditor from "@/components/ContentBlocksEditor/index.vue"
const galleryUploading = ref(false)
const introUploading = ref(false)
const contentUploading = computed(() => galleryUploading.value || introUploading.value)
import { listProduct, getProduct, addProduct, updateProduct, delProduct } from '@/api/feiying/product'
import { listProductCategory } from '@/api/feiying/productCategory'
import StockDialog from './StockDialog.vue'
const stockDialog = ref(null)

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
// 分类取自「商品分类」，避免手输造成商城筛选对不上
const categoryOptions = ref([])
const categoriesLoading = ref(false)


const data = reactive({
  form: {},
  queryParams: {
    pageNum: 1,
    pageSize: 10,
      title: undefined,
      category: undefined,
      status: undefined,
  },
  rules: {
      title: [{ required: true, message: '商品名称不能为空', trigger: 'blur' }],
      category: [{ required: true, message: '分类不能为空', trigger: 'blur' }],
      price: [{ required: true, message: '价格不能为空', trigger: 'blur' }],
  }
})

const { queryParams, form, rules } = toRefs(data)

/** 查询越野装备列表 */
function getList() {
  loading.value = true
  listProduct(queryParams.value).then(response => {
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
  if (submitting.value || contentUploading.value) return
  open.value = false
  reset()
}

function reset() {
  form.value = {
    productId: undefined,
    title: undefined,
    image: undefined,
    galleryImages: [], introBlocks: [], parameters: '', purchaseNotice: '',
    category: undefined,
    spec: undefined,
    price: 0,
    badge: undefined,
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
  ids.value = selection.map(item => item.productId)
  single.value = selection.length != 1
  multiple.value = !selection.length
}

function handleAdd() {
  reset()
  getCategoryOptions()
  open.value = true
  title.value = '添加越野装备'
}

function handleUpdate(row) {
  reset()
  getCategoryOptions()
  const id = row.productId || ids.value
  getProduct(id).then(response => {
    form.value = response.data

    open.value = true
    title.value = '修改越野装备'
  }).catch(() => {})
}

const submitting = ref(false)
async function submitForm() {
  if (submitting.value || contentUploading.value) return
  submitting.value = true
  try {
    if (!await proxy.$refs['formRef'].validate().catch(() => false)) return
    if (form.value.productId != undefined) {
        await updateProduct(form.value).then(() => {
          proxy.$modal.msgSuccess('修改成功')
          open.value = false
          getList()
        })
      } else {
        await addProduct(form.value).then(() => {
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
  const targetIds = row.productId || ids.value
  proxy.$modal.confirm('是否确认删除越野装备编号为"' + targetIds + '"的数据项？').then(function() {
    return delProduct(targetIds)
  }).then(() => {
    getList()
    proxy.$modal.msgSuccess('删除成功')
  }).catch(() => {})
}

function handleExport() {
  proxy.download('feiying/product/export', {
    ...queryParams.value
  }, `product_${new Date().getTime()}.xlsx`)
}

async function getCategoryOptions() {
  if (categoriesLoading.value) return
  categoriesLoading.value = true
  try {
    const response = await listProductCategory({ pageNum: 1, pageSize: 100, status: '0' })
    categoryOptions.value = response.rows || []
  } catch {
    // Keep the current selection; the shared request handler explains the failure.
  } finally {
    categoriesLoading.value = false
  }
}

function refreshCategories(visible) {
  if (visible) getCategoryOptions()
}

getCategoryOptions()
getList()
</script>
