import { Router } from 'express'
import {
  getVendors,
  getVendorById,
  createVendor,
  updateVendor,
  deleteVendor
} from '../controllers/vendorController'
import { authenticateToken, requireAdmin } from '../middleware/auth'

const router = Router()

// 公共路由：所有认证用户可以访问
router.get('/', authenticateToken, getVendors)
router.get('/:id', authenticateToken, getVendorById)

// 管理路由：仅管理员可以访问
router.post('/', authenticateToken, requireAdmin, createVendor)
router.put('/:id', authenticateToken, requireAdmin, updateVendor)
router.delete('/:id', authenticateToken, requireAdmin, deleteVendor)

export default router