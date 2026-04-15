<template>
  <div class="vendor-management">
    <div class="management-header">
      <h1 class="management-title">厂商管理</h1>
      <p class="management-subtitle">管理AI模型厂商信息</p>
    </div>

    <!-- 厂商列表 -->
    <el-card class="vendors-card" shadow="never">
      <template #header>
        <div class="card-header">
          <h3 class="card-title">厂商列表</h3>
          <div class="card-actions">
            <el-button type="primary" @click="refreshVendors">
              <el-icon><Refresh /></el-icon>
              刷新
            </el-button>
            <el-button type="success" @click="handleCreateVendor">
              <el-icon><Plus /></el-icon>
              添加厂商
            </el-button>
          </div>
        </div>
      </template>

      <el-table
        v-loading="loading"
        :data="vendors"
        style="width: 100%"
        stripe
        row-key="id"
      >
        <el-table-column prop="name" label="厂商名称" width="200" />

        <el-table-column prop="description" label="描述" min-width="200">
          <template #default="scope">
            <div class="description-cell">
              {{ scope.row.description || '暂无描述' }}
            </div>
          </template>
        </el-table-column>

        <el-table-column prop="website" label="官网" width="200">
          <template #default="scope">
            <div v-if="scope.row.website" class="website-cell">
              <el-link :href="scope.row.website" target="_blank" type="primary">
                {{ formatWebsite(scope.row.website) }}
              </el-link>
            </div>
            <div v-else class="website-cell">
              未设置
            </div>
          </template>
        </el-table-column>

        <el-table-column prop="created_at" label="创建时间" width="180">
          <template #default="scope">
            {{ formatDate(scope.row.created_at) }}
          </template>
        </el-table-column>

        <el-table-column label="操作" width="200" fixed="right">
          <template #default="scope">
            <el-button
              type="primary"
              link
              size="small"
              @click="handleEditVendor(scope.row)"
            >
              编辑
            </el-button>
            <el-button
              type="info"
              link
              size="small"
              @click="handleViewVendor(scope.row)"
            >
              查看详情
            </el-button>
            <el-button
              type="danger"
              link
              size="small"
              @click="handleDeleteVendor(scope.row)"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 添加/编辑厂商对话框 -->
    <el-dialog
      v-model="editDialogVisible"
      :title="editDialogTitle"
      width="600px"
      @close="handleCloseDialog"
    >
      <el-form
        ref="editFormRef"
        :model="editForm"
        label-width="100px"
        :rules="editFormRules"
      >
        <el-form-item label="厂商名称" prop="name">
          <el-input v-model="editForm.name" placeholder="请输入厂商名称（如：百度、腾讯、阿里云等）" />
        </el-form-item>

        <el-form-item label="描述" prop="description">
          <el-input
            v-model="editForm.description"
            type="textarea"
            :rows="3"
            placeholder="请输入厂商描述（可选）"
          />
        </el-form-item>

        <el-form-item label="官方网站" prop="website">
          <el-input
            v-model="editForm.website"
            placeholder="请输入官方网站URL（可选）"
          />
        </el-form-item>
      </el-form>

      <template #footer>
        <span class="dialog-footer">
          <el-button @click="editDialogVisible = false">取消</el-button>
          <el-button
            type="primary"
            :loading="editLoading"
            @click="handleSaveVendor"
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
import { getVendors, createVendor, updateVendor, deleteVendor } from '@/utils/api'
import type { Vendor } from '@/types/model'

const vendors = ref<Vendor[]>([])
const loading = ref(false)
const editDialogVisible = ref(false)
const editLoading = ref(false)
const currentVendorId = ref<number | null>(null)
const editFormRef = ref<FormInstance>()

// 编辑表单数据
const editForm = reactive({
  name: '',
  description: '',
  website: ''
})

// 表单验证规则
const editFormRules: FormRules = {
  name: [
    { required: true, message: '请输入厂商名称', trigger: 'blur' },
    { min: 2, max: 100, message: '长度在 2 到 100 个字符', trigger: 'blur' }
  ],
  website: [
    { type: 'url', message: '请输入有效的URL地址', trigger: 'blur' }
  ]
}

