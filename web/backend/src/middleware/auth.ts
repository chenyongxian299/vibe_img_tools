import { Request, Response, NextFunction } from 'express'
import jwt, { Secret } from 'jsonwebtoken'
import { UnauthorizedError, ForbiddenError } from './errorHandler'

// 扩展Request类型
declare global {
  namespace Express {
    interface Request {
      user?: any
    }
  }
}

export interface AuthTokenPayload {
  userId: number
  username: string
  role: string
  phoneNumber?: string
  iat?: number
  exp?: number
}

/**
 * 验证JWT令牌中间件
 */
export function authenticateToken(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const authHeader = req.headers['authorization']
  const token = authHeader && authHeader.split(' ')[1]

  if (!token) {
    throw new UnauthorizedError('访问令牌缺失')
  }

  try {
    const secret = process.env.JWT_SECRET || 'your-secret-key'
    const payload = jwt.verify(token, secret) as AuthTokenPayload

    req.user = {
      id: payload.userId,
      username: payload.username,
      role: payload.role,
      phoneNumber: payload.phoneNumber
    }

    next()
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new UnauthorizedError('访问令牌已过期')
    } else if (error instanceof jwt.JsonWebTokenError) {
      throw new UnauthorizedError('无效的访问令牌')
    } else {
      throw new UnauthorizedError('认证失败')
    }
  }
}

/**
 * 要求管理员权限中间件
 */
export function requireAdmin(
  req: Request,
  res: Response,
  next: NextFunction
) {
  if (!req.user) {
    throw new UnauthorizedError('需要登录')
  }

  if (req.user.role !== 'admin') {
    throw new ForbiddenError('需要管理员权限')
  }

  next()
}

/**
 * 生成JWT令牌
 */
export function generateToken(user: {
  id: number
  username: string
  role: string
  phoneNumber?: string
}): string {
  const secret = process.env.JWT_SECRET || 'your-secret-key'
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d'

  const payload: AuthTokenPayload = {
    userId: user.id,
    username: user.username,
    role: user.role,
    phoneNumber: user.phoneNumber
  }

  // 使用类型断言解决类型不匹配问题
  return jwt.sign(payload, secret, { expiresIn } as any)
}

/**
 * 验证API密钥中间件（用于工具调用）
 */
export function validateApiKey(
  req: Request,
  res: Response,
  next: NextFunction
) {
  // TODO: 实现API密钥验证逻辑
  // 暂时允许所有请求
  next()
}