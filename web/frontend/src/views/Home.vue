<template>
  <div class="home">
    <div class="hero-section">
      <div class="container">
        <h1 class="hero-title">Vibe图片工具</h1>
        <p class="hero-subtitle">强大的AI图片处理工具集合，让创意无限可能</p>
        <div class="hero-actions">
          <el-button type="primary" size="large" @click="handleGetStarted">
            开始使用
          </el-button>
          <el-button size="large" @click="handleLearnMore">
            了解更多
          </el-button>
        </div>
      </div>
    </div>

    <div class="tools-section">
      <div class="container">
        <h2 class="section-title">可用工具</h2>
        <p class="section-subtitle">选择您需要的图片处理工具</p>

        <div v-if="loading" class="loading-container">
          <el-skeleton :rows="3" animated />
        </div>

        <div v-else class="tools-grid">
          <el-card
            v-for="tool in enabledTools"
            :key="tool.id"
            class="tool-card"
            shadow="hover"
            @click="handleToolClick(tool)"
          >
            <template #header>
              <div class="tool-header">
                <div class="tool-icon">
                  <el-icon :size="24">
                    <Picture />
                  </el-icon>
                </div>
                <h3 class="tool-name">{{ tool.name }}</h3>
              </div>
            </template>
            <div class="tool-content">
              <p class="tool-description">{{ tool.description }}</p>
              <div class="tool-tags">
                <el-tag size="small" type="info">{{ tool.type }}</el-tag>
                <el-tag size="small" v-if="tool.isNew" type="success">新</el-tag>
              </div>
            </div>
            <template #footer>
              <div class="tool-footer">
                <el-button type="primary" size="small" @click.stop="handleToolClick(tool)">
                  开始使用
                </el-button>
                <span class="tool-usage">{{ tool.usageCount }} 次使用</span>
              </div>
            </template>
          </el-card>
        </div>

        <div v-if="!loading && enabledTools.length === 0" class="empty-state">
          <el-empty description="暂无可用工具" />
        </div>
      </div>
    </div>

    <div class="features-section">
      <div class="container">
        <h2 class="section-title">核心功能</h2>
        <div class="features-grid">
          <div class="feature-item">
            <el-icon class="feature-icon" :size="40">
              <MagicStick />
            </el-icon>
            <h3 class="feature-title">AI智能处理</h3>
            <p class="feature-description">集成多种AI模型，提供高质量的图片处理效果</p>
          </div>
          <div class="feature-item">
            <el-icon class="feature-icon" :size="40">
              <Setting />
            </el-icon>
            <h3 class="feature-title">灵活配置</h3>
            <p class="feature-description">支持多种参数配置，满足不同场景需求</p>
          </div>
          <div class="feature-item">
            <el-icon class="feature-icon" :size="40">
              <Monitor />
            </el-icon>
            <h3 class="feature-title">多端适配</h3>
            <p class="feature-description">完美支持PC和移动端，随时随地使用</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { Picture, MagicStick, Setting, Monitor } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import type { Tool } from '@/types/tool'
import { getTools } from '@/utils/api'

// 前端工具卡片类型
interface ToolCard {
  id: number
  name: string
  slug: string
  type: string
  description: string
  icon: string
  isEnabled: boolean
  isNew: boolean
  usageCount: number
}

const router = useRouter()
const loading = ref(true)
const tools = ref<Tool[]>([])

// 计算已启用的工具，并映射到前端需要的格式
const enabledTools = computed<ToolCard[]>(() => {
  return tools.value
    .filter(tool => !!tool.is_enabled) // 转换为布尔值
    .map(tool => ({
      id: tool.id,
      name: tool.name,
      slug: tool.slug,
      type: tool.tool_type === 'image' ? '图片处理' :
            tool.tool_type === 'text-to-image' ? 'AI生成' :
            tool.tool_type === 'image-to-text' ? 'AI识别' : '其他',
      description: tool.description || '暂无描述',
      icon: tool.tool_type === 'image' ? 'Picture' :
            tool.tool_type === 'text-to-image' ? 'MagicStick' :
            tool.tool_type === 'image-to-text' ? 'Document' : 'Tools',
      isEnabled: !!tool.is_enabled,
      isNew: (typeof tool.created_at === 'number' ? tool.created_at : new Date(tool.created_at).getTime()) > Date.now() - 30 * 24 * 60 * 60 * 1000, // 30天内创建为新工具
      usageCount: tool.usage_count || 0
    }))
})

