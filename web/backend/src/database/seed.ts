import { connectDatabase, getDatabase } from './connection'
import bcrypt from 'bcryptjs'

async function seedDatabase() {
  await connectDatabase()
  const db = getDatabase()

  console.log('开始数据库种子数据...')

  try {
    // 清空现有数据（谨慎使用）
    await db('tool_usage').del()
    await db('image_jobs').del()
    await db('tools').del()
    await db('models').del()
    await db('vendors').del()
    await db('users').del()

    console.log('清空现有数据完成')

    // 插入初始用户
    const adminPasswordHash = await bcrypt.hash('admin123', 10)
    const userPasswordHash = await bcrypt.hash('user123', 10)

    const users = [
      {
        username: 'admin',
        email: 'admin@example.com',
        password_hash: adminPasswordHash,
        role: 'admin',
        avatar: null,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        username: 'testuser',
        email: 'user@example.com',
        password_hash: userPasswordHash,
        role: 'user',
        avatar: null,
        created_at: new Date(),
        updated_at: new Date()
      }
    ]

    const userIds = await db('users').insert(users).returning('id')
    console.log(`插入 ${userIds.length} 个用户`)
    const userIdValues = userIds.map(u => u.id)

    // 插入厂商数据
    const vendors = [
      {
        name: '腾讯',
        description: '腾讯混元大模型',
        website: 'https://cloud.tencent.com/product/hunyuan',
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        name: '字节跳动',
        description: '豆包AI平台',
        website: 'https://www.volcengine.com/product/doubao',
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        name: '百度',
        description: '文心一言',
        website: 'https://yiyan.baidu.com',
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        name: 'Nano Banana',
        description: '国外AI图像生成服务',
        website: 'https://nanobanana.ai',
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        name: 'OpenAI',
        description: 'GPT系列模型',
        website: 'https://openai.com',
        created_at: new Date(),
        updated_at: new Date()
      }
    ]

    const vendorIds = await db('vendors').insert(vendors).returning('id')
    console.log(`插入 ${vendorIds.length} 个厂商`)
    const vendorIdValues = vendorIds.map(v => v.id)

    // 插入模型数据
    const models = [
      {
        vendor_id: vendorIdValues[0],
        name: 'HunyuanImage',
        model_type: 'image-to-image',
        api_endpoint: 'https://api.hunyuan.cloud.tencent.com/v1/images/generations',
        api_key: '',
        config: JSON.stringify({
          max_tokens: 1000,
          temperature: 0.7
        }),
        is_active: true,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        vendor_id: vendorIdValues[1],
        name: 'Doubao Image',
        model_type: 'image-to-image',
        api_endpoint: 'https://ark.cn-beijing.volces.com/api/v3/images/generations',
        api_key: '',
        config: JSON.stringify({
          style: 'realistic'
        }),
        is_active: true,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        vendor_id: vendorIdValues[2],
        name: 'Wan 2.7-Image',
        model_type: 'image-to-image',
        api_endpoint: 'https://aip.baidubce.com/rpc/2.0/ai_custom/v1/wenxinworkshop/text2image',
        api_key: '',
        config: JSON.stringify({
          width: 1024,
          height: 1024
        }),
        is_active: true,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        vendor_id: vendorIdValues[3],
        name: 'Nano Banana',
        model_type: 'image-to-image',
        api_endpoint: 'https://api.nanobanana.ai/v1/images/generations',
        api_key: '',
        config: JSON.stringify({
          quality: 'standard'
        }),
        is_active: true,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        vendor_id: vendorIdValues[4],
        name: 'GPT-Image',
        model_type: 'image-to-image',
        api_endpoint: 'https://api.openai.com/v1/images/generations',
        api_key: '',
        config: JSON.stringify({
          n: 1,
          size: '1024x1024'
        }),
        is_active: true,
        created_at: new Date(),
        updated_at: new Date()
      }
    ]

    const modelIds = await db('models').insert(models).returning('id')
    console.log(`插入 ${modelIds.length} 个模型`)
    const modelIdValues = modelIds.map(m => m.id)

    // 插入工具数据
    const tools = [
      {
        name: '商品白底图',
        slug: 'product-white-background',
        tool_type: 'image',
        description: '将商品图片转换为专业的白底图，适用于电商平台',
        icon: 'Picture',
        component_name: 'ProductWhiteBackground',
        is_enabled: true,
        config: JSON.stringify({
          defaultOptions: {
            generateType: 'single',
            aspectRatio: '1:1',
            quality: '2k',
            format: 'png',
            modelSelection: 'auto'
          },
          maxFileSize: 10485760, // 10MB
          allowedFormats: ['image/jpeg', 'image/png', 'image/webp']
        }),
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        name: '文生图',
        slug: 'text-to-image',
        tool_type: 'image',
        description: '根据文字描述生成高质量的图片',
        icon: 'MagicStick',
        component_name: 'TextToImage',
        is_enabled: false,
        config: JSON.stringify({
          defaultOptions: {
            style: 'realistic',
            size: '1024x1024'
          }
        }),
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        name: '图生文',
        slug: 'image-to-text',
        tool_type: 'text',
        description: '识别图片内容并生成详细的文字描述',
        icon: 'Document',
        component_name: 'ImageToText',
        is_enabled: false,
        config: JSON.stringify({
          defaultOptions: {
            detailLevel: 'high'
          }
        }),
        created_at: new Date(),
        updated_at: new Date()
      }
    ]

    const toolIds = await db('tools').insert(tools).returning('id')
    console.log(`插入 ${toolIds.length} 个工具`)

    console.log('数据库种子数据完成')
  } catch (error) {
    console.error('数据库种子数据失败:', error)
    throw error
  }
}

// 运行种子
seedDatabase()
  .then(() => {
    console.log('数据库种子完成')
    process.exit(0)
  })
  .catch((error) => {
    console.error('数据库种子失败:', error)
    process.exit(1)
  })