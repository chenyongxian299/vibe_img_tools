import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import compression from 'compression'
import dotenv from 'dotenv'

import { errorHandler } from './middleware/errorHandler'
import { requestLogger } from './middleware/logger'
import routes from './routes'
import { connectDatabase } from './database/connection'
import { initializeAIService } from './services'

// 加载环境变量
dotenv.config()

const app = express()
const PORT = process.env.PORT || 3005

// 中间件
app.use(helmet())
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}))
app.use(compression())
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true }))
app.use(requestLogger)

// 静态文件服务
app.use('/uploads', express.static('uploads'))

// 路由
app.use('/api', routes)

// 健康检查
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'vibe-img-tools-api'
  })
})

// 404处理
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: '路由未找到'
  })
})

// 错误处理中间件
app.use(errorHandler)

// 启动服务器
async function startServer() {
  try {
    // 连接数据库
    await connectDatabase()
    console.log('数据库连接成功')

    // 初始化AI服务
    initializeAIService()
    console.log('AI服务已初始化')

    app.listen(PORT, () => {
      console.log(`服务器运行在 http://localhost:${PORT}`)
      console.log(`环境: ${process.env.NODE_ENV || 'development'}`)
    })
  } catch (error) {
    console.error('启动服务器失败:', error)
    process.exit(1)
  }
}

startServer()

export default app