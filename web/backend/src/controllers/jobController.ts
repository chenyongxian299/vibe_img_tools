import { Request, Response } from 'express'
import { getDatabase } from '../database/connection'
import { NotFoundError } from '../middleware/errorHandler'

/**
 * 获取任务状态
 */
export async function getJobStatus(req: Request, res: Response) {
  const db = getDatabase()
  const { id } = req.params

  // 获取任务信息
  const job = await db('image_jobs')
    .select(
      'image_jobs.*',
      'tools.name as tool_name',
      'tools.slug as tool_slug',
      'models.name as model_name',
      'vendors.name as vendor_name'
    )
    .leftJoin('tools', 'image_jobs.tool_id', 'tools.id')
    .leftJoin('models', 'image_jobs.model_id', 'models.id')
    .leftJoin('vendors', 'models.vendor_id', 'vendors.id')
    .where('image_jobs.id', id)
    .first()

  if (!job) {
    throw new NotFoundError('任务不存在')
  }

  // 计算处理时间（如果已完成）
  let processingTime = null
  if (job.completed_at) {
    const createdTime = new Date(job.created_at).getTime()
    const completedTime = new Date(job.completed_at).getTime()
    processingTime = Math.round((completedTime - createdTime) / 1000) // 转换为秒
  }

  // 解析参数
  const parameters = job.parameters ? JSON.parse(job.parameters) : {}
  const outputImagePath = job.output_image_path ? JSON.parse(job.output_image_path) : []

  // 将服务器端文件路径转换为URL可访问路径
  const convertToUrlPath = (serverPath: string): string => {
    if (!serverPath) return serverPath
    // 移除可能的相对路径前缀如 ./
    const normalizedPath = serverPath.replace(/^\.\//, '')
    // 如果路径以 uploads/ 开头，添加 / 前缀使其成为URL路径
    if (normalizedPath.startsWith('uploads/')) {
      return '/' + normalizedPath
    }
    // 如果路径已经是绝对路径（以 / 开头），直接返回
    if (normalizedPath.startsWith('/')) {
      return normalizedPath
    }
    // 其他情况，假定为相对于uploads的路径
    return '/uploads/' + normalizedPath
  }

  // 转换输入图片路径
  const inputImageUrl = job.input_image_path ? convertToUrlPath(job.input_image_path) : null

  // 转换输出图片路径数组
  const outputImageUrls = outputImagePath.map((path: string) => convertToUrlPath(path))

  // 构建响应数据
  const jobData = {
    id: job.id,
    user_id: job.user_id,
    tool_id: job.tool_id,
    tool_name: job.tool_name,
    tool_slug: job.tool_slug,
    model_id: job.model_id,
    model_name: job.model_name,
    vendor_name: job.vendor_name,
    input_image_path: inputImageUrl,
    output_image_path: outputImageUrls,
    parameters,
    status: job.status,
    error_message: job.error_message,
    created_at: job.created_at,
    completed_at: job.completed_at,
    processingTime
  }

  res.json({
    success: true,
    data: { job: jobData }
  })
}

/**
 * 取消任务
 * 注意：实际取消逻辑需要根据具体AI提供商实现
 */
export async function cancelJob(req: Request, res: Response) {
  const db = getDatabase()
  const { id } = req.params
  const userId = (req as any).user?.id

  // 获取任务信息
  const job = await db('image_jobs')
    .where('id', id)
    .first()

  if (!job) {
    throw new NotFoundError('任务不存在')
  }

  // 检查用户权限（只能取消自己的任务）
  if (job.user_id !== userId) {
    throw new NotFoundError('无权操作此任务')
  }

  // 检查任务状态是否可以取消
  if (job.status === 'completed' || job.status === 'failed') {
    throw new Error('任务已结束，无法取消')
  }

  if (job.status === 'canceling' || job.status === 'canceled') {
    throw new Error('任务已在取消中或已取消')
  }

  // 更新任务状态
  await db('image_jobs')
    .where('id', id)
    .update({
      status: 'canceling',
      error_message: '用户取消请求',
      updated_at: new Date()
    })

  // TODO: 实际取消AI处理逻辑（需要根据具体AI提供商实现）

  res.json({
    success: true,
    data: { jobId: id, status: 'canceling' },
    message: '任务取消请求已发送'
  })
}