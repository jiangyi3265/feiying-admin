<template>
  <div class="app-container">
    <el-form :model="queryParams" ref="queryRef" :inline="true" v-show="showSearch">
      <el-form-item label="车辆昵称" prop="name">
        <el-input v-model="queryParams.name" placeholder="请输入车辆昵称" clearable style="width: 200px" @keyup.enter="handleQuery" />
      </el-form-item>
      <el-form-item label="车牌号" prop="plate">
        <el-input v-model="queryParams.plate" placeholder="请输入车牌号" clearable style="width: 200px" @keyup.enter="handleQuery" />
      </el-form-item>
      <el-form-item label="会员ID" prop="memberId">
        <el-input v-model="queryParams.memberId" placeholder="请输入会员ID" clearable style="width: 200px" @keyup.enter="handleQuery" />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
        <el-button icon="Refresh" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5">
        <el-button type="primary" plain icon="Plus" @click="handleAdd" v-hasPermi="['feiying:vehicle:add']">新增</el-button>
      </el-col>
      <el-col :span="1.5" class="m-hide">
        <el-button type="success" plain icon="Edit" :disabled="single" @click="handleUpdate" v-hasPermi="['feiying:vehicle:edit']">修改</el-button>
      </el-col>
      <el-col :span="1.5" class="m-hide">
        <el-button type="danger" plain icon="Delete" :disabled="multiple" @click="handleDelete" v-hasPermi="['feiying:vehicle:remove']">删除</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button type="warning" plain icon="Download" @click="handleExport" v-hasPermi="['feiying:vehicle:export']">导出</el-button>
      </el-col>
      <right-toolbar v-model:showSearch="showSearch" @queryTable="getList"></right-toolbar>
    </el-row>

    <el-table v-mobile-cards v-loading="loading" :data="dataList" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="55" align="center" />
      <el-table-column class-name="m-hide" label="车辆ID" align="center" prop="vehicleId" width="90" />
      <el-table-column label="会员ID" align="center" prop="memberId" />
      <el-table-column class-name="m-title" label="车辆昵称" align="center" prop="name" />
      <el-table-column label="车型" align="center" prop="model" />
      <el-table-column label="车牌号" align="center" prop="plate" />
      <el-table-column label="购车时间" align="center" prop="purchaseDate" />
      <el-table-column label="改装配置" align="center" prop="configs" />
      <el-table-column class-name="m-thumb" label="车辆照片" align="center" prop="image" width="110">
        <template #default="scope"><MediaThumb :model-value="scope.row.image" /></template>
      </el-table-column>
      <el-table-column label="档案完整度" align="center" prop="completion" />
      <el-table-column class-name="m-status" label="默认车辆" align="center" prop="isDefault">
        <template #default="scope">
          <dict-tag :options="fy_yes_no" :value="scope.row.isDefault" />
        </template>
      </el-table-column>
      <el-table-column label="操作" width="160" align="center" class-name="small-padding fixed-width">
        <template #default="scope">
          <el-button link type="primary" icon="Edit" @click="handleUpdate(scope.row)" v-hasPermi="['feiying:vehicle:edit']">修改</el-button>
          <el-button link type="primary" icon="Delete" @click="handleDelete(scope.row)" v-hasPermi="['feiying:vehicle:remove']">删除</el-button>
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
        <el-form-item label="会员ID" prop="memberId">
          <el-input-number v-model="form.memberId" controls-position="right" :min="0" />
        </el-form-item>
        <el-form-item label="车辆昵称" prop="name">
          <el-input v-model="form.name" placeholder="请输入车辆昵称" />
        </el-form-item>
        <el-form-item label="车型" prop="model">
          <el-input v-model="form.model" placeholder="请输入车型" />
        </el-form-item>
        <el-form-item label="车牌号" prop="plate">
          <el-input v-model="form.plate" placeholder="请输入车牌号" />
        </el-form-item>
        <el-form-item label="购车时间" prop="purchaseDate">
          <el-input v-model="form.purchaseDate" placeholder="请输入购车时间" />
        </el-form-item>
        <el-form-item label="改装配置" prop="configs">
          <VehicleEquipment v-model="configsChecked" :disabled="submitting" />
        </el-form-item>
        <el-form-item label="车辆照片" prop="image">
          <MediaUpload v-model="form.image" />
        </el-form-item>
        <el-form-item label="档案完整度" prop="completion">
          <el-input-number v-model="form.completion" controls-position="right" :min="0" />
        </el-form-item>
        <el-form-item label="默认车辆" prop="isDefault">
          <el-radio-group v-model="form.isDefault">
            <el-radio v-for="dict in fy_yes_no" :key="dict.value" :value="dict.value">{{ dict.label }}</el-radio>
          </el-radio-group>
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

