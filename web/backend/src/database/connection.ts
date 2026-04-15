import knex, { Knex } from 'knex'
import path from 'path'

let db: Knex | null = null

export async function connectDatabase(): Promise<Knex> {
  if (db) {
    return db
  }

  const dbPath = process.env.DB_PATH || './database.db'

  db = knex({
    client: 'better-sqlite3',
    connection: {
      filename: path.resolve(process.cwd(), dbPath)
    },
    useNullAsDefault: true,
    pool: {
      min: 1,
      max: 10,
      afterCreate: (conn: any, done: any) => {
        conn.prepare('PRAGMA foreign_keys = ON').run()
        done(null, conn)
      }
    }
  })

  // 测试连接
  try {
    await db.raw('SELECT 1')
    console.log('SQLite数据库连接成功')
  } catch (error) {
    console.error('数据库连接失败:', error)
    throw error
  }

  return db
}

export function getDatabase(): Knex {
  if (!db) {
    throw new Error('数据库未初始化，请先调用 connectDatabase()')
  }
  return db
}

export async function disconnectDatabase(): Promise<void> {
  if (db) {
    await db.destroy()
    db = null
    console.log('数据库连接已关闭')
  }
}