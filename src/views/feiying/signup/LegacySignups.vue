<template>
  <div class="app-container">
    <el-form :model="queryParams" ref="queryRef" :inline="true" v-show="showSearch">
      <el-form-item label="报名单号" prop="signupNo">
        <el-input v-model="queryParams.signupNo" placeholder="请输入报名单号" clearable style="width: 200px" @keyup.enter="handleQuery" />
      </el-form-item>
      <el-form-item label="活动名称" prop="activityName">
        <el-input v-model.trim="queryParams.activityName" placeholder="输入活动名称关键词" clearable style="width: 200px" @keyup.enter="handleQuery" />
      </el-form-item>
      <el-form-item label="联系电话" prop="phone">
        <el-input v-model="queryParams.phone" placeholder="请输入联系电话" clearable style="width: 200px" @keyup.enter="handleQuery" />
      </el-form-item>
      <el-form-item label="报名状态" prop="signupStatus">
        <el-select v-model="queryParams.signupStatus" placeholder="请选择报名状态" clearable style="width: 200px">
          <el-option v-for="dict in fy_signup_status" :key="dict.value" :label="dict.label" :value="dict.value" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
        <el-button icon="Refresh" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5" class="m-hide">
        <el-button type="success" plain icon="Edit" :disabled="single" @click="handleUpdate" v-hasPermi="['feiying:signup:edit']">修改</el-button>
      </el-col>
      <el-col :span="1.5" class="m-hide">
        <el-button type="danger" plain icon="Delete" :disabled="multiple" @click="handleDelete" v-hasPermi="['feiying:signup:remove']">删除</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button type="warning" plain icon="Download" @click="handleExport" v-hasPermi="['feiying:signup:export']">导出</el-button>
      </el-col>
      <right-toolbar v-model:showSearch="showSearch" @queryTable="getList"></right-toolbar>
    </el-row>

    <el-table v-mobile-cards v-loading="loading" :data="dataList" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="55" align="center" />
      <el-table-column class-name="m-hide" label="报名ID" align="center" prop="signupId" width="80" />
      <el-table-column label="报名单号" align="center" prop="signupNo" width="170" />
      <el-table-column class-name="m-title" label="活动名称" align="center" prop="activityName" />
      <el-table-column class-name="m-hide" label="会员ID" align="center" prop="memberId" />
      <el-table-column label="联系人" align="center" prop="contactName" />
      <el-table-column label="联系电话" align="center" prop="phone">
        <template #default="scope">
          <a v-if="scope.row.phone" class="fy-tel" :href="'tel:' + scope.row.phone">{{ scope.row.phone }}</a>
        </template>
      </el-table-column>
      <el-table-column label="参加人数" align="center" prop="peopleNum" />
      <el-table-column label="同行人（不含联系人）" min-width="180" show-overflow-tooltip>
        <template #default="scope">{{ scope.row.companionsText || (scope.row.peopleNum > 1 ? '名单待补充' : '无同行人') }}</template>
      </el-table-column>
      <el-table-column label="报名金额" align="center" prop="amount" />
      <el-table-column class-name="m-status" label="报名状态" align="center" prop="signupStatus">
        <template #default="scope">
          <dict-tag :options="fy_signup_status" :value="scope.row.signupStatus" />
        </template>
      </el-table-column>
      <el-table-column label="操作" width="180" align="center" class-name="small-padding fixed-width">
        <template #default="scope">
          <el-button link type="primary" icon="Edit" @click="handleUpdate(scope.row)" v-hasPermi="['feiying:signup:edit']">修改</el-button>
          <el-button link type="primary" @click="showInsurance(scope.row)" v-hasPermi="['feiying:signup:identity']">同行人保险资料</el-button>
          <el-button link type="primary" icon="Delete" @click="handleDelete(scope.row)" v-hasPermi="['feiying:signup:remove']">删除</el-button>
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
        <el-form-item label="报名单号" prop="signupNo">
          <el-input v-model="form.signupNo" disabled />
        </el-form-item>
        <el-form-item label="活动ID" prop="activityId">
          <el-input-number v-model="form.activityId" controls-position="right" :min="0" disabled />
        </el-form-item>
        <el-form-item label="活动名称" prop="activityName">
          <el-input v-model="form.activityName" disabled />
        </el-form-item>
        <el-form-item label="会员ID" prop="memberId">
          <el-input-number v-model="form.memberId" controls-position="right" :min="0" disabled />
        </el-form-item>
        <el-form-item label="报名车辆ID" prop="vehicleId">
          <el-input-number v-model="form.vehicleId" controls-position="right" :min="0" disabled />
        </el-form-item>
        <el-form-item label="联系人" prop="contactName">
          <el-input v-model="form.contactName" placeholder="请输入联系人" />
        </el-form-item>
        <el-form-item label="联系电话" prop="phone">
          <el-input v-model="form.phone" placeholder="请输入联系电话" />
        </el-form-item>
        <el-form-item label="参加人数" prop="peopleNum">
          <el-input-number v-model="form.peopleNum" controls-position="right" :min="1" disabled />
        </el-form-item>
        <el-form-item label="同行人名单">
          <div class="signup-roster">
            <p class="signup-roster__hint">人数包含联系人；以下为其他同车人员。</p>
            <div v-for="(person, index) in form.companions || []" :key="index" class="signup-roster__person">
              <strong>{{ person.name }}</strong><span>{{ person.relation }}</span><span>{{ person.phone || '联系报名联系人' }}</span>
              <span>身份证：{{ person.idCardMasked || '待补充' }}</span><span v-if="person.birthday">生日 {{ person.birthday }}</span>
            </div>
            <p v-if="!form.companions?.length">{{ form.peopleNum > 1 ? '旧报名尚未登记同行人姓名，请让报名人在小程序中补充。' : '无同行人，仅联系人参加。' }}</p>
          </div>
        </el-form-item>
        <el-form-item label="报名金额" prop="amount">
          <el-input-number v-model="form.amount" controls-position="right" :min="0" :precision="2" :step="10" disabled />
        </el-form-item>
        <el-form-item label="报名状态" prop="signupStatus">
          <el-select v-model="form.signupStatus" placeholder="请选择报名状态" style="width: 100%">
            <el-option v-for="dict in fy_signup_status" :key="dict.value" :label="dict.label" :value="dict.value" />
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
    <el-dialog title="同行人保险资料" v-model="insuranceOpen" width="640px" append-to-body destroy-on-close @closed="clearInsurance">
      <p class="signup-roster__hint">仅供办理本次活动保险使用，查看已记录。完整号码将在 1 分钟后隐藏。本表不含报名联系人。</p>
      <p v-if="!insuranceData.length">尚无同行人资料，请由报名人在小程序中添加或补充。</p>
      <div v-for="(person, index) in insuranceData" :key="index" class="insurance-person">
        <strong>{{ person.name }} · {{ person.relation }}</strong>
        <div>身份证：{{ person.idCard || '尚未提供' }}</div><div>生日：{{ person.birthday || '尚未提供' }}</div>
      </div>
      <template #footer><el-button @click="insuranceOpen = false">关闭并隐藏</el-button></template>
    </el-dialog>
  </div>
