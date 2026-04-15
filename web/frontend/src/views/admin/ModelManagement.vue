<template>
  <div class="model-management">
    <div class="management-header">
      <h1 class="management-title">模型管理</h1>
      <p class="management-subtitle">管理AI模型配置和连接测试</p>
    </div>

    <!-- 模型列表 -->
    <el-card class="models-card" shadow="never">
      <template #header>
        <div class="card-header">
          <h3 class="card-title">模型列表</h3>
          <div class="card-actions">
            <el-button type="primary" @click="refreshModels">
              <el-icon><Refresh /></el-icon>
              刷新
            </el-button>
            <el-button type="success" @click="handleCreateModel">
              <el-icon><Plus /></el-icon>
              添加模型
            </el-button>
          </div>
        </div>
      </template>

      <el-table
        v-loading="loading"
        :data="models"
        style="width: 100%"
        stripe
        row-key="id"
      >
        <el-table-column prop="name" label="模型名称" width="200">
          <template #default="scope">
            <div class="model-name-cell">
              <div class="model-name">{{ scope.row.name }}</div>
              <div class="model-type">{{ getModelTypeLabel(scope.row.model_type) }}</div>
            </div>
          </template>
        </el-table-column>

        <el-table-column prop="vendor_name" label="厂商" width="150" />

        <el-table-column prop="api_endpoint" label="API端点" min-width="200">
          <template #default="scope">
            <div class="api-endpoint">
              {{ scope.row.api_endpoint || '未设置' }}
            </div>
          </template>
        </el-table-column>

        <el-table-column prop="is_active" label="状态" width="120">
          <template #default="scope">
            <el-tag :type="scope.row.is_active ? 'success' : 'danger'" size="small">
              {{ scope.row.is_active ? '已激活' : '已禁用' }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column prop="created_at" label="创建时间" width="180">
          <template #default="scope">
            {{ formatDate(scope.row.created_at) }}
          </template>
        </el-table-column>

        <el-table-column label="操作" width="240" fixed="right">
          <template #default="scope">
            <el-button
              type="primary"
              link
              size="small"
              @click="handleTestConnection(scope.row)"
              :loading="scope.row.testing"
            >
              测试连接
            </el-button>
            <el-button
              type="info"
              link
              size="small"
              @click="handleEditModel(scope.row)"
            >
              编辑
            </el-button>
            <el-button
              type="danger"
              link
              size="small"
              @click="handleDeleteModel(scope.row)"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 添加/编辑模型对话框 -->
    <el-dialog
      v-model="editDialogVisible"
      :title="editDialogTitle"
      width="700px"
      @close="handleCloseDialog"
    >
      <el-form
        ref="editFormRef"
        :model="editForm"
        label-width="120px"
        :rules="editFormRules"
      >
        <el-form-item label="模型名称" prop="name">
          <el-input v-model="editForm.name" placeholder="请输入模型名称" />
        </el-form-item>

        <el-form-item label="厂商" prop="vendor_id">
          <el-select
            v-model="editForm.vendor_id"
            placeholder="请选择厂商"
            filterable
            style="width: 100%"
          >
            <el-option
              v-for="vendor in vendors"
              :key="vendor.id"
              :label="vendor.name"
              :value="vendor.id"
            />
          </el-select>
        </el-form-item>

        <el-form-item label="模型类型" prop="model_type">
          <el-select v-model="editForm.model_type" placeholder="请选择模型类型">
            <el-option label="文生图" value="text-to-image" />
            <el-option label="图生文" value="image-to-text" />
            <el-option label="图生图" value="image-to-image" />
          </el-select>
        </el-form-item>

        <el-form-item label="API端点" prop="api_endpoint">
          <el-input
            v-model="editForm.api_endpoint"
            placeholder="请输入API端点URL"
          />
        </el-form-item>

        <el-form-item label="API密钥" prop="api_key">
          <el-input
            v-model="editForm.api_key"
            type="password"
            :placeholder="currentModelId ? '已设置密钥（留空不修改）' : '请输入API密钥'"
            show-password
          />
          <div class="form-tips">
            为了安全，密钥会加密存储。出于安全考虑，编辑时不显示已保存的密钥。如果不修改请留空。
          </div>
        </el-form-item>

        <el-form-item label="激活状态" prop="is_active">
          <el-switch v-model="editForm.is_active" />
          <span class="form-switch-label">
            {{ editForm.is_active ? '已激活' : '已禁用' }}
          </span>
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
            支持JSON格式配置，包括：默认参数、请求头、超时设置等
          </div>
        </el-form-item>
      </el-form>

      <template #footer>
        <span class="dialog-footer">
          <el-button @click="editDialogVisible = false">取消</el-button>
          <el-button
            type="primary"
            :loading="editLoading"
            @click="handleSaveModel"
          >
            {{ editDialogTitle.includes('添加') ? '创建' : '保存' }}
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
import { getModels, getModelById, testModelConnection, createModel, updateModel, deleteModel } from '@/utils/api'
import { getVendors } from '@/utils/api'
import type { Model, Vendor } from '@/types/model'

interface ModelItem extends Model {
  vendor_name?: string
  testing?: boolean
}

const models = ref<ModelItem[]>([])
const vendors = ref<Vendor[]>([])
const loading = ref(false)
const editDialogVisible = ref(false)
const editLoading = ref(false)
const currentModelId = ref<number | null>(null)
const editFormRef = ref<FormInstance>()

// 编辑表单数据
const editForm = reactive({
  name: '',
  vendor_id: null as number | null,
  model_type: 'text-to-image',
  api_endpoint: '',
  api_key: '',
  is_active: true,
  config: {} as any,
  configJson: ''
})

// 表单验证规则
const editFormRules: FormRules = {
  name: [
    { required: true, message: '请输入模型名称', trigger: 'blur' },
    { min: 2, max: 100, message: '长度在 2 到 100 个字符', trigger: 'blur' }
  ],
  vendor_id: [
    { required: true, message: '请选择厂商', trigger: 'change' }
  ],
  model_type: [
    { required: true, message: '请选择模型类型', trigger: 'change' }
  ],
  api_endpoint: [
    { required: true, message: '请输入API端点', trigger: 'blur' },
    { type: 'url', message: '请输入有效的URL地址', trigger: 'blur' }
  ]
}

// 计算对话框标题
const editDialogTitle = computed(() => {
  return currentModelId.value ? '编辑模型' : '添加模型'
})

// 获取模型类型显示标签
const getModelTypeLabel = (modelType: string) => {
  const labelMap: Record<string, string> = {
    'text-to-image': '文生图',
    'image-to-text': '图生文',
    'image-to-image': '图生图'
  }
  return labelMap[modelType] || modelType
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

// 获取模型列表
const fetchModels = async () => {
  loading.value = true
  try {
    const response = await getModels()
    if (response.success) {
      models.value = response.data.models.map((model: Model) => ({
        ...model,
        testing: false
      }))
    }
  } catch (error) {
    console.error('获取模型列表失败:', error)
    ElMessage.error('获取模型列表失败')
  } finally {
    loading.value = false
  }
}

// 获取厂商列表
const fetchVendors = async () => {
  try {
    const response = await getVendors()
    if (response.success) {
      vendors.value = response.data.vendors
    }
  } catch (error) {
    console.error('获取厂商列表失败:', error)
    ElMessage.error('获取厂商列表失败')
  }
}

// 刷新模型列表
const refreshModels = () => {
  fetchModels()
  fetchVendors()
  ElMessage.success('模型列表已刷新')
}

// 测试模型连接
const handleTestConnection = async (model: ModelItem) => {
  model.testing = true
  try {
    const response = await testModelConnection(model.id)
    if (response.success) {
      ElMessage.success('连接测试成功')
    } else {
      ElMessage.error(`连接测试失败: ${response.message || '未知错误'}`)
    }
  } catch (error: any) {
    console.error('测试连接失败:', error)
    ElMessage.error(`连接测试失败: ${error.error || error.message}`)
  } finally {
    model.testing = false
  }
}

// 添加新模型
const handleCreateModel = () => {
  currentModelId.value = null
  resetEditForm()
  editDialogVisible.value = true
}

// 编辑模型
const handleEditModel = async (model: ModelItem) => {
  currentModelId.value = model.id
  try {
    const response = await getModelById(model.id)
    if (response.success) {
      const modelData = response.data.model
      editForm.name = modelData.name
      editForm.vendor_id = modelData.vendor_id
      editForm.model_type = modelData.model_type
      editForm.api_endpoint = modelData.api_endpoint || ''
      editForm.api_key = '' // 不显示实际密钥
      editForm.is_active = Boolean(modelData.is_active)
      editForm.config = modelData.config || {}
      editForm.configJson = modelData.config ? JSON.stringify(modelData.config, null, 2) : ''
      editDialogVisible.value = true
    }
  } catch (error) {
    console.error('获取模型详情失败:', error)
    ElMessage.error('获取模型详情失败')
  }
}

// 删除模型
const handleDeleteModel = (model: ModelItem) => {
  ElMessageBox.confirm(
    `确定要删除模型 "${model.name}" 吗？此操作不可恢复。`,
    '删除确认',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(async () => {
    try {
      await deleteModel(model.id)
      ElMessage.success('模型删除成功')
      refreshModels() // 刷新模型列表
    } catch (error) {
      console.error('删除模型失败:', error)
      ElMessage.error('删除模型失败')
    }
  }).catch(() => {
    // 用户取消
  })
}

// 重置编辑表单
const resetEditForm = () => {
  editForm.name = ''
  editForm.vendor_id = null
  editForm.model_type = 'text-to-image'
  editForm.api_endpoint = ''
  editForm.api_key = ''
  editForm.is_active = true
  editForm.config = {}
  editForm.configJson = ''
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

// 保存模型
const handleSaveModel = async () => {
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
    // 准备模型数据
    const modelData: any = {
      vendor_id: editForm.vendor_id!,
      name: editForm.name,
      model_type: editForm.model_type,
      api_endpoint: editForm.api_endpoint,
      is_active: editForm.is_active
    }

    // 如果配置JSON有效，则添加配置
    if (editForm.configJson.trim()) {
      modelData.config = JSON.parse(editForm.configJson)
    }

    // 如果API密钥不为空，则添加（编辑时留空表示不修改）
    if (editForm.api_key.trim()) {
      modelData.api_key = editForm.api_key
    }

    if (currentModelId.value) {
      // 更新现有模型
      await updateModel(currentModelId.value, modelData)
      ElMessage.success('模型更新成功')
    } else {
      // 创建新模型 - API密钥必填
      if (!editForm.api_key.trim()) {
        ElMessage.error('创建模型时API密钥不能为空')
        return
      }
      modelData.api_key = editForm.api_key
      await createModel(modelData)
      ElMessage.success('模型创建成功')
    }

    editDialogVisible.value = false
    refreshModels()
  } catch (error) {
    console.error('保存模型失败:', error)
    ElMessage.error('保存模型失败')
  } finally {
    editLoading.value = false
  }
}

// 关闭对话框
const handleCloseDialog = () => {
  editFormRef.value?.resetFields()
  currentModelId.value = null
}

// 初始化加载
onMounted(() => {
  fetchModels()
  fetchVendors()
})
</script>

<style scoped>
.model-management {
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

.models-card {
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

.model-name-cell {
  display: flex;
  flex-direction: column;
}

.model-name {
  font-weight: 500;
  color: #333;
}

.model-type {
  font-size: 0.8rem;
  color: #666;
  margin-top: 2px;
}

.api-endpoint {
  font-family: 'Monaco', 'Consolas', monospace;
  font-size: 0.9rem;
  color: #666;
  word-break: break-all;
}

.form-tips {
  font-size: 0.8rem;
  color: #999;
  margin-top: 4px;
}

.form-switch-label {
  margin-left: 8px;
  color: #666;
  font-size: 0.9rem;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .model-management {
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