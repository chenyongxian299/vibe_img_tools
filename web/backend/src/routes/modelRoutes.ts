import { Router } from 'express'
import {
  getModels,
  getModelById,
  createModel,
  updateModel,
  deleteModel,
  testModelConnection
} from '../controllers/modelController'
import { authenticateToken, requireAdmin } from '../middleware/auth'

const router = Router()

// 公共路由：所有认证用户可以访问
router.get('/', authenticateToken, getModels)
router.get('/:id', authenticateToken, getModelById)
router.post('/:id/test', authenticateToken, testModelConnection)

// 管理路由：仅管理员可以访问
router.post('/', authenticateToken, requireAdmin, createModel)
router.put('/:id', authenticateToken, requireAdmin, updateModel)
router.delete('/:id', authenticateToken, requireAdmin, deleteModel)

export default router