onMounted(async () => {
  try {
    const response = await getTools()
    if (response.success && response.data?.tools) {
      tools.value = response.data.tools
    } else {
      ElMessage.error('获取工具列表失败')
    }
  } catch (error) {
    console.error('获取工具列表失败:', error)
    ElMessage.error('获取工具列表失败')
  } finally {
    loading.value = false
  }
})

const handleGetStarted = () => {
  if (enabledTools.value.length > 0) {
    handleToolClick(enabledTools.value[0])
  } else {
    router.push('/login')
  }
}

const handleLearnMore = () => {
  // TODO: 跳转到介绍页面
  console.log('Learn more')
}

const handleToolClick = (tool: ToolCard) => {
  if (!tool.isEnabled) {
    ElMessage.info('该工具暂未开放，敬请期待')
    return
  }
  router.push({ name: 'tool-detail', params: { slug: tool.slug } })
}
</script>

<style scoped>
.home {
  min-height: 100vh;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 20px;
}

/* Hero Section */
.hero-section {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 80px 0;
  text-align: center;
}

.hero-title {
  font-size: 3rem;
  font-weight: 700;
  margin-bottom: 20px;
}

.hero-subtitle {
  font-size: 1.2rem;
  opacity: 0.9;
  margin-bottom: 40px;
  max-width: 600px;
  margin-left: auto;
  margin-right: auto;
}

.hero-actions {
  display: flex;
  gap: 20px;
  justify-content: center;
}

/* Tools Section */
.tools-section {
  padding: 80px 0;
  background-color: #fff;
}

.section-title {
  font-size: 2rem;
  font-weight: 600;
  text-align: center;
  margin-bottom: 10px;
}

.section-subtitle {
  color: #666;
  text-align: center;
  margin-bottom: 40px;
}

.loading-container {
  max-width: 800px;
  margin: 0 auto;
}

.tools-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 30px;
  margin-top: 40px;
}

.tool-card {
  cursor: pointer;
  transition: transform 0.3s ease;
}

.tool-card:hover {
  transform: translateY(-5px);
}

.tool-header {
  display: flex;
  align-items: center;
  gap: 15px;
}

.tool-icon {
  color: #409eff;
}

.tool-name {
  margin: 0;
  font-size: 1.2rem;
  font-weight: 600;
}

.tool-content {
  min-height: 80px;
}

.tool-description {
  color: #666;
  line-height: 1.5;
  margin-bottom: 15px;
}

.tool-tags {
  display: flex;
  gap: 8px;
}

.tool-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.tool-usage {
  color: #999;
  font-size: 0.9rem;
}

.empty-state {
  padding: 60px 0;
}

/* Features Section */
.features-section {
  padding: 80px 0;
  background-color: #f8f9fa;
}

.features-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 40px;
  margin-top: 40px;
}

.feature-item {
  text-align: center;
  padding: 30px;
  background: white;
  border-radius: 10px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.05);
}

.feature-icon {
  color: #409eff;
  margin-bottom: 20px;
}

.feature-title {
  font-size: 1.2rem;
  font-weight: 600;
  margin-bottom: 10px;
}

.feature-description {
  color: #666;
  line-height: 1.5;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .hero-title {
    font-size: 2rem;
  }

  .hero-subtitle {
    font-size: 1rem;
  }

  .hero-actions {
    flex-direction: column;
    gap: 10px;
  }

  .tools-grid {
    grid-template-columns: 1fr;
  }

  .features-grid {
    grid-template-columns: 1fr;
  }

  .section-title {
    font-size: 1.5rem;
  }
}
</style>