// 计算对话框标题
const editDialogTitle = computed(() => {
  return currentVendorId.value ? '编辑厂商' : '添加厂商'
})

// 格式化网站URL显示
const formatWebsite = (url: string) => {
  try {
    const urlObj = new URL(url)
    return urlObj.hostname
  } catch {
    return url.length > 30 ? url.substring(0, 30) + '...' : url
  }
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

// 获取厂商列表
const fetchVendors = async () => {
  loading.value = true
  try {
    const response = await getVendors()
    if (response.success) {
      vendors.value = response.data.vendors
    }
  } catch (error) {
    console.error('获取厂商列表失败:', error)
    ElMessage.error('获取厂商列表失败')
  } finally {
    loading.value = false
  }
}

// 刷新厂商列表
const refreshVendors = () => {
  fetchVendors()
  ElMessage.success('厂商列表已刷新')
}

// 添加新厂商
const handleCreateVendor = () => {
  currentVendorId.value = null
  resetEditForm()
  editDialogVisible.value = true
}

// 编辑厂商
const handleEditVendor = (vendor: Vendor) => {
  currentVendorId.value = vendor.id
  editForm.name = vendor.name
  editForm.description = vendor.description || ''
  editForm.website = vendor.website || ''
  editDialogVisible.value = true
}

// 查看厂商详情
const handleViewVendor = (vendor: Vendor) => {
  ElMessageBox.alert(
    `<div>
      <h4>厂商详情</h4>
      <p><strong>名称：</strong>${vendor.name}</p>
      <p><strong>描述：</strong>${vendor.description || '无'}</p>
      <p><strong>官方网站：</strong>${vendor.website ? `<a href="${vendor.website}" target="_blank">${vendor.website}</a>` : '未设置'}</p>
      <p><strong>创建时间：</strong>${formatDate(vendor.created_at)}</p>
      <p><strong>更新时间：</strong>${formatDate(vendor.updated_at)}</p>
    </div>`,
    '厂商详情',
    {
      dangerouslyUseHTMLString: true,
      customClass: 'vendor-detail-dialog',
      confirmButtonText: '关闭'
    }
  )
}

// 删除厂商
const handleDeleteVendor = (vendor: Vendor) => {
  ElMessageBox.confirm(
    `确定要删除厂商 "${vendor.name}" 吗？此操作不可恢复。<br>注意：删除厂商将同时删除该厂商下的所有模型。`,
    '删除确认',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
      dangerouslyUseHTMLString: true
    }
  ).then(async () => {
    try {
      await deleteVendor(vendor.id)
      ElMessage.success('厂商删除成功')
      refreshVendors()
    } catch (error) {
      console.error('删除厂商失败:', error)
      ElMessage.error('删除厂商失败')
    }
  }).catch(() => {
    // 用户取消
  })
}

// 重置编辑表单
const resetEditForm = () => {
  editForm.name = ''
  editForm.description = ''
  editForm.website = ''
}

// 保存厂商
const handleSaveVendor = async () => {
  if (!editFormRef.value) return

  // 验证表单
  const valid = await editFormRef.value.validate()
  if (!valid) return

  editLoading.value = true
  try {
    const vendorData = {
      name: editForm.name,
      description: editForm.description || undefined,
      website: editForm.website || undefined
    }

    if (currentVendorId.value) {
      // 更新现有厂商
      await updateVendor(currentVendorId.value, vendorData)
      ElMessage.success('厂商更新成功')
    } else {
      // 创建新厂商
      await createVendor(vendorData)
      ElMessage.success('厂商创建成功')
    }

    editDialogVisible.value = false
    refreshVendors()
  } catch (error: any) {
    console.error('保存厂商失败:', error)
    ElMessage.error(`保存失败: ${error.error || '未知错误'}`)
  } finally {
    editLoading.value = false
  }
}

// 关闭对话框
const handleCloseDialog = () => {
  editFormRef.value?.resetFields()
  currentVendorId.value = null
}

// 初始化加载
onMounted(() => {
  fetchVendors()
})
</script>

<style scoped>
.vendor-management {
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

.vendors-card {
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

.description-cell {
  color: #666;
  line-height: 1.4;
}

.website-cell {
  font-size: 0.9rem;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .vendor-management {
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