# CLAUDE.md - AI图片工具网站项目

## 项目概述

这是一个AI图片处理工具网站，提供文生图、图生文、图片处理等功能。项目采用前后端分离架构，前端使用Vue3+ElementUI，后端使用Node.js+Express，数据库使用SQLite。

### 核心功能
1. **用户认证系统**：用户注册、登录、JWT令牌认证
2. **工具管理后台**：工具启用/禁用、配置管理
3. **模型集成管理**：AI模型厂商和模型配置管理
4. **商品白底图工具**：专业的商品图片白底处理工具
5. **响应式管理界面**：支持PC和移动端

## 技术架构

### 前端技术栈
- **框架**：Vue 3 + Composition API
- **UI库**：Element Plus (ElementUI的Vue3版本)
- **状态管理**：Pinia
- **路由**：Vue Router
- **HTTP客户端**：Axios
- **构建工具**：Vite
- **语言**：TypeScript

### 后端技术栈
- **运行时**：Node.js
- **框架**：Express
- **数据库**：SQLite + Knex.js查询构建器
- **认证**：JWT + bcryptjs
- **文件上传**：multer
- **验证**：Joi

### 数据库设计
数据库包含以下表：
- `users` - 用户信息
- `vendors` - AI模型厂商信息
- `models` - AI模型配置
- `tools` - 工具定义和配置
- `image_jobs` - 图片处理任务记录
- `tool_usage` - 工具使用统计

## 开发环境设置

### 前提条件
- Node.js v18.20.3 或更高版本（注意：Vite需要v20+，但项目已绕过此限制）
- npm 或 yarn

### 前端环境
```bash
cd web/frontend
npm install
npm run dev
```
访问：http://localhost:3000

### 后端环境
```bash
cd web/backend
npm install
npm run dev
```
API服务：http://localhost:3001

### 数据库初始化
数据库文件默认位于 `web/backend/database.db`（相对于后端目录），可通过环境变量 `DB_PATH` 修改。

首次运行前需要初始化数据库：
```bash
cd web/backend
npm run migrate  # 创建数据库表结构
npm run seed     # 加载初始数据（包括管理员账户）
```

后端启动时会自动连接数据库。

初始管理员账户：
- 用户名：admin
- 密码：admin123（首次登录后请修改）

## 项目结构

```
vibe-img-tools/
├── CLAUDE.md                    # 项目开发规范（本文件）
├── README.md                    # 项目说明文档
├── 需求.md                      # 项目需求文档
├── 工具集合/                    # 工具需求文档目录
├── .gitignore                   # Git忽略配置
├── web/                         # 前端和后端代码
│   ├── frontend/                # 前端项目
│   │   ├── src/
│   │   │   ├── views/           # 页面组件
│   │   │   ├── components/      # 可复用组件
│   │   │   ├── stores/          # Pinia状态管理
│   │   │   ├── router/          # 路由配置
│   │   │   ├── utils/           # 工具函数
│   │   │   └── types/           # TypeScript类型定义
│   │   └── package.json
│   └── backend/                 # 后端项目
│       ├── src/
│       │   ├── controllers/     # 控制器
│       │   ├── routes/          # 路由定义
│       │   ├── services/        # 业务逻辑
│       │   ├── database/        # 数据库配置和迁移
│       │   ├── middleware/      # 中间件
│       │   ├── utils/           # 工具函数
│       │   └── uploads/         # 上传文件目录（运行时创建）
│       ├── .env.example         # 环境变量示例
│       └── package.json
```

## 代码规范

### 前端规范
1. **组件命名**：使用PascalCase，如 `ToolManagement.vue`
2. **文件命名**：使用kebab-case，如 `user-store.ts`
3. **代码风格**：使用ESLint + Prettier配置
4. **TypeScript**：尽量使用类型注解，避免any类型
5. **组件结构**：遵循Vue3 Composition API风格

### 后端规范
1. **文件命名**：使用kebab-case，如 `tool-controller.ts`
2. **错误处理**：统一使用try-catch，返回标准错误格式
3. **API响应**：统一格式：`{ success: boolean, data: any, message?: string }`
4. **代码分层**：控制器 -> 服务 -> 模型

### 提交规范
- feat: 新功能
- fix: 修复bug
- docs: 文档更新
- style: 代码格式化
- refactor: 重构
- test: 测试相关
- chore: 构建过程或辅助工具变动

## 核心功能实现说明

参考./功能文档/ 目录下的 *-需求规格.md

## 部署指南

### 开发环境部署
开发环境下，前后端分别运行在不同的端口：

