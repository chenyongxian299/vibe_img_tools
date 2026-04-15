<template>
  <div class="image-upload">
    <!-- 上传区域 -->
    <div
      class="upload-area"
      :class="{ 'drag-over': isDragOver, 'has-image': uploadedImage }"
      @click="handleAreaClick"
      @dragover.prevent="handleDragOver"
      @dragleave="handleDragLeave"
      @drop.prevent="handleDrop"
    >
      <!-- 上传图标和提示 -->
      <div v-if="!uploadedImage" class="upload-prompt">
        <el-icon class="upload-icon">
          <Upload />
        </el-icon>
        <h3 class="upload-title">上传图片</h3>
        <p class="upload-subtitle">点击或拖拽图片到此区域</p>
        <div class="upload-requirements">
          <p>支持格式：{{ formatRequirements }}</p>
          <p>最大尺寸：{{ maxFileSize }}MB，{{ dimensionRequirements }}</p>
        </div>
      </div>

      <!-- 图片预览 -->
      <div v-else class="image-preview">
        <div class="preview-container">
          <img :src="previewUrl" :alt="uploadedImage.name" class="preview-image" />
          <div class="preview-overlay">
            <el-button
              type="primary"
              link
              size="small"
              @click.stop="handleReplaceImage"
            >
              <el-icon><Refresh /></el-icon>
              更换
            </el-button>
            <el-button
              type="danger"
              link
              size="small"
              @click.stop="handleRemoveImage"
            >
              <el-icon><Delete /></el-icon>
              删除
            </el-button>
          </div>
        </div>
        <div class="image-info">
          <div class="info-item">
            <span class="label">文件名：</span>
            <span class="value">{{ uploadedImage.name }}</span>
          </div>
          <div class="info-item">
            <span class="label">尺寸：</span>
            <span class="value">{{ uploadedImage.width }} × {{ uploadedImage.height }} 像素</span>
          </div>
          <div class="info-item">
            <span class="label">大小：</span>
            <span class="value">{{ formatFileSize(uploadedImage.size) }}</span>
          </div>
          <div class="info-item">
            <span class="label">格式：</span>
            <span class="value">{{ uploadedImage.format.toUpperCase() }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 文件输入 -->
    <input
      ref="fileInputRef"
      type="file"
      :accept="acceptString"
      @change="handleFileChange"
      style="display: none"
    />

    <!-- 错误提示 -->
    <div v-if="errorMessage" class="error-message">
      <el-alert
        :title="errorMessage"
        type="error"
        :closable="true"
        @close="errorMessage = ''"
        show-icon
      />
    </div>

    <!-- 上传按钮（当有图片时显示） -->
    <div v-if="uploadedImage && !isUploading" class="upload-actions">
      <el-button
        type="primary"
        :loading="isUploading"
        @click="handleUpload"
      >
        <template #icon>
          <el-icon><Upload /></el-icon>
        </template>
        确认上传
      </el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onUnmounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Upload, Refresh, Delete } from '@element-plus/icons-vue'

interface Props {
  // 最大文件大小（MB）
  maxFileSize?: number
  // 支持的图片格式
  supportedFormats?: string[]
  // 最大尺寸限制
  maxDimensions?: { width: number; height: number }
  // 最小尺寸限制
  minDimensions?: { width: number; height: number }
  // 是否自动上传
  autoUpload?: boolean
}

interface Emits {
  (e: 'update:modelValue', value: any): void
  (e: 'upload', value: any): void
}

const props = withDefaults(defineProps<Props>(), {
  maxFileSize: 20,
  supportedFormats: () => ['jpg', 'jpeg', 'png', 'webp', 'gif'],
  maxDimensions: () => ({ width: 4096, height: 4096 }),
  minDimensions: () => ({ width: 100, height: 100 }),
  autoUpload: false
})

const emit = defineEmits<Emits>()

// 文件输入引用
const fileInputRef = ref<HTMLInputElement>()
const uploadedImage = ref<any>(null)
const previewUrl = ref<string>('')
const isDragOver = ref(false)
const isUploading = ref(false)
const errorMessage = ref<string>('')

