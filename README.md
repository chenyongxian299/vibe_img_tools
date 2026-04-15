# AI图片工具网站

一个基于AI的图片处理工具网站，提供商品白底图、文生图、图生文等功能。

## 功能特性

- **用户认证系统**：注册、登录、JWT令牌认证
- **工具管理后台**：工具启用/禁用、配置管理
- **模型集成管理**：支持多个AI模型提供商（腾讯混元、字节豆包、百度文心一言等）
- **商品白底图工具**：专业商品图片白底处理
- **响应式设计**：支持PC和移动端适配
- **插件式工具架构**：易于扩展新工具

## 技术栈

### 前端
- Vue 3 + Composition API + TypeScript
- Element Plus UI组件库
- Pinia状态管理
- Vue Router路由
- Vite构建工具

### 后端
- Node.js + Express
- SQLite数据库（better-sqlite3）
- Knex.js查询构建器
- JWT认证 + bcryptjs密码哈希

## 快速开始

### 开发环境设置

1. **克隆项目**
   ```bash
   git clone <repository-url>
   cd vibe-img-tools
   ```

2. **启动后端服务**
   ```bash
   cd web/backend
   npm install
   npm run migrate  # 初始化数据库
   npm run seed     # 加载种子数据
   npm run dev      # 启动开发服务器（端口：3001）
   ```

3. **启动前端服务**
   ```bash
   cd web/frontend
   npm install
   npm run dev      # 启动开发服务器（端口：3000）
   ```

4. **访问应用**
   - 前端：http://localhost:3000
   - 后端API：http://localhost:3001
   - 健康检查：http://localhost:3001/health

### 默认账户
- 管理员：admin / admin123
- 普通用户：testuser / user123

## 项目结构

```
vibe-img-tools/
├── README.md                    # 项目说明（本文件）
├── CLAUDE.md                    # 详细开发规范
├── 需求.md                      # 项目需求文档
├── 工具集合/                    # 工具需求规格
├── web/                         # 前后端代码
│   ├── frontend/               # 前端项目
│   └── backend/                # 后端项目
└── .gitignore                  # Git忽略配置
```

## 核心功能

### 1. 用户认证
- 用户注册、登录、退出
- JWT令牌管理
- 路由守卫和API拦截器

### 2. 工具管理
- 工具列表展示和筛选
- 工具启用/禁用
- 工具参数配置

### 3. 模型管理
- AI模型提供商管理
- 模型配置和API密钥管理
- 模型连接测试

### 4. 商品白底图工具
- 图片上传（拖拽支持）
- 参数配置（尺寸、清晰度、格式）
- AI模型选择（多个提供商）
- 异步处理和进度显示
- 结果下载

## 详细文档

- [CLAUDE.md](CLAUDE.md) - 详细开发规范、架构说明、部署指南
- [需求.md](需求.md) - 项目功能需求和技术要求
- [工具集合/商品白底图-需求规格.md](工具集合/商品白底图-需求规格.md) - 商品白底图工具详细需求

## 部署

### 开发环境
分别启动前端和后端开发服务器，使用SQLite数据库。

### 生产环境
1. 构建前端：`cd web/frontend && npm run build`
2. 配置后端环境变量（参考 `.env.example`）
3. 启动后端：`cd web/backend && npm start`

### 环境变量配置
后端需要配置环境变量，创建 `.env` 文件（参考 `web/backend/.env.example`）：

```bash
# 应用配置
NODE_ENV=development
PORT=3001
FRONTEND_URL=http://localhost:3000

# 数据库配置
DB_PATH=./database.db

# JWT配置
JWT_SECRET=your-jwt-secret-key-change-this-in-production
JWT_EXPIRES_IN=7d

# 文件上传配置
UPLOAD_DIR=./uploads
MAX_FILE_SIZE=10485760 # 10MB

# AI模型API密钥（根据实际需要配置）
WAN_API_KEY=your-wan-api-key
DOUBAO_API_KEY=your-doubao-api-key
HUNYUAN_API_KEY=your-hunyuan-api-key
NANO_BANANA_API_KEY=your-nano-banana-api-key
GPT_IMAGE_API_KEY=your-gpt-image-api-key
```

## 开发指南

### 添加新工具
1. 在数据库 `tools` 表中添加工具记录
2. 在前端 `src/components/tools/[slug]/` 创建工具组件
3. 在后端 `src/services/toolProcessors/` 创建处理器

### 添加新的AI模型提供商
1. 在 `vendors` 和 `models` 表中添加记录
2. 实现AIProvider接口
3. 在 `aiService.ts` 中注册Provider

## 常见问题

### 1. 数据库初始化失败
确保已正确安装依赖并运行迁移脚本：
```bash
cd web/backend
npm run migrate  # 创建表结构
npm run seed     # 加载初始数据
```

### 2. 前端无法连接后端API
检查前后端端口配置：
- 前端运行在 http://localhost:3000
- 后端运行在 http://localhost:3001
确保后端服务正在运行，并且前端代理配置正确（vite.config.ts）。

### 3. 图片上传失败
- 检查文件大小是否超过限制（默认10MB）
- 检查文件格式是否允许（JPEG、PNG、WebP）
- 确保上传目录存在且有写入权限

### 4. AI模型处理失败
- 检查AI模型的API密钥是否已配置
- 确保网络可以访问AI模型API端点
- 查看后端日志获取详细错误信息

### 5. 认证失败
- 确保JWT令牌正确存储
- 检查令牌是否过期
- 验证用户密码是否正确

## 许可证

[在此添加许可证信息]

---

*项目创建时间：2026-04-14*