1. **启动后端服务**：
   ```bash
   cd web/backend
   npm install
   npm run migrate  # 首次运行时需要初始化数据库
   npm run seed     # 加载初始数据
   npm run dev      # 启动开发服务器（端口：3001）
   ```

2. **启动前端服务**：
   ```bash
   cd web/frontend
   npm install
   npm run dev      # 启动开发服务器（端口：3000）
   ```

3. **访问应用**：
   - 前端界面：http://localhost:3000
   - 后端API：http://localhost:3001
   - 健康检查：http://localhost:3001/health

前端通过Vite代理配置自动将API请求转发到后端（端口3001）。

### 生产环境部署
生产环境建议将前端构建文件部署到后端静态文件服务：

1. **构建前端**：
   ```bash
   cd web/frontend
   npm install
   npm run build    # 构建文件输出到 dist/ 目录
   ```

2. **配置后端**：
   ```bash
   cd web/backend
   npm install
   npm run migrate  # 初始化数据库表结构
   npm run seed     # 加载初始数据（可选）
   ```

3. **配置环境变量**：
   复制 `.env.example` 为 `.env`，并根据生产环境修改配置。

4. **部署前端构建文件**：
   - 将前端 `dist/` 目录下的所有文件复制到后端的 `public/` 目录（如果不存在则创建）
   - 或者配置Express静态文件服务指向前端构建目录

5. **启动后端服务**：
   ```bash
   cd web/backend
   npm start        # 使用生产模式启动
   ```

### 生产环境建议
1. **进程管理**：使用PM2管理Node.js进程，确保应用自动重启
2. **反向代理**：配置Nginx或Apache作为反向代理，处理HTTPS和静态文件
3. **HTTPS**：启用HTTPS以保护数据传输安全
4. **数据库备份**：定期备份SQLite数据库文件
5. **日志管理**：配置日志轮转，监控应用日志
6. **文件存储**：配置独立的文件存储目录，确保有足够的磁盘空间
7. **安全加固**：
   - 设置强密码和JWT密钥
   - 限制文件上传类型和大小
   - 启用CORS白名单
   - 使用Helmet安全中间件

### 环境变量
创建 `.env` 文件（参考 `web/backend/.env.example`）：
```bash
# 应用配置
NODE_ENV=development
PORT=3001
APP_URL=http://localhost:3001
FRONTEND_URL=http://localhost:3000

# 数据库配置
DB_PATH=./database.db

# JWT配置
JWT_SECRET=your-jwt-secret-key-change-this-in-production
JWT_EXPIRES_IN=7d

# 文件上传配置
UPLOAD_DIR=./uploads
MAX_FILE_SIZE=10485760 # 10MB
ALLOWED_FILE_TYPES=image/jpeg,image/png,image/webp

# AI模型API密钥（根据实际需要配置）
WAN_API_KEY=your-wan-api-key
DOUBAO_API_KEY=your-doubao-api-key
HUNYUAN_API_KEY=your-hunyuan-api-key
NANO_BANANA_API_KEY=your-nano-banana-api-key
GPT_IMAGE_API_KEY=your-gpt-image-api-key
```

## 常见问题

### 前端开发服务器启动失败
如果Vite要求Node.js v20+，但环境是v18，项目已手动创建了所有必要文件，可以直接使用现有代码。

### 数据库连接问题
检查SQLite数据库文件路径是否正确，确保应用有写入权限。

### 认证失败
检查JWT令牌是否正确存储在localStorage中，令牌是否过期。

### 图片上传失败
检查multer配置和文件大小限制，确保上传目录存在且有写入权限。

### AI模型处理失败
- 检查AI模型的API密钥是否已在环境变量中配置
- 确保网络可以访问AI模型API端点
- 查看后端日志获取详细错误信息
- 测试模型连接：在后端管理界面中使用模型测试功能

## 扩展开发

### 添加新工具
1. 在 `tools` 表中添加工具记录
2. 在前端 `src/components/tools/` 下创建工具组件
3. 在 `src/views/tools/` 下创建工具页面
4. 在后端 `src/controllers/toolController.ts` 中添加处理逻辑

### 添加新的AI模型提供商
1. 在 `vendors` 表中添加厂商记录
2. 在 `models` 表中添加模型配置
3. 在 `src/utils/aiProviders/` 下实现Provider接口
4. 在 `src/services/aiService.ts` 中注册Provider

## 联系与支持

如有问题，请查阅相关文档或联系项目维护者。

---
*最后更新：2026-04-14*