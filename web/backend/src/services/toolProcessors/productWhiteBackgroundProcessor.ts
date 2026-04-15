import { getDatabase } from '../../database/connection'
import { aiService } from '../aiService'
import fs from 'fs'
import path from 'path'

/**
 * 处理商品白底图任务
 * @param jobId 任务ID
 * @param inputImagePath 输入图片路径
 * @param parameters 处理参数
 * @param model 选择的模型（可选，如果不指定则使用默认模型）
 */
export async function processProductWhiteBackground(
  jobId: number,
  inputImagePath: string,
  parameters: any,
  model: any = null
): Promise<void> {
  const db = getDatabase()

  try {
    // 更新任务状态为处理中
    await db('image_jobs')
      .where('id', jobId)
      .update({
        status: 'processing',
        updated_at: new Date()
      })

    let result
    let modelId = model?.id

    // 如果没有指定模型，使用第一个可用的图片转图片模型
    if (!modelId) {
      const defaultModel = await db('models')
        .where('model_type', 'image-to-image')
        .where('is_active', true)
        .orderBy('created_at', 'asc')
        .first()

      if (!defaultModel) {
        throw new Error('没有可用的图片处理模型')
      }

      modelId = defaultModel.id
    }

    // 使用AI服务处理图片
    result = await aiService.processImageWithModel(modelId, inputImagePath, parameters)

    if (!result.success) {
      throw new Error(result.error || 'AI处理失败')
    }

    // 验证输出图片
    const validOutputImages = result.outputImages.filter(outputPath => {
      if (!fs.existsSync(outputPath)) {
        console.warn(`输出文件不存在: ${outputPath}`)
        return false
      }
      return true
    })

    if (validOutputImages.length === 0) {
      throw new Error('AI处理未生成有效输出文件')
    }

    // 将输出文件移动到永久存储位置
    const permanentOutputPaths: string[] = []
    const date = new Date()
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')

    for (const outputPath of validOutputImages) {
      const filename = path.basename(outputPath)
      const permanentDir = path.join(
        process.cwd(),
        'uploads',
        'processed',
        `${year}-${month}-${day}`,
        `job_${jobId}`
      )

      // 确保目录存在
      if (!fs.existsSync(permanentDir)) {
        fs.mkdirSync(permanentDir, { recursive: true })
      }

      const permanentPath = path.join(permanentDir, filename)
      fs.copyFileSync(outputPath, permanentPath)
      permanentOutputPaths.push(permanentPath)

      // 清理临时文件
      try {
        fs.unlinkSync(outputPath)
      } catch (error) {
        console.warn(`清理临时文件失败 ${outputPath}:`, error)
      }
    }

    // 清理输入文件（临时文件）
    try {
      if (fs.existsSync(inputImagePath)) {
        fs.unlinkSync(inputImagePath)
      }
    } catch (error) {
      console.warn(`清理输入文件失败 ${inputImagePath}:`, error)
    }

    // 更新任务状态为完成
    await db('image_jobs')
      .where('id', jobId)
      .update({
        status: 'completed',
        output_image_path: JSON.stringify(permanentOutputPaths),
        completed_at: new Date(),
        updated_at: new Date()
      })

    // 更新工具使用次数
    const job = await db('image_jobs').where('id', jobId).first()
    if (job?.tool_id) {
      await db('tools')
        .where('id', job.tool_id)
        .increment('usage_count', 1)
    }

    console.log(`任务 ${jobId} 处理完成，生成 ${permanentOutputPaths.length} 个文件`)

  } catch (error) {
    // 更新任务状态为失败
    await db('image_jobs')
      .where('id', jobId)
      .update({
        status: 'failed',
        error_message: error instanceof Error ? error.message : String(error),
        completed_at: new Date(),
        updated_at: new Date()
      })

    // 清理临时文件（如果存在）
    try {
      if (fs.existsSync(inputImagePath)) {
        fs.unlinkSync(inputImagePath)
      }
    } catch (error) {
      console.warn(`清理失败任务的输入文件失败 ${inputImagePath}:`, error)
    }

    // 重新抛出错误以便调用者知道
    throw error
  }
}