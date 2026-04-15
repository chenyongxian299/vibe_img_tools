import { aiService } from './aiService'
import { MockProvider } from './providers/mockProvider'
import { DoubaoImageProvider } from './providers/doubaoImageProvider'

/**
 * 初始化AI服务
 * 注册所有可用的AI提供商
 */
export function initializeAIService(): void {
  // 注册模拟提供商（用于开发和测试）
  const mockProvider = new MockProvider()
  aiService.registerProvider('mock', mockProvider)

  // 注册豆包AI提供商（厂商名称为"字节跳动"）
  try {
    const doubaoProvider = new DoubaoImageProvider()
    aiService.registerProvider('字节跳动', doubaoProvider)
    console.log('- 字节跳动 (豆包AI)')
  } catch (error) {
    console.error('注册豆包提供商失败:', error)
  }

  // TODO: 注册其他真实AI提供商
  // 例如：Wan 2.7-Image、HunyuanImage等
  // 这些提供商可以在单独的模块中实现

  console.log('AI服务已初始化，注册了以下提供商:')
  console.log('- mock (模拟)')
}

/**
 * 获取AI服务实例
 */
export function getAIService() {
  return aiService
}

export * from './aiService'