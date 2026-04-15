<template>
  <div class="product-white-background-tool">
    <!-- 工具介绍 -->
    <div class="tool-intro">
      <el-alert
        title="工具说明"
        type="info"
        :closable="false"
      >
        <p>将商品图片转换为专业的白底图，适用于电商平台展示。</p>
        <p>支持自定义尺寸比例、清晰度、导出格式，并可以选择不同的AI模型进行处理。</p>
      </el-alert>
    </div>

    <!-- 处理流程 -->
    <div class="processing-flow">
      <!-- 第一步：上传图片 -->
      <div class="step step-upload" :class="{ active: currentStep === 1 }">
        <div class="step-header">
          <div class="step-number">1</div>
          <h3 class="step-title">上传图片</h3>
        </div>
        <div class="step-content">
          <image-upload
            ref="imageUploadRef"
            v-model="uploadedImage"
            :max-file-size="maxFileSize"
            :supported-formats="supportedFormats"
            :max-dimensions="maxDimensions"
            :min-dimensions="minDimensions"
            @upload="handleImageUpload"
          />
        </div>
      </div>

      <!-- 第二步：配置参数 -->
      <div class="step step-config" :class="{ active: currentStep === 2 }">
        <div class="step-header">
          <div class="step-number">2</div>
          <h3 class="step-title">配置参数</h3>
        </div>
        <div class="step-content">
          <div v-if="!uploadedImage" class="step-notice">
            <el-alert
              title="请先上传图片"
              type="warning"
              :closable="false"
              show-icon
            />
          </div>
          <div v-else class="config-panel">
            <!-- 图片预览 -->
            <div class="image-preview-section">
              <h4 class="section-title">图片预览</h4>
              <div class="image-preview">
                <div class="preview-container">
                  <img :src="uploadedImage.previewUrl" :alt="uploadedImage.name" class="preview-image" />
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
                </div>
              </div>
            </div>

            <!-- 处理参数 -->
            <div class="parameters-section">
              <h4 class="section-title">处理参数</h4>
              <el-form
                ref="configFormRef"
                :model="configForm"
                label-width="120px"
                :rules="configFormRules"
              >
                <!-- 生成类型 -->
                <el-form-item label="生成类型" prop="generateType">
                  <el-select
                    v-model="configForm.generateType"
                    placeholder="请选择生成类型"
                    style="width: 100%"
                  >
                    <el-option
                      v-for="type in generateTypeOptions"
                      :key="type.value"
                      :label="type.label"
                      :value="type.value"
                    />
                  </el-select>
                  <div class="form-tips">选择生成单张白底图或包含多角度、细节的系列白底图</div>
                </el-form-item>

                <!-- 尺寸比例 -->
                <el-form-item label="尺寸比例" prop="aspectRatio">
                  <el-select
                    v-model="configForm.aspectRatio"
                    placeholder="请选择尺寸比例"
                    style="width: 100%"
                  >
                    <el-option
                      v-for="ratio in aspectRatios"
                      :key="ratio.value"
                      :label="ratio.label"
                      :value="ratio.value"
                    />
                  </el-select>
                  <div class="form-tips">选择处理后图片的宽高比例</div>

                  <!-- 自定义尺寸输入 -->
                  <div v-if="configForm.aspectRatio === 'custom'" class="custom-dimensions">
                    <div class="dimension-inputs">
                      <el-form-item label="宽度" prop="customWidth" label-width="80px">
                        <el-input-number
                          v-model="configForm.customWidth"
                          :min="100"
                          :max="10000"
                          :step="10"
                          placeholder="宽度（像素）"
                          style="width: 100%"
                        />
                        <span class="unit">像素</span>
                      </el-form-item>
                      <el-form-item label="高度" prop="customHeight" label-width="80px">
                        <el-input-number
                          v-model="configForm.customHeight"
                          :min="100"
                          :max="10000"
                          :step="10"
                          placeholder="高度（像素）"
                          style="width: 100%"
                        />
                        <span class="unit">像素</span>
                      </el-form-item>
                    </div>
                    <div class="form-tips">输入自定义的宽度和高度（100-10000像素）</div>
                  </div>
                </el-form-item>

                <!-- 清晰度 -->
                <el-form-item label="清晰度" prop="quality">
                  <el-select
                    v-model="configForm.quality"
                    placeholder="请选择清晰度"
                    style="width: 100%"
                  >
                    <el-option
                      v-for="quality in qualityOptions"
                      :key="quality.value"
                      :label="quality.label"
                      :value="quality.value"
                    />
                  </el-select>
                  <div class="form-tips">选择输出图片的清晰度级别</div>
                </el-form-item>

                <!-- 输出格式 -->
                <el-form-item label="输出格式" prop="outputFormat">
                  <el-select
                    v-model="configForm.outputFormat"
                    placeholder="请选择输出格式"
                    style="width: 100%"
                  >
                    <el-option
                      v-for="format in outputFormats"
                      :key="format"
                      :label="format.toUpperCase()"
                      :value="format"
                    />
                  </el-select>
                  <div class="form-tips">选择处理后图片的保存格式</div>
                </el-form-item>

                <!-- AI模型选择 -->
                <el-form-item label="AI模型" prop="modelId">
                  <el-select
                    v-model="configForm.modelId"
                    placeholder="请选择AI模型"
                    style="width: 100%"
                    filterable
                    @change="handleModelChange"
                  >
                    <el-option-group
                      v-for="group in availableModels"
                      :key="group.vendor"
                      :label="group.vendor"
                    >
                      <el-option
                        v-for="model in group.models"
                        :key="model.id"
                        :label="model.name"
                        :value="model.id"
                        :disabled="!model.is_active"
                      >
                        <span>{{ model.name }}</span>
                        <el-tag
                          v-if="!model.is_active"
                          size="small"
                          type="danger"
                          style="margin-left: 8px"
                        >
                          已禁用
                        </el-tag>
                      </el-option>
                    </el-option-group>
                  </el-select>
                  <div class="form-tips">选择用于处理的AI模型，不同模型效果和速度不同</div>
                </el-form-item>

                <!-- 高级选项 -->
                <el-form-item label="高级选项">
                  <el-collapse>
                    <el-collapse-item title="高级设置">
                      <div class="advanced-options">
                        <!-- 背景颜色 -->
                        <div class="advanced-option">
                          <label class="option-label">背景颜色：</label>
                          <el-color-picker
                            v-model="configForm.backgroundColor"
                            show-alpha
                            :predefine="predefinedColors"
                          />
                          <span class="option-value">{{ configForm.backgroundColor }}</span>
                        </div>

                        <!-- 边缘平滑 -->
                        <div class="advanced-option">
                          <label class="option-label">边缘平滑：</label>
                          <el-switch v-model="configForm.enableEdgeSmoothing" />
                          <span class="option-tips">启用边缘平滑可以使主体边缘更自然</span>
                        </div>

                        <!-- 保留阴影 -->
                        <div class="advanced-option">
                          <label class="option-label">保留阴影：</label>
                          <el-switch v-model="configForm.keepShadows" />
                          <span class="option-tips">保留商品原有的阴影效果</span>
                        </div>
                      </div>
                    </el-collapse-item>
                  </el-collapse>
                </el-form-item>
              </el-form>
            </div>
          </div>
        </div>
      </div>

      <!-- 第三步：开始处理 -->
      <div class="step step-process" :class="{ active: currentStep === 3 }">
        <div class="step-header">
          <div class="step-number">3</div>
          <h3 class="step-title">开始处理</h3>
        </div>
        <div class="step-content">
          <div v-if="currentStep < 2" class="step-notice">
            <el-alert
              title="请先完成前两步"
              type="warning"
              :closable="false"
              show-icon
            />
          </div>
          <div v-else class="process-panel">
            <!-- 处理按钮 -->
            <div class="process-actions">
              <el-button
                type="primary"
                size="large"
                :loading="processing"
                :disabled="!canProcess"
                @click="handleProcess"
              >
                <template #icon>
                  <el-icon><MagicStick /></el-icon>
                </template>
                开始处理
              </el-button>

              <el-button
                size="large"
                @click="handleReset"
              >
                <template #icon>
                  <el-icon><Refresh /></el-icon>
                </template>
                重新开始
              </el-button>
            </div>

            <!-- 处理提示 -->
            <div class="process-tips">
              <el-alert
                title="处理提示"
                type="info"
                :closable="false"
                show-icon
              >
                <ul>
                  <li>处理时间根据图片大小和AI模型性能而异，通常需要10-30秒</li>
                  <li>处理过程中请不要关闭页面</li>
                  <li>支持最大 {{ maxFileSize }}MB 的图片文件</li>
                  <li>每日每个用户限制处理 {{ dailyLimit }} 张图片</li>
                </ul>
              </el-alert>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 历史记录 -->
    <div v-if="processedJobs.length > 0" class="history-section">
      <h3 class="section-title">最近处理记录</h3>
      <el-table
        :data="processedJobs"
        style="width: 100%"
        stripe
        size="small"
      >
        <el-table-column prop="id" label="任务ID" width="120" />
        <el-table-column label="原图" width="100">
          <template #default="scope">
            <el-image
              :src="scope.row.input?.previewUrl"
              :preview-src-list="[scope.row.input?.previewUrl]"
              fit="cover"
              style="width: 60px; height: 60px; border-radius: 4px;"
            />
          </template>
        </el-table-column>
        <el-table-column label="参数" width="180">
          <template #default="scope">
            <div class="job-params">
              <div>尺寸: {{ scope.row.input?.aspectRatio || '默认' }}</div>
              <div>质量: {{ formatQualityDisplay(scope.row.input?.quality) || '2K' }}</div>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="scope">
            <el-tag
              :type="getJobStatusTagType(scope.row.status)"
              size="small"
            >
              {{ getJobStatusLabel(scope.row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="创建时间" width="180">
          <template #default="scope">
            {{ formatDate(scope.row.created_at) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="120">
          <template #default="scope">
            <el-button
              v-if="scope.row.status === 'completed' && scope.row.output_image_path && scope.row.output_image_path.length > 0"
              type="primary"
              link
              size="small"
              @click="handleDownloadResult(scope.row)"
            >
              下载
            </el-button>
            <el-button
              v-if="scope.row.status === 'failed'"
              type="info"
              link
              size="small"
              @click="handleRetryJob(scope.row)"
            >
              重试
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, reactive, onMounted, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus/es/components/form'
import { MagicStick, Refresh } from '@element-plus/icons-vue'
import type { Tool, ToolJob, ToolConfig } from '@/types/tool'
import type { Model } from '@/types/model'
import { getModels, processImage, getJobStatus } from '@/utils/api'
import ImageUpload from '@/components/common/ImageUpload.vue'

// 组件引用
const imageUploadRef = ref()
const configFormRef = ref<FormInstance>()

// 工具属性
const props = defineProps<{
  tool: Tool
}>()

// 事件
const emit = defineEmits<{
  processing: [job: ToolJob]
  completed: [result: any]
}>()

// 状态
const currentStep = ref(1)
const uploadedImage = ref<any>(null)
const processing = ref(false)
const availableModels = ref<Array<{ vendor: string; models: Model[] }>>([])
const processedJobs = ref<ToolJob[]>([])

// 配置表单
const configForm = reactive({
  generateType: 'single', // 'single' 或 'series'
  aspectRatio: '1:1',
  quality: '2k', // '1k', '2k', '4k'
  outputFormat: 'png',
  modelId: null as number | null,
  backgroundColor: '#FFFFFF',
  enableEdgeSmoothing: true,
  keepShadows: false,
  customWidth: null as number | null,
  customHeight: null as number | null
})

// 表单验证规则
const configFormRules: FormRules = {
  generateType: [
    { required: true, message: '请选择生成类型', trigger: 'change' }
  ],
  aspectRatio: [
    { required: true, message: '请选择尺寸比例', trigger: 'change' }
  ],
  quality: [
    { required: true, message: '请选择清晰度', trigger: 'change' }
  ],
  outputFormat: [
    { required: true, message: '请选择输出格式', trigger: 'change' }
  ],
  modelId: [
    { required: true, message: '请选择AI模型', trigger: 'change' }
  ],
  customWidth: [
    {
      validator: (rule, value, callback) => {
        if (configForm.aspectRatio === 'custom') {
          if (!value || value <= 0) {
            callback(new Error('请输入宽度'))
          } else if (value > 10000) {
            callback(new Error('宽度不能超过10000像素'))
          } else {
            callback()
          }
        } else {
          callback()
        }
      },
      trigger: 'blur'
    }
  ],
  customHeight: [
    {
      validator: (rule, value, callback) => {
        if (configForm.aspectRatio === 'custom') {
          if (!value || value <= 0) {
            callback(new Error('请输入高度'))
          } else if (value > 10000) {
            callback(new Error('高度不能超过10000像素'))
          } else {
            callback()
          }
        } else {
          callback()
        }
      },
      trigger: 'blur'
    }
  ]
}

// 工具配置
const toolConfig = computed<ToolConfig>(() => {
  return props.tool.config || {}
})

// 配置选项
const maxFileSize = computed(() => toolConfig.value.maxFileSize || 20)
const supportedFormats = computed(() => toolConfig.value.supportedFormats || ['jpg', 'jpeg', 'png', 'webp'])
const maxDimensions = computed(() => toolConfig.value.maxDimensions || { width: 4096, height: 4096 })
const minDimensions = computed(() => toolConfig.value.minDimensions || { width: 100, height: 100 })
const generateTypeOptions = computed(() => toolConfig.value.generateTypeOptions || [
  { value: 'single', label: '单张正面白底图' },
  { value: 'series', label: '系列白底图（正面 + 细节 + 多角度）' }
])
const aspectRatios = computed(() => toolConfig.value.aspectRatios || [
  { value: '1:1', label: '正方形 (1:1)' },
  { value: '16:9', label: '宽屏 (16:9)' },
  { value: '3:4', label: '竖屏 (3:4)' },
  { value: 'custom', label: '自定义尺寸' }
])
const qualityOptions = computed(() => toolConfig.value.qualityOptions || [
  { value: '1k', label: '1K (1024×1024)' },
  { value: '2k', label: '2K (2048×2048)' },
  { value: '4k', label: '4K (4096×4096)' }
])
const outputFormats = computed(() => toolConfig.value.outputFormats || ['png', 'jpeg', 'webp'])
const dailyLimit = computed(() => toolConfig.value.dailyLimitPerUser || 50)

// 预定义颜色
const predefinedColors = ref([
  '#FFFFFF',
  '#F8F8F8',
  '#F0F0F0',
  '#E8E8E8',
  '#000000',
  '#333333',
  '#666666',
  '#999999'
])

// 计算是否可以开始处理
const canProcess = computed(() => {
  return uploadedImage.value && configForm.modelId && !processing.value
})

// 处理图片上传
const handleImageUpload = (imageData: any) => {
  uploadedImage.value = imageData
  if (currentStep.value === 1) {
    currentStep.value = 2
  }
}

// 处理模型选择变化
const handleModelChange = (modelId: number) => {
  // 可以在这里根据选择的模型更新其他参数
  console.log('Selected model:', modelId)
}

// 轮询任务状态
const pollJobStatus = async (jobId: string, maxAttempts = 60, interval = 2000) => {
  let attempts = 0

  while (attempts < maxAttempts) {
    try {
      const response = await getJobStatus(jobId)
      if (response.success) {
        const job = response.data.job

        if (job.status === 'completed' || job.status === 'failed') {
          return job
        }

        // 更新进度（如果任务还在处理中）
        if (job.status === 'processing') {
          // 可以通过emit更新进度，但这里我们只是等待
        }
      }
    } catch (error) {
      console.error('轮询任务状态失败:', error)
    }

    attempts++
    await new Promise(resolve => setTimeout(resolve, interval))
  }

  throw new Error('任务处理超时')
}

// 开始处理
const handleProcess = async () => {
  if (!configFormRef.value) return

  // 验证表单
  try {
    await configFormRef.value.validate()
  } catch (error) {
    ElMessage.error('请填写完整的参数配置')
    return
  }

  if (!uploadedImage.value?.file) {
    ElMessage.error('请先上传有效的图片')
    return
  }

  processing.value = true

  try {
    // 准备FormData
    const formData = new FormData()
    formData.append('image', uploadedImage.value.file)
    formData.append('toolId', props.tool.id.toString())
    formData.append('generateType', configForm.generateType)
    formData.append('aspectRatio', configForm.aspectRatio)
    formData.append('quality', configForm.quality)
    formData.append('outputFormat', configForm.outputFormat)
    if (configForm.modelId) {
      formData.append('modelId', configForm.modelId.toString())
    }
    formData.append('backgroundColor', configForm.backgroundColor)
    formData.append('enableEdgeSmoothing', configForm.enableEdgeSmoothing.toString())
    formData.append('keepShadows', configForm.keepShadows.toString())

    // 添加自定义尺寸参数
    if (configForm.aspectRatio === 'custom' && configForm.customWidth && configForm.customHeight) {
      formData.append('customWidth', configForm.customWidth.toString())
      formData.append('customHeight', configForm.customHeight.toString())
    }

    // 调用API开始处理
    const response = await processImage(props.tool.slug, formData)

    if (!response.success) {
      throw new Error(response.error || 'API请求失败')
    }

    // 创建本地任务对象
    const job: ToolJob = {
      id: response.data.jobId || `job_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      toolId: props.tool.id,
      toolSlug: props.tool.slug,
      status: 'pending',
      input: {
        image: uploadedImage.value,
        ...configForm
      },
      created_at: new Date().toISOString()
    }

    // 触发处理事件（显示进度对话框）
    emit('processing', job)

    // 开始轮询任务状态
    try {
      const completedJob = await pollJobStatus(job.id)

      processing.value = false

      // 更新本地任务状态
      const updatedJob = {
        ...job,
        ...completedJob
      }

      // 添加到历史记录
      processedJobs.value.unshift(updatedJob)

      // 触发完成事件
      // 构建包含输出路径的result对象
      const outputImagePath = (completedJob as any).output_image_path
      const resultData = {
        success: completedJob.status === 'completed',
        data: {
          outputUrl: outputImagePath && outputImagePath.length > 0
            ? outputImagePath[0]
            : null,
          outputImagePath: outputImagePath || []
        },
        error: completedJob.error_message
      }
      emit('completed', resultData)

      if (completedJob.status === 'completed') {
        ElMessage.success('图片处理完成！')
      } else {
        ElMessage.error(`处理失败: ${completedJob.error_message || '未知错误'}`)
      }
    } catch (pollError) {
      processing.value = false
      console.error('轮询任务状态失败:', pollError)
      ElMessage.error('处理超时或失败，请稍后重试')
    }

  } catch (error) {
    console.error('处理失败:', error)
    processing.value = false
    ElMessage.error(`处理失败: ${error.message || '请重试'}`)
  }
}

// 重置工具
const handleReset = () => {
  ElMessageBox.confirm(
    '确定要重置吗？这将清空已上传的图片和配置参数。',
    '重置确认',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(() => {
    uploadedImage.value = null
    configFormRef.value?.resetFields()
    currentStep.value = 1
    ElMessage.success('已重置')
  }).catch(() => {
    // 用户取消
  })
}

// 下载处理结果
const handleDownloadResult = (job: ToolJob) => {
  // 从output_image_path数组获取第一个图片URL
  const outputUrls = (job as any).output_image_path
  const outputUrl = outputUrls && outputUrls.length > 0 ? outputUrls[0] : null

  if (outputUrl) {
    // 创建一个隐藏的a标签触发下载
    const link = document.createElement('a')
    link.href = outputUrl
    // 尝试从URL提取文件名，否则使用默认名称
    const fileName = job.input?.image?.name
      ? `processed_${job.input.image.name}`
      : `white_background_${new Date(job.created_at).getTime()}.${job.input?.outputFormat || 'jpg'}`
    link.download = fileName
    link.target = '_blank'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    ElMessage.success('开始下载')
  } else {
    ElMessage.warning('无法找到下载链接')
  }
}

// 重试任务
const handleRetryJob = (job: ToolJob) => {
  ElMessageBox.confirm(
    '确定要重试这个任务吗？',
    '重试确认',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'info'
    }
  ).then(async () => {
    try {
      // 使用原始任务的数据重新提交
      if (job.input?.image) {
        // 设置上传的图片（模拟）
        uploadedImage.value = job.input.image

        // 设置配置参数
        Object.assign(configForm, {
          generateType: job.input.generateType || 'single',
          aspectRatio: job.input.aspectRatio || '1:1',
          quality: job.input.quality || '2k',
          outputFormat: job.input.outputFormat || 'png',
          modelId: job.input.modelId || null,
          backgroundColor: job.input.backgroundColor || '#FFFFFF',
          enableEdgeSmoothing: job.input.enableEdgeSmoothing !== false,
          keepShadows: job.input.keepShadows || false
        })

        // 跳转到第二步（配置参数）
        currentStep.value = 2

        ElMessage.success('已加载原始任务数据，请点击"开始处理"重新提交')
      } else {
        ElMessage.warning('无法读取原始任务数据')
      }
    } catch (error) {
      console.error('重试失败:', error)
      ElMessage.error('重试失败')
    }
  }).catch(() => {
    // 用户取消
  })
}

// 格式化文件大小
const formatFileSize = (bytes: number) => {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

// 格式化日期
const formatDate = (dateStr: string) => {
  const date = new Date(dateStr)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

// 格式化质量显示
const formatQualityDisplay = (quality: string) => {
  const qualityMap: Record<string, string> = {
    '1k': '1K',
    '2k': '2K',
    '4k': '4K'
  }
  return qualityMap[quality] || quality.toUpperCase()
}

// 获取任务状态标签类型
const getJobStatusTagType = (status: string) => {
  const typeMap: Record<string, string> = {
    'pending': 'info',
    'processing': 'warning',
    'completed': 'success',
    'failed': 'danger'
  }
  return typeMap[status] || ''
}

// 获取任务状态显示标签
const getJobStatusLabel = (status: string) => {
  const labelMap: Record<string, string> = {
    'pending': '等待中',
    'processing': '处理中',
    'completed': '已完成',
    'failed': '失败'
  }
  return labelMap[status] || status
}

// 加载可用模型
const loadAvailableModels = async () => {
  try {
    const response = await getModels()
    if (response.success) {
      const models = response.data.models as Model[]

      // 按厂商分组
      const vendorGroups = new Map<string, Model[]>()

      models.forEach(model => {
        // 只显示激活的图片到图片模型
        if (model.is_active && model.model_type === 'image-to-image') {
          const vendorName = model.vendor?.name || '未知厂商'
          if (!vendorGroups.has(vendorName)) {
            vendorGroups.set(vendorName, [])
          }
          vendorGroups.get(vendorName)!.push(model)
        }
      })

      // 转换为组件需要的数据结构
      availableModels.value = Array.from(vendorGroups.entries()).map(([vendor, models]) => ({
        vendor,
        models
      }))

      // 设置默认模型（使用工具配置中的默认模型或第一个可用模型）
      if (toolConfig.value.defaultModelId) {
        configForm.modelId = toolConfig.value.defaultModelId
      } else if (availableModels.value.length > 0) {
        const firstActiveModel = availableModels.value[0].models.find(m => m.is_active)
        if (firstActiveModel) {
          configForm.modelId = firstActiveModel.id
        }
      }
    } else {
      throw new Error(response.error || '加载模型失败')
    }
  } catch (error) {
    console.error('加载模型失败:', error)
    ElMessage.error('加载AI模型失败')
    // 提供默认模型选项
    availableModels.value = []
  }
}

// 加载历史记录
const loadHistory = async () => {
  try {
    // TODO: 实现获取用户历史记录的API
    // 目前暂时留空，因为后端尚未提供相关API
    // 可以调用类似 /api/users/me/jobs 或 /api/tools/{toolSlug}/jobs 的端点
    processedJobs.value = []
  } catch (error) {
    console.error('加载历史记录失败:', error)
  }
}

// 监听当前步骤变化
watch(currentStep, (newStep) => {
  if (newStep === 2 && !uploadedImage.value) {
    currentStep.value = 1
  }
})

// 初始化
onMounted(() => {
  loadAvailableModels()
  loadHistory()
})
</script>

<style scoped>
.product-white-background-tool {
  padding: 20px 0;
}

/* 工具介绍 */
.tool-intro {
  margin-bottom: 30px;
}

.tool-intro p {
  margin: 5px 0;
  line-height: 1.5;
}

/* 处理流程 */
.processing-flow {
  display: flex;
  flex-direction: column;
  gap: 40px;
  margin-bottom: 50px;
}

.step {
  opacity: 0.6;
  transition: opacity 0.3s ease;
}

.step.active {
  opacity: 1;
}

.step-header {
  display: flex;
  align-items: center;
  gap: 15px;
  margin-bottom: 20px;
}

.step-number {
  width: 36px;
  height: 36px;
  background-color: #409eff;
  color: white;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  font-size: 1.2rem;
}

.step.step-upload .step-number {
  background-color: #409eff;
}

.step.step-config .step-number {
  background-color: #67c23a;
}

.step.step-process .step-number {
  background-color: #e6a23c;
}

.step-title {
  margin: 0;
  font-size: 1.4rem;
  font-weight: 600;
  color: #333;
}

.step-content {
  background-color: white;
  border-radius: 8px;
  border: 1px solid #e4e7ed;
  padding: 30px;
}

.step-notice {
  text-align: center;
  padding: 30px;
}

/* 配置面板 */
.config-panel {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 40px;
}

.image-preview-section {
  grid-column: 1;
}

.parameters-section {
  grid-column: 2;
}

.section-title {
  font-size: 1.2rem;
  font-weight: 600;
  color: #333;
  margin-bottom: 20px;
  padding-bottom: 10px;
  border-bottom: 1px solid #e4e7ed;
}

/* 图片预览 */
.image-preview {
  background-color: #f8f9fa;
  border-radius: 8px;
  padding: 20px;
}

.preview-container {
  width: 100%;
  height: 300px;
  display: flex;
  align-items: center;
  justify-content: center;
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
}

.image-info {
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
  min-width: 60px;
}

.info-item .value {
  color: #333;
  word-break: break-all;
}

/* 表单提示 */
.form-tips {
  font-size: 0.8rem;
  color: #999;
  margin-top: 5px;
  line-height: 1.4;
}

/* 高级选项 */
.advanced-options {
  padding: 15px 0;
}

.advanced-option {
  display: flex;
  align-items: center;
  gap: 15px;
  margin-bottom: 15px;
  padding-bottom: 15px;
  border-bottom: 1px solid #f0f0f0;
}

.advanced-option:last-child {
  margin-bottom: 0;
  padding-bottom: 0;
  border-bottom: none;
}

.option-label {
  min-width: 100px;
  font-size: 0.9rem;
  color: #333;
}

.option-value {
  font-size: 0.85rem;
  color: #666;
  font-family: 'Monaco', 'Consolas', monospace;
}

.option-tips {
  font-size: 0.85rem;
  color: #999;
  flex: 1;
}

/* 处理面板 */
.process-panel {
  text-align: center;
}

.process-actions {
  display: flex;
  gap: 20px;
  justify-content: center;
  margin-bottom: 30px;
}

.process-tips {
  text-align: left;
  max-width: 600px;
  margin: 0 auto;
}

.process-tips ul {
  margin: 10px 0 0 20px;
  padding: 0;
}

.process-tips li {
  margin-bottom: 5px;
  line-height: 1.5;
}

/* 历史记录 */
.history-section {
  margin-top: 50px;
}

.job-params {
  font-size: 0.85rem;
  color: #666;
  line-height: 1.4;
}

/* 响应式设计 */
@media (max-width: 992px) {
  .config-panel {
    grid-template-columns: 1fr;
    gap: 30px;
  }

  .image-preview-section {
    grid-column: 1;
  }

  .parameters-section {
    grid-column: 1;
  }
}

@media (max-width: 768px) {
  .step-content {
    padding: 20px;
  }

  .preview-container {
    height: 200px;
  }

  .process-actions {
    flex-direction: column;
    gap: 15px;
  }

  .advanced-option {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }

  .option-label {
    min-width: auto;
  }
}
</style>