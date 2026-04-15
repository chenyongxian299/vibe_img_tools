import { Request, Response, NextFunction } from 'express'
import bcrypt from 'bcryptjs'
import { getDatabase } from '../database/connection'
import { generateToken } from '../middleware/auth'
import { ValidationError, UnauthorizedError } from '../middleware/errorHandler'

/**
 * 用户注册（前台用户通过手机号注册）
 * 根据需求规格：前台用户需要通过手机号码及验证码注册（验证码先写死使用111111）
 */
export async function register(req: Request, res: Response, next: NextFunction) {
  try {
    const db = getDatabase()
    const { phoneNumber, verificationCode, username, email, password } = req.body

  // 判断注册方式：手机号注册还是传统注册
  if (phoneNumber) {
    // ========== 手机号注册（前台用户）==========
    if (!verificationCode) {
      throw new ValidationError('请提供验证码')
    }

    // 验证验证码（硬编码为111111）
    if (verificationCode !== '111111') {
      throw new ValidationError('验证码错误')
    }

    // 检查手机号是否已注册
    const existingUser = await db('users')
      .where('phone_number', phoneNumber)
      .first()

    if (existingUser) {
      throw new ValidationError('该手机号已注册')
    }

    // 自动生成用户名（手机号）和邮箱（手机号@default.com）
    const autoUsername = `user_${phoneNumber}`
    const autoEmail = `${phoneNumber}@default.com`

    // 检查生成的用户名和邮箱是否已存在（理论上不会，但为了安全）
    const existingUsernameOrEmail = await db('users')
      .where('username', autoUsername)
      .orWhere('email', autoEmail)
      .first()

    let finalUsername = autoUsername
    let finalEmail = autoEmail

    if (existingUsernameOrEmail) {
      // 如果冲突，添加随机后缀
      const randomSuffix = Math.floor(Math.random() * 10000)
      finalUsername = `${autoUsername}_${randomSuffix}`
      finalEmail = `${phoneNumber}_${randomSuffix}@default.com`
    }

    // 创建用户（前台用户，角色为'user'）
    const [userId] = await db('users').insert({
      username: finalUsername,
      email: finalEmail,
      phone_number: phoneNumber,
      password_hash: '', // 前台用户不使用密码，使用手机号+验证码认证
      role: 'user',
      created_at: new Date(),
      updated_at: new Date()
    })

    // 生成JWT令牌
    const token = generateToken({
      id: userId,
      username: finalUsername,
      phoneNumber: phoneNumber,
      role: 'user'
    })

    return res.status(201).json({
      success: true,
      data: {
        user: {
          id: userId,
          username: finalUsername,
          email: finalEmail,
          phoneNumber: phoneNumber,
          role: 'user'
        },
        token
      },
      message: '注册成功'
    })
  } else {
    // ========== 传统注册（兼容模式，仅创建普通用户）==========
    // 用于测试或过渡期间，不推荐在生产中使用
    if (!username || !email || !password) {
      throw new ValidationError('请提供用户名、邮箱和密码')
    }

    // 检查用户名是否已存在
    const existingUsername = await db('users')
      .where('username', username)
      .first()

    if (existingUsername) {
      throw new ValidationError('用户名已存在')
    }

    // 检查邮箱是否已存在
    const existingEmail = await db('users')
      .where('email', email)
      .first()

    if (existingEmail) {
      throw new ValidationError('邮箱已存在')
    }

    // 密码哈希
    const passwordHash = await bcrypt.hash(password, 10)

    // 创建用户（普通用户，角色为'user'）
    const [userId] = await db('users').insert({
      username,
      email,
      phone_number: null, // 传统注册没有手机号
      password_hash: passwordHash,
      role: 'user', // 传统注册只能创建普通用户，不能创建管理员
      created_at: new Date(),
      updated_at: new Date()
    })

    // 生成JWT令牌
    const token = generateToken({
      id: userId,
      username: username,
      role: 'user'
    })

    return res.status(201).json({
      success: true,
      data: {
        user: {
          id: userId,
          username,
          email,
          phoneNumber: null,
          role: 'user'
        },
        token
      },
      message: '注册成功'
    })
  }
  } catch (error) {
    next(error)
  }
}

/**
 * 用户登录
 * 支持两种登录方式：
 * 1. 前台用户：手机号 + 验证码
 * 2. 后台管理员：用户名/邮箱 + 密码
 * 根据需求：如果用户未注册可直接注册并登录（仅限前台用户）
 */
