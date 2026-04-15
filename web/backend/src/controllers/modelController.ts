import { Request, Response } from 'express'
import { getDatabase } from '../database/connection'
import { ValidationError, NotFoundError, UnauthorizedError } from '../middleware/errorHandler'

/**
 * 获取所有模型列表
 * 支持分页和筛选
 */
export async function getModels(req: Request, res: Response) {
  const db = getDatabase()
  const {
    page = 1,
    limit = 20,
    is_active,
    vendor_id,
    model_type
  } = req.query

  const offset = (Number(page) - 1) * Number(limit)

  // 构建查询
  let query = db('models')
    .leftJoin('vendors', 'models.vendor_id', 'vendors.id')
    .select(
      'models.*',
      'vendors.name as vendor_name',
      'vendors.description as vendor_description'
    )

  // 应用筛选条件
  if (is_active !== undefined) {
    query = query.where('models.is_active', is_active === 'true')
  }

  if (vendor_id) {
    query = query.where('models.vendor_id', vendor_id)
  }

  if (model_type) {
    query = query.where('models.model_type', model_type)
  }

  // 获取总数
  const countQuery = query.clone().count('* as total')
  const countResult = await countQuery.first()
  const total = Number(countResult?.total) || 0

  // 获取分页数据
  const models = await query
    .orderBy('models.created_at', 'desc')
    .offset(offset)
    .limit(Number(limit))

  // 解析config字段并转换类型，移除敏感字段
  const parsedModels = models.map(model => {
    const { api_key: _, ...modelWithoutKey } = model
    return {
      ...modelWithoutKey,
      config: model.config ? JSON.parse(model.config) : {},
      is_active: Boolean(model.is_active) // 将整数0/1转换为布尔值
    }
  })

  res.json({
    success: true,
    data: {
      models: parsedModels,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        totalPages: Math.ceil(total / Number(limit))
      }
    }
  })
}

/**
 * 获取单个模型详情
 */
export async function getModelById(req: Request, res: Response) {
  const db = getDatabase()
  const { id } = req.params

  const model = await db('models')
    .leftJoin('vendors', 'models.vendor_id', 'vendors.id')
    .select(
      'models.*',
      'vendors.name as vendor_name',
      'vendors.description as vendor_description'
    )
    .where('models.id', id)
    .first()

  if (!model) {
    throw new NotFoundError('模型不存在')
  }

  // 解析config字段并转换类型，移除敏感字段
  const { api_key: _, ...modelWithoutKey } = model
  modelWithoutKey.config = model.config ? JSON.parse(model.config) : {}
  modelWithoutKey.is_active = Boolean(model.is_active) // 将整数0/1转换为布尔值

  res.json({
    success: true,
    data: { model: modelWithoutKey }
  })
}

/**
 * 创建新模型（仅管理员）
 */
export async function createModel(req: Request, res: Response) {
  const db = getDatabase()
  const {
    vendor_id,
    name,
    model_type,
    api_endpoint,
    api_key,
    config,
    is_active = true
  } = req.body

  // 验证输入
  if (!vendor_id || !name || !model_type || !api_endpoint) {
    throw new ValidationError('请提供厂商ID、名称、模型类型和API地址')
  }

  // 验证厂商是否存在
  const vendor = await db('vendors').where('id', vendor_id).first()
  if (!vendor) {
    throw new ValidationError('厂商不存在')
  }

  // 检查模型名称是否重复
  const existingModel = await db('models')
    .where('name', name)
    .first()

  if (existingModel) {
    throw new ValidationError('模型名称已存在')
  }

  // 插入新模型
  const [modelId] = await db('models').insert({
    vendor_id,
    name,
    model_type,
    api_endpoint,
    api_key: api_key || '',
    config: config ? JSON.stringify(config) : '{}',
    is_active,
    created_at: new Date(),
    updated_at: new Date()
  })

  // 获取新创建的模型
  const newModel = await db('models')
    .leftJoin('vendors', 'models.vendor_id', 'vendors.id')
    .select(
      'models.*',
      'vendors.name as vendor_name',
      'vendors.description as vendor_description'
    )
    .where('models.id', modelId)
    .first()

  const { api_key: _, ...modelWithoutKey } = newModel
  modelWithoutKey.config = newModel.config ? JSON.parse(newModel.config) : {}
  modelWithoutKey.is_active = Boolean(newModel.is_active) // 将整数0/1转换为布尔值

  res.status(201).json({
    success: true,
    data: { model: modelWithoutKey },
    message: '模型创建成功'
  })
}

