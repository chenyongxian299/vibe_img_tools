import { Request, Response } from 'express'
import { getDatabase } from '../database/connection'

/**
 * 获取管理仪表盘统计信息
 */
export async function getDashboardStats(req: Request, res: Response) {
  const db = getDatabase()

  try {
    // 并行获取所有统计信息
    const [
      userCount,
      toolCount,
      enabledToolCount,
      modelCount,
      activeModelCount,
      vendorCount,
      jobCount,
      recentJobs
    ] = await Promise.all([
      // 用户总数
      db('users').count('* as count').first(),
      // 工具总数
      db('tools').count('* as count').first(),
      // 启用的工具数
      db('tools').where('is_enabled', true).count('* as count').first(),
      // 模型总数
      db('models').count('* as count').first(),
      // 激活的模型数
      db('models').where('is_active', true).count('* as count').first(),
      // 厂商总数
      db('vendors').count('* as count').first(),
      // 任务总数
      db('image_jobs').count('* as count').first(),
      // 最近7天的任务
      db('image_jobs')
        .select(db.raw("DATE(created_at) as date"))
        .select(db.raw("COUNT(*) as count"))
        .where('created_at', '>=', db.raw("DATE('now', '-7 days')"))
        .groupBy('date')
        .orderBy('date', 'desc')
    ])

    // 工具使用情况统计
    const toolUsage = await db('tool_usage')
      .leftJoin('tools', 'tool_usage.tool_id', 'tools.id')
      .select('tools.name', 'tools.slug', db.raw('COUNT(*) as usage_count'))
      .groupBy('tools.id')
      .orderBy('usage_count', 'desc')
      .limit(10)

    // 模型使用情况统计
    const modelUsage = await db('image_jobs')
      .leftJoin('models', 'image_jobs.model_id', 'models.id')
      .select('models.name', db.raw('COUNT(*) as usage_count'))
      .groupBy('models.id')
      .orderBy('usage_count', 'desc')
      .limit(10)

    // 最近活动用户
    const recentUsers = await db('users')
      .select('id', 'username', 'email', 'role', 'created_at')
      .orderBy('created_at', 'desc')
      .limit(10)

    res.json({
      success: true,
      data: {
        stats: {
          users: Number(userCount?.count) || 0,
          tools: Number(toolCount?.count) || 0,
          enabledTools: Number(enabledToolCount?.count) || 0,
          models: Number(modelCount?.count) || 0,
          activeModels: Number(activeModelCount?.count) || 0,
          vendors: Number(vendorCount?.count) || 0,
          jobs: Number(jobCount?.count) || 0
        },
        recentJobs: recentJobs.map((job: any) => ({
          date: job.date,
          count: Number(job.count)
        })),
        toolUsage: toolUsage.map((tool: any) => ({
          name: tool.name,
          slug: tool.slug,
          usageCount: Number(tool.usage_count)
        })),
        modelUsage: modelUsage.map((model: any) => ({
          name: model.name,
          usageCount: Number(model.usage_count)
        })),
        recentUsers
      }
    })
  } catch (error) {
    console.error('获取统计信息失败:', error)
    throw error
  }
}

/**
 * 获取系统健康状态
 */
export async function getSystemHealth(req: Request, res: Response) {
  const db = getDatabase()

  try {
    // 测试数据库连接
    await db.raw('SELECT 1')

    // 检查关键表是否存在
    const tables = ['users', 'tools', 'models', 'vendors', 'image_jobs']
    const tableStatus = []

    for (const table of tables) {
      try {
        const result = await db(table).count('* as count').first()
        tableStatus.push({
          table,
          exists: true,
          count: Number(result?.count) || 0
        })
      } catch (error) {
        tableStatus.push({
          table,
          exists: false,
          error: error instanceof Error ? error.message : String(error)
        })
      }
    }

    res.json({
      success: true,
      data: {
        database: 'connected',
        tables: tableStatus,
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
      }
    })
  } catch (error) {
    res.json({
      success: false,
      data: {
        database: 'disconnected',
        error: error instanceof Error ? error.message : String(error),
        timestamp: new Date().toISOString()
      }
    })
  }
}