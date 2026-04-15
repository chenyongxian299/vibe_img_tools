import fs from 'fs'
import path from 'path'
import { connectDatabase, getDatabase } from './connection'
import { Knex } from 'knex'

async function runMigrations() {
  await connectDatabase()
  const db = getDatabase()
  const migrationsDir = path.join(__dirname, 'migrations')

  // 创建迁移记录表
  await db.raw(`
    CREATE TABLE IF NOT EXISTS migrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `)

  // 获取已应用的迁移
  const appliedMigrations = await db('migrations').select('name')
  const appliedNames = appliedMigrations.map((m: any) => m.name)

  // 读取迁移文件
  const migrationFiles = fs.readdirSync(migrationsDir)
    .filter(file => file.endsWith('.sql'))
    .sort()

  console.log(`找到 ${migrationFiles.length} 个迁移文件`)

  // 应用未执行的迁移
  for (const file of migrationFiles) {
    if (appliedNames.includes(file)) {
      console.log(`跳过已应用的迁移: ${file}`)
      continue
    }

    const filePath = path.join(migrationsDir, file)
    const sql = fs.readFileSync(filePath, 'utf-8')

    console.log(`应用迁移: ${file}`)

    try {
      // 在事务中执行迁移
      await db.transaction(async (trx: Knex.Transaction) => {
        // 执行SQL语句
        const statements = sql.split(';').filter(stmt => stmt.trim())

        for (const statement of statements) {
          if (statement.trim()) {
            await trx.raw(statement)
          }
        }

        // 记录迁移
        await trx('migrations').insert({ name: file })
      })

      console.log(`迁移成功: ${file}`)
    } catch (error) {
      console.error(`迁移失败: ${file}`, error)
      throw error
    }
  }

  console.log('所有迁移完成')
}

// 运行迁移
runMigrations()
  .then(() => {
    console.log('数据库迁移完成')
    process.exit(0)
  })
  .catch((error) => {
    console.error('数据库迁移失败:', error)
    process.exit(1)
  })