# 问题集

## 问题版本1 [已修复]

### 管理后台问题

1. 刷新管理后台页面会跳转回登录页面，需要改成能够保持登录，除非登录过期才需要跳转回登录页面。[已修复]

   - 修复方案：修改前端路由守卫，在 `router.beforeEach` 中添加用户信息加载逻辑，当token存在但用户信息未加载时，尝试从API获取用户信息，失败时才清除token跳转登录页。
   - 相关文件：`web/frontend/src/router/index.ts`
2. 管理后台没有菜单，需要把菜单加进来，方便配置厂家、模型、工具等所有页面，可以参考web/frontend/src/router/index.ts。[已修复]

   - 修复方案：创建完整的AdminLayout.vue组件，包含侧边栏菜单、面包屑导航和用户信息显示。
   - 相关文件：`web/frontend/src/layouts/AdminLayout.vue`

### 前台问题

1. 工具列表数据需要修改，来自于后台管理添加的工具，而不是像现在这样在前端写死了固定三个工具。[已修复]

   - 修复方案：修改Home.vue，通过API调用获取工具列表，并根据 `is_enabled` 字段过滤显示已启用的工具。
   - 相关文件：`web/frontend/src/views/Home.vue`
2. 当我打开商品白底图工具的时候http://localhost:3004/tools/product-white-background，我看接口http://localhost:3004/api/tools/product-white-background 有返回数据，但是页面显示 抱歉，请求的工具不存在或已被禁用 [已修复]

   - 修复原因：响应数据结构解析错误。API返回 `{success: true, data: {tool: {...}}}`，但前端代码检查的是 `response.data.success`。
   - 修复方案：将ToolDetail.vue中的 `if (response.data.success)` 改为 `if (response.success)`。
   - 相关文件：`web/frontend/src/views/ToolDetail.vue`

## 问题版本2 [已修复]

### 管理后台问题

1. 模型管理，点击修改的时候API密钥没有回填到表单，可以不显示，但是为空的时候要允许能提交且不修改现有的值；激活状态和组件也不匹配，估计是bool和int不一致导致的。
