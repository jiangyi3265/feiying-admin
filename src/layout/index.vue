<template>
  <div :class="classObj" class="app-wrapper" :style="{ '--current-color': theme }">
    <div v-if="device === 'mobile' && sidebar.opened" class="drawer-bg" @click="handleClickOutside"/>
    <sidebar v-if="device === 'mobile' || !sidebar.hide" id="app-sidebar" class="sidebar-container" :inert="device === 'mobile' && !sidebar.opened" />
    <div :class="{ hasTagsView: needTagsView, sidebarHide: device !== 'mobile' && sidebar.hide }" class="main-container" :inert="device === 'mobile' && sidebar.opened">
      <div :class="{ 'fixed-header': fixedHeader }">
        <navbar @setLayout="setLayout" />
        <tags-view v-if="settingsStore.tagsView" v-show="needTagsView" />
      </div>
      <app-main />
      <settings ref="settingRef" />
    </div>
  </div>
</template>

<script setup>
import { useWindowSize, useScrollLock, onKeyStroke } from '@vueuse/core'
import Sidebar from './components/Sidebar/index.vue'
import { AppMain, Navbar, Settings, TagsView } from './components'
import useAppStore from '@/store/modules/app'
import useSettingsStore from '@/store/modules/settings'
import useTagsViewStore from '@/store/modules/tagsView'
import { startActivitySession } from '@/utils/activitySession'
import { getToken } from '@/utils/auth'
import { keepSessionAlive } from '@/api/login'

let stopActivitySession
onMounted(() => { stopActivitySession = startActivitySession({ getToken, keepAlive: keepSessionAlive }) })
onBeforeUnmount(() => { stopActivitySession?.() })

const settingsStore = useSettingsStore()
const theme = computed(() => settingsStore.theme)
const sidebar = computed(() => useAppStore().sidebar)
const device = computed(() => useAppStore().device)
const tagsViewStore = useTagsViewStore()
const needTagsView = computed(() => settingsStore.tagsView && tagsViewStore.visitedViews.length > 0)
const fixedHeader = computed(() => settingsStore.fixedHeader)

const classObj = computed(() => ({
  hideSidebar: !sidebar.value.opened,
  openSidebar: sidebar.value.opened,
  withoutAnimation: sidebar.value.withoutAnimation,
  mobile: device.value === 'mobile'
}))

const { width } = useWindowSize()
const WIDTH = 992
const route = useRoute()
const bodyLocked = useScrollLock(document.body)

watch(() => device.value, () => {
  if (device.value === 'mobile' && sidebar.value.opened) {
    useAppStore().closeSideBar({ withoutAnimation: false })
  }
})

watch(width, (value) => {
  if (value < WIDTH) {
    const enteringMobile = device.value !== 'mobile'
    useAppStore().toggleDevice('mobile')
    if (enteringMobile) useAppStore().closeSideBar({ withoutAnimation: true })
  } else {
    useAppStore().toggleDevice('desktop')
  }
}, { immediate: true })

watch(() => route.fullPath, () => {
  if (device.value === 'mobile') handleClickOutside()
})
watchEffect(() => { bodyLocked.value = device.value === 'mobile' && sidebar.value.opened })
onBeforeUnmount(() => { bodyLocked.value = false })
onKeyStroke('Escape', () => {
  if (device.value === 'mobile' && sidebar.value.opened) handleClickOutside()
})

function handleClickOutside() {
  useAppStore().closeSideBar({ withoutAnimation: false })
  nextTick(() => document.getElementById('hamburger-container')?.focus())
}

const settingRef = ref(null)
function setLayout() {
  settingRef.value.openSetting()
}
</script>

<style lang="scss" scoped>
@use "@/assets/styles/mixin.scss" as mix;
@use "@/assets/styles/variables.module.scss" as vars;

.app-wrapper {
  @include mix.clearfix;
  position: relative;
  height: 100%;
  width: 100%;

}

.main-container:has(.fixed-header) {
  height: 100vh;
  overflow: hidden;
}

.drawer-bg {
  background: #000;
  opacity: 0.3;
  width: 100%;
  top: 0;
  height: 100%;
  position: fixed;
  z-index: 999;
}

.fixed-header {
  position: fixed;
  top: 0;
  right: 0;
  z-index: 9;
  width: calc(100% - #{vars.$base-sidebar-width});
  transition: width 0.28s;
}

.hideSidebar .fixed-header {
  width: calc(100% - 54px);
}

.sidebarHide .fixed-header {
  width: 100%;
}

.mobile .fixed-header {
  width: 100%;
}
</style>
