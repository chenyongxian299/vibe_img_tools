import { Router } from 'express'
import { getDashboardStats, getSystemHealth } from '../controllers/adminController'
import { authenticateToken, requireAdmin } from '../middleware/auth'

// 导入工具管理控制器
import {
  getTools,
  getToolBySlug,
  createTool,
  updateTool,
  deleteTool,
  updateToolStatus,
  updateToolConfig
} from '../controllers/toolController'

// 导入模型管理控制器
import {
  getModels,
  getModelById,
  createModel,
  updateModel,
  deleteModel,
  testModelConnection
} from '../controllers/modelController'

// 导入厂商管理控制器
import {
  getVendors,
  getVendorById,
  createVendor,
  updateVendor,
  deleteVendor
} from '../controllers/vendorController'

const router = Router()

// 所有管理路由都需要管理员权限
router.use(authenticateToken, requireAdmin)

// 仪表盘统计
router.get('/stats', getDashboardStats)

// 系统健康检查
router.get('/health', getSystemHealth)

// 工具管理路由
router.get('/tools', getTools)                    // 获取所有工具列表
router.get('/tools/:slug', getToolBySlug)         // 根据slug获取工具详情
router.post('/tools', createTool)                 // 创建新工具
router.put('/tools/:id', updateTool)              // 更新工具信息
router.delete('/tools/:id', deleteTool)           // 删除工具
router.put('/tools/:id/status', updateToolStatus) // 更新工具启用状态
router.put('/tools/:id/config', updateToolConfig) // 更新工具配置

// 模型管理路由
router.get('/models', getModels)                  // 获取所有模型列表
router.get('/models/:id', getModelById)           // 获取单个模型详情
router.post('/models', createModel)               // 创建新模型
router.put('/models/:id', updateModel)            // 更新模型信息
router.delete('/models/:id', deleteModel)         // 删除模型
router.get('/models/:id/test', testModelConnection) // 测试模型连接

// 厂商管理路由
router.get('/vendors', getVendors)                // 获取所有厂商列表
router.get('/vendors/:id', getVendorById)         // 获取单个厂商详情
router.post('/vendors', createVendor)             // 创建新厂商
router.put('/vendors/:id', updateVendor)          // 更新厂商信息
router.delete('/vendors/:id', deleteVendor)       // 删除厂商

export default router