/**
 * 更新模型（仅管理员）
 */
export async function updateModel(req: Request, res: Response) {
  const db = getDatabase()
  const { id } = req.params
  const {
    vendor_id,
    name,
    model_type,
    api_endpoint,
    api_key,
    config,
    is_active
  } = req.body

  // 检查模型是否存在
  const existingModel = await db('models').where('id', id).first()
  if (!existingModel) {
    throw new NotFoundError('模型不存在')
  }

  // 如果需要更新厂商，验证厂商是否存在
  if (vendor_id && vendor_id !== existingModel.vendor_id) {
    const vendor = await db('vendors').where('id', vendor_id).first()
    if (!vendor) {
      throw new ValidationError('厂商不存在')
    }
  }

  // 如果更新名称，检查是否与其他模型冲突
  if (name && name !== existingModel.name) {
    const duplicateModel = await db('models')
      .where('name', name)
      .whereNot('id', id)
      .first()

    if (duplicateModel) {
      throw new ValidationError('模型名称已存在')
    }
  }

  // 构建更新数据
  const updateData: any = {
    updated_at: new Date()
  }

  if (vendor_id !== undefined) updateData.vendor_id = vendor_id
  if (name !== undefined) updateData.name = name
  if (model_type !== undefined) updateData.model_type = model_type
  if (api_endpoint !== undefined) updateData.api_endpoint = api_endpoint
  if (api_key !== undefined) updateData.api_key = api_key
  if (config !== undefined) updateData.config = JSON.stringify(config)
  if (is_active !== undefined) updateData.is_active = is_active

  // 更新模型
  await db('models').where('id', id).update(updateData)

  // 获取更新后的模型
  const updatedModel = await db('models')
    .leftJoin('vendors', 'models.vendor_id', 'vendors.id')
    .select(
      'models.*',
      'vendors.name as vendor_name',
      'vendors.description as vendor_description'
    )
    .where('models.id', id)
    .first()

  const { api_key: _, ...modelWithoutKey } = updatedModel
  modelWithoutKey.config = updatedModel.config ? JSON.parse(updatedModel.config) : {}
  modelWithoutKey.is_active = Boolean(updatedModel.is_active) // 将整数0/1转换为布尔值

  res.json({
    success: true,
    data: { model: modelWithoutKey },
    message: '模型更新成功'
  })
}

/**
 * 删除模型（仅管理员）
 */
export async function deleteModel(req: Request, res: Response) {
  const db = getDatabase()
  const { id } = req.params

  // 检查模型是否存在
  const model = await db('models').where('id', id).first()
  if (!model) {
    throw new NotFoundError('模型不存在')
  }

  // 检查是否有任务关联该模型
  const relatedJobs = await db('image_jobs')
    .where('model_id', id)
    .limit(1)
    .first()

  if (relatedJobs) {
    throw new ValidationError('该模型已被使用，无法删除')
  }

  // 删除模型
  await db('models').where('id', id).delete()

  res.json({
    success: true,
    message: '模型删除成功'
  })
}

/**
 * 测试模型连接
 */
export async function testModelConnection(req: Request, res: Response) {
  const db = getDatabase()
  const { id } = req.params

  // 获取模型信息
  const model = await db('models')
    .where('id', id)
    .first()

  if (!model) {
    throw new NotFoundError('模型不存在')
  }

  // TODO: 实际测试模型API连接
  // 这里暂时模拟测试
  const isConnected = model.api_endpoint && model.api_key

  if (isConnected) {
    res.json({
      success: true,
      data: { connected: true },
      message: '模型连接测试成功'
    })
  } else {
    res.json({
      success: false,
      data: { connected: false },
      message: '模型连接测试失败，请检查API地址和密钥'
    })
  }
}