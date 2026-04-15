import { Request, Response, NextFunction } from 'express'
import { getDatabase } from '../database/connection'
import { ValidationError, NotFoundError } from '../middleware/errorHandler'
// Error handling wrapper added

/**
 * 获取所有工具列表
 * 支持按类型和启用状态筛选
 */
export async function getTools(req: Request, res: Response) {
  const db = getDatabase()
  const { tool_type, is_enabled } = req.query

  // 构建查询
  let query = db('tools').select('*')

  // 应用筛选条件
  if (tool_type) {
    query = query.where('tool_type', tool_type)
  }

  if (is_enabled !== undefined) {
    let enabledBool: boolean
    if (typeof is_enabled === 'string') {
      // 处理字符串'true'/'false'
      if (is_enabled === 'true') {
        enabledBool = true
      } else if (is_enabled === 'false') {
        enabledBool = false
      } else {
        throw new ValidationError('is_enabled参数必须是true、false、0或1')
      }
    } else if (typeof is_enabled === 'boolean') {
      enabledBool = is_enabled
    } else if (typeof is_enabled === 'number' && (is_enabled === 0 || is_enabled === 1)) {
      enabledBool = Boolean(is_enabled)
    } else {
      throw new ValidationError('is_enabled参数必须是true、false、0或1')
    }
    query = query.where('is_enabled', enabledBool)
  }

  // 排序
  const tools = await query.orderBy('created_at', 'desc')

  // 解析config字段
  const parsedTools = tools.map(tool => ({
    ...tool,
    config: tool.config ? JSON.parse(tool.config) : {}
  }))

  res.json({
    success: true,
    data: { tools: parsedTools }
  })
}

/**
 * 根据slug获取单个工具详情
 */
export async function getToolBySlug(req: Request, res: Response, next: NextFunction) {
  try {
    const db = getDatabase()
    const { slug } = req.params

    const tool = await db('tools')
      .where('slug', slug)
      .first()

    if (!tool) {
      throw new NotFoundError('工具不存在')
    }

    // 解析config字段
    tool.config = tool.config ? JSON.parse(tool.config) : {}

    res.json({
      success: true,
      data: { tool }
    })
  } catch (error) {
    next(error)
  }
}

/**
 * 创建新工具（仅管理员）
 */
export async function createTool(req: Request, res: Response) {
  const db = getDatabase()
  const {
    name,
    slug,
    tool_type,
    description,
    icon,
    component_name,
    is_enabled = true,
    config
  } = req.body

  // 验证输入
  if (!name || !slug || !tool_type || !description || !component_name) {
    throw new ValidationError('请提供工具名称、slug、类型、描述和组件名称')
  }

  // 检查slug是否重复
  const existingTool = await db('tools')
    .where('slug', slug)
    .first()

  if (existingTool) {
    throw new ValidationError('工具slug已存在')
  }

  // 验证is_enabled字段
  let enabledBool: boolean = true // 默认值
  if (is_enabled !== undefined) {
    if (typeof is_enabled === 'boolean') {
      enabledBool = is_enabled
    } else if (typeof is_enabled === 'number' && (is_enabled === 0 || is_enabled === 1)) {
      enabledBool = Boolean(is_enabled)
    } else {
      throw new ValidationError('请提供有效的启用状态（布尔值或0/1）')
    }
  }

  // 插入新工具
  const [toolId] = await db('tools').insert({
    name,
    slug,
    tool_type,
    description,
    icon: icon || 'Picture',
    component_name,
    is_enabled: enabledBool,
    config: config ? JSON.stringify(config) : '{}',
    created_at: new Date(),
    updated_at: new Date()
  })

  // 获取新创建的工具
  const newTool = await db('tools')
    .where('id', toolId)
    .first()

  newTool.config = newTool.config ? JSON.parse(newTool.config) : {}

  res.status(201).json({
    success: true,
    data: { tool: newTool },
    message: '工具创建成功'
  })
}

/**
 * 更新工具（仅管理员）
 */
