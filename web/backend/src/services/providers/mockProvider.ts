import { AIProvider, AIProcessRequest, AIProcessResult } from '../aiService'
import fs from 'fs'
import path from 'path'
import sharp from 'sharp'

/**
 * 模拟AI提供商
 * 用于开发和测试，不调用真实API
 */
export class MockProvider implements AIProvider {
  name = 'mock'
  supportedModelTypes = ['text-to-image', 'image-to-image', 'image-to-text']

  async processImage(request: AIProcessRequest): Promise<AIProcessResult> {
    const { inputImagePath, parameters } = request

    // 模拟处理延迟
    await new Promise(resolve => setTimeout(resolve, 3000))

    try {
      // 读取输入图片
      const inputBuffer: Buffer = fs.readFileSync(inputImagePath)
      const inputDir = path.dirname(inputImagePath)
      const inputExt = path.extname(inputImagePath)

      // 根据参数处理图片
      let outputBuffer: Buffer = inputBuffer
      const outputImages: string[] = []

      // 1. 调整宽高比
      if (parameters.aspectRatio) {
        const [widthRatio, heightRatio] = parameters.aspectRatio.split(':').map(Number)
        const targetWidth = 800 // 默认宽度
        const targetHeight = Math.round((targetWidth * heightRatio) / widthRatio)

        outputBuffer = await sharp(inputBuffer)
          .resize(targetWidth, targetHeight, { fit: 'cover' })
          .toBuffer()
      }

      // 2. 调整清晰度
      if (parameters.clarity) {
        const qualityMap = { low: 70, medium: 85, high: 95 }
        const quality = qualityMap[parameters.clarity as keyof typeof qualityMap] || 85

        outputBuffer = await sharp(outputBuffer)
          .jpeg({ quality })
          .toBuffer()
      }

      // 3. 模拟移除背景（添加白色背景）
      if (parameters.removeBackground) {
        outputBuffer = await sharp(outputBuffer)
          .flatten({ background: { r: 255, g: 255, b: 255 } })
          .toBuffer()
      }

      // 4. 模拟添加阴影
      if (parameters.addShadow) {
        // 这里只是演示，实际阴影效果需要更复杂的处理
        outputBuffer = await sharp(outputBuffer)
          .extend({
            top: 20,
            bottom: 20,
            left: 20,
            right: 20,
            background: { r: 255, g: 255, b: 255 }
          })
          .toBuffer()
      }

      // 5. 转换为指定格式
      let outputExt = inputExt
      if (parameters.exportFormat) {
        outputExt = '.' + parameters.exportFormat
      }

      // 生成输出文件名
      const timestamp = Date.now()
      const outputFilename = `processed-${timestamp}${outputExt}`
      const outputPath = path.join(inputDir, outputFilename)

      // 保存处理后的图片
      fs.writeFileSync(outputPath, outputBuffer)

      // 如果是PNG格式，确保透明度
      if (outputExt.toLowerCase() === '.png') {
        await sharp(outputBuffer)
          .ensureAlpha()
          .toFile(outputPath)
      }

      outputImages.push(outputPath)

      return {
        success: true,
        outputImages,
        processingTime: 3, // 3秒模拟处理时间
        metadata: {
          originalSize: inputBuffer.length,
          processedSize: outputBuffer.length,
          parameters,
          mock: true
        }
      }

    } catch (error) {
      return {
        success: false,
        outputImages: [],
        processingTime: 0,
        error: `模拟处理失败: ${error instanceof Error ? error.message : String(error)}`,
        metadata: { mock: true }
      }
    }
  }

  async testConnection(config: any): Promise<boolean> {
    // 模拟连接测试
    await new Promise(resolve => setTimeout(resolve, 500))
    return true
  }
}