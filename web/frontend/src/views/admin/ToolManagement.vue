<template>
  <div class="tool-management">
    <div class="management-header">
      <h1 class="management-title">工具管理</h1>
      <p class="management-subtitle">管理图片处理工具的启用状态和配置</p>
    </div>

    <!-- 工具列表 -->
    <el-card class="tools-card" shadow="never">
      <template #header>
        <div class="card-header">
          <h3 class="card-title">工具列表</h3>
          <div class="card-actions">
            <el-button type="primary" @click="refreshTools">
              <el-icon><Refresh /></el-icon>
              刷新
            </el-button>
            <el-button type="success" @click="handleCreateTool">
              <el-icon><Plus /></el-icon>
              添加工具
            </el-button>
          </div>
        </div>
      </template>

      <el-table
        v-loading="loading"
        :data="tools"
        style="width: 100%"
        stripe
        row-key="id"
      >
        <el-table-column prop="name" label="工具名称" width="180">
          <template #default="scope">
            <div class="tool-name-cell">
              <div class="tool-name">{{ scope.row.name }}</div>
              <div class="tool-slug">/{{ scope.row.slug }}</div>
            </div>
          </template>
        </el-table-column>

        <el-table-column prop="description" label="描述" min-width="200" />

        <el-table-column prop="tool_type" label="工具类型" width="120">
          <template #default="scope">
            <el-tag :type="getToolTypeTagType(scope.row.tool_type)" size="small">
              {{ getToolTypeLabel(scope.row.tool_type) }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column prop="is_enabled" label="状态" width="100">
          <template #default="scope">
            <el-switch
              v-model="scope.row.is_enabled"
              :loading="scope.row.statusLoading"
              @click="handleToggleStatus(scope.row)"
            />
          </template>
        </el-table-column>

        <el-table-column prop="usage_count" label="使用次数" width="120">
          <template #default="scope">
            {{ scope.row.usage_count || 0 }} 次
          </template>
        </el-table-column>

        <el-table-column prop="created_at" label="创建时间" width="180">
          <template #default="scope">
            {{ formatDate(scope.row.created_at) }}
          </template>
        </el-table-column>

        <el-table-column label="操作" width="180" fixed="right">
          <template #default="scope">
            <el-button
              type="primary"
              link
              size="small"
              @click="handleEditTool(scope.row)"
            >
              编辑配置
            </el-button>
            <el-button
              type="info"
              link
              size="small"
              @click="handleViewTool(scope.row)"
            >
              查看详情
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 编辑工具配置对话框 -->
    <el-dialog
      v-model="editDialogVisible"
      :title="editDialogTitle"
      width="600px"
      @close="handleCloseDialog"
    >
      <el-form
        ref="editFormRef"
        :model="editForm"
        label-width="120px"
        :rules="editFormRules"
      >
        <el-form-item label="工具名称" prop="name">
          <el-input v-model="editForm.name" placeholder="请输入工具名称" />
        </el-form-item>

        <el-form-item label="工具标识" prop="slug">
          <el-input v-model="editForm.slug" placeholder="请输入工具标识（英文字母、数字、中划线）">
            <template #prepend>/</template>
          </el-input>
        </el-form-item>

        <el-form-item label="工具描述" prop="description">
          <el-input
            v-model="editForm.description"
            type="textarea"
            :rows="3"
            placeholder="请输入工具描述"
          />
        </el-form-item>

        <el-form-item label="工具类型" prop="tool_type">
          <el-select v-model="editForm.tool_type" placeholder="请选择工具类型">
            <el-option label="图片处理" value="image" />
            <el-option label="文生图" value="text-to-image" />
            <el-option label="图生文" value="image-to-text" />
            <el-option label="视频处理" value="video" />
          </el-select>
        </el-form-item>

        <el-form-item label="配置参数" prop="config">
          <el-input
            v-model="editForm.configJson"
            type="textarea"
            :rows="6"
            placeholder="请输入JSON格式的配置参数"
            @input="handleConfigInput"
          />
          <div class="form-tips">
            支持JSON格式配置，包括：默认参数、可用模型、使用限制等
          </div>
        </el-form-item>
      </el-form>

      <template #footer>
        <span class="dialog-footer">
          <el-button @click="editDialogVisible = false">取消</el-button>
          <el-button
            type="primary"
            :loading="editLoading"
            @click="handleSaveTool"
          >
            {{ editButtonText }}
          </el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, reactive, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus/es/components/form'
import { Refresh, Plus } from '@element-plus/icons-vue'
import { getTools, updateToolStatus, updateToolConfig, createTool, updateTool } from '@/utils/api'
import type { Tool } from '@/types/tool'

interface ToolItem extends Tool {
  statusLoading?: boolean
}

const tools = ref<ToolItem[]>([])
const loading = ref(false)
const editDialogVisible = ref(false)
const editLoading = ref(false)
const currentTool = ref<ToolItem | null>(null)
const editFormRef = ref<FormInstance>()

// 编辑表单数据
const editForm = reactive({
  name: '',
  slug: '',
  description: '',
  tool_type: 'image',
  config: {} as any,
  configJson: ''
})

// 表单验证规则
const editFormRules: FormRules = {
  name: [
    { required: true, message: '请输入工具名称', trigger: 'blur' },
    { min: 2, max: 50, message: '长度在 2 到 50 个字符', trigger: 'blur' }
  ],
  slug: [
    { required: true, message: '请输入工具标识', trigger: 'blur' },
    { pattern: /^[a-z0-9\-]+$/, message: '只能包含小写字母、数字和中划线', trigger: 'blur' }
  ],
  description: [
    { required: true, message: '请输入工具描述', trigger: 'blur' }
  ],
  tool_type: [
    { required: true, message: '请选择工具类型', trigger: 'change' }
  ]
}

// 计算对话框标题
const editDialogTitle = computed(() => {
  return currentTool.value ? `编辑配置 - ${currentTool.value.name}` : '添加新工具'
})

// 计算按钮文本
const editButtonText = computed(() => {
  return currentTool.value ? '保存配置' : '创建'
})

// 获取工具类型标签样式
const getToolTypeTagType = (toolType: string) => {
  const typeMap: Record<string, string> = {
    'image': 'primary',
    'text-to-image': 'success',
    'image-to-text': 'warning',
    'video': 'danger'
  }
  return typeMap[toolType] || ''
}

// 获取工具类型显示标签
const getToolTypeLabel = (toolType: string) => {
  const labelMap: Record<string, string> = {
    'image': '图片处理',
    'text-to-image': '文生图',
    'image-to-text': '图生文',
    'video': '视频处理'
  }
  return labelMap[toolType] || toolType
}

// 格式化日期
const formatDate = (dateStr: string) => {
  const date = new Date(dateStr)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  })
}

