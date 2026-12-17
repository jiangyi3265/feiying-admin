<template>
  <div class="app-container">
    <section class="member-care" aria-label="会员生日提醒">
      <div><h2>会员生日提醒</h2><p>按公历生日提醒，方便提前安排关怀。以下人数仅统计正常会员，暂不自动向客户发送微信消息。</p></div>
      <div class="member-care__filters">
        <el-button v-for="item in birthdayFilters" :key="item.value" :type="queryParams.birthdayWindow === item.value ? 'primary' : 'default'" @click="filterBirthday(item.value)">{{ item.label }}<strong>{{ birthdayCounts[item.value] ?? '—' }}</strong></el-button>
        <el-button v-if="queryParams.birthdayWindow" link @click="filterBirthday('')">查看全部会员</el-button>
      </div>
    </section>
    <el-form :model="queryParams" ref="queryRef" :inline="true" v-show="showSearch">
      <el-form-item label="真实姓名" prop="realName">
        <el-input v-model="queryParams.realName" placeholder="请输入真实姓名" clearable style="width: 200px" @keyup.enter="handleQuery" />
      </el-form-item>
      <el-form-item label="昵称" prop="nickName">
        <el-input v-model="queryParams.nickName" placeholder="请输入昵称" clearable style="width: 200px" @keyup.enter="handleQuery" />
      </el-form-item>
      <el-form-item label="手机号" prop="phone">
        <el-input v-model="queryParams.phone" placeholder="请输入手机号" clearable style="width: 200px" @keyup.enter="handleQuery" />
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select v-model="queryParams.status" placeholder="请选择状态" clearable style="width: 200px">
          <el-option v-for="dict in sys_normal_disable" :key="dict.value" :label="dict.label" :value="dict.value" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="Search" @click="handleQuery">搜索</el-button>
        <el-button icon="Refresh" @click="resetQuery">重置</el-button>
      </el-form-item>
    </el-form>

    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5">
        <el-button type="primary" plain icon="Plus" @click="handleAdd" v-hasPermi="['feiying:member:add']">新增</el-button>
      </el-col>
      <el-col :span="1.5" class="m-hide">
        <el-button type="success" plain icon="Edit" :disabled="single" @click="handleUpdate" v-hasPermi="['feiying:member:edit']">修改</el-button>
      </el-col>
      <el-col :span="1.5" class="m-hide">
        <el-button type="danger" plain icon="Delete" :disabled="multiple" @click="handleDelete" v-hasPermi="['feiying:member:remove']">删除</el-button>
      </el-col>
      <el-col :span="1.5">
        <el-button type="warning" plain icon="Download" @click="handleExport" v-hasPermi="['feiying:member:export']">导出</el-button>
      </el-col>
      <right-toolbar v-model:showSearch="showSearch" @queryTable="getList"></right-toolbar>
    </el-row>

    <el-table v-mobile-cards v-loading="loading" :data="dataList" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="55" align="center" />
      <el-table-column class-name="m-hide" type="index" label="序号" align="center" :index="index => (queryParams.pageNum - 1) * queryParams.pageSize + index + 1" width="90" />
      <el-table-column class-name="m-title" label="昵称" align="center" prop="nickName" />
      <el-table-column label="手机号" align="center" prop="phone">
        <template #default="scope">
          <a v-if="scope.row.phone" class="fy-tel" :href="'tel:' + scope.row.phone">{{ scope.row.phone }}</a>
        </template>
      </el-table-column>
      <el-table-column class-name="m-thumb" label="头像" align="center" prop="avatar" width="100">
        <template #default="scope"><MediaThumb :model-value="scope.row.avatar" :width="54" :height="54" /></template>
      </el-table-column>
      <el-table-column label="真实姓名" align="center" prop="realName" min-width="100" />
      <el-table-column label="身份证号" align="center" min-width="240">
        <template #default="{ row }"><span>{{ row.idCardMasked || '未填写' }}</span><el-button v-if="row.idCardMasked" link type="primary" class="identity-view" @click="showInsurance(row)" v-hasPermi="['feiying:member:identity']">查看完整</el-button></template>
      </el-table-column>
      <el-table-column label="公历生日" align="center" min-width="140">
        <template #default="{ row }"><span>{{ row.birthday || '未填写' }}</span><el-tag v-if="row.birthdayInDays != null && row.birthdayInDays < 7" class="birthday-tag" :type="row.birthdayInDays === 0 ? 'success' : 'info'">{{ row.birthdayInDays === 0 ? '今天生日' : row.birthdayInDays + '天后' }}</el-tag></template>
      </el-table-column>
      <el-table-column label="会员等级" align="center" prop="levelName" />
      <el-table-column label="累计收益" align="center" prop="earnings" />
      <el-table-column label="可提现" align="center" prop="withdrawable" />
      <el-table-column label="累计分享" align="center" prop="shareCount" />
      <el-table-column label="邀请访客" align="center" prop="visitCount" />
      <el-table-column label="报名转化" align="center" prop="convertCount" />
      <el-table-column class-name="m-status" label="状态" align="center" prop="status">
        <template #default="scope">
          <dict-tag :options="sys_normal_disable" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column label="操作" width="320" align="center" class-name="small-padding fixed-width">
        <template #default="scope">
          <el-button v-if="scope.row.idCardMasked" link type="primary" @click="showInsurance(scope.row)" v-hasPermi="['feiying:member:identity']">保险资料</el-button>
          <el-button link type="primary" icon="Edit" @click="handleUpdate(scope.row)" v-hasPermi="['feiying:member:edit']">修改</el-button>
          <el-button link type="primary" icon="Key" :disabled="!scope.row.phone || scope.row.status !== '0'" :title="!scope.row.phone ? '该会员使用微信一键登录，无需找回密码' : scope.row.status !== '0' ? '已停用会员不能重置密码' : '为该会员生成新登录密码'" @click="openPasswordReset(scope.row)" v-hasPermi="['feiying:member:resetPwd']">重置密码</el-button>
          <el-button link type="primary" icon="Delete" @click="handleDelete(scope.row)" v-hasPermi="['feiying:member:remove']">删除</el-button>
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
        <el-form-item label="昵称" prop="nickName">
          <el-input v-model="form.nickName" placeholder="请输入昵称" />
        </el-form-item>
        <el-form-item label="手机号" prop="phone">
          <el-input v-model="form.phone" :placeholder="form.memberId ? '微信一键登录的会员可以为空' : '请输入手机号'" />
        </el-form-item>
        <el-form-item v-if="!form.memberId" label="初始密码" prop="password">
          <el-input v-model="form.password" type="password" show-password autocomplete="new-password" placeholder="8至64位登录密码" maxlength="64" />
        </el-form-item>
        <el-divider content-position="left">活动保险与生日资料</el-divider>
        <el-form-item label="真实姓名" prop="realName" :required="!form.memberId"><el-input v-model="form.realName" placeholder="与身份证一致的姓名" maxlength="50" /></el-form-item>
        <el-form-item label="公历生日" prop="birthday"><el-date-picker v-model="form.birthday" type="date" value-format="YYYY-MM-DD" placeholder="选择生日，可选填" :disabled-date="disabledBirthday" clearable /><p class="field-help">填写有效身份证后可自动带出生日。</p></el-form-item>
        <template v-if="canManageIdentity">
          <el-form-item label="身份证号" prop="idCard" :required="!form.memberId">
            <p v-if="form.idCardMasked" class="field-help">已保存：{{ form.idCardMasked }}</p>
            <el-input v-model="form.idCard" type="password" show-password autocomplete="off" maxlength="18" :placeholder="form.memberId ? '18位身份证号；留空不修改' : '必填，请填写本人18位身份证号'" :disabled="clearIdentity" @input="fillBirthday" />
            <el-checkbox v-if="form.idCardMasked" v-model="clearIdentity">清除已保存的身份证号</el-checkbox>
          </el-form-item>
          <el-form-item v-if="form.idCard && !clearIdentity"><el-checkbox v-model="form.identityConfirmed" class="identity-consent">已取得会员同意，仅用于活动保险资料</el-checkbox></el-form-item>
        </template>
        <el-form-item label="头像" prop="avatar">
          <MediaUpload v-model="form.avatar" />
        </el-form-item>
        <el-form-item label="会员等级" prop="levelName">
          <el-input v-model="form.levelName" placeholder="请输入会员等级" />
        </el-form-item>
        <el-form-item label="累计收益" prop="earnings">
          <el-input-number v-model="form.earnings" controls-position="right" :min="0" :precision="2" disabled />
        </el-form-item>
        <el-form-item label="可提现" prop="withdrawable">
          <el-input-number v-model="form.withdrawable" controls-position="right" :min="0" :precision="2" disabled />
          <span>账务字段不可在资料表单直接修改</span>
        </el-form-item>
        <el-form-item label="累计分享" prop="shareCount">
          <el-input-number v-model="form.shareCount" controls-position="right" :min="0" />
        </el-form-item>
        <el-form-item label="邀请访客" prop="visitCount">
          <el-input-number v-model="form.visitCount" controls-position="right" :min="0" />
        </el-form-item>
        <el-form-item label="报名转化" prop="convertCount">
          <el-input-number v-model="form.convertCount" controls-position="right" :min="0" />
        </el-form-item>
        <el-form-item label="微信openid" prop="openId">
          <el-input v-model="form.openId" placeholder="请输入微信openid" />
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="form.status">
            <el-radio v-for="dict in sys_normal_disable" :key="dict.value" :value="dict.value">{{ dict.label }}</el-radio>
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
    <el-dialog v-model="passwordResetOpen" title="重置会员密码" width="500px" append-to-body destroy-on-close :close-on-click-modal="false" :close-on-press-escape="!resettingPassword" :show-close="!resettingPassword" @closed="clearPasswordReset">
      <el-descriptions v-if="passwordMember" :column="1" border>
        <el-descriptions-item label="会员">{{ passwordMember.nickName }}（ID {{ passwordMember.memberId }}）</el-descriptions-item>
        <el-descriptions-item label="登录手机号">{{ passwordMember.phone }}</el-descriptions-item>
      </el-descriptions>
      <template v-if="resetPasswordValue">
        <p class="password-reset-success" role="status">密码已重置，原密码和之前的登录状态已失效。</p>
        <label class="password-reset-label" for="member-new-password">新密码</label>
        <el-input id="member-new-password" :model-value="resetPasswordValue" readonly autocomplete="off" @focus="$event.target.select()" />
        <p class="field-help">请复制后交给已核实身份的会员。关闭窗口后不再显示，遗失可重新重置。</p>
      </template>
      <p v-else class="field-help">请先核实会员身份。确认后将生成随机新密码，原密码和已登录设备将失效；会员订单、报名与权益保留。</p>
      <template #footer>
        <el-button :disabled="resettingPassword" @click="passwordResetOpen = false">{{ resetPasswordValue ? '完成' : '取消' }}</el-button>
        <el-button v-if="resetPasswordValue" type="primary" @click="copyResetPassword">复制新密码</el-button>
        <el-button v-else type="primary" :loading="resettingPassword" :disabled="resettingPassword" @click="confirmPasswordReset">确认重置</el-button>
      </template>
    </el-dialog>
    <el-dialog v-model="insuranceOpen" title="会员保险资料" width="500px" append-to-body destroy-on-close @closed="clearInsurance">
      <p class="field-help">仅用于办理本人活动保险，查看操作已记录。此页面将在一分钟后隐藏。</p>
      <el-descriptions v-if="insuranceData" :column="1" border>
        <el-descriptions-item label="真实姓名">{{ insuranceData.realName }}</el-descriptions-item>
        <el-descriptions-item label="身份证号">{{ insuranceData.idCard }}</el-descriptions-item>
        <el-descriptions-item label="公历生日">{{ insuranceData.birthday }}</el-descriptions-item>
      </el-descriptions>
      <template #footer><el-button @click="insuranceOpen = false">关闭资料</el-button></template>
    </el-dialog>
  </div>
