<template>
  <div class="admin-dashboard">
    <div class="dashboard-header">
      <h1 class="dashboard-title">管理仪表盘</h1>
      <p class="dashboard-subtitle">系统概览和统计数据</p>
    </div>

    <!-- 统计卡片 -->
    <div class="stats-grid">
      <el-card class="stat-card" shadow="hover">
        <div class="stat-content">
          <div class="stat-icon user-icon">
            <el-icon><User /></el-icon>
          </div>
          <div class="stat-info">
            <div class="stat-value">{{ stats.users || 0 }}</div>
            <div class="stat-label">用户总数</div>
          </div>
        </div>
      </el-card>

      <el-card class="stat-card" shadow="hover">
        <div class="stat-content">
          <div class="stat-icon tool-icon">
            <el-icon><Tools /></el-icon>
          </div>
          <div class="stat-info">
            <div class="stat-value">{{ stats.tools || 0 }}</div>
            <div class="stat-label">工具总数</div>
            <div class="stat-subtext">
              {{ stats.enabledTools || 0 }} 个已启用
            </div>
          </div>
        </div>
      </el-card>

      <el-card class="stat-card" shadow="hover">
        <div class="stat-content">
          <div class="stat-icon model-icon">
            <el-icon><Cpu /></el-icon>
          </div>
          <div class="stat-info">
            <div class="stat-value">{{ stats.models || 0 }}</div>
            <div class="stat-label">AI模型</div>
            <div class="stat-subtext">
              {{ stats.activeModels || 0 }} 个已激活
            </div>
          </div>
        </div>
      </el-card>

      <el-card class="stat-card" shadow="hover">
        <div class="stat-content">
          <div class="stat-icon vendor-icon">
            <el-icon><OfficeBuilding /></el-icon>
          </div>
          <div class="stat-info">
            <div class="stat-value">{{ stats.vendors || 0 }}</div>
            <div class="stat-label">厂商</div>
          </div>
        </div>
      </el-card>

      <el-card class="stat-card" shadow="hover">
        <div class="stat-content">
          <div class="stat-icon job-icon">
            <el-icon><Document /></el-icon>
          </div>
          <div class="stat-info">
            <div class="stat-value">{{ stats.jobs || 0 }}</div>
            <div class="stat-label">处理任务</div>
          </div>
        </div>
      </el-card>
    </div>

    <!-- 最近7天任务趋势 -->
    <el-card class="chart-card" shadow="never">
      <template #header>
        <div class="chart-header">
          <h3 class="chart-title">最近7天任务趋势</h3>
          <el-button type="primary" link @click="refreshStats">
            <el-icon><Refresh /></el-icon>
            刷新
          </el-button>
        </div>
      </template>

      <div v-if="recentJobs.length > 0" class="chart-container">
        <div class="jobs-chart">
          <div
            v-for="job in recentJobs"
            :key="job.date"
            class="job-bar"
            :style="{ height: `${Math.min(job.count * 10, 200)}px` }"
            :title="`${job.date}: ${job.count}个任务`"
          >
            <div class="bar-count">{{ job.count }}</div>
            <div class="bar-date">{{ formatDate(job.date) }}</div>
          </div>
        </div>
      </div>
      <div v-else class="chart-empty">
        <el-empty description="暂无任务数据" />
      </div>
    </el-card>

    <!-- 工具使用排名 -->
    <div class="rankings-grid">
      <el-card class="ranking-card" shadow="never">
        <template #header>
          <h3 class="ranking-title">工具使用排名</h3>
        </template>

        <div v-if="toolUsage.length > 0" class="ranking-list">
          <div
            v-for="(tool, index) in toolUsage"
            :key="tool.slug"
            class="ranking-item"
          >
            <div class="ranking-rank">
              <span class="rank-number">{{ index + 1 }}</span>
            </div>
            <div class="ranking-info">
              <div class="ranking-name">{{ tool.name }}</div>
              <div class="ranking-slug">/{{ tool.slug }}</div>
            </div>
            <div class="ranking-count">
              {{ tool.usageCount }} 次
            </div>
          </div>
        </div>
        <div v-else class="ranking-empty">
          <el-empty description="暂无使用数据" />
        </div>
      </el-card>

      <!-- 模型使用排名 -->
      <el-card class="ranking-card" shadow="never">
        <template #header>
          <h3 class="ranking-title">模型使用排名</h3>
        </template>

        <div v-if="modelUsage.length > 0" class="ranking-list">
          <div
            v-for="(model, index) in modelUsage"
            :key="model.name"
            class="ranking-item"
          >
            <div class="ranking-rank">
              <span class="rank-number">{{ index + 1 }}</span>
            </div>
            <div class="ranking-info">
              <div class="ranking-name">{{ model.name }}</div>
            </div>
            <div class="ranking-count">
              {{ model.usageCount }} 次
            </div>
          </div>
        </div>
        <div v-else class="ranking-empty">
          <el-empty description="暂无使用数据" />
        </div>
      </el-card>
    </div>

    <!-- 最近注册用户 -->
    <el-card class="recent-users-card" shadow="never">
      <template #header>
        <h3 class="recent-users-title">最近注册用户</h3>
      </template>

      <el-table :data="recentUsers" style="width: 100%" stripe>
        <el-table-column prop="username" label="用户名" width="180" />
        <el-table-column prop="email" label="邮箱" width="220" />
        <el-table-column prop="role" label="角色" width="100">
          <template #default="scope">
            <el-tag :type="scope.row.role === 'admin' ? 'danger' : ''" size="small">
              {{ scope.row.role === 'admin' ? '管理员' : '用户' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="注册时间" width="180">
          <template #default="scope">
            {{ formatDateTime(scope.row.created_at) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="120">
          <template #default>
            <el-button type="primary" link size="small">查看</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import {
  User,
  Tools,
  Cpu,
  OfficeBuilding,
  Document,
  Refresh
} from '@element-plus/icons-vue'
import { getAdminStats } from '@/utils/api'
import { ElMessage } from 'element-plus'

interface StatData {
  users: number
  tools: number
  enabledTools: number
  models: number
  activeModels: number
  vendors: number
  jobs: number
}

interface RecentJob {
  date: string
  count: number
}

interface ToolUsage {
  name: string
  slug: string
  usageCount: number
}

interface ModelUsage {
  name: string
  usageCount: number
}

interface RecentUser {
  id: number
  username: string
  email: string
  role: string
  created_at: string
}

const stats = ref<StatData>({
  users: 0,
  tools: 0,
  enabledTools: 0,
  models: 0,
  activeModels: 0,
  vendors: 0,
  jobs: 0
})

const recentJobs = ref<RecentJob[]>([])
const toolUsage = ref<ToolUsage[]>([])
const modelUsage = ref<ModelUsage[]>([])
const recentUsers = ref<RecentUser[]>([])
const loading = ref(false)

const fetchDashboardStats = async () => {
  loading.value = true
  try {
    const response = await getAdminStats()

    if (response.success && response.data) {
      const data = response.data
      stats.value = data.stats
      recentJobs.value = data.recentJobs || []
      toolUsage.value = data.toolUsage || []
      modelUsage.value = data.modelUsage || []
      recentUsers.value = data.recentUsers || []
    }
  } catch (error) {
    console.error('获取仪表盘数据失败:', error)
    ElMessage.error('获取数据失败')
  } finally {
    loading.value = false
  }
}

const refreshStats = () => {
  fetchDashboardStats()
  ElMessage.success('数据已刷新')
}

const formatDate = (dateStr: string) => {
  const date = new Date(dateStr)
  return `${date.getMonth() + 1}/${date.getDate()}`
}

const formatDateTime = (dateStr: string) => {
  const date = new Date(dateStr)
  return date.toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

onMounted(() => {
  fetchDashboardStats()
})
</script>

<style scoped>
.admin-dashboard {
  padding: 24px;
  max-width: 1400px;
  margin: 0 auto;
}

.dashboard-header {
  margin-bottom: 32px;
}

.dashboard-title {
  font-size: 2rem;
  font-weight: 700;
  color: #333;
  margin-bottom: 8px;
}

.dashboard-subtitle {
  color: #666;
  font-size: 1rem;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 20px;
  margin-bottom: 32px;
}

.stat-card {
  cursor: pointer;
  transition: transform 0.2s;
}

.stat-card:hover {
  transform: translateY(-4px);
}

.stat-content {
  display: flex;
  align-items: center;
  gap: 20px;
}

.stat-icon {
  width: 60px;
  height: 60px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28px;
}

.user-icon {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
  color: white;
}

.tool-icon {
  background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
  color: white;
}

.model-icon {
  background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%);
  color: white;
}

.vendor-icon {
  background: linear-gradient(135deg, #fa709a 0%, #fee140 100%);
  color: white;
}

.job-icon {
  background: linear-gradient(135deg, #a8edea 0%, #fed6e3 100%);
  color: #333;
}

.stat-info {
  flex: 1;
}

.stat-value {
  font-size: 2rem;
  font-weight: 700;
  color: #333;
  line-height: 1.2;
}

.stat-label {
  font-size: 0.9rem;
  color: #666;
  margin-top: 4px;
}

.stat-subtext {
  font-size: 0.8rem;
  color: #999;
  margin-top: 2px;
}

.chart-card {
  margin-bottom: 32px;
}

.chart-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.chart-title {
  margin: 0;
  font-size: 1.2rem;
  font-weight: 600;
}

.chart-container {
  padding: 20px 0;
}

.jobs-chart {
  display: flex;
  align-items: flex-end;
  gap: 20px;
  height: 200px;
  padding: 0 20px;
}

.job-bar {
  flex: 1;
  background: linear-gradient(to top, #4facfe, #00f2fe);
  border-radius: 4px 4px 0 0;
  min-width: 40px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  padding-bottom: 8px;
  transition: all 0.3s;
  position: relative;
}

.job-bar:hover {
  opacity: 0.9;
  transform: scale(1.05);
}

.bar-count {
  color: white;
  font-weight: 600;
  font-size: 0.9rem;
  margin-bottom: 4px;
}

.bar-date {
  color: white;
  font-size: 0.8rem;
  opacity: 0.9;
}

.chart-empty {
  padding: 40px 0;
}

.rankings-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px;
  margin-bottom: 32px;
}

.ranking-card {
  height: 100%;
}

.ranking-title {
  margin: 0;
  font-size: 1.2rem;
  font-weight: 600;
}

.ranking-list {
  max-height: 320px;
  overflow-y: auto;
}

.ranking-item {
  display: flex;
  align-items: center;
  padding: 12px 16px;
  border-bottom: 1px solid #f0f0f0;
  transition: background-color 0.2s;
}

.ranking-item:hover {
  background-color: #f9f9f9;
}

.ranking-rank {
  width: 40px;
  flex-shrink: 0;
}

.rank-number {
  display: inline-block;
  width: 24px;
  height: 24px;
  line-height: 24px;
  text-align: center;
  background: #f0f0f0;
  border-radius: 50%;
  font-size: 0.9rem;
  font-weight: 600;
}

.ranking-item:nth-child(1) .rank-number {
  background: #ffd700;
  color: #333;
}

.ranking-item:nth-child(2) .rank-number {
  background: #c0c0c0;
  color: #333;
}

.ranking-item:nth-child(3) .rank-number {
  background: #cd7f32;
  color: white;
}

.ranking-info {
  flex: 1;
  margin: 0 16px;
}

.ranking-name {
  font-weight: 500;
  color: #333;
}

.ranking-slug {
  font-size: 0.8rem;
  color: #666;
  margin-top: 2px;
}

.ranking-count {
  font-weight: 600;
  color: #4facfe;
}

.ranking-empty {
  padding: 40px 0;
}

.recent-users-card {
  margin-bottom: 32px;
}

.recent-users-title {
  margin: 0;
  font-size: 1.2rem;
  font-weight: 600;
}

/* 响应式设计 */
@media (max-width: 1200px) {
  .rankings-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .admin-dashboard {
    padding: 16px;
  }

  .stats-grid {
    grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  }

  .stat-value {
    font-size: 1.5rem;
  }
}

@media (max-width: 480px) {
  .stats-grid {
    grid-template-columns: 1fr;
  }

  .jobs-chart {
    gap: 10px;
    padding: 0 10px;
  }

  .job-bar {
    min-width: 30px;
  }
}
</style>