</template>

<script setup name="LegacySignups">
import { listSignup, getSignup, updateSignup, delSignup, getSignupInsurance } from '@/api/feiying/signup'
const props = defineProps({ activityId: { type: Number, required: true } })

const { proxy } = getCurrentInstance()
const { fy_signup_status } = proxy.useDict('fy_signup_status')

const dataList = ref([])
const open = ref(false)
const loading = ref(true)
const showSearch = ref(true)
const ids = ref([])
const single = ref(true)
const multiple = ref(true)
const total = ref(0)
const title = ref('')
const insuranceOpen = ref(false), insuranceData = ref([])
let insuranceTimer, insuranceRequest = 0
function clearInsurance() { insuranceRequest++; insuranceData.value = []; clearTimeout(insuranceTimer) }
function hideInsurance() { insuranceOpen.value = false; clearInsurance() }
onBeforeUnmount(hideInsurance)
onDeactivated(hideInsurance)
async function showInsurance(row) {
  const request = ++insuranceRequest
  try {
    await proxy.$modal.confirm('查看此报名的同行人完整身份证号，用于办理活动保险？操作将被记录。')
    const result = await getSignupInsurance(row.signupId)
    if (request !== insuranceRequest) return
    insuranceData.value = result.data
    insuranceOpen.value = true
    clearTimeout(insuranceTimer)
    insuranceTimer = setTimeout(hideInsurance, 60000)
  } catch { /* Cancellation or API errors leave identities hidden. */ }
}