</template>

<script setup name="Member">
import { checkPermi } from '@/utils/permission'
import { listMember, getMember, addMember, updateMember, delMember, getInsuranceIdentity, resetMemberPassword } from '@/api/feiying/member'

const { proxy } = getCurrentInstance()
const { sys_normal_disable } = proxy.useDict('sys_normal_disable')

const passwordResetOpen = ref(false)
const passwordMember = ref(null)
const resettingPassword = ref(false)
const resetPasswordValue = ref('')
function clearPasswordReset() { resetPasswordValue.value = ''; passwordMember.value = null }
onBeforeUnmount(clearPasswordReset)
function openPasswordReset(row) {
  if (resettingPassword.value || !row.phone || row.status !== '0') return
  clearPasswordReset()
  passwordMember.value = { memberId: row.memberId, nickName: row.nickName, phone: row.phone }
  passwordResetOpen.value = true
}
async function confirmPasswordReset() {
  if (resettingPassword.value || !passwordMember.value || resetPasswordValue.value) return
  resettingPassword.value = true
  try {
    const response = await resetMemberPassword(passwordMember.value.memberId)
    if (passwordResetOpen.value) resetPasswordValue.value = response.data.newPassword
  } catch { /* Keep the confirmation visible; the interceptor reports the failure. */ }
  finally { resettingPassword.value = false }
}
async function copyResetPassword() {
  try {
    await navigator.clipboard.writeText(resetPasswordValue.value)
    proxy.$modal.msgSuccess('新密码已复制')
  } catch {
    document.getElementById('member-new-password')?.select()
    proxy.$modal.msgWarning('请长按或按 Ctrl+C 复制已选中的新密码')
  }
}

