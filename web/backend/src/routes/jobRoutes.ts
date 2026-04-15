import { Router } from 'express'
import { getJobStatus, cancelJob } from '../controllers/jobController'
import { authenticateToken } from '../middleware/auth'

const router = Router()

// 任务路由：需要认证
router.get('/:id', authenticateToken, getJobStatus)
router.post('/:id/cancel', authenticateToken, cancelJob)

export default router