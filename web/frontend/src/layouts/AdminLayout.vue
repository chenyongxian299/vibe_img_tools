<template>
  <div class="admin-layout">
    <!-- 侧边栏菜单 -->
    <div class="sidebar">
      <div class="sidebar-header">
        <h2 class="sidebar-title">
          <el-icon><Setting /></el-icon>
          管理后台
        </h2>
      </div>

      <el-menu
        class="sidebar-menu"
        :default-active="activeMenu"
        router
        @select="handleMenuSelect"
      >
        <el-menu-item index="/admin/dashboard">
          <el-icon><DataAnalysis /></el-icon>
          <span>仪表盘</span>
        </el-menu-item>

        <el-menu-item index="/admin/tools">
          <el-icon><Tools /></el-icon>
          <span>工具管理</span>
        </el-menu-item>

        <el-menu-item index="/admin/models">
          <el-icon><Cpu /></el-icon>
          <span>模型管理</span>
        </el-menu-item>

        <el-menu-item index="/admin/vendors">
          <el-icon><OfficeBuilding /></el-icon>
          <span>厂商管理</span>
        </el-menu-item>

        <div class="menu-divider"></div>

        <el-menu-item index="/" class="back-to-frontend">
          <el-icon><Back /></el-icon>
          <span>返回前台</span>
        </el-menu-item>

        <el-menu-item @click="handleLogout" class="logout-item">
          <el-icon><SwitchButton /></el-icon>
          <span>退出登录</span>
        </el-menu-item>
      </el-menu>

      <div class="sidebar-footer">
        <div class="current-user">
          <el-avatar :size="32" :src="userAvatar">
            {{ userInitial }}
          </el-avatar>
          <div class="user-info">
            <div class="user-name">{{ userStore.user?.username || '用户' }}</div>
            <div class="user-role">{{ userStore.isAdmin ? '管理员' : '用户' }}</div>
          </div>
        </div>
      </div>
    </div>

    <!-- 主内容区域 -->
    <div class="main-content">
      <!-- 顶部栏 -->
      <div class="topbar">
        <div class="breadcrumb">
          <el-breadcrumb separator="/">
            <el-breadcrumb-item :to="{ path: '/' }">首页</el-breadcrumb-item>
            <el-breadcrumb-item v-for="item in breadcrumb" :key="item.path" :to="item.path">
              {{ item.title }}
            </el-breadcrumb-item>
          </el-breadcrumb>
        </div>
        <div class="topbar-actions">
          <el-button type="primary" link @click="refreshPage">
            <el-icon><Refresh /></el-icon>
            刷新
          </el-button>
          <el-dropdown @command="handleCommand">
            <span class="user-dropdown">
              <el-avatar :size="32" :src="userAvatar">
                {{ userInitial }}
              </el-avatar>
              <span class="user-name">{{ userStore.user?.username }}</span>
              <el-icon><ArrowDown /></el-icon>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="profile" :disabled="true">
                  <el-icon><User /></el-icon>
                  个人资料
                </el-dropdown-item>
                <el-dropdown-item command="settings" :disabled="true">
                  <el-icon><Setting /></el-icon>
                  设置
                </el-dropdown-item>
                <el-dropdown-item divided command="logout">
                  <el-icon><SwitchButton /></el-icon>
                  退出登录
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </div>

      <!-- 页面内容 -->
      <div class="page-content">
        <router-view v-slot="{ Component }">
          <transition name="fade" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/stores/userStore'
import {
  Setting,
  DataAnalysis,
  Tools,
  Cpu,
  OfficeBuilding,
  Back,
  SwitchButton,
  Refresh,
  User,
  ArrowDown
} from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

// 当前激活的菜单项
const activeMenu = computed(() => route.path)

// 用户头像和首字母
const userAvatar = computed(() => userStore.user?.avatar || '')
const userInitial = computed(() => {
  const username = userStore.user?.username || '用户'
  return username.charAt(0).toUpperCase()
})

// 面包屑导航
const breadcrumb = computed(() => {
  const crumbs: Array<{ path: string; title: string }> = []
  const pathArray = route.path.split('/').filter(p => p)

  // 从路由元信息中获取标题
  if (route.meta?.title) {
    crumbs.push({ path: route.path, title: route.meta.title as string })
  } else {
    // 根据路径生成标题
    pathArray.forEach((path, index) => {
      const fullPath = '/' + pathArray.slice(0, index + 1).join('/')
      let title = path

      // 映射路径到中文标题
      const titleMap: Record<string, string> = {
        'admin': '管理后台',
        'dashboard': '仪表盘',
        'tools': '工具管理',
        'models': '模型管理',
        'vendors': '厂商管理'
      }

      if (titleMap[path]) {
        title = titleMap[path]
      } else {
        // 首字母大写
        title = title.charAt(0).toUpperCase() + title.slice(1)
      }

      crumbs.push({ path: fullPath, title })
    })
  }

  return crumbs
})

