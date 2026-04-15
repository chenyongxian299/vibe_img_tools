import { Router } from 'express'
import authRoutes from './authRoutes'
import toolRoutes from './toolRoutes'
import modelRoutes from './modelRoutes'
import vendorRoutes from './vendorRoutes'
import adminRoutes from './adminRoutes'
import jobRoutes from './jobRoutes'
import { authenticateToken } from '../middleware/auth'

const router = Router()

// 公共路由
router.use('/auth', authRoutes)
router.use('/tools', toolRoutes)

// 需要认证的路由
router.use('/models', authenticateToken, modelRoutes)
router.use('/vendors', authenticateToken, vendorRoutes)
router.use('/jobs', authenticateToken, jobRoutes)

// 管理路由
router.use('/admin', authenticateToken, adminRoutes)

export default router