import { Request, Response } from 'express'
import { getDatabase } from '../database/connection'
import { ValidationError, NotFoundError } from '../middleware/errorHandler'

/**
 * 获取所有厂商列表
 */
export async function getVendors(req: Request, res: Response) {
  const db = getDatabase()
  const vendors = await db('vendors')
    .select('*')
    .orderBy('created_at', 'desc')

  res.json({
    success: true,
    data: { vendors }
  })
}

/**
 * 获取单个厂商详情
 */
export async function getVendorById(req: Request, res: Response) {
  const db = getDatabase()
  const { id } = req.params

  const vendor = await db('vendors')
    .where('id', id)
    .first()

  if (!vendor) {
    throw new NotFoundError('厂商不存在')
  }

  res.json({
    success: true,
    data: { vendor }
  })
}

/**
 * 创建新厂商（仅管理员）
 */
export async function createVendor(req: Request, res: Response) {
  const db = getDatabase()
  const { name, description, website } = req.body

  // 验证输入
  if (!name) {
    throw new ValidationError('请提供厂商名称')
  }

  // 检查厂商名称是否重复
  const existingVendor = await db('vendors')
    .where('name', name)
    .first()

  if (existingVendor) {
    throw new ValidationError('厂商名称已存在')
  }

  // 插入新厂商
  const [vendorId] = await db('vendors').insert({
    name,
    description: description || '',
    website: website || '',
    created_at: new Date(),
    updated_at: new Date()
  })

  // 获取新创建的厂商
  const newVendor = await db('vendors')
    .where('id', vendorId)
    .first()

  res.status(201).json({
    success: true,
    data: { vendor: newVendor },
    message: '厂商创建成功'
  })
}

/**
 * 更新厂商（仅管理员）
 */
export async function updateVendor(req: Request, res: Response) {
  const db = getDatabase()
  const { id } = req.params
  const { name, description, website } = req.body

  // 检查厂商是否存在
  const existingVendor = await db('vendors').where('id', id).first()
  if (!existingVendor) {
    throw new NotFoundError('厂商不存在')
  }

  // 如果更新名称，检查是否与其他厂商冲突
  if (name && name !== existingVendor.name) {
    const duplicateVendor = await db('vendors')
      .where('name', name)
      .whereNot('id', id)
      .first()

    if (duplicateVendor) {
      throw new ValidationError('厂商名称已存在')
    }
  }

  // 构建更新数据
  const updateData: any = {
    updated_at: new Date()
  }

  if (name !== undefined) updateData.name = name
  if (description !== undefined) updateData.description = description
  if (website !== undefined) updateData.website = website

  // 更新厂商
  await db('vendors').where('id', id).update(updateData)

  // 获取更新后的厂商
  const updatedVendor = await db('vendors')
    .where('id', id)
    .first()

  res.json({
    success: true,
    data: { vendor: updatedVendor },
    message: '厂商更新成功'
  })
}

/**
 * 删除厂商（仅管理员）
 */
export async function deleteVendor(req: Request, res: Response) {
  const db = getDatabase()
  const { id } = req.params

  // 检查厂商是否存在
  const vendor = await db('vendors').where('id', id).first()
  if (!vendor) {
    throw new NotFoundError('厂商不存在')
  }

  // 检查是否有模型关联该厂商
  const relatedModels = await db('models')
    .where('vendor_id', id)
    .limit(1)
    .first()

  if (relatedModels) {
    throw new ValidationError('该厂商下有关联的模型，无法删除')
  }

  // 删除厂商
  await db('vendors').where('id', id).delete()

  res.json({
    success: true,
    message: '厂商删除成功'
  })
}