// 菜单选择处理
const handleMenuSelect = (index: string) => {
  if (index === '/') {
    // 返回前台
    router.push('/')
  }
}

// 刷新页面
const refreshPage = () => {
  window.location.reload()
}

// 用户下拉菜单处理
const handleCommand = (command: string) => {
  switch (command) {
    case 'profile':
      ElMessage.info('个人资料功能开发中')
      break
    case 'settings':
      ElMessage.info('设置功能开发中')
      break
    case 'logout':
      handleLogout()
      break
  }
}

// 退出登录
const handleLogout = () => {
  userStore.logout()
  ElMessage.success('已退出登录')
}

// 初始化检查
onMounted(() => {
  // 确保用户已加载
  if (!userStore.user && userStore.token) {
    userStore.loadUser()
  }
})
</script>

<style scoped>
.admin-layout {
  display: flex;
  min-height: 100vh;
  background-color: #f5f7fa;
}

/* 侧边栏样式 */
.sidebar {
  width: 240px;
  background: linear-gradient(180deg, #1e293b 0%, #334155 100%);
  color: white;
  display: flex;
  flex-direction: column;
  box-shadow: 2px 0 8px rgba(0, 0, 0, 0.1);
  z-index: 100;
}

.sidebar-header {
  padding: 24px 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.sidebar-title {
  margin: 0;
  font-size: 1.2rem;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 10px;
}

.sidebar-title .el-icon {
  font-size: 1.4rem;
}

.sidebar-menu {
  flex: 1;
  border-right: none;
  background: transparent;
  padding: 16px 0;
}

.sidebar-menu .el-menu-item {
  height: 48px;
  line-height: 48px;
  margin: 0 8px;
  border-radius: 8px;
  color: rgba(255, 255, 255, 0.8);
  transition: all 0.3s;
}

.sidebar-menu .el-menu-item:hover {
  background-color: rgba(255, 255, 255, 0.1);
  color: white;
}

.sidebar-menu .el-menu-item.is-active {
  background-color: rgba(59, 130, 246, 0.2);
  color: white;
  font-weight: 500;
}

.sidebar-menu .el-menu-item .el-icon {
  margin-right: 12px;
  font-size: 1.2rem;
}

.sidebar-menu .el-menu-item span {
  font-size: 0.95rem;
}

.menu-divider {
  height: 1px;
  background: rgba(255, 255, 255, 0.1);
  margin: 16px 20px;
}

.back-to-frontend {
  margin-top: 8px !important;
}

.logout-item {
  color: #f87171 !important;
}

.logout-item:hover {
  background-color: rgba(248, 113, 113, 0.1) !important;
}

.sidebar-footer {
  padding: 20px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.current-user {
  display: flex;
  align-items: center;
  gap: 12px;
}

.user-info {
  flex: 1;
  overflow: hidden;
}

.user-name {
  font-weight: 500;
  font-size: 0.9rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.user-role {
  font-size: 0.8rem;
  color: rgba(255, 255, 255, 0.6);
  margin-top: 2px;
}

/* 主内容区域样式 */
.main-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.topbar {
  height: 64px;
  background: white;
  border-bottom: 1px solid #e4e7ed;
  padding: 0 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.05);
  z-index: 10;
}

.breadcrumb {
  font-size: 0.9rem;
}

.topbar-actions {
  display: flex;
  align-items: center;
  gap: 20px;
}

.user-dropdown {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 6px;
  transition: background-color 0.2s;
}

.user-dropdown:hover {
  background-color: #f5f7fa;
}

.user-dropdown .user-name {
  font-size: 0.9rem;
  color: #333;
}

/* 页面内容区域 */
.page-content {
  flex: 1;
  overflow-y: auto;
  padding: 24px;
}

/* 页面切换动画 */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .sidebar {
    width: 200px;
  }

  .sidebar-header {
    padding: 16px 12px;
  }

  .sidebar-title {
    font-size: 1rem;
  }

  .sidebar-menu .el-menu-item {
    margin: 0 4px;
    padding: 0 12px !important;
  }

  .sidebar-menu .el-menu-item .el-icon {
    margin-right: 8px;
  }

  .topbar {
    padding: 0 16px;
    height: 56px;
  }

  .page-content {
    padding: 16px;
  }

  .user-dropdown .user-name {
    display: none;
  }
}

@media (max-width: 480px) {
  .sidebar {
    width: 180px;
  }

  .sidebar-header {
    padding: 12px;
  }

  .sidebar-menu .el-menu-item {
    padding: 0 8px !important;
  }

  .sidebar-menu .el-menu-item span {
    font-size: 0.85rem;
  }

  .current-user .user-info {
    display: none;
  }
}
</style>