import { Request, Response, NextFunction } from 'express'
import { logger } from '../utils/logger'

export interface AppError extends Error {
  statusCode?: number
  code?: string
  details?: any
}

export function errorHandler(
  err: AppError,
  req: Request,
  res: Response,
  next: NextFunction
) {
  // 设置默认状态码
  const statusCode = err.statusCode || 500
  const message = err.message || '服务器内部错误'

  // 记录错误
  logger.error({
    message: err.message,
    stack: err.stack,
    method: req.method,
    url: req.url,
    statusCode,
    userId: (req as any).user?.id,
    ip: req.ip
  })

  // 生产环境隐藏错误详情
  const isProduction = process.env.NODE_ENV === 'production'

  const errorResponse: any = {
    success: false,
    error: message,
    code: err.code
  }

  if (!isProduction) {
    errorResponse.stack = err.stack
    errorResponse.details = err.details
  }

  // 特定错误类型的处理
  if (err.name === 'ValidationError') {
    errorResponse.code = 'VALIDATION_ERROR'
    errorResponse.details = err.details
  }

  if (err.name === 'UnauthorizedError') {
    errorResponse.code = 'UNAUTHORIZED'
  }

  if (err.name === 'ForbiddenError') {
    errorResponse.code = 'FORBIDDEN'
  }

  if (err.name === 'NotFoundError') {
    errorResponse.code = 'NOT_FOUND'
  }

  res.status(statusCode).json(errorResponse)
}

// 自定义错误类
export class ValidationError extends Error {
  statusCode = 400
  code = 'VALIDATION_ERROR'
  details: any

  constructor(message: string, details?: any) {
    super(message)
    this.name = 'ValidationError'
    this.details = details
  }
}

export class UnauthorizedError extends Error {
  statusCode = 401
  code = 'UNAUTHORIZED'

  constructor(message = '未授权访问') {
    super(message)
    this.name = 'UnauthorizedError'
  }
}

export class ForbiddenError extends Error {
  statusCode = 403
  code = 'FORBIDDEN'

  constructor(message = '禁止访问') {
    super(message)
    this.name = 'ForbiddenError'
  }
}

export class NotFoundError extends Error {
  statusCode = 404
  code = 'NOT_FOUND'

  constructor(message = '资源未找到') {
    super(message)
    this.name = 'NotFoundError'
  }
}