const canManageIdentity = computed(() => checkPermi(['feiying:member:identity']))
const clearIdentity = ref(false)
const birthdayFilters = [{ value: 'today', label: '今日生日' }, { value: 'week', label: '未来7天（含今天）' }, { value: 'month', label: '未来30天（含今天）' }]
const birthdayCounts = ref({})
const insuranceOpen = ref(false)
const insuranceData = ref(null)
let insuranceTimer
function clearInsurance() { insuranceData.value = null; clearTimeout(insuranceTimer) }
onBeforeUnmount(clearInsurance)
async function showInsurance(row) {
  try {
    await proxy.$modal.confirm('仅为办理活动保险查看该会员的完整身份证资料？操作将被记录。')
    const result = await getInsuranceIdentity(row.memberId)
    insuranceData.value = result.data
    insuranceOpen.value = true
    clearTimeout(insuranceTimer)
    insuranceTimer = setTimeout(() => { insuranceOpen.value = false; clearInsurance() }, 60000)
  } catch { /* Interceptor handles errors; cancellation needs no message. */ }
}
function filterBirthday(value) { queryParams.value.birthdayWindow = value; handleQuery() }
function refreshBirthdayCounts() {
  for (const item of birthdayFilters) listMember({ pageNum: 1, pageSize: 1, birthdayWindow: item.value }).then(result => { birthdayCounts.value[item.value] = result.total }).catch(() => { birthdayCounts.value[item.value] = '—' })
}
function disabledBirthday(date) { return date.getFullYear() < 1900 || date.getTime() > Date.now() }
function fillBirthday(value) {
  if (/^\d{17}[\dXx]$/.test(value)) form.value.birthday = `${value.slice(6, 10)}-${value.slice(10, 12)}-${value.slice(12, 14)}`
}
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
      nickName: undefined,
      phone: undefined,
      status: undefined,
      realName: undefined,
      birthdayWindow: new URLSearchParams(location.search).get('birthday') || '',
  },
  rules: {
      realName: [{ validator: (rule, value, callback) => callback(!form.value.memberId && !value?.trim() ? new Error('新增会员必须填写真实姓名') : undefined), trigger: 'blur' }],
      idCard: [{ validator: (rule, value, callback) => callback(!form.value.memberId && !value?.trim() ? new Error('新增会员必须填写身份证号') : value?.trim() && !/^[1-9]\d{16}[\dXx]$/.test(value.trim()) ? new Error('请填写18位居民身份证号') : undefined), trigger: 'blur' }],
      nickName: [{ required: true, message: '昵称不能为空', trigger: 'blur' }],
      phone: [{ validator: validatePhone, trigger: 'blur' }],
      password: [{ required: true, min: 8, max: 64, message: '初始密码须为8至64位', trigger: 'blur' }],
  }
})

