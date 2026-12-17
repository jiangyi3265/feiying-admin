<template>
  <div class="content-editor">
    <div class="content-editor__bar">
      <span>图文内容 <small>{{ blocks.filter(b => b.type === 'image').length }}/20 张图片</small></span>
      <el-button text type="primary" :disabled="busy" @click="preview = !preview">{{ preview ? '返回编辑' : '预览排版' }}</el-button>
    </div>
    <div v-if="preview" class="content-editor__preview" :class="{ 'content-editor__preview--itinerary': variant === 'itinerary' }">
      <template v-for="block in blocks" :key="block.key">
        <figure v-if="block.type === 'image' && block.src">
          <el-image :src="resolveMedia(block.src).url" :preview-src-list="[resolveMedia(block.src).url]" preview-teleported />
          <figcaption v-if="block.text">{{ block.text }}</figcaption>
        </figure>
        <h3 v-else-if="block.type === 'heading'">{{ block.text }}</h3>
        <p v-else-if="block.type === 'text'">{{ block.text }}</p>
      </template>
      <p v-if="!blocks.length" class="content-editor__empty">添加文字和图片后，在这里查看排版。</p>
    </div>
    <div v-else>
      <div v-for="(block, index) in blocks" :key="block.key" class="content-editor__block">
        <div class="content-editor__block-bar">
          <strong>{{ index + 1 }} · {{ labels[block.type] }}</strong>
          <span>
            <el-button text size="small" :disabled="busy || index === 0" @click="move(index, -1)">上移</el-button>
            <el-button text size="small" :disabled="busy || index === blocks.length - 1" @click="move(index, 1)">下移</el-button>
            <el-button text size="small" type="danger" :disabled="busy" @click="remove(index)">移除</el-button>
          </span>
        </div>
        <template v-if="block.type === 'image'">
          <MediaUpload :model-value="block.src" :disabled="disabled" image-fit="contain"
            save-hint="上传后请保存表单。活动草稿需发布后才会展示给客户。"
            @update:model-value="block.src = $event; publish()" @uploading="setBusy(block.key, $event)" />
          <el-input v-model="block.text" :disabled="busy" maxlength="200" placeholder="图片说明（选填），如：营地日落实拍" @input="publish" />
        </template>
        <el-input v-else v-model="block.text" :disabled="busy" :type="block.type === 'heading' ? 'text' : 'textarea'"
          :autosize="{ minRows: 3, maxRows: 12 }" :maxlength="block.type === 'heading' ? 100 : 4000" show-word-limit
          :placeholder="block.type === 'heading' ? '如：穿越沙漠，追逐日落' : '在这里填写介绍文字，可换行。下一段可以插入照片。'" @input="publish" />
      </div>
      <div class="content-editor__add">
        <el-button :disabled="busy || blocks.length >= 60" @click="add('heading')">＋ 小标题</el-button>
        <el-button :disabled="busy || blocks.length >= 60" @click="add('text')">＋ 文字</el-button>
        <el-button type="primary" plain :disabled="busy || blocks.length >= 60 || blocks.filter(b => b.type === 'image').length >= 20" @click="add('image')">＋ 图片</el-button>
      </div>
    </div>
    <p class="content-editor__help">按阅读顺序添加文字和图片，可上下移动调整顺序。支持 JPG、JPEG、PNG，大图会自动压缩，与详情轮播图一致。</p>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import MediaUpload from '@/components/MediaUpload/index.vue'
import { resolveMedia } from '@/utils/media'
const props = defineProps({ modelValue: { type: Array, default: null }, legacyText: { type: String, default: '' }, disabled: Boolean, variant: String })
const emit = defineEmits(['update:modelValue', 'uploading'])
const blocks = ref([])
const preview = ref(false)
const uploads = ref(new Set())
const busy = computed(() => props.disabled || uploads.value.size > 0)
const labels = { heading: '小标题', text: '文字', image: '图片' }
let sequence = 0
function contentValue(items) {
  return items.map(({ type, text, src }) => ({ type, text: text || '', ...(type === 'image' ? { src: src || '' } : {}) }))
}
watch(() => [props.modelValue, props.legacyText], () => {
  const incoming = props.modelValue ?? (props.legacyText ? [{ type: 'text', text: props.legacyText }] : [])
  // A reused editor can be cleared when its dialog closes, then receive the
  // same saved content again. Compare against what is rendered now, not the
  // last emission from a previous editing session. Equal echoes retain keys
  // and focus while genuine loads/restores always hydrate the visible blocks.
  if (JSON.stringify(contentValue(incoming)) === JSON.stringify(contentValue(blocks.value))) return
  blocks.value = incoming.map(block => ({ ...block, key: ++sequence }))
}, { immediate: true, deep: true })
function publish() {
  emit('update:modelValue', contentValue(blocks.value))
}
function add(type) { blocks.value.push({ type, text: '', src: '', key: ++sequence }); publish() }
function move(index, direction) { const [item] = blocks.value.splice(index, 1); blocks.value.splice(index + direction, 0, item); publish() }
function remove(index) { blocks.value.splice(index, 1); publish() }
function setBusy(key, value) {
  if (value) uploads.value.add(key); else uploads.value.delete(key)
  emit('uploading', uploads.value.size > 0)
}
</script>

<style scoped>
.content-editor { width: 100%; min-width: 0; border: 1px solid #dcdfe6; border-radius: 8px; overflow: hidden; background: #fff; }
.content-editor__bar, .content-editor__block-bar { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.content-editor__bar { padding: 8px 14px; background: #f5f7fa; font-weight: 600; }
.content-editor__bar small { color: #606266; font-size: 12px; font-weight: normal; margin-left: 8px; }
.content-editor__block { padding: 12px 14px 16px; border-top: 1px solid #ebeef5; }
.content-editor__block-bar { margin-bottom: 8px; font-size: 13px; }
.content-editor__block-bar :deep(.el-button + .el-button) { margin-left: 0; }
.content-editor__add { display: flex; flex-wrap: wrap; gap: 8px; padding: 14px; border-top: 1px dashed #dcdfe6; }
.content-editor__add .el-button { margin: 0; }
.content-editor__help { padding: 0 14px 12px; margin: 0; color: #606266; font-size: 12px; line-height: 1.7; }
.content-editor__preview { max-width: 375px; padding: 24px 20px; margin: 16px auto; background: #f7f6f2; color: #1b2733; line-height: 1.85; overflow-wrap: anywhere; }
.content-editor__preview p { white-space: pre-wrap; margin: 0 0 20px; font-size: 15px; }
.content-editor__preview h3 { white-space: pre-wrap; font-size: 20px; margin: 24px 0 12px; }
.content-editor__preview--itinerary h3 { font-size: 16px; font-weight: 700; line-height: 1.55; }
.content-editor__preview--itinerary h3:first-child { margin-top: 0; }
.content-editor__preview figure { margin: 20px 0; }
.content-editor__preview :deep(.el-image), .content-editor__preview :deep(img) { display: block; width: 100%; height: auto; border-radius: 6px; }
.content-editor__preview figcaption { font-size: 12px; color: #69747d; text-align: center; padding-top: 8px; white-space: pre-wrap; }
.content-editor__empty { color: #69747d; }
@media (max-width: 600px) { .content-editor__bar { flex-wrap: wrap; } .content-editor__block { padding: 10px; } }
</style>
