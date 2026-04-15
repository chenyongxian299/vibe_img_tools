import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { login as loginApi, userLogin as userLoginApi, register as registerApi, getCurrentUser as getCurrentUserApi } from '@/utils/api'
import type { User } from '@/types/user'

export const useUserStore = defineStore('user', () => {
  // 状态
  const user = ref<User | null>(null)
  const token = ref<string | null>(localStorage.getItem('token'))
  const loading = ref(false)
  const error = ref<string | null>(null)

  // 计算属性
  const isAuthenticated = computed(() => !!token.value && !!user.value)
  const isAdmin = computed(() => user.value?.role === 'admin')
  const userId = computed(() => user.value?.id)

  // 从localStorage初始化token
  if (token.value) {
    // 如果有token，尝试获取用户信息
    loadUser()
  }

  /**
   * 用户登录（前台用户：手机号+验证码）
   */
  async function userLogin(credentials: { phoneNumber: string; verificationCode: string }) {
    loading.value = true
    error.value = null

    try {
      const response = await userLoginApi(credentials)

      if (response.success && response.data) {
        token.value = response.data.token
        user.value = response.data.user

        // 保存token到localStorage
        localStorage.setItem('token', token.value)

        return { success: true, data: response.data, message: response.message }
      } else {
        throw new Error(response.error || '登录失败')
      }
    } catch (err: any) {
      error.value = err.message || '登录失败'
      return { success: false, error: error.value }
    } finally {
      loading.value = false
    }
  }

  /**
   * 管理员登录（后台管理员：用户名/邮箱+密码）
   */
  async function adminLogin(credentials: { username: string; password: string }) {
    loading.value = true
    error.value = null

    try {
      const response = await loginApi(credentials)

      if (response.success && response.data) {
        token.value = response.data.token
        user.value = response.data.user

        // 保存token到localStorage
        localStorage.setItem('token', token.value)

        return { success: true, data: response.data }
      } else {
        throw new Error(response.error || '登录失败')
      }
    } catch (err: any) {
      error.value = err.message || '登录失败'
      return { success: false, error: error.value }
    } finally {
      loading.value = false
    }
  }

  // 保持向后兼容：login 别名指向 adminLogin
  const login = adminLogin

  /**
   * 用户注册
   */
  async function register(userData: { username: string; email: string; password: string }) {
    loading.value = true
    error.value = null

    try {
      const response = await registerApi(userData)

      if (response.success && response.data) {
        token.value = response.data.token
        user.value = response.data.user

        // 保存token到localStorage
        localStorage.setItem('token', token.value)

        return { success: true, data: response.data }
      } else {
        throw new Error(response.error || '注册失败')
      }
    } catch (err: any) {
      error.value = err.message || '注册失败'
      return { success: false, error: error.value }
    } finally {
      loading.value = false
    }
  }

  /**
   * 用户退出
   */
  function logout() {
    // 调用退出API（如果需要）
    // await logoutApi()

    // 清除本地状态
    user.value = null
    token.value = null
    localStorage.removeItem('token')

    // 重定向到登录页面
    window.location.href = '/login'
  }

  /**
   * 加载当前用户信息
   */
  async function loadUser() {
    if (!token.value) {
      return { success: false, error: '未登录' }
    }

    loading.value = true
    error.value = null

    try {
      const response = await getCurrentUserApi()

      if (response.success && response.data) {
        user.value = response.data.user
        return { success: true, data: response.data }
      } else {
        // token可能已过期，清除token
        token.value = null
        localStorage.removeItem('token')
        throw new Error(response.error || '获取用户信息失败')
      }
    } catch (err: any) {
      error.value = err.message || '获取用户信息失败'
      return { success: false, error: error.value }
    } finally {
      loading.value = false
    }
  }

  /**
   * 更新用户信息
   */
  async function updateUser(userData: Partial<User>) {
    loading.value = true
    error.value = null

    try {
      // TODO: 调用更新用户API
      // const response = await updateUserApi(userData)

      if (user.value) {
        user.value = { ...user.value, ...userData }
      }

      return { success: true }
    } catch (err: any) {
      error.value = err.message || '更新用户信息失败'
      return { success: false, error: error.value }
    } finally {
      loading.value = false
    }
  }

  /**
   * 清除错误信息
   */
  function clearError() {
    error.value = null
  }

  /**
   * 检查认证状态
   */
  function checkAuth() {
    return isAuthenticated.value
  }

  /**
   * 获取认证头
   */
  function getAuthHeader() {
    return token.value ? { Authorization: `Bearer ${token.value}` } : {}
  }

  return {
    // 状态
    user,
    token,
    loading,
    error,

    // 计算属性
    isAuthenticated,
    isAdmin,
    userId,

    // 方法
    login,
    userLogin,
    adminLogin,
    register,
    logout,
    loadUser,
    updateUser,
    clearError,
    checkAuth,
    getAuthHeader
  }
})