/**
 * 手机号校验。
 *
 * 微信一键登录建的会员没有手机号，编辑这类会员时不能强制填写，
 * 否则运营连昵称都改不了。新增会员仍然必须给手机号（要用它登录）。
 */
function validatePhone(rule, value, callback) {
  const text = (value || '').trim()
  const creating = !form.value.memberId
  if (!text) {
    return callback(creating ? new Error('新增会员必须填写手机号') : undefined)
  }
  return callback(/^1[3-9]\d{9}$/.test(text) ? undefined : new Error('请输入有效的手机号'))
}

const { queryParams, form, rules } = toRefs(data)

/** 查询会员列表 */
function getList() {
  loading.value = true
  listMember(queryParams.value).then(response => {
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
  clearIdentity.value = false
  form.value = {
    memberId: undefined,
    realName: '',
    birthday: '',
    idCard: '',
    identityConfirmed: false,
    nickName: undefined,
    phone: undefined,
    avatar: undefined,
    levelName: undefined,
    earnings: 0,
    withdrawable: 0,
    shareCount: 0,
    visitCount: 0,
    convertCount: 0,
    openId: undefined,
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
  queryParams.value.birthdayWindow = ''
  handleQuery()
}

function handleSelectionChange(selection) {
  ids.value = selection.map(item => item.memberId)
  single.value = selection.length != 1
  multiple.value = !selection.length
}

function handleAdd() {
  if (!canManageIdentity.value) { proxy.$modal.msgWarning('新增会员需要填写姓名和身份证，请管理员开通会员保险资料权限'); return }
  reset()
  open.value = true
  title.value = '添加会员'
}

function handleUpdate(row) {
  reset()
  const id = row.memberId || ids.value
  getMember(id).then(response => {
    form.value = { ...response.data, idCard: '', identityConfirmed: false }

    open.value = true
    title.value = '修改会员'
  }).catch(() => {})
}

const submitting = ref(false)
async function submitForm() {
  if (submitting.value) return
  submitting.value = true
  try {
    if (!await proxy.$refs['formRef'].validate().catch(() => false)) return
    const payload = { ...form.value, birthday: form.value.birthday || '' }
    if (clearIdentity.value) payload.idCard = ''
    else if (!payload.idCard?.trim()) delete payload.idCard
    if (payload.idCard && !payload.identityConfirmed) { proxy.$modal.msgWarning('请先确认会员同意使用保险资料'); return }
    if (form.value.memberId != undefined) {
        await updateMember(payload).then(() => {
          proxy.$modal.msgSuccess('修改成功')
          open.value = false
          getList()
          refreshBirthdayCounts()
        })
      } else {
        await addMember(payload).then(() => {
          proxy.$modal.msgSuccess('新增成功')
          open.value = false
          getList()
          refreshBirthdayCounts()
        })
      }
  } catch {
    // The request interceptor displays the error; keep the form for retry.
  } finally {
    submitting.value = false
  }
}

function handleDelete(row) {
  const targetIds = row.memberId || ids.value
  proxy.$modal.confirm('是否确认删除会员编号为"' + targetIds + '"的数据项？').then(function() {
    return delMember(targetIds)
  }).then(() => {
    getList()
    proxy.$modal.msgSuccess('删除成功')
  }).catch(() => {})
}

function handleExport() {
  proxy.download('feiying/member/export', {
    ...queryParams.value
  }, `member_${new Date().getTime()}.xlsx`)
}

getList()
refreshBirthdayCounts()
</script>

<style scoped>
.member-care { margin-bottom:24px; padding-bottom:20px; border-bottom:1px solid var(--el-border-color-light); }
.member-care h2 { margin:0 0 8px; font-size:20px; }
.member-care p,.field-help { color:var(--el-text-color-secondary); font-size:13px; line-height:1.7; margin:6px 0; width:100%; }
.member-care__filters { display:flex; flex-wrap:wrap; gap:10px; margin-top:14px; }
.member-care__filters .el-button { margin:0; min-height:40px; }
.member-care strong { margin-left:12px; font-size:18px; }
.birthday-tag { margin:5px 0 0 6px; }
.identity-consent { height:auto; white-space:normal; line-height:1.6; }
.identity-view { margin-left: 8px; }
.password-reset-success { color:var(--el-color-success); margin:18px 0 12px; line-height:1.6; }
.password-reset-label { display:block; margin-bottom:8px; font-weight:600; }
</style>
