import { getDatabase } from '../database/connection'

/**
 * AI处理结果接口
 */
export interface AIProcessResult {
  success: boolean
  outputImages: string[] // 处理后的图片文件路径数组
  processingTime: number // 处理时间（秒）
  error?: string // 错误信息（如果失败）
  metadata?: any // 附加元数据
}

/**
 * AI处理请求参数
 */
export interface AIProcessRequest {
  inputImagePath: string // 输入图片路径
  parameters: {
    aspectRatio?: string // 宽高比
    clarity?: 'low' | 'medium' | 'high' // 清晰度
    exportFormat?: 'jpg' | 'png' | 'webp' // 导出格式
    removeBackground?: boolean // 是否移除背景
    addShadow?: boolean // 是否添加阴影
    shadowIntensity?: 'low' | 'medium' | 'high' // 阴影强度
    // 其他工具特定参数
    [key: string]: any
  }
  modelConfig: any // 模型配置（API密钥、端点等）
}

/**
 * AI提供商接口
 */
export interface AIProvider {
  /**
   * 提供商名称
   */
  name: string

  /**
   * 支持的模型类型
   */
  supportedModelTypes: string[]

  /**
   * 处理图片
   */
  processImage(request: AIProcessRequest): Promise<AIProcessResult>

  /**
   * 测试连接
   */
  testConnection(config: any): Promise<boolean>
}

/**
 * AI服务类
 * 管理所有AI提供商，提供统一的处理接口
 */
export class AIService {
  private providers: Map<string, AIProvider> = new Map()

  /**
   * 注册AI提供商
   */
  registerProvider(name: string, provider: AIProvider): void {
    this.providers.set(name, provider)
  }

  /**
   * 获取AI提供商
   */
  getProvider(name: string): AIProvider | undefined {
    return this.providers.get(name)
  }

  /**
   * 根据模型ID获取合适的提供商和配置
   */
  async getProviderForModel(modelId: number): Promise<{ provider: AIProvider; config: any } | null> {
    const db = getDatabase()

    // 获取模型信息
    const model = await db('models')
      .select(
        'models.*',
        'vendors.name as vendor_name',
        'vendors.description as vendor_description'
      )
      .leftJoin('vendors', 'models.vendor_id', 'vendors.id')
      .where('models.id', modelId)
      .where('models.is_active', true)
      .first()

    if (!model) {
      return null
    }

    // 解析配置
    const config = model.config ? JSON.parse(model.config) : {}
    config.apiKey = model.api_key
    config.apiEndpoint = model.api_endpoint
    config.name = model.name
    config.model_type = model.model_type

    // 根据厂商名称查找提供商
    const vendorName = model.vendor_name.toLowerCase()
    let provider: AIProvider | undefined

    // 尝试匹配提供商
    for (const [providerName, providerInstance] of this.providers.entries()) {
      if (vendorName.includes(providerName.toLowerCase()) ||
          providerName.toLowerCase().includes(vendorName)) {
        provider = providerInstance
        break
      }
    }

    // 如果没有直接匹配，尝试根据模型类型匹配
    if (!provider) {
      const modelType = model.model_type
      for (const [providerName, providerInstance] of this.providers.entries()) {
        if (providerInstance.supportedModelTypes.includes(modelType)) {
          provider = providerInstance
          break
        }
      }
    }

    if (!provider) {
      throw new Error(`找不到适合模型 ${model.name} (${model.vendor_name}) 的AI提供商`)
    }

    return { provider, config }
  }

  /**
   * 处理图片（通过指定模型）
   */
  async processImageWithModel(
    modelId: number,
    inputImagePath: string,
    parameters: any
  ): Promise<AIProcessResult> {
    const providerInfo = await this.getProviderForModel(modelId)
    if (!providerInfo) {
      throw new Error(`找不到模型 ${modelId} 的配置`)
    }

    const { provider, config } = providerInfo

    const request: AIProcessRequest = {
      inputImagePath,
      parameters,
      modelConfig: config
    }

    return await provider.processImage(request)
  }

  /**
   * 测试模型连接
   */
  async testModelConnection(modelId: number): Promise<boolean> {
    const providerInfo = await this.getProviderForModel(modelId)
    if (!providerInfo) {
      return false
    }

    const { provider, config } = providerInfo
    return await provider.testConnection(config)
  }
}

// 创建全局AIService实例
export const aiService = new AIService()