// 获取工具列表
const fetchTools = async () => {
  loading.value = true
  try {
    const response = await getTools()
    if (response.success) {
      tools.value = response.data.tools.map((tool: Tool) => ({
        ...tool,
        statusLoading: false
      }))
    }
  } catch (error) {
    console.error('获取工具列表失败:', error)
    ElMessage.error('获取工具列表失败')
  } finally {
    loading.value = false
  }
}

// 刷新工具列表
const refreshTools = () => {
  fetchTools()
  ElMessage.success('工具列表已刷新')
}

// 切换工具启用状态
const handleToggleStatus = async (tool: ToolItem) => {
  tool.statusLoading = true
  try {
    await updateToolStatus(tool.id, tool.is_enabled)
    ElMessage.success(tool.is_enabled ? '工具已启用' : '工具已禁用')
  } catch (error) {
    console.error('更新工具状态失败:', error)
    ElMessage.error('更新状态失败')
    // 回滚状态
    tool.is_enabled = !tool.is_enabled
  } finally {
    tool.statusLoading = false
  }
}

// 编辑工具配置
const handleEditTool = (tool: ToolItem) => {
  currentTool.value = tool
  editForm.name = tool.name
  editForm.slug = tool.slug
  editForm.description = tool.description || ''
  editForm.tool_type = tool.tool_type || 'image'
  editForm.config = tool.config || {}
  editForm.configJson = tool.config ? JSON.stringify(tool.config, null, 2) : ''
  editDialogVisible.value = true
}

