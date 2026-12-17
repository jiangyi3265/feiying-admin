<template>
  <div class="app-container workspace-home">
    <h1>寰球户外生态管理后台</h1>
    <p class="workspace-home__intro">选择已授权的业务入口，管理与用户端同步的数据。</p>
    <section v-if="memberPath && birthdayCount !== null" class="workspace-home__birthday">
      <div><strong>会员生日提醒</strong><p>未来 7 天（含今天）有 {{ birthdayCount }} 位会员过生日，可提前安排关怀。</p></div>
      <el-button type="primary" plain @click="router.push({ path: memberPath, query: { birthday: 'week' } })">查看生日会员</el-button>
    </section>
    <section v-for="group in groups" :key="group.path" class="workspace-home__section">
      <h2>{{ group.title }}</h2>
      <div class="workspace-home__links">
        <el-button v-for="item in group.items" :key="item.path" @click="router.push(item.path)">{{ item.title }}</el-button>
      </div>
    </section>
    <el-empty v-if="!groups.length" description="当前账号尚未分配菜单权限，请联系管理员" />
  </div>
</template>

<script setup>
import usePermissionStore from '@/store/modules/permission'
import { listMember } from '@/api/feiying/member'
import { checkPermi } from '@/utils/permission'
const router = useRouter()
const permission = usePermissionStore()
const birthdayCount = ref(null)
const memberPath = computed(() => groups.value.flatMap(group => group.items).find(item => item.path.endsWith('/member'))?.path)
onMounted(async () => {
  if (!checkPermi(['feiying:member:list'])) return
  try { birthdayCount.value = (await listMember({ pageNum: 1, pageSize: 1, birthdayWindow: 'week' })).total } catch { /* Other home entries remain usable. */ }
})
const groups = computed(() => permission.defaultRoutes
  .filter(route => !route.hidden && route.children?.length && route.meta?.title)
  .map(route => ({
    path: route.path,
    title: route.meta.title,
    items: route.children.filter(child => !child.hidden && child.meta?.title && !/^https?:/.test(child.path)).map(child => ({
      title: child.meta.title,
      path: child.path.startsWith('/') ? child.path : `${route.path}/${child.path}`
    }))
  })).filter(group => group.items.length))
</script>

<style scoped lang="scss">
.workspace-home {
  max-width: 1120px;
  &__birthday { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:12px; margin-top:24px; padding:18px 20px; border:1px solid var(--el-border-color-light); border-radius:6px; background:var(--el-bg-color-overlay); }
  &__birthday p { margin:8px 0 0; color:var(--el-text-color-regular); font-size:14px; line-height:1.6; }
  h1 { margin: 12px 0; font-size: 26px; color: var(--el-text-color-primary); line-height: 1.4; }
  &__intro { color: var(--el-text-color-regular); line-height: 1.7; }
  &__section { margin-top: 28px; padding: 24px; border: 1px solid var(--el-border-color-light); border-radius: 6px; background: var(--el-bg-color-overlay); }
  h2 { margin: 0 0 20px; font-size: 18px; }
  &__links { display: flex; flex-wrap: wrap; gap: 12px; .el-button { margin: 0; } }
  @media (max-width: 767px) {
    h1 { margin-top: 4px; font-size: 22px; }
    &__intro { margin-bottom: 24px; font-size: 14px; }
    &__section { margin-top: 16px; padding: 16px; }
    h2 { margin-bottom: 16px; font-size: 17px; }
    &__links { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
    &__links .el-button { width: 100%; min-height: 48px; padding: 10px 8px; }
  }
}
</style>
