import { Request, Response, NextFunction } from 'express'

/**
 * 请求日志中间件
 * 记录HTTP请求的基本信息
 */
export function requestLogger(req: Request, res: Response, next: NextFunction) {
  const start = Date.now()

  // 记录请求开始
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl} - 开始处理`)

  // 记录响应完成
  res.on('finish', () => {
    const duration = Date.now() - start
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl} ${res.statusCode} - ${duration}ms`)
  })

  next()
}

/**
 * 错误日志中间件
 * 记录错误信息
 */
export function errorLogger(error: Error, req: Request, res: Response, next: NextFunction) {
  console.error(`[${new Date().toISOString()}] 错误: ${error.message}`)
  console.error(error.stack)
  next(error)
}