// 计算接受的格式字符串
const acceptString = computed(() => {
  return props.supportedFormats.map(format => `.${format}`).join(',')
})

// 计算格式要求文本
const formatRequirements = computed(() => {
  return props.supportedFormats.map(format => format.toUpperCase()).join(', ')
})

// 计算尺寸要求文本
const dimensionRequirements = computed(() => {
  const max = props.maxDimensions
  const min = props.minDimensions
  return `最小 ${min.width}×${min.height}，最大 ${max.width}×${max.height} 像素`
})

// 处理区域点击
const handleAreaClick = () => {
  if (!uploadedImage.value) {
    fileInputRef.value?.click()
  }
}

// 处理文件选择
const handleFileChange = (event: Event) => {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  if (file) {
    validateAndLoadImage(file)
  }
  // 重置input，允许再次选择相同文件
  target.value = ''
}

// 处理拖拽悬停
const handleDragOver = (event: DragEvent) => {
  event.preventDefault()
  isDragOver.value = true
}

// 处理拖拽离开
const handleDragLeave = (event: DragEvent) => {
  event.preventDefault()
  isDragOver.value = false
}

// 处理拖拽放下
const handleDrop = (event: DragEvent) => {
  event.preventDefault()
  isDragOver.value = false

  const files = event.dataTransfer?.files
  if (files && files.length > 0) {
    const file = files[0]
    validateAndLoadImage(file)
  }
}

// 验证并加载图片
const validateAndLoadImage = (file: File) => {
  // 重置错误
  errorMessage.value = ''

  // 验证文件格式
  const fileExtension = file.name.split('.').pop()?.toLowerCase() || ''
  const isValidFormat = props.supportedFormats.some(format =>
    format.toLowerCase() === fileExtension.toLowerCase() ||
    format.toLowerCase() === `image/${fileExtension}`
  )

  if (!isValidFormat) {
    errorMessage.value = `不支持的文件格式。支持的格式：${formatRequirements.value}`
    return
  }

  // 验证文件大小
  const maxSizeBytes = props.maxFileSize * 1024 * 1024
  if (file.size > maxSizeBytes) {
    errorMessage.value = `文件太大。最大允许 ${props.maxFileSize}MB`
    return
  }

  // 创建预览URL
  const url = URL.createObjectURL(file)

  // 加载图片以获取尺寸
  const img = new Image()
  img.onload = () => {
    // 验证图片尺寸
    const width = img.width
    const height = img.height
    const maxWidth = props.maxDimensions.width
    const maxHeight = props.maxDimensions.height
    const minWidth = props.minDimensions.width
    const minHeight = props.minDimensions.height

    if (width > maxWidth || height > maxHeight) {
      errorMessage.value = `图片尺寸过大。最大允许 ${maxWidth}×${maxHeight} 像素`
      URL.revokeObjectURL(url)
      return
    }

    if (width < minWidth || height < minHeight) {
      errorMessage.value = `图片尺寸过小。最小要求 ${minWidth}×${minHeight} 像素`
      URL.revokeObjectURL(url)
      return
    }

    // 保存图片数据
    uploadedImage.value = {
      file,
      name: file.name,
      size: file.size,
      width,
      height,
      format: fileExtension,
      previewUrl: url,
      lastModified: file.lastModified
    }

    previewUrl.value = url

    // 更新modelValue
    emit('update:modelValue', uploadedImage.value)

    // 如果启用自动上传，立即上传
    if (props.autoUpload) {
      handleUpload()
    }
  }

  img.onerror = () => {
    errorMessage.value = '无法加载图片文件'
    URL.revokeObjectURL(url)
  }

  img.src = url
}

// 处理上传
const handleUpload = () => {
  if (!uploadedImage.value) {
    errorMessage.value = '请先选择图片'
    return
  }

  isUploading.value = true

  // 模拟上传过程（实际应用中这里应该调用API）
  setTimeout(() => {
    isUploading.value = false

    // 触发上传事件
    emit('upload', uploadedImage.value)

    ElMessage.success('图片上传成功')
  }, 1000)
}

