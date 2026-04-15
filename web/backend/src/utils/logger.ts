import winston from 'winston'
import path from 'path'

// 定义日志级别
const levels = {
  error: 0,
  warn: 1,
  info: 2,
  http: 3,
  debug: 4
}

// 定义日志级别颜色
const colors = {
  error: 'red',
  warn: 'yellow',
  info: 'green',
  http: 'magenta',
  debug: 'white'
}

winston.addColors(colors)

// 定义日志格式
const format = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss:ms' }),
  winston.format.colorize({ all: true }),
  winston.format.printf(
    (info) => `${info.timestamp} ${info.level}: ${info.message}`
  )
)

// 定义日志传输方式
const transports = [
  // 控制台输出
  new winston.transports.Console(),
  // 错误日志文件
  new winston.transports.File({
    filename: path.join('logs', 'error.log'),
    level: 'error'
  }),
  // 所有日志文件
  new winston.transports.File({
    filename: path.join('logs', 'app.log')
  })
]

// 创建logger实例
export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  levels,
  format,
  transports
})

// 请求日志中间件
export function requestLogger(req: any, res: any, next: any) {
  const start = Date.now()

  // 记录请求开始
  logger.http(`→ ${req.method} ${req.url}`)

  // 响应完成时记录
  res.on('finish', () => {
    const duration = Date.now() - start
    const message = `← ${req.method} ${req.url} ${res.statusCode} ${duration}ms`

    if (res.statusCode >= 500) {
      logger.error(message)
    } else if (res.statusCode >= 400) {
      logger.warn(message)
    } else {
      logger.http(message)
    }
  })

  next()
}