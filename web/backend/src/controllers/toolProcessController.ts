import { Request, Response } from 'express'
import multer from 'multer'
import path from 'path'
import fs from 'fs'
import { getDatabase } from '../database/connection'
import { ValidationError, NotFoundError } from '../middleware/errorHandler'
import { processProductWhiteBackground } from '../services/toolProcessors/productWhiteBackgroundProcessor'

// 配置multer存储
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    // 创建按日期组织的临时目录
    const date = new Date()
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')

    const uploadDir = path.join(
      process.cwd(),
      'uploads',
      'temp',
      `${year}-${month}-${day}`
    )

    // 确保目录存在
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true })
    }

    cb(null, uploadDir)
  },
  filename: (req, file, cb) => {
    // 生成唯一文件名
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9)
    const ext = path.extname(file.originalname)
    cb(null, file.fieldname + '-' + uniqueSuffix + ext)
  }
})

// 文件过滤器
const fileFilter = (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  // 允许的图片格式
  const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true)
  } else {
    cb(new Error('不支持的文件格式。仅支持JPEG、PNG、WebP、GIF格式'))
  }
}

// 创建multer实例
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 20 * 1024 * 1024, // 20MB限制
  }
})

/**
 * 处理图片上传和工具处理请求
 * 根据工具slug动态调用相应的处理器
 */
export const processImage = [
  // 处理单个图片上传
  upload.single('image'),

  // 主处理函数
  async (req: Request, res: Response) => {
    try {
      const { slug } = req.params
      const userId = (req as any).user?.id

      // 验证用户认证
      if (!userId) {
        throw new ValidationError('用户未认证')
      }

      // 验证文件上传
      if (!req.file) {
        throw new ValidationError('请上传图片文件')
      }

      // 获取请求参数
      const {
        modelId,
        generateType = 'single',
        aspectRatio = '1:1',
        quality = '2k',
        outputFormat = 'png',
        removeBackground = 'true',
        addShadow = 'false',
        shadowIntensity = 'medium',
        backgroundColor = '#FFFFFF',
        enableEdgeSmoothing = 'true',
        keepShadows = 'false',
        customWidth,
        customHeight
      } = req.body

      // 获取工具信息
      const db = getDatabase()
      const tool = await db('tools')
        .where('slug', slug)
        .where('is_enabled', true)
        .first()

      if (!tool) {
        // 清理上传的文件
        if (req.file.path) {
          fs.unlink(req.file.path, () => {})
        }
        throw new NotFoundError('工具不存在或已被禁用')
      }

      // 验证模型（如果指定了模型ID）
      let model = null
      if (modelId) {
        model = await db('models')
          .where('id', modelId)
          .where('is_active', true)
          .first()

        if (!model) {
          throw new ValidationError('指定的模型不存在或已禁用')
        }
      }

      // 准备参数
      const parameters: any = {
        generateType,
        aspectRatio,
        quality,
        outputFormat,
        removeBackground: removeBackground === 'true',
        addShadow: addShadow === 'true',
        shadowIntensity,
        backgroundColor,
        enableEdgeSmoothing: enableEdgeSmoothing === 'true',
        keepShadows: keepShadows === 'true',
        originalFilename: req.file.originalname,
        fileSize: req.file.size,
        mimeType: req.file.mimetype
      }

      // 处理自定义尺寸
      if (aspectRatio === 'custom' && customWidth && customHeight) {
        parameters.customSize = {
          width: parseInt(customWidth, 10),
          height: parseInt(customHeight, 10)
        }
      }

      // 创建任务记录
      const [jobId] = await db('image_jobs').insert({
        user_id: userId,
        tool_id: tool.id,
        model_id: model?.id || null,
        input_image_path: req.file.path,
        output_image_path: JSON.stringify([]),
        parameters: JSON.stringify(parameters),
        status: 'pending',
        created_at: new Date()
      })

      // 创建使用记录
      await db('tool_usage').insert({
        user_id: userId,
        tool_id: tool.id,
        job_id: jobId,
        ip_address: req.ip || req.socket.remoteAddress,
        user_agent: req.get('User-Agent') || '',
        created_at: new Date()
      })

      // 根据工具类型异步处理
      // 这里我们只处理商品白底图工具，其他工具可以扩展
      if (slug === 'product-white-background') {
        // 异步处理（不阻塞响应）
        processProductWhiteBackground(jobId, req.file.path, parameters, model)
          .catch(error => {
            console.error(`任务 ${jobId} 处理失败:`, error)
            // 更新任务状态为失败
            db('image_jobs')
              .where('id', jobId)
              .update({
                status: 'failed',
                error_message: error.message,
                completed_at: new Date()
              })
              .catch(dbError => {
                console.error(`更新任务 ${jobId} 状态失败:`, dbError)
              })
          })
      } else {
        // 其他工具类型暂不支持
        await db('image_jobs')
          .where('id', jobId)
          .update({
            status: 'failed',
            error_message: '该工具类型暂未实现处理逻辑',
            completed_at: new Date()
          })

        // 清理上传的文件
        fs.unlink(req.file.path, () => {})

        throw new ValidationError('该工具类型暂未实现')
      }

      // 返回任务ID，让客户端轮询状态
      res.json({
        success: true,
        data: {
          jobId,
          message: '任务已创建，正在处理中'
        }
      })

    } catch (error) {
      // 清理上传的文件（如果存在）
      if (req.file?.path && fs.existsSync(req.file.path)) {
        fs.unlink(req.file.path, () => {})
      }

      // 传递错误给全局错误处理器
      throw error
    }
  }
]