// 处理更换图片
const handleReplaceImage = () => {
  fileInputRef.value?.click()
}

// 处理删除图片
const handleRemoveImage = () => {
  // 清理预览URL
  if (previewUrl.value) {
    URL.revokeObjectURL(previewUrl.value)
  }

  uploadedImage.value = null
  previewUrl.value = ''
  errorMessage.value = ''

  // 更新modelValue
  emit('update:modelValue', null)
}

// 格式化文件大小
const formatFileSize = (bytes: number) => {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

// 监听props变化，重置验证
watch(() => props.maxFileSize, () => {
  if (uploadedImage.value) {
    const maxSizeBytes = props.maxFileSize * 1024 * 1024
    if (uploadedImage.value.size > maxSizeBytes) {
      errorMessage.value = `新的限制要求文件大小不超过 ${props.maxFileSize}MB`
      handleRemoveImage()
    }
  }
})

// 组件卸载时清理预览URL
onUnmounted(() => {
  if (previewUrl.value) {
    URL.revokeObjectURL(previewUrl.value)
  }
})
</script>

<style scoped>
.image-upload {
  width: 100%;
}

/* 上传区域 */
.upload-area {
  border: 2px dashed #dcdfe6;
  border-radius: 8px;
  background-color: #fafafa;
  padding: 40px 20px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s ease;
  min-height: 300px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
}

.upload-area:hover {
  border-color: #409eff;
  background-color: #f0f8ff;
}

.upload-area.drag-over {
  border-color: #409eff;
  background-color: #e8f4ff;
}

.upload-area.has-image {
  border-style: solid;
  padding: 20px;
}

/* 上传提示 */
.upload-prompt {
  max-width: 400px;
}

.upload-icon {
  font-size: 64px;
  color: #c0c4cc;
  margin-bottom: 20px;
}

.upload-title {
  font-size: 1.5rem;
  font-weight: 600;
  color: #333;
  margin-bottom: 10px;
}

.upload-subtitle {
  font-size: 1rem;
  color: #666;
  margin-bottom: 20px;
}

.upload-requirements {
  font-size: 0.85rem;
  color: #999;
  text-align: left;
  max-width: 300px;
  margin: 0 auto;
}

.upload-requirements p {
  margin: 5px 0;
  line-height: 1.4;
}

/* 图片预览 */
.image-preview {
  width: 100%;
  max-width: 600px;
}

.preview-container {
  position: relative;
  width: 100%;
  height: 300px;
  background-color: white;
  border-radius: 6px;
  border: 1px solid #e4e7ed;
  margin-bottom: 20px;
  overflow: hidden;
}

.preview-image {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
}

.preview-overlay {
  position: absolute;
  top: 10px;
  right: 10px;
  display: flex;
  gap: 10px;
  background-color: rgba(255, 255, 255, 0.9);
  padding: 5px 10px;
  border-radius: 4px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

/* 图片信息 */
.image-info {
  background-color: #f8f9fa;
  border-radius: 6px;
  padding: 15px;
  font-size: 0.9rem;
}

.info-item {
  display: flex;
  margin-bottom: 8px;
}

.info-item:last-child {
  margin-bottom: 0;
}

.info-item .label {
  color: #666;
  min-width: 80px;
  text-align: right;
  margin-right: 10px;
}

.info-item .value {
  color: #333;
  word-break: break-all;
  flex: 1;
}

/* 错误提示 */
.error-message {
  margin-top: 15px;
}

/* 上传按钮 */
.upload-actions {
  margin-top: 20px;
  text-align: center;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .upload-area {
    padding: 30px 15px;
    min-height: 250px;
  }

  .upload-icon {
    font-size: 48px;
  }

  .upload-title {
    font-size: 1.2rem;
  }

  .upload-subtitle {
    font-size: 0.9rem;
  }

  .preview-container {
    height: 200px;
  }

  .info-item {
    flex-direction: column;
    align-items: flex-start;
  }

  .info-item .label {
    min-width: auto;
    text-align: left;
    margin-right: 0;
    margin-bottom: 2px;
  }
}
</style>