export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const db = getDatabase()
    const { identifier: rawIdentifier, password, phoneNumber, verificationCode, username } = req.body

  // 支持username作为identifier的别名，以兼容前端
  const identifier = rawIdentifier || username

  // 判断登录方式：手机号登录还是传统登录
  if (phoneNumber) {
    // 手机号登录（前台用户）
    if (!verificationCode) {
      throw new ValidationError('请提供验证码')
    }

    // 验证验证码（硬编码为111111）
    if (verificationCode !== '111111') {
      throw new ValidationError('验证码错误')
    }

    // 查找用户（通过手机号）
    let user = await db('users')
      .where('phone_number', phoneNumber)
      .first()

    // 如果用户不存在，自动注册（根据需求：如果用户未注册可直接注册并登录）
    if (!user) {
      // 自动生成用户名和邮箱
      const autoUsername = `user_${phoneNumber}`
      const autoEmail = `${phoneNumber}@default.com`

      // 检查生成的用户名和邮箱是否已存在
      const existingUsernameOrEmail = await db('users')
        .where('username', autoUsername)
        .orWhere('email', autoEmail)
        .first()

      let finalUsername = autoUsername
      let finalEmail = autoEmail

      if (existingUsernameOrEmail) {
        // 如果冲突，添加随机后缀
        const randomSuffix = Math.floor(Math.random() * 10000)
        finalUsername = `${autoUsername}_${randomSuffix}`
        finalEmail = `${phoneNumber}_${randomSuffix}@default.com`
      }

      // 创建新用户（前台用户）
      const [userId] = await db('users').insert({
        username: finalUsername,
        email: finalEmail,
        phone_number: phoneNumber,
        password_hash: '', // 前台用户不使用密码
        role: 'user',
        created_at: new Date(),
        updated_at: new Date()
      })

      // 获取新创建的用户
      user = await db('users')
        .where('id', userId)
        .first()

      if (!user) {
        throw new Error('用户创建失败')
      }

      // 生成JWT令牌
      const token = generateToken({
        id: user.id,
        username: user.username,
        phoneNumber: user.phone_number,
        role: user.role
      })

      return res.json({
        success: true,
        data: {
          user: {
            id: user.id,
            username: user.username,
            email: user.email,
            phoneNumber: user.phone_number,
            role: user.role,
            avatar: user.avatar
          },
          token
        },
        message: '自动注册并登录成功'
      })
    } else {
      // 用户已存在，直接登录
      // 注意：前台用户没有密码，所以只验证验证码

      // 生成JWT令牌
      const token = generateToken({
        id: user.id,
        username: user.username,
        phoneNumber: user.phone_number,
        role: user.role
      })

      return res.json({
        success: true,
        data: {
          user: {
            id: user.id,
            username: user.username,
            email: user.email,
            phoneNumber: user.phone_number,
            role: user.role,
            avatar: user.avatar
          },
          token
        },
        message: '登录成功'
      })
    }
  } else {
    // 传统登录（后台管理员使用用户名/邮箱 + 密码）
    if (!identifier || !password) {
      throw new ValidationError('请提供用户名/邮箱和密码')
    }

    // 查找用户（通过用户名或邮箱）
    const user = await db('users')
      .where('username', identifier)
      .orWhere('email', identifier)
      .first()

    if (!user) {
      throw new UnauthorizedError('用户名或密码错误')
    }

    // 验证密码（后台管理员有密码）
    // 注意：前台用户password_hash为空，所以不能使用传统方式登录
    if (!user.password_hash) {
      throw new UnauthorizedError('该账户不支持密码登录，请使用手机号登录')
    }

    const isValidPassword = await bcrypt.compare(password, user.password_hash)

    if (!isValidPassword) {
      throw new UnauthorizedError('用户名或密码错误')
    }

    // 生成JWT令牌
    const token = generateToken({
      id: user.id,
      username: user.username,
      role: user.role
    })

    return res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          phoneNumber: user.phone_number,
          role: user.role,
          avatar: user.avatar
        },
        token
      },
      message: '登录成功'
    })
  }
  } catch (error) {
    next(error)
  }
}

/**
 * 用户退出
 */
export async function logout(req: Request, res: Response) {
  // TODO: 实现令牌黑名单或刷新令牌机制
  res.json({
    success: true,
    message: '退出成功'
  })
}

/**
 * 获取当前用户信息
 */
export async function getCurrentUser(req: Request, res: Response, next: NextFunction) {
  try {
    const db = getDatabase()
    const userId = req.user?.id

  if (!userId) {
    throw new UnauthorizedError('用户未认证')
  }

  const user = await db('users')
    .select('id', 'username', 'email', 'phone_number', 'role', 'avatar', 'created_at')
    .where('id', userId)
    .first()

  if (!user) {
    throw new UnauthorizedError('用户不存在')
  }

  res.json({
    success: true,
    data: {
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        phoneNumber: user.phone_number,
        role: user.role,
        avatar: user.avatar,
        createdAt: user.created_at
      }
    }
  })
  } catch (error) {
    next(error)
  }
}

