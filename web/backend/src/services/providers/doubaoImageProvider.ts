import { AIProvider, AIProcessRequest, AIProcessResult } from '../aiService'
import * as fs from 'fs'
import * as path from 'path'
import OpenAI from 'openai'
import sharp from 'sharp'

// Buffer类型
import { Buffer } from 'buffer'

/**
 * 豆包AI图片处理提供商
 * 调用字节跳动豆包API进行图片处理
 */
export class DoubaoImageProvider implements AIProvider {
  name = '豆包'
  supportedModelTypes = ['image-to-image']

  /**
   * 处理图片 - 调用豆包API移除背景并生成白底图
   */
  async processImage(request: AIProcessRequest): Promise<AIProcessResult> {
    const { inputImagePath, parameters, modelConfig } = request
    const startTime = Date.now()

    try {
      // 读取API配置
      const apiKey = modelConfig.apiKey || process.env.DOUBAO_API_KEY
      const apiEndpoint = modelConfig.apiEndpoint || 'https://ark.cn-beijing.volces.com/api/v3'

      if (!apiKey) {
        throw new Error('豆包API密钥未配置，请设置DOUBAO_API_KEY环境变量或在模型配置中设置apiKey')
      }

      // 读取图片文件
      const imageBuffer = fs.readFileSync(inputImagePath)
      const inputDir = path.dirname(inputImagePath)
      const inputExt = path.extname(inputImagePath).toLowerCase()

      // 根据参数构建OpenAI兼容的请求参数
      const openAIParams = this.buildOpenAIParameters(parameters, imageBuffer, modelConfig, inputImagePath)

      // 创建OpenAI客户端
      const openai = new OpenAI({
        apiKey: apiKey,
        baseURL: apiEndpoint,
      })

      // 调用豆包API（通过OpenAI SDK）
      console.log(`调用豆包API（通过OpenAI SDK）: ${apiEndpoint}/images/generations`)
      console.log(`使用模型: ${openAIParams.model}`)

      let response: any
      try {
        // 使用OpenAI SDK调用豆包API
        // 注意：OpenAI SDK的images.generate方法期望特定的参数格式
        // 我们将所有参数传递给它，SDK会处理额外的字段
        // 使用类型断言绕过OpenAI SDK的类型检查，因为豆包API支持额外参数
        response = await openai.images.generate(openAIParams as any)
      } catch (error: any) {
        console.error('OpenAI SDK调用失败:', error.message)
        // 尝试使用原始请求体作为备用方案
        console.log('尝试使用备用请求格式...')
        const rawRequest = this.buildAPIRequest(parameters, imageBuffer, modelConfig, inputImagePath)

        // 使用fetch API发送原始请求（保持与OpenAI SDK一致）
        // 使用AbortController设置超时
        const controller = new AbortController()
        const timeoutId = setTimeout(() => controller.abort(), 30000)

        const fetchResponse = await fetch(`${apiEndpoint}/images/generations`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
            ...rawRequest.headers
          },
          body: JSON.stringify(rawRequest.body),
          signal: controller.signal
        })

        clearTimeout(timeoutId)

        if (!fetchResponse.ok) {
          throw new Error(`HTTP ${fetchResponse.status}: ${await fetchResponse.text()}`)
        }

        response = await fetchResponse.json()
      }

      // 调试日志：打印响应
      console.log('豆包API响应:', JSON.stringify(response).substring(0, 500))

      // 解析响应数据
      const result = await this.parseAPIResponse(response, parameters, inputDir)

      const processingTime = (Date.now() - startTime) / 1000

