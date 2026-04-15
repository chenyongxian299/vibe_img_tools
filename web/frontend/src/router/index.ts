import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('@/views/Home.vue'),
      meta: { title: '首页' }
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/auth/UserLogin.vue'),
      meta: { title: '用户登录', guestOnly: true }
    },
    {
      path: '/admin/login',
      name: 'admin-login',
      component: () => import('@/views/auth/AdminLogin.vue'),
      meta: { title: '管理员登录', guestOnly: true }
    },
    {
      path: '/register',
      name: 'register',
      component: () => import('@/views/auth/Register.vue'),
      meta: { title: '注册', guestOnly: true }
    },
    {
      path: '/tools/:slug',
      name: 'tool-detail',
      component: () => import('@/views/ToolDetail.vue'),
      meta: { title: '工具详情', requiresAuth: true }
    },
    {
      path: '/admin',
      name: 'admin',
      component: () => import('@/layouts/AdminLayout.vue'),
      meta: { title: '管理后台', requiresAuth: true, requiresAdmin: true },
      redirect: '/admin/dashboard',
      children: [
        {
          path: 'dashboard',
          name: 'admin-dashboard',
          component: () => import('@/views/admin/Dashboard.vue'),
          meta: { title: '仪表盘' }
        },
        {
          path: 'tools',
          name: 'admin-tools',
          component: () => import('@/views/admin/ToolManagement.vue'),
          meta: { title: '工具管理' }
        },
        {
          path: 'models',
          name: 'admin-models',
          component: () => import('@/views/admin/ModelManagement.vue'),
          meta: { title: '模型管理' }
        },
        {
          path: 'vendors',
          name: 'admin-vendors',
          component: () => import('@/views/admin/VendorManagement.vue'),
          meta: { title: '厂商管理' }
        }
      ]
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('@/views/NotFound.vue'),
      meta: { title: '页面未找到' }
    }
  ]
})

// 路由守卫：认证检查
router.beforeEach(async (to, from, next) => {
  // 设置页面标题
  if (to.meta.title) {
    document.title = `${to.meta.title} - Vibe图片工具`
  }

  // 导入store（在守卫内部导入，避免循环依赖）
  const { useUserStore } = await import('@/stores/userStore')
  const userStore = useUserStore()

  // 如果token存在但用户信息未加载，尝试加载用户信息
  if (userStore.token && !userStore.user) {
    try {
      await userStore.loadUser()
    } catch (error) {
      // 加载失败，清除token（可能是过期token）
      userStore.token = null
      localStorage.removeItem('token')
      userStore.user = null
    }
  }

  const isAuthenticated = userStore.isAuthenticated
  const isAdmin = userStore.isAdmin

  // 检查是否需要认证
  if (to.meta.requiresAuth && !isAuthenticated) {
    next({ name: 'login', query: { redirect: to.fullPath } })
    return
  }

  // 检查是否需要管理员权限
  if (to.meta.requiresAdmin && !isAdmin) {
    next({ name: 'home' })
    return
  }

  // 检查是否仅允许未登录用户访问（如登录页面）
  if (to.meta.guestOnly && isAuthenticated) {
    next({ name: 'home' })
    return
  }

  next()
})

export default router