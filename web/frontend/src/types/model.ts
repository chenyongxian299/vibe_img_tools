export interface Vendor {
  id: number
  name: string
  description?: string
  website?: string
  created_at: string
  updated_at: string
}

export interface Model {
  id: number
  vendor_id: number
  name: string
  model_type: string // text-to-image, image-to-text, image-to-image
  api_endpoint?: string
  api_key?: string
  config?: Record<string, any>
  is_active: boolean
  created_at: string
  updated_at: string
  vendor_name?: string // 关联查询时可能包含厂商名称
}

export interface ModelUsage {
  model_id: number
  name: string
  usage_count: number
}

// 向后兼容的别名
export type VendorType = Vendor
export type ModelType = Model
export type VendorList = Vendor[]
export type ModelList = Model[]