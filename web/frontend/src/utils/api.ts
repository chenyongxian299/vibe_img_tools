import axios from 'axios'
import { useUserStore } from '@/stores/userStore'

// 创建axios实例
const api = axios.create({
  baseURL: '/api', // 通过vite代理到后端
  timeout: 30000, // 30秒超时
  headers: {
    'Content-Type': 'application/json'
  }
})

// 请求拦截器：添加认证token
api.interceptors.request.use(
  (config) => {
    const userStore = useUserStore()
    const token = userStore.token

    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }

    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// 响应拦截器：处理认证错误
api.interceptors.response.use(
  (response) => {
    return response.data
  },
  (error) => {
    // 处理HTTP错误
    if (error.response) {
      const { status, data } = error.response

      // 认证失败（401）或令牌过期
      if (status === 401) {
        const userStore = useUserStore()
        userStore.logout()

        // 跳转到登录页面（避免循环重定向）
        if (!window.location.pathname.startsWith('/login')) {
          window.location.href = `/login?redirect=${encodeURIComponent(window.location.pathname)}`
        }
      }

      // 返回统一的错误格式
      return Promise.reject({
        success: false,
        error: data?.message || data?.error || `请求失败 (${status})`,
        status
      })
    }

    // 网络错误
    if (error.request) {
      return Promise.reject({
        success: false,
        error: '网络连接错误，请检查网络设置',
        status: 0
      })
    }

    // 其他错误
    return Promise.reject({
      success: false,
      error: error.message || '请求失败',
      status: -1
    })
  }
)

// 用户认证API
export const login = (credentials: { username: string; password: string }) => {
  return api.post('/auth/login', credentials)
}

export const userLogin = (credentials: { phoneNumber: string; verificationCode: string }) => {
  return api.post('/auth/login', credentials)
}

export const register = (userData: { username: string; email: string; password: string }) => {
  return api.post('/auth/register', userData)
}

export const logout = () => {
  return api.post('/auth/logout')
}

export const getCurrentUser = () => {
  return api.get('/auth/me')
}

// 工具API
export const getTools = () => {
  return api.get('/tools')
}

export const getToolBySlug = (slug: string) => {
  return api.get(`/tools/${slug}`)
}

export const processImage = (toolSlug: string, data: FormData) => {
  return api.post(`/tools/${toolSlug}/process`, data, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  })
}

export const getJobStatus = (jobId: string) => {
  return api.get(`/jobs/${jobId}`)
}

// 模型API
export const getModels = () => {
  return api.get('/models')
}

export const getModelById = (id: number) => {
  return api.get(`/models/${id}`)
}

export const createModel = (modelData: {
  vendor_id: number
  name: string
  model_type: string
  api_endpoint: string
  api_key?: string
  config?: any
  is_active?: boolean
}) => {
  return api.post('/models', modelData)
}

export const updateModel = (id: number, modelData: {
  vendor_id?: number
  name?: string
  model_type?: string
  api_endpoint?: string
  api_key?: string
  config?: any
  is_active?: boolean
}) => {
  return api.put(`/models/${id}`, modelData)
}

export const deleteModel = (id: number) => {
  return api.delete(`/models/${id}`)
}

export const testModelConnection = (id: number) => {
  return api.post(`/models/${id}/test`)
}

// 厂商API
export const getVendors = () => {
  return api.get('/vendors')
}

export const getVendorById = (id: number) => {
  return api.get(`/vendors/${id}`)
}

export const createVendor = (vendorData: { name: string; description?: string; website?: string }) => {
  return api.post('/vendors', vendorData)
}

export const updateVendor = (id: number, vendorData: { name?: string; description?: string; website?: string }) => {
  return api.put(`/vendors/${id}`, vendorData)
}

export const deleteVendor = (id: number) => {
  return api.delete(`/vendors/${id}`)
}

// 工具CRUD API
export const createTool = (toolData: {
  name: string
  slug: string
  description?: string
  tool_type?: string
  config?: any
  is_enabled?: boolean
}) => {
  return api.post('/tools', toolData)
}

export const updateTool = (toolId: number, toolData: {
  name?: string
  slug?: string
  description?: string
  tool_type?: string
  config?: any
  is_enabled?: boolean
}) => {
  return api.put(`/tools/${toolId}`, toolData)
}

export const deleteTool = (toolId: number) => {
  return api.delete(`/tools/${toolId}`)
}

// 管理API
export const getAdminStats = () => {
  return api.get('/admin/stats')
}

export const updateToolStatus = (toolId: number, isEnabled: boolean) => {
  return api.patch(`/admin/tools/${toolId}/status`, { isEnabled })
}

export const updateToolConfig = (toolId: number, config: any) => {
  return api.put(`/admin/tools/${toolId}/config`, { config })
}

export const updateModelConfig = (modelId: number, config: any) => {
  return api.put(`/admin/models/${modelId}/config`, { config })
}

// 默认导出axios实例
export default api