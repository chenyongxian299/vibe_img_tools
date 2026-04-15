import { Router } from 'express'
import { login, register, logout, getCurrentUser } from '../controllers/authController'
import { authenticateToken } from '../middleware/auth'

const router = Router()

// 用户注册
router.post('/register', register)

// 用户登录
router.post('/login', login)

// 用户退出
router.post('/logout', authenticateToken, logout)

// 获取当前用户信息
router.get('/me', authenticateToken, getCurrentUser)

export default router