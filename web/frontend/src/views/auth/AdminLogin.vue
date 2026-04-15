<template>
  <div class="login-page">
    <div class="login-container">
      <div class="login-card">
        <div class="login-header">
          <h2 class="login-title">管理员登录</h2>
          <p class="login-subtitle">仅限后台管理员登录</p>
        </div>

        <el-form
          ref="loginFormRef"
          :model="loginForm"
          :rules="loginRules"
          class="login-form"
          @submit.prevent="handleLogin"
        >
          <el-form-item prop="username">
            <el-input
              v-model="loginForm.username"
              placeholder="请输入用户名或邮箱"
              size="large"
              :prefix-icon="User"
            />
          </el-form-item>

          <el-form-item prop="password">
            <el-input
              v-model="loginForm.password"
              type="password"
              placeholder="请输入密码"
              size="large"
              :prefix-icon="Lock"
              show-password
            />
          </el-form-item>

          <el-form-item>
            <div class="login-options">
              <el-checkbox v-model="rememberMe">记住我</el-checkbox>
              <el-link type="primary" :underline="false">忘记密码?</el-link>
            </div>
          </el-form-item>

          <el-form-item>
            <el-button
              type="primary"
              size="large"
              class="login-button"
              :loading="loading"
              @click="handleLogin"
            >
              登录
            </el-button>
          </el-form-item>

          <div class="login-footer">
            <p class="user-login-link">
              我是普通用户?
              <el-link type="primary" :underline="false" @click="handleUserLogin">
                前往用户登录
              </el-link>
            </p>
          </div>
        </el-form>
      </div>

      <div class="login-features">
        <h3>为什么选择我们?</h3>
        <ul class="features-list">
          <li>
            <el-icon><Check /></el-icon>
            <span>强大的AI图片处理工具</span>
          </li>
          <li>
            <el-icon><Check /></el-icon>
            <span>支持多种模型和配置</span>
          </li>
          <li>
            <el-icon><Check /></el-icon>
            <span>安全可靠的数据保护</span>
          </li>
          <li>
            <el-icon><Check /></el-icon>
            <span>多端适配，随时随地使用</span>
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { User, Lock, Check } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus/es/components/form'
import { useUserStore } from '@/stores/userStore'

const router = useRouter()
const loading = ref(false)
const rememberMe = ref(false)

const loginFormRef = ref<FormInstance>()
const loginForm = reactive({
  username: '',
  password: ''
})

const loginRules: FormRules = {
  username: [
    { required: true, message: '请输入用户名或邮箱', trigger: 'blur' },
    { min: 3, message: '用户名至少3个字符', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码至少6个字符', trigger: 'blur' }
  ]
}

const handleLogin = async () => {
  if (!loginFormRef.value) return

  const isValid = await loginFormRef.value.validate()
  if (!isValid) return

  loading.value = true

  try {
    const userStore = useUserStore()
    const result = await userStore.login({
      username: loginForm.username,
      password: loginForm.password
    })

    if (result.success) {
      // 登录成功，跳转到首页或重定向页面
      const redirect = router.currentRoute.value.query.redirect as string
      if (redirect) {
        router.push(redirect)
      } else {
        router.push('/')
      }

      ElMessage.success('登录成功')
    } else {
      // 登录失败，显示错误信息
      ElMessage.error(result.error || '登录失败，请检查用户名和密码')
    }
  } catch (error) {
    console.error('登录失败:', error)
    ElMessage.error('登录失败，请检查用户名和密码')
  } finally {
    loading.value = false
  }
}

const handleUserLogin = () => {
  router.push('/login')
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
  padding: 20px;
}

.login-container {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 60px;
  max-width: 1000px;
  width: 100%;
  background: white;
  border-radius: 20px;
  padding: 60px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.1);
}

.login-card {
  max-width: 400px;
}

.login-header {
  text-align: center;
  margin-bottom: 40px;
}

.login-title {
  font-size: 2rem;
  font-weight: 700;
  color: #333;
  margin-bottom: 10px;
}

.login-subtitle {
  color: #666;
  font-size: 1rem;
}

.login-form {
  margin-bottom: 30px;
}

.login-options {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
}

.login-button {
  width: 100%;
  height: 48px;
  font-size: 1rem;
}

.login-footer {
  text-align: center;
  padding-top: 20px;
  border-top: 1px solid #eee;
}

.user-login-link {
  color: #666;
}

.login-features {
  border-left: 1px solid #eee;
  padding-left: 60px;
}

.login-features h3 {
  font-size: 1.5rem;
  font-weight: 600;
  margin-bottom: 30px;
  color: #333;
}

.features-list {
  list-style: none;
  padding: 0;
}

.features-list li {
  display: flex;
  align-items: center;
  gap: 15px;
  margin-bottom: 20px;
  color: #555;
}

.features-list li .el-icon {
  color: #67c23a;
  font-size: 1.2rem;
}

/* 响应式设计 */
@media (max-width: 900px) {
  .login-container {
    grid-template-columns: 1fr;
    gap: 40px;
    padding: 40px;
  }

  .login-features {
    border-left: none;
    border-top: 1px solid #eee;
    padding-left: 0;
    padding-top: 40px;
  }

  .login-card {
    max-width: 100%;
  }
}

@media (max-width: 480px) {
  .login-container {
    padding: 30px 20px;
  }

  .login-title {
    font-size: 1.5rem;
  }
}
</style>