export async function updateTool(req: Request, res: Response) {
  const db = getDatabase()
  const { id } = req.params
  const {
    name,
    slug,
    tool_type,
    description,
    icon,
    component_name,
    is_enabled,
    config
  } = req.body

  // 检查工具是否存在
  const existingTool = await db('tools').where('id', id).first()
  if (!existingTool) {
    throw new NotFoundError('工具不存在')
  }

  // 如果更新slug，检查是否与其他工具冲突
  if (slug && slug !== existingTool.slug) {
    const duplicateTool = await db('tools')
      .where('slug', slug)
      .whereNot('id', id)
      .first()

    if (duplicateTool) {
      throw new ValidationError('工具slug已存在')
    }
  }

  // 构建更新数据
  const updateData: any = {
    updated_at: new Date()
  }

  if (name !== undefined) updateData.name = name
  if (slug !== undefined) updateData.slug = slug
  if (tool_type !== undefined) updateData.tool_type = tool_type
  if (description !== undefined) updateData.description = description
  if (icon !== undefined) updateData.icon = icon
  if (component_name !== undefined) updateData.component_name = component_name
  if (is_enabled !== undefined) {
    let enabledBool: boolean
    if (typeof is_enabled === 'boolean') {
      enabledBool = is_enabled
    } else if (typeof is_enabled === 'number' && (is_enabled === 0 || is_enabled === 1)) {
      enabledBool = Boolean(is_enabled)
    } else {
      throw new ValidationError('请提供有效的启用状态（布尔值或0/1）')
    }
    updateData.is_enabled = enabledBool
  }
  if (config !== undefined) updateData.config = JSON.stringify(config)

  // 更新工具
  await db('tools').where('id', id).update(updateData)

  // 获取更新后的工具
  const updatedTool = await db('tools')
    .where('id', id)
    .first()

  updatedTool.config = updatedTool.config ? JSON.parse(updatedTool.config) : {}

  res.json({
    success: true,
    data: { tool: updatedTool },
    message: '工具更新成功'
  })
}

/**
 * 删除工具（仅管理员）
 */
export async function deleteTool(req: Request, res: Response) {
  const db = getDatabase()
  const { id } = req.params

  // 检查工具是否存在
  const tool = await db('tools').where('id', id).first()
  if (!tool) {
    throw new NotFoundError('工具不存在')
  }

  // 检查是否有使用记录关联该工具
  const relatedUsage = await db('tool_usage')
    .where('tool_id', id)
    .limit(1)
    .first()

  if (relatedUsage) {
    throw new ValidationError('该工具已有使用记录，无法删除')
  }

  // 删除工具
  await db('tools').where('id', id).delete()

  res.json({
    success: true,
    message: '工具删除成功'
  })
}

/**
 * 更新工具启用状态（仅管理员）
 */
export async function updateToolStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const db = getDatabase()
    const { id } = req.params
    const { is_enabled } = req.body

    // 检查工具是否存在
    const tool = await db('tools').where('id', id).first()
    if (!tool) {
      throw new NotFoundError('工具不存在')
    }

    // 验证输入 - 接受布尔值或整数0/1
    let enabledBool: boolean
    if (typeof is_enabled === 'boolean') {
      enabledBool = is_enabled
    } else if (typeof is_enabled === 'number' && (is_enabled === 0 || is_enabled === 1)) {
      enabledBool = Boolean(is_enabled)
    } else {
      throw new ValidationError('请提供有效的启用状态（布尔值或0/1）')
    }

    // 更新启用状态 - SQLite会自动将布尔值转换为0/1
    await db('tools')
      .where('id', id)
      .update({
        is_enabled: enabledBool,
        updated_at: new Date()
      })

    res.json({
      success: true,
      data: { is_enabled: enabledBool },
      message: `工具已${enabledBool ? '启用' : '禁用'}`
    })
  } catch (error) {
    next(error)
  }
}

/**
 * 更新工具配置（仅管理员）
 */
export async function updateToolConfig(req: Request, res: Response) {
  const db = getDatabase()
  const { id } = req.params
  const { config } = req.body

  // 检查工具是否存在
  const tool = await db('tools').where('id', id).first()
  if (!tool) {
    throw new NotFoundError('工具不存在')
  }

  // 验证输入
  if (!config || typeof config !== 'object') {
    throw new ValidationError('请提供有效的配置对象')
  }

  // 合并现有配置
  const existingConfig = tool.config ? JSON.parse(tool.config) : {}
  const mergedConfig = { ...existingConfig, ...config }

  // 更新配置
  await db('tools')
    .where('id', id)
    .update({
      config: JSON.stringify(mergedConfig),
      updated_at: new Date()
    })

  const updatedTool = await db('tools')
    .where('id', id)
    .first()

  updatedTool.config = mergedConfig

  res.json({
    success: true,
    data: { tool: updatedTool },
    message: '工具配置更新成功'
  })
}