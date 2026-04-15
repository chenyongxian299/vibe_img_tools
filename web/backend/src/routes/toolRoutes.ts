import { Router } from 'express'
import {
  getTools,
  getToolBySlug,
  createTool,
  updateTool,
  deleteTool,
  updateToolStatus,
  updateToolConfig
} from '../controllers/toolController'
import { authenticateToken, requireAdmin } from '../middleware/auth'
import { processImage } from '../controllers/toolProcessController'

const router = Router()

// 公共路由：无需认证可以访问工具列表
router.get('/', getTools)
router.get('/:slug', getToolBySlug)

// 管理路由：仅管理员可以访问
router.post('/', authenticateToken, requireAdmin, createTool)
router.put('/:id', authenticateToken, requireAdmin, updateTool)
router.delete('/:id', authenticateToken, requireAdmin, deleteTool)
router.patch('/:id/status', authenticateToken, requireAdmin, updateToolStatus)
router.put('/:id/config', authenticateToken, requireAdmin, updateToolConfig)

// 工具处理路由（需要认证）
router.post('/:slug/process', authenticateToken, processImage)

export default router