<script setup name="Vehicle">
import VehicleEquipment from '@/components/VehicleEquipment/index.vue'
import { normalizeEquipment, equipmentComplete } from '@/utils/vehicleEquipment'
import { listVehicle, getVehicle, addVehicle, updateVehicle, delVehicle } from '@/api/feiying/vehicle'

const { proxy } = getCurrentInstance()
const { fy_yes_no } = proxy.useDict('fy_yes_no')

const dataList = ref([])
const open = ref(false)
const loading = ref(true)
const showSearch = ref(true)
const ids = ref([])
const single = ref(true)
const multiple = ref(true)
const total = ref(0)
const title = ref('')
const configsChecked = ref([])

const data = reactive({
  form: {},
  queryParams: {
    pageNum: 1,
    pageSize: 10,
      name: undefined,
      plate: undefined,
      memberId: undefined,
  },
  rules: {
      memberId: [{ required: true, message: '会员ID不能为空', trigger: 'blur' }],
      name: [{ required: true, message: '车辆昵称不能为空', trigger: 'blur' }],
      model: [{ required: true, message: '车型不能为空', trigger: 'blur' }],
      image: [{ required: true, whitespace: true, message: '请上传车辆照片', trigger: 'change' }],
      plate: [{ required: true, message: '车牌号不能为空', trigger: 'blur' }],
  }
})

const { queryParams, form, rules } = toRefs(data)

/** 查询车辆档案列表 */
function getList() {
  loading.value = true
  listVehicle(queryParams.value).then(response => {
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
    vehicleId: undefined,
    memberId: undefined,
    name: undefined,
    model: undefined,
    plate: undefined,
    purchaseDate: undefined,
    configs: undefined,
    image: undefined,
    completion: 0,
    isDefault: 'N',
    remark: undefined,
  }
  configsChecked.value = []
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
  ids.value = selection.map(item => item.vehicleId)
  single.value = selection.length != 1
  multiple.value = !selection.length
}

function handleAdd() {
  reset()
  open.value = true
  title.value = '添加车辆档案'
}

function handleUpdate(row) {
  reset()
  const id = row.vehicleId || ids.value
  getVehicle(id).then(response => {
    form.value = response.data
  configsChecked.value = normalizeEquipment(form.value.configs ? form.value.configs.split(',') : [])
    open.value = true
    title.value = '修改车辆档案'
  }).catch(() => {})
}

const submitting = ref(false)
async function submitForm() {
  if (submitting.value) return
  submitting.value = true
  try {
    if (!await proxy.$refs['formRef'].validate().catch(() => false)) return
    if (!equipmentComplete(configsChecked.value)) { proxy.$modal.msgError('请完整回答5项车辆装备，没有请选择“无”'); return }
    form.value.equipmentVersion = 1
    form.value.configs = configsChecked.value.join(',')
      if (form.value.vehicleId != undefined) {
        await updateVehicle(form.value).then(() => {
          proxy.$modal.msgSuccess('修改成功')
          open.value = false
          getList()
        })
      } else {
        await addVehicle(form.value).then(() => {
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
  const targetIds = row.vehicleId || ids.value
  proxy.$modal.confirm('是否确认删除车辆档案编号为"' + targetIds + '"的数据项？').then(function() {
    return delVehicle(targetIds)
  }).then(() => {
    getList()
    proxy.$modal.msgSuccess('删除成功')
  }).catch(() => {})
}

function handleExport() {
  proxy.download('feiying/vehicle/export', {
    ...queryParams.value
  }, `vehicle_${new Date().getTime()}.xlsx`)
}

getList()
</script>