const data = reactive({
  form: {},
  queryParams: {
    activityId: props.activityId,
    pageNum: 1,
    pageSize: 10,
      signupNo: undefined,
      activityName: undefined,
      phone: undefined,
      signupStatus: undefined,
  },
  rules: {
      activityId: [{ required: true, message: '活动ID不能为空', trigger: 'blur' }],
      memberId: [{ required: true, message: '会员ID不能为空', trigger: 'blur' }],
  }
})

const { queryParams, form, rules } = toRefs(data)

/** 查询活动报名列表 */
function getList() {
  loading.value = true
  listSignup(queryParams.value).then(response => {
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
    signupId: undefined,
    signupNo: undefined,
    activityId: undefined,
    activityName: undefined,
    memberId: undefined,
    vehicleId: 0,
    contactName: undefined,
    phone: undefined,
    peopleNum: 0,
    amount: 0,
    signupStatus: '待付款',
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
  ids.value = selection.map(item => item.signupId)
  single.value = selection.length != 1
  multiple.value = !selection.length
}

function handleUpdate(row) {
  reset()
  const id = row.signupId || ids.value
  getSignup(id).then(response => {
    form.value = response.data

    open.value = true
    title.value = '修改活动报名'
  }).catch(() => {})
}

const submitting = ref(false)
async function submitForm() {
  if (submitting.value) return
  submitting.value = true
  try {
    if (!await proxy.$refs['formRef'].validate().catch(() => false)) return
    const { companions, companionsVersion, companionsText, ...editable } = form.value
    await updateSignup(editable).then(() => {
        proxy.$modal.msgSuccess('修改成功')
        open.value = false
        getList()
      })
  } catch {
    // The request interceptor displays the error; keep the form for retry.
  } finally {
    submitting.value = false
  }
}

function handleDelete(row) {
  const targetIds = row.signupId || ids.value
  proxy.$modal.confirm('是否确认删除活动报名编号为"' + targetIds + '"的数据项？').then(function() {
    return delSignup(targetIds)
  }).then(() => {
    getList()
    proxy.$modal.msgSuccess('删除成功')
  }).catch(() => {})
}

function handleExport() {
  proxy.download('feiying/signup/export', {
    ...queryParams.value
  }, `signup_${new Date().getTime()}.xlsx`)
}

getList()
</script>
<style scoped>
.signup-roster { width: 100%; color: #46515a; line-height: 1.6; }
.signup-roster__hint { margin: 0 0 10px; color: #69747d; font-size: 13px; }
.signup-roster__person { display: flex; flex-wrap: wrap; gap: 6px 14px; padding: 10px 0; border-bottom: 1px solid #e6e0d7; }
.signup-roster__person strong { overflow-wrap: anywhere; }
.insurance-person { padding: 16px 0; border-bottom: 1px solid #e6e0d7; line-height: 1.9; overflow-wrap: anywhere; }
</style>
