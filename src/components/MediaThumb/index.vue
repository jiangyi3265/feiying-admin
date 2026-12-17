<template>
  <el-image
    v-if="resolved.url"
    :src="resolved.url"
    fit="cover"
    :style="box"
    :preview-src-list="[resolved.url]"
    preview-teleported
    class="fy-media-thumb"
  >
    <template #error>
      <span class="fy-media-thumb__slot" :style="box">打不开</span>
    </template>
  </el-image>
  <!-- 预览不了时也占同样大小的位置：手机卡片里标题靠它对齐，桌面表格里列宽也不跳 -->
  <span v-else class="fy-media-thumb__slot" :style="box" :title="modelValue">
    {{ resolved.kind === "empty" ? "未设置" : resolved.kind === "bundled" ? "内置图" : "地址异常" }}
  </span>
</template>

<script setup>
import { computed } from "vue"
import { resolveMedia } from "@/utils/media"

const props = defineProps({
  modelValue: { type: String, default: "" },
  width: { type: Number, default: 80 },
  height: { type: Number, default: 54 }
})

const resolved = computed(() => resolveMedia(props.modelValue))
const box = computed(() => ({ width: props.width + "px", height: props.height + "px" }))
</script>

<style scoped lang="scss">
.fy-media-thumb {
  display: inline-block;
  border-radius: 4px;
  vertical-align: middle;
  background: var(--el-fill-color-light);
}

.fy-media-thumb__slot {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  border: 1px dashed var(--el-border-color);
  border-radius: 4px;
  color: var(--el-text-color-secondary);
  font-size: 11px;
  line-height: 1.3;
  text-align: center;
  vertical-align: middle;
  background: var(--el-fill-color-lighter);
}
</style>