// 查看工具详情
const handleViewTool = (tool: ToolItem) => {
  ElMessageBox.alert(
    `<div>
      <h4>工具详情</h4>
      <p><strong>名称：</strong>${tool.name}</p>
      <p><strong>标识：</strong>/${tool.slug}</p>
      <p><strong>描述：</strong>${tool.description || '无'}</p>
      <p><strong>工具类型：</strong>${getToolTypeLabel(tool.tool_type)} (${tool.tool_type})</p>
      <p><strong>状态：</strong>${tool.is_enabled ? '已启用' : '已禁用'}</p>
      <p><strong>使用次数：</strong>${tool.usage_count || 0} 次</p>
      <p><strong>创建时间：</strong>${formatDate(tool.created_at)}</p>
      <p><strong>配置：</strong></p>
      <pre style="max-height: 200px; overflow: auto;">${tool.config ? JSON.stringify(tool.config, null, 2) : '{}'}</pre>
    </div>`,
    '工具详情',
    {
      dangerouslyUseHTMLString: true,
      customClass: 'tool-detail-dialog',
      confirmButtonText: '关闭'
    }
  )
}

// 添加新工具
const handleCreateTool = () => {
  currentTool.value = null
  resetEditForm()
  editDialogVisible.value = true
}

// 处理配置输入
const handleConfigInput = (value: string) => {
  try {
    if (value.trim()) {
      editForm.config = JSON.parse(value)
    } else {
      editForm.config = {}
    }
  } catch (error) {
    // JSON解析失败，暂时不更新config对象
  }
}

// 保存工具（创建或更新）
const handleSaveTool = async () => {
  if (!editFormRef.value) return

  // 验证表单
  const valid = await editFormRef.value.validate()
  if (!valid) return

  // 验证JSON配置
  try {
    if (editForm.configJson.trim()) {
      JSON.parse(editForm.configJson)
    }
  } catch (error) {
    ElMessage.error('配置参数必须是有效的JSON格式')
    return
  }

  editLoading.value = true
  try {
    // 准备工具数据
    const toolData: any = {
      name: editForm.name,
      slug: editForm.slug,
      description: editForm.description,
      tool_type: editForm.tool_type
    }

    // 添加配置（如果存在）
    if (Object.keys(editForm.config).length > 0) {
      toolData.config = editForm.config
    }

    if (currentTool.value) {
      // 更新现有工具
      await updateTool(currentTool.value.id, toolData)
      ElMessage.success('工具更新成功')
    } else {
      // 创建新工具
      await createTool(toolData)
      ElMessage.success('工具创建成功')
    }

    editDialogVisible.value = false
    refreshTools()
  } catch (error) {
    console.error('保存工具失败:', error)
    ElMessage.error('保存工具失败')
  } finally {
    editLoading.value = false
  }
}

// 重置编辑表单
const resetEditForm = () => {
  editForm.name = ''
  editForm.slug = ''
  editForm.description = ''
  editForm.tool_type = 'image'
  editForm.config = {}
  editForm.configJson = ''
}

// 关闭对话框
const handleCloseDialog = () => {
  editFormRef.value?.resetFields()
  currentTool.value = null
}

// 初始化加载
onMounted(() => {
  fetchTools()
})
</script>

<style scoped>
.tool-management {
  padding: 24px;
  max-width: 1400px;
  margin: 0 auto;
}

.management-header {
  margin-bottom: 32px;
}

.management-title {
  font-size: 2rem;
  font-weight: 700;
  color: #333;
  margin-bottom: 8px;
}

.management-subtitle {
  color: #666;
  font-size: 1rem;
}

.tools-card {
  margin-bottom: 32px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-title {
  margin: 0;
  font-size: 1.2rem;
  font-weight: 600;
}

.card-actions {
  display: flex;
  gap: 12px;
}

.tool-name-cell {
  display: flex;
  flex-direction: column;
}

.tool-name {
  font-weight: 500;
  color: #333;
}

.tool-slug {
  font-size: 0.8rem;
  color: #666;
  margin-top: 2px;
}

.form-tips {
  font-size: 0.8rem;
  color: #999;
  margin-top: 4px;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .tool-management {
    padding: 16px;
  }

  .management-title {
    font-size: 1.5rem;
  }

  .card-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 16px;
  }

  .card-actions {
    width: 100%;
    justify-content: flex-end;
  }
}
</style>