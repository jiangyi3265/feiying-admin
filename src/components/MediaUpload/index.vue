<template>
  <div class="fy-media-upload">
    <!-- 已有图片：直接展示当前效果，运营不需要理解地址 -->
    <div v-if="hasValue" class="fy-media-upload__card">
      <el-image
        v-if="resolved.url"
        :src="resolved.url"
        :fit="imageFit"
        class="fy-media-upload__thumb"
        :preview-src-list="[resolved.url]"
        preview-teleported
      >
        <template #error>
          <div class="fy-media-upload__placeholder">
            <el-icon><WarningFilled /></el-icon>
            <span>图片打不开</span>
          </div>
        </template>
      </el-image>
      <div v-else class="fy-media-upload__placeholder">
        <el-icon><Box /></el-icon>
        <span>{{ resolved.kind === 'bundled' ? '小程序内置图' : '地址无法识别' }}</span>
        <em>{{ fileName }}</em>
      </div>

      <div v-if="!disabled" class="fy-media-upload__actions">
        <el-upload
          :disabled="locked"
          :action="uploadUrl"
          :headers="headers"
          :show-file-list="false"
          :before-upload="beforeUpload"
          :on-success="onSuccess"
          :on-error="onError"
          :accept="accept"
        >
          <el-button link type="primary" :disabled="locked">更换</el-button>
        </el-upload>
        <el-button link type="danger" :disabled="locked" @click="clear">删除</el-button>
      </div>
    </div>

    <!-- 没有图片：一个大的点击/拖拽上传区 -->
    <el-upload
      v-else-if="!disabled"
      drag
      :disabled="locked"
      :action="uploadUrl"
      :headers="headers"
      :show-file-list="false"
      :before-upload="beforeUpload"
      :on-success="onSuccess"
      :on-error="onError"
      :accept="accept"
      class="fy-media-upload__dragger"
    >
      <el-icon class="fy-media-upload__icon"><UploadFilled /></el-icon>
      <div class="fy-media-upload__text">{{ isPhone ? "点击拍照或从相册选择" : "点击选择，或把图片拖到这里" }}</div>
    </el-upload>
    <div v-else class="fy-media-upload__placeholder fy-media-upload__placeholder--empty">未设置</div>

    <div v-if="!disabled" class="fy-media-upload__tip">
      选择 {{ fileType.join("/") }} 图片，{{ preserveOriginal ? `不超过 ${fileSize}MB，保留原图清晰度` : '大图会自动压缩后再上传' }}；{{ saveHint }}
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from "vue"
import { Box, UploadFilled, WarningFilled } from "@element-plus/icons-vue"
import { useMediaQuery } from "@vueuse/core"
import { getToken } from "@/utils/auth"
import { compressImage } from "@/utils/imageCompress"
import { resolveMedia, mediaFileName } from "@/utils/media"
import modal from "@/plugins/modal"

const props = defineProps({
  modelValue: { type: String, default: "" },
  // 大小限制(MB)。与后端 FileUploadUtils.IMAGE_MAX_SIZE 保持一致：
  // 手机原图（4800万像素）常有 10~15MB，5MB 会把原图直接挡在门外
  fileSize: { type: Number, default: 20 },
  // 允许的文件类型
  fileType: { type: Array, default: () => ["png", "jpg", "jpeg"] },
  preserveOriginal: { type: Boolean, default: false },
  saveHint: { type: String, default: '上传后请点击表单“确定”保存，用户端才会更新。' },
  imageFit: { type: String, default: "cover" },
  disabled: { type: Boolean, default: false }
})

const emit = defineEmits(["update:modelValue", "uploading"])
const uploading = ref(false)
const locked = computed(() => props.disabled || uploading.value)
function setUploading(value) { uploading.value = value; emit('uploading', value) }

const uploadUrl = import.meta.env.VITE_APP_BASE_API + "/common/upload"
// 令牌在 beforeUpload 里现取：页面开着不动时后台会刷新令牌，
// 只在组件初始化时取一次会用过期令牌上传，表现为莫名其妙的 401。
const headers = ref({ Authorization: "Bearer " + getToken() })

const hasValue = computed(() => Boolean((props.modelValue || "").trim()))
const resolved = computed(() => resolveMedia(props.modelValue))
const fileName = computed(() => mediaFileName(props.modelValue))
// 用 MIME 类型而不是扩展名：手机浏览器据此提供"拍照"选项，
// iOS 也会把相册里的 HEIC 照片转成 JPEG 再交给页面
const MIME = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", gif: "image/gif" }
const accept = computed(() => [...new Set(props.fileType.map(item => MIME[item.toLowerCase()] || "." + item))].join(","))

const isPhone = useMediaQuery("(max-width: 767px)")

/**
 * 返回 Promise<File>：el-upload 会改为上传这里返回的文件。
 * 必须返回带 .jpg 名字的 File 而不是 Blob，否则它沿用原文件名，
 * PNG 转 JPEG 后扩展名对不上，后端会拒绝。
 */
async function beforeUpload(file) {
  if (locked.value) return false
  const extension = file.name.includes(".") ? file.name.slice(file.name.lastIndexOf(".") + 1).toLowerCase() : ""
  if (!props.fileType.some(type => extension === type.toLowerCase())) {
    modal.msgError(`只能上传 ${props.fileType.join("/")} 格式的图片`)
    return false
  }
  if (!file.size) { modal.msgError('图片内容为空，请重新选择'); return false }
  setUploading(true)
  modal.loading("正在处理图片...")
  let upload = file
  try {
    if (!props.preserveOriginal) upload = await compressImage(file)
  } catch (ignored) {
    upload = file
  }
  if (upload.size / 1024 / 1024 >= props.fileSize) {
    modal.closeLoading()
    setUploading(false)
    modal.msgError(props.preserveOriginal ? `原图不能超过 ${props.fileSize}MB，请换一张` : `图片压缩后仍超过 ${props.fileSize}MB，请换一张`)
    return false
  }
  // el-upload 在 before-upload 之后才发请求，这里刷新的令牌能生效
  headers.value = { Authorization: "Bearer " + getToken() }
  modal.closeLoading()
  modal.loading("正在上传，请稍候...")
  return upload
}

function onSuccess(response) {
  modal.closeLoading()
  if (response.code === 200) {
    // fileName 是 /profile/upload/... 相对路径，直接入库，换域名也不用改数据
    emit("update:modelValue", response.fileName)
    modal.msgSuccess("上传成功")
  } else {
    modal.msgError(response.msg || "上传失败")
  }
  setUploading(false)
}

function onError(error) {
  modal.closeLoading()
  setUploading(false)
  // el-upload 不走 axios 拦截器，401 不会被全局处理，这里要自己说清楚
  if (error && error.status === 401) {
    modal.msgError("登录状态已过期，请重新登录后再上传")
    return
  }
  let detail = ""
  try {
    detail = JSON.parse(error && error.message).msg || ""
  } catch (ignored) {
    detail = ""
  }
  modal.msgError(detail || "上传失败，请检查网络后重试")
}

function clear() {
  if (locked.value) return
  emit("update:modelValue", "")
}
</script>

<style scoped lang="scss">
.fy-media-upload {
  line-height: normal;
}

.fy-media-upload__card {
  display: flex;
  gap: 12px;
  align-items: flex-start;
}

.fy-media-upload__thumb {
  width: 148px;
  height: 100px;
  border: 1px solid var(--el-border-color);
  border-radius: 6px;
}

.fy-media-upload__placeholder {
  display: flex;
  flex-direction: column;
  gap: 4px;
  justify-content: center;
  align-items: center;
  width: 148px;
  height: 100px;
  padding: 0 8px;
  border: 1px dashed var(--el-border-color);
  border-radius: 6px;
  color: var(--el-text-color-secondary);
  font-size: 12px;
  text-align: center;
  background: var(--el-fill-color-lighter);

  em {
    max-width: 100%;
    overflow: hidden;
    color: var(--el-text-color-placeholder);
    font-style: normal;
    font-size: 11px;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
}

.fy-media-upload__placeholder--empty {
  width: auto;
  height: auto;
  padding: 6px 12px;
  border: none;
  background: none;
}

.fy-media-upload__actions {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}

.fy-media-upload__dragger {
  :deep(.el-upload-dragger) {
    display: flex;
    flex-direction: column;
    gap: 6px;
    justify-content: center;
    align-items: center;
    width: 300px;
    height: 100px;
    padding: 0;
  }
}

.fy-media-upload__icon {
  color: var(--el-text-color-placeholder);
  font-size: 26px;
}

.fy-media-upload__text {
  color: var(--el-text-color-secondary);
  font-size: 13px;
}

.fy-media-upload__tip {
  margin-top: 6px;
  color: var(--el-text-color-secondary);
  font-size: 12px;
  line-height: 1.5;
}
// 手机上：上传区铺满宽度、够高，拇指好点；已有图片时缩略图占满一行，操作按钮放下面
@media (max-width: 767px) {
  .fy-media-upload__dragger {
    width: 100%;
    :deep(.el-upload),
    :deep(.el-upload-dragger) {
      width: 100%;
    }
    :deep(.el-upload-dragger) {
      height: 120px;
    }
  }

  .fy-media-upload__card {
    flex-direction: column;
    align-items: stretch;
  }

  .fy-media-upload__thumb,
  .fy-media-upload__card > .fy-media-upload__placeholder {
    width: 100%;
    height: auto;
    aspect-ratio: 16 / 9;
  }

  .fy-media-upload__actions {
    flex-direction: row;
    gap: 8px;
    // el-upload 外面还包着一层 div，flex 要落在直接子元素上，"更换"和"删除"才会等宽
    > * {
      flex: 1 1 0;
      min-width: 0;
    }
    :deep(.el-upload) {
      display: flex;
      width: 100%;
    }
    :deep(.el-button) {
      width: 100%;
      min-height: 44px;
      margin: 0;
      border: 1px solid var(--el-border-color);
      border-radius: 6px;
    }
  }
}
</style>