      return {
        success: true,
        outputImages: result.outputImages,
        processingTime,
        metadata: {
          apiResponse: response.data,
          parameters,
          modelConfig: { ...modelConfig, apiKey: '***' } // 隐藏密钥
        }
      }

    } catch (error) {
      const processingTime = (Date.now() - startTime) / 1000
      const errorMessage = error instanceof Error ? error.message : String(error)

      // 根据错误类型提供更详细的错误信息
      let detailedError = errorMessage

      if (error instanceof OpenAI.APIError) {
        // OpenAI SDK错误
        detailedError = `豆包API错误 ${error.status || 'unknown'}: ${error.message}`
        console.error('豆包API SDK错误:', error)
      } else if (error && typeof error === 'object' && 'status' in error && 'response' in error) {
        // 类似axios的错误对象
        const axiosLikeError = error as any
        if (axiosLikeError.response) {
          // 服务器响应了错误状态码
          detailedError = `豆包API错误 ${axiosLikeError.response.status}: ${JSON.stringify(axiosLikeError.response.data)}`
          console.error(`豆包API错误响应: ${axiosLikeError.response.status}`, axiosLikeError.response.data)
        } else if (axiosLikeError.request) {
          // 请求已发送但没有收到响应
          detailedError = '豆包API请求无响应，请检查网络连接或API端点'
          console.error('豆包API请求无响应:', axiosLikeError.request)
        } else {
          // 请求配置错误
          detailedError = `豆包API请求配置错误: ${errorMessage}`
          console.error('豆包API请求配置错误:', errorMessage)
        }
      } else {
        console.error('豆包API调用失败:', errorMessage)
      }

      // 如果API调用失败，回退到模拟处理
      console.log('豆包API调用失败，回退到基本处理')
      const fallbackResult = await this.fallbackProcessing(inputImagePath, parameters)

      if (fallbackResult.success) {
        return {
          ...fallbackResult,
          processingTime,
          metadata: { ...fallbackResult.metadata, fallback: true, originalError: detailedError }
        }
      }

      return {
        success: false,
        outputImages: [],
        processingTime,
        error: `豆包处理失败: ${detailedError}`,
        metadata: { fallbackFailed: true }
      }
    }
  }

  /**
   * 构建豆包API请求
   */
  private buildAPIRequest(parameters: any, imageBuffer: Buffer, modelConfig?: any, inputImagePath?: string): { headers: any, body: any } {
    // 前端传递的参数
    const {
      aspectRatio = '1:1',
      quality = '2k', // 前端传递的是quality: '1k', '2k', '4k'
      outputFormat = 'png', // 前端传递的是outputFormat
      removeBackground = true,
      addShadow = false,
      shadowIntensity = 'medium',
      backgroundColor = '#FFFFFF',
      enableEdgeSmoothing = true,
      keepShadows = false,
      generateType = 'single', // 'single' 或 'series'
      customSize // 自定义尺寸 { width, height }
    } = parameters

    // 从模型配置中获取额外参数
    const modelName = modelConfig?.modelName || modelConfig?.name || 'doubao-seededit-3.0-i2i-250628'

    // 从模型配置中提取自定义参数（排除标准字段）
    const standardFields = ['apiKey', 'apiEndpoint', 'modelName', 'name', 'vendor_name', 'vendor_description', 'id', 'vendor_id', 'model_type', 'is_active', 'created_at', 'updated_at']
    let customConfig: any = {}

    if (modelConfig) {
      for (const key in modelConfig) {
        if (!standardFields.includes(key) && modelConfig[key] !== undefined) {
          customConfig[key] = modelConfig[key]
        }
      }
    }

    // 映射quality到clarity（用于尺寸计算）
    const clarity = this.mapQualityToClarity(quality)

    // 豆包API文档中没有width和height参数，尺寸由模型自动确定
    // 保留尺寸计算逻辑以备其他用途，但不发送到API
    let width = 0
    let height = 0

    // 仅用于日志记录
    console.log(`宽高比: ${aspectRatio}, 清晰度: ${quality}`)

    // 根据生成类型构建不同的提示词
    let prompt = 'Remove background and generate product image with white background, professional e-commerce style'
    let negativePrompt = 'background, complex background, text, watermark, frame, low quality, blurry'

    if (generateType === 'single') {
      prompt = 'Remove background and generate a single professional product image with clean white background, centered composition, e-commerce ready'
      negativePrompt = 'background, complex background, text, watermark, frame, multiple products, messy, low quality, blurry'
    } else if (generateType === 'series') {
      prompt = 'Remove background and generate a series of professional product images including front view, detail shots, and multiple angles with clean white background, e-commerce ready'
      negativePrompt = 'background, complex background, text, watermark, frame, single product only, low quality, blurry'
    }

    // 根据其他参数调整提示词
    if (addShadow) {
      prompt += `, add realistic shadow with ${shadowIntensity} intensity`
    }

    if (!removeBackground) {
      prompt = prompt.replace('Remove background and ', '')
    }

    if (backgroundColor && backgroundColor !== '#FFFFFF') {
      prompt += `, background color ${backgroundColor}`
    }

    if (enableEdgeSmoothing) {
      prompt += ', smooth edges'
    }

    if (keepShadows) {
      prompt += ', keep natural shadows'
    }

    // 根据生成类型确定生成图片数量
    let numImages = 1
    if (generateType === 'series') {
      numImages = 3 // 正面、细节、多角度
    }

    // 构建基础请求体 - 根据豆包API文档调整
    const baseRequestBody = {
      model: modelName, // 使用模型配置中的名称
      prompt,
      image: inputImagePath ? this.getBase64WithPrefix(imageBuffer, inputImagePath) : imageBuffer.toString('base64'),
      negative_prompt: negativePrompt,
      num_images: numImages,
      steps: 20,
      guidance_scale: 7.5,
      seed: Math.floor(Math.random() * 1000000),
      response_format: 'b64_json' // 请求返回base64编码的图片
    }

    // 合并自定义配置（允许覆盖基础配置）
    const requestBody = {
      ...baseRequestBody,
      ...customConfig,
      // 确保关键字段不被自定义配置覆盖（除非明确指定）
      model: customConfig?.model || baseRequestBody.model,
      image: baseRequestBody.image // 图片数据不能被覆盖
    }

    // 调试日志：打印请求摘要（不含图片数据）
    const { image, ...debugBody } = requestBody
    console.log('豆包API请求摘要:', JSON.stringify(debugBody, null, 2))

    return {
      headers: {},
      body: requestBody
    }
  }

  /**
   * 构建OpenAI兼容的请求参数
   */
  private buildOpenAIParameters(parameters: any, imageBuffer: Buffer, modelConfig?: any, inputImagePath?: string): any {
    // 前端传递的参数
    const {
      aspectRatio = '1:1',
      quality = '2k', // 前端传递的是quality: '1k', '2k', '4k'
      outputFormat = 'png', // 前端传递的是outputFormat
      removeBackground = true,
      addShadow = false,
      shadowIntensity = 'medium',
      backgroundColor = '#FFFFFF',
      enableEdgeSmoothing = true,
      keepShadows = false,
      generateType = 'single', // 'single' 或 'series'
      customSize // 自定义尺寸 { width, height }
    } = parameters

    // 从模型配置中获取额外参数
    const modelName = modelConfig?.modelName || modelConfig?.name || 'doubao-seededit-3.0-i2i-250628'

    // 映射quality到clarity（用于尺寸计算）
    const clarity = this.mapQualityToClarity(quality)

    // 豆包API文档中没有width和height参数，尺寸由模型自动确定
    // 保留尺寸计算逻辑以备其他用途，但不发送到API
    let width = 0
    let height = 0

    // 仅用于日志记录
    console.log(`宽高比: ${aspectRatio}, 清晰度: ${quality}`)

    // 根据生成类型构建不同的提示词
    let prompt = 'Remove background and generate product image with white background, professional e-commerce style'
    let negativePrompt = 'background, complex background, text, watermark, frame, low quality, blurry'

    if (generateType === 'single') {
      prompt = 'Remove background and generate a single professional product image with clean white background, centered composition, e-commerce ready'
      negativePrompt = 'background, complex background, text, watermark, frame, multiple products, messy, low quality, blurry'
    } else if (generateType === 'series') {
      prompt = 'Remove background and generate a series of professional product images including front view, detail shots, and multiple angles with clean white background, e-commerce ready'
      negativePrompt = 'background, complex background, text, watermark, frame, single product only, low quality, blurry'
    }

    // 根据其他参数调整提示词
    if (addShadow) {
      prompt += `, add realistic shadow with ${shadowIntensity} intensity`
    }

    if (!removeBackground) {
      prompt = prompt.replace('Remove background and ', '')
    }

    if (backgroundColor && backgroundColor !== '#FFFFFF') {
      prompt += `, background color ${backgroundColor}`
    }

    if (enableEdgeSmoothing) {
      prompt += ', smooth edges'
    }

    if (keepShadows) {
      prompt += ', keep natural shadows'
    }

    // 根据生成类型确定生成图片数量
    let numImages = 1
    if (generateType === 'series') {
      numImages = 3 // 正面、细节、多角度
    }

    // 构建OpenAI兼容的请求参数
    // 注意：豆包API可能需要额外的参数，这些可以通过extra_body传递
    const baseParams = {
      model: modelName,
      prompt,
      image: inputImagePath ? this.getBase64WithPrefix(imageBuffer, inputImagePath) : imageBuffer.toString('base64'),
      n: numImages,
      response_format: 'b64_json' as const,
    }

    // 添加豆包特定的参数
    const doubaoExtraParams = {
      negative_prompt: negativePrompt,
      steps: 20,
      guidance_scale: 7.5,
      seed: Math.floor(Math.random() * 1000000),
    }

    // 合并参数
    const requestParams = {
      ...baseParams,
      ...doubaoExtraParams,
    }

    console.log('OpenAI兼容请求参数:', JSON.stringify({
      ...requestParams,
      image: '[base64 data]' // 不打印完整的base64数据
    }, null, 2))

    return requestParams
  }

  /**
   * 解析API响应
   */
  private async parseAPIResponse(responseData: any, parameters: any, outputDir: string): Promise<{ outputImages: string[] }> {
    const outputImages: string[] = []
    const timestamp = Date.now()
    const format = parameters.outputFormat || 'png'

    // 豆包API可能返回不同的响应格式
    // 情况1: 直接包含base64图片数据
    if (responseData.data && Array.isArray(responseData.data)) {
      for (let i = 0; i < responseData.data.length; i++) {
        const item = responseData.data[i]
        let imageData: string | undefined

        if (item.b64_json) {
          imageData = item.b64_json
        } else if (item.url) {
          // 如果有URL，下载图片
          try {
            console.log(`下载图片: ${item.url}`)

            // 使用AbortController设置超时
            const controller = new AbortController()
            const timeoutId = setTimeout(() => controller.abort(), 30000)

            const response = await fetch(item.url, {
              signal: controller.signal
            })

            clearTimeout(timeoutId)

            if (!response.ok) {
              throw new Error(`HTTP ${response.status}: ${response.statusText}`)
            }

            const arrayBuffer = await response.arrayBuffer()
            const buffer = Buffer.from(arrayBuffer)

            const filename = `doubao-${timestamp}-${i}.${format}`
            const outputPath = path.join(outputDir, filename)

            fs.writeFileSync(outputPath, buffer)
            outputImages.push(outputPath)
            console.log(`保存下载结果: ${outputPath}`)
          } catch (downloadError) {
            console.error(`下载图片失败 ${item.url}:`, downloadError instanceof Error ? downloadError.message : String(downloadError))
            continue
          }
          continue // 已处理URL，继续下一个
        }

        if (imageData) {
          const filename = `doubao-${timestamp}-${i}.${format}`
          const outputPath = path.join(outputDir, filename)

          // 解码base64并保存图片
          const buffer = Buffer.from(imageData, 'base64')
          fs.writeFileSync(outputPath, buffer)

          outputImages.push(outputPath)
          console.log(`保存处理结果: ${outputPath}`)
        }
      }
    }
    // 情况2: 响应直接包含图片数据
    else if (responseData.image) {
      const imageData = responseData.image
      const filename = `doubao-${timestamp}.${format}`
      const outputPath = path.join(outputDir, filename)

      const buffer = Buffer.from(imageData, 'base64')
      fs.writeFileSync(outputPath, buffer)

      outputImages.push(outputPath)
      console.log(`保存处理结果: ${outputPath}`)
    }
    // 情况3: 其他格式（尝试通用解析）
    else {
      console.warn('无法解析豆包API响应格式，尝试通用解析:', JSON.stringify(responseData).substring(0, 500))

      // 尝试查找任何base64图片数据
      const findBase64Images = (obj: any): string[] => {
        const images: string[] = []

        if (typeof obj === 'string' && obj.length > 100 && /^[A-Za-z0-9+/]+={0,2}$/.test(obj)) {
          // 可能是base64字符串
          images.push(obj)
        } else if (Array.isArray(obj)) {
          for (const item of obj) {
            images.push(...findBase64Images(item))
          }
        } else if (typeof obj === 'object' && obj !== null) {
          for (const key in obj) {
            images.push(...findBase64Images(obj[key]))
          }
        }

        return images
      }

      const foundImages = findBase64Images(responseData)
      if (foundImages.length > 0) {
        for (let i = 0; i < foundImages.length; i++) {
          const imageData = foundImages[i]
          const filename = `doubao-${timestamp}-${i}.${format}`
          const outputPath = path.join(outputDir, filename)

          try {
            const buffer = Buffer.from(imageData, 'base64')
            fs.writeFileSync(outputPath, buffer)
            outputImages.push(outputPath)
            console.log(`从响应中提取并保存图片: ${outputPath}`)
          } catch (e) {
            console.error(`保存提取的图片失败:`, e instanceof Error ? e.message : String(e))
          }
        }
      }

      if (outputImages.length === 0) {
        throw new Error(`无法解析豆包API响应格式: ${JSON.stringify(responseData).substring(0, 500)}`)
      }
    }

    if (outputImages.length === 0) {
      throw new Error('豆包API未返回有效的图片数据')
    }

    return { outputImages }
  }

  /**
   * 回退处理 - 当API调用失败时使用基本处理
   */
  private async fallbackProcessing(inputImagePath: string, parameters: any): Promise<AIProcessResult> {
    const startTime = Date.now()

    try {
      // 读取图片
      const imageBuffer = fs.readFileSync(inputImagePath)
      const inputDir = path.dirname(inputImagePath)

      // 处理图片
      let processedBuffer: any = imageBuffer

      // 调整尺寸
      const clarity = this.mapQualityToClarity(parameters.quality || '2k')
      const baseSize = this.getBaseSize(clarity)
      processedBuffer = await sharp(processedBuffer as Buffer)
        .resize(baseSize, baseSize, { fit: 'inside', withoutEnlargement: true })
        .toBuffer()

      // 添加白色背景（模拟背景去除）
      processedBuffer = await sharp(processedBuffer)
        .flatten({ background: { r: 255, g: 255, b: 255 } })
        .toBuffer()

      // 保存结果
      const timestamp = Date.now()
      const format = parameters.outputFormat || 'png'
      const filename = `fallback-${timestamp}.${format}`
      const outputPath = path.join(inputDir, filename)

      await sharp(processedBuffer).toFile(outputPath)

      const processingTime = (Date.now() - startTime) / 1000

      return {
        success: true,
        outputImages: [outputPath],
        processingTime,
        metadata: {
          fallback: true,
          processedWith: 'sharp',
          parameters
        }
      }

    } catch (error) {
      const processingTime = (Date.now() - startTime) / 1000
      return {
        success: false,
        outputImages: [],
        processingTime,
        error: `回退处理失败: ${error instanceof Error ? error.message : String(error)}`,
        metadata: { fallbackFailed: true }
      }
    }
  }

  /**
   * 根据清晰度获取基础尺寸
   */
  private getBaseSize(clarity: string): number {
    switch (clarity) {
      case '1k': return 1024
      case '2k': return 2048
      case '4k': return 4096
      case 'high': return 2048
      case 'medium': return 1024
      case 'low': return 512
      default: return 1024
    }
  }

  /**
   * 将前端quality参数映射到clarity参数
   */
  private mapQualityToClarity(quality: string): string {
    switch (quality) {
      case '1k': return 'medium'
      case '2k': return 'high'
      case '4k': return 'high' // 4k映射到high，但尺寸会在getBaseSize中处理
      default: return 'high'
    }
  }

  /**
   * 获取带前缀的base64图片字符串
   */
  private getBase64WithPrefix(imageBuffer: Buffer, filePath: string): string {
    const ext = path.extname(filePath).toLowerCase()
    let mimeType = 'image/png' // 默认

    switch (ext) {
      case '.jpg':
      case '.jpeg':
        mimeType = 'image/jpeg'
        break
      case '.png':
        mimeType = 'image/png'
        break
      case '.webp':
        mimeType = 'image/webp'
        break
      default:
        mimeType = 'image/png'
    }

    const base64Data = imageBuffer.toString('base64')
    return `data:${mimeType};base64,${base64Data}`
  }

  /**
   * 测试连接
   */
  async testConnection(config: any): Promise<boolean> {
    try {
      const apiKey = config.apiKey || process.env.DOUBAO_API_KEY
      const apiEndpoint = config.apiEndpoint || 'https://ark.cn-beijing.volces.com/api/v3'

      if (!apiKey) {
        console.error('豆包API密钥未配置')
        return false
      }

      try {
        // 使用OpenAI SDK创建客户端并发送一个简单的测试请求
        const openai = new OpenAI({
          apiKey: apiKey,
          baseURL: apiEndpoint,
        })

        // 发送一个简单的请求，使用最小的参数来测试连接
        // 使用文本生成接口（如果豆包支持）或者简单的图片生成请求
        // 豆包可能不支持文本生成，所以我们尝试图片生成的最小请求
        const testParams = {
          model: config.modelName || 'doubao-seededit-3.0-i2i-250628',
          prompt: 'test connection',
          image: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', // 1x1像素透明PNG的base64
          n: 1,
          size: '256x256' as const,
          response_format: 'b64_json' as const,
        }

        // 注意：我们尝试捕获错误但不实际处理图片
        // 即使请求失败（如400错误），也说明端点可达
        try {
          const response = await openai.images.generate(testParams as any)
          console.log(`豆包API连接测试成功，返回数据: ${response.data?.length || 0} 张图片`)
          return true
        } catch (apiError: any) {
          // 检查是否是认证错误
          if (apiError instanceof OpenAI.APIError) {
            console.log(`豆包API连接测试: ${apiError.status || 'unknown'} - ${apiError.message}`)

            // 401/403 表示认证失败
            if (apiError.status === 401 || apiError.status === 403) {
              console.error('豆包API认证失败，请检查API密钥')
              return false
            }

            // 其他错误（如400）可能表示参数错误，但至少连接正常
            console.log('豆包API端点可访问，但请求参数可能不正确')
            return true
          }

          // 其他错误类型
          console.log('豆包API连接测试返回错误:', apiError.message)
          return false
        }
      } catch (error: any) {
        console.error('豆包API连接测试失败:', error.message)
        return false
      }
    } catch (error) {
      console.error('豆包API连接测试失败:', error instanceof Error ? error.message : String(error))
      return false
    }
  }
}