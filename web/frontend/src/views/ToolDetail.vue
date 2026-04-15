<template>
  <div class="tool-detail">
    <!-- 加载状态 -->
    <div v-if="loading" class="loading-container">
      <el-skeleton :rows="6" animated />
    </div>

    <!-- 工具未找到 -->
    <div v-else-if="!tool" class="not-found">
      <el-result
        icon="warning"
        title="工具未找到"
        sub-title="抱歉，请求的工具不存在或已被禁用"
      >
        <template #extra>
          <el-button type="primary" @click="$router.push('/')">
            返回首页
          </el-button>
        </template>
      </el-result>
    </div>

    <!-- 工具内容 -->
    <div v-else class="tool-content">
      <!-- 工具头部 -->
      <div class="tool-header">
        <div class="tool-header-content">
          <h1 class="tool-title">{{ tool.name }}</h1>
          <p class="tool-description">{{ tool.description || '暂无描述' }}</p>
        </div>
        <div class="tool-header-actions">
          <el-button type="info" :icon="Refresh" @click="refreshTool">
            刷新
          </el-button>
          <el-button
            v-if="$route.name === 'tool-detail'"
            type="primary"
            :icon="Setting"
            @click="goToToolConfig"
          >
            配置工具
          </el-button>
        </div>
      </div>

      <!-- 动态加载工具组件 -->
      <div class="tool-component-container">
        <component
          v-if="toolComponent"
          :is="toolComponent"
          :tool="tool"
          @processing="handleProcessing"
          @completed="handleCompleted"
        />
        <div v-else class="component-not-found">
          <el-result
            icon="warning"
            title="组件未实现"
            sub-title="该工具的客户端组件尚未实现"
          />
        </div>
      </div>

      <!-- 处理进度模态框 -->
      <el-dialog
        v-model="showProgressDialog"
        :title="progressDialogTitle"
        width="500px"
        :close-on-click-modal="false"
        :close-on-press-escape="false"
        :show-close="false"
      >
        <div class="progress-dialog-content">
          <div class="progress-info">
            <el-progress
              :percentage="progressPercentage"
              :status="progressStatus"
              :stroke-width="10"
              :text-inside="true"
            />
            <div class="progress-message">
              {{ progressMessage }}
            </div>
          </div>

          <div v-if="currentJob" class="job-info">
            <div class="job-info-item">
              <span class="label">任务ID：</span>
              <span class="value">{{ currentJob.id }}</span>
            </div>
            <div class="job-info-item">
              <span class="label">创建时间：</span>
              <span class="value">{{ formatDate(currentJob.created_at) }}</span>
            </div>
            <div v-if="currentJob.processingTime" class="job-info-item">
              <span class="label">处理时间：</span>
              <span class="value">{{ currentJob.processingTime }}秒</span>
            </div>
          </div>
        </div>

        <template #footer>
          <el-button
            v-if="progressStatus === 'success'"
            type="primary"
            @click="showProgressDialog = false"
          >
            完成
          </el-button>
          <el-button
            v-else-if="progressStatus === 'exception'"
            type="primary"
            @click="showProgressDialog = false"
          >
            关闭
          </el-button>
          <el-button
            v-else
            :loading="canceling"
            :disabled="!currentJob"
            @click="handleCancelJob"
          >
            取消处理
          </el-button>
        </template>
      </el-dialog>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Refresh, Setting } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { getToolBySlug } from '@/utils/api'
import type { Tool, ToolJob } from '@/types/tool'

const route = useRoute()
const router = useRouter()

const loading = ref(true)
const tool = ref<Tool | null>(null)
const toolComponent = ref<any>(null)
const showProgressDialog = ref(false)
const currentJob = ref<ToolJob | null>(null)
const canceling = ref(false)

// 进度相关
const progressPercentage = ref(0)
const progressMessage = ref('正在处理...')
const progressStatus = ref<'success' | 'exception' | ''>('')

// 计算对话框标题
const progressDialogTitle = computed(() => {
  if (!tool.value) return '处理进度'
  return `正在处理 - ${tool.value.name}`
})

// 监听路由参数变化
watch(
  () => route.params.slug,
  (newSlug) => {
    if (newSlug) {
      loadTool(newSlug as string)
    }
  }
)

// 加载工具信息
const loadTool = async (slug: string) => {
  loading.value = true
  try {
    const response = await getToolBySlug(slug)
    if (response.success) {
      tool.value = response.data.tool
      loadToolComponent(slug)
    } else {
      tool.value = null
      toolComponent.value = null
      ElMessage.error('工具加载失败')
    }
  } catch (error) {
    console.error('加载工具失败:', error)
    tool.value = null
    toolComponent.value = null
    ElMessage.error('工具加载失败')
  } finally {
    loading.value = false
  }
}

// 动态加载工具组件
const loadToolComponent = (slug: string) => {
  try {
    // 根据工具slug动态导入组件
    const componentName = slug.toLowerCase().replace(/-/g, '')
    import(`@/components/tools/${slug}/index.vue`)
      .then(module => {
        toolComponent.value = module.default
      })
      .catch(error => {
        console.warn(`工具组件 ${slug} 未找到:`, error)
        toolComponent.value = null
      })
  } catch (error) {
    console.error('加载工具组件失败:', error)
    toolComponent.value = null
  }
}

// 刷新工具信息
const refreshTool = () => {
  if (route.params.slug) {
    loadTool(route.params.slug as string)
  }
}

// 跳转到工具配置页面
const goToToolConfig = () => {
  router.push({
    name: 'admin-tools',
    query: { edit: tool.value?.id }
  })
}

// 处理开始事件
const handleProcessing = (job: ToolJob) => {
  currentJob.value = job
  progressPercentage.value = 30
  progressMessage.value = '正在上传图片...'
  progressStatus.value = ''
  showProgressDialog.value = true
}

// 处理完成事件
const handleCompleted = (result: any) => {
  if (result.success) {
    progressPercentage.value = 100
    progressMessage.value = '处理完成！'
    progressStatus.value = 'success'

    // 自动关闭对话框
    setTimeout(() => {
      showProgressDialog.value = false
      progressPercentage.value = 0
      currentJob.value = null
    }, 2000)
  } else {
    progressPercentage.value = 0
    progressMessage.value = `处理失败: ${result.error || '未知错误'}`
    progressStatus.value = 'exception'
  }
}

// 取消任务
const handleCancelJob = async () => {
  if (!currentJob.value) return

  canceling.value = true
  try {
    // TODO: 实现取消任务的API调用
    ElMessage.info('任务取消功能暂未实现')
    showProgressDialog.value = false
    currentJob.value = null
    progressPercentage.value = 0
    progressStatus.value = ''
  } catch (error) {
    console.error('取消任务失败:', error)
    ElMessage.error('取消任务失败')
  } finally {
    canceling.value = false
  }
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

// 初始化加载
onMounted(() => {
  if (route.params.slug) {
    loadTool(route.params.slug as string)
  }
})
</script>

<style scoped>
.tool-detail {
  min-height: calc(100vh - 64px);
  background-color: #f8f9fa;
}

.loading-container {
  padding: 60px 20px;
  max-width: 800px;
  margin: 0 auto;
}

.not-found {
  padding: 80px 20px;
  max-width: 600px;
  margin: 0 auto;
}

.tool-content {
  max-width: 1400px;
  margin: 0 auto;
  padding: 24px;
}

/* 工具头部 */
.tool-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 32px;
  padding-bottom: 24px;
  border-bottom: 1px solid #e4e7ed;
}

.tool-header-content {
  flex: 1;
}

.tool-title {
  font-size: 2rem;
  font-weight: 700;
  color: #333;
  margin-bottom: 12px;
}

.tool-description {
  font-size: 1.1rem;
  color: #666;
  line-height: 1.5;
  margin: 0;
}

.tool-header-actions {
  display: flex;
  gap: 12px;
  align-items: flex-start;
}

/* 工具组件容器 */
.tool-component-container {
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.05);
  padding: 32px;
  min-height: 400px;
}

.component-not-found {
  padding: 60px 20px;
  text-align: center;
}

/* 进度对话框 */
.progress-dialog-content {
  padding: 20px 0;
}

.progress-info {
  margin-bottom: 30px;
}

.progress-message {
  margin-top: 15px;
  text-align: center;
  color: #666;
  font-size: 0.95rem;
}

.job-info {
  background-color: #f8f9fa;
  border-radius: 6px;
  padding: 20px;
  margin-top: 20px;
}

.job-info-item {
  display: flex;
  margin-bottom: 8px;
  font-size: 0.9rem;
}

.job-info-item:last-child {
  margin-bottom: 0;
}

.job-info-item .label {
  color: #666;
  min-width: 100px;
}

.job-info-item .value {
  color: #333;
  font-family: 'Monaco', 'Consolas', monospace;
  word-break: break-all;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .tool-content {
    padding: 16px;
  }

  .tool-header {
    flex-direction: column;
    gap: 20px;
  }

  .tool-header-actions {
    width: 100%;
    justify-content: flex-end;
  }

  .tool-title {
    font-size: 1.5rem;
  }

  .tool-description {
    font-size: 1rem;
  }

  .tool-component-container {
    padding: 20px;
  }
}
</style>