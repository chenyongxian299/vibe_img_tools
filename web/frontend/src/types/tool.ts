export interface Tool {
  id: number
  name: string
  slug: string
  tool_type: string
  description?: string
  icon?: string
  component_name?: string
  is_enabled: number // 数据库存储为整数 0/1
  config?: Record<string, any>
  created_at: number | string // 时间戳或ISO字符串
  updated_at: number | string
  usage_count?: number
}

export interface ToolUsage {
  tool_id: number
  name: string
  slug: string
  usage_count: number
}

export interface ToolConfig {
  // 通用配置
  defaultParameters?: Record<string, any>
  supportedFormats?: string[]
  maxFileSize?: number // MB
  maxDimensions?: { width: number; height: number }
  minDimensions?: { width: number; height: number }

  // 商品白底图特定配置
  backgroundColor?: string
  outputFormats?: string[]
  aspectRatios?: Array<{ value: string; label: string }>
  qualityOptions?: Array<{ value: string; label: string }>
  availableModels?: number[] // 模型ID数组
  defaultModelId?: number

  // 使用限制
  dailyLimitPerUser?: number
  requireLogin?: boolean
  enableWatermark?: boolean
  watermarkText?: string
}

// 向后兼容的别名
export type ToolType = Tool
export type ToolList = Tool[]

export interface ToolOption {
  key: string
  label: string
  type: 'select' | 'number' | 'text' | 'checkbox' | 'radio'
  options?: Array<{ label: string; value: any }>
  defaultValue?: any
  required?: boolean
  description?: string
}

export interface ToolInput {
  [key: string]: any
}

export interface ToolResult {
  success: boolean
  data?: any
  error?: string
  processingTime?: number
}

export interface ToolJob {
  id: string
  toolId: number
  toolSlug: string
  userId?: number
  status: 'pending' | 'processing' | 'completed' | 'failed'
  input: ToolInput
  result?: ToolResult
  created_at: string
  completed_at?: string
  error_message?: string
}