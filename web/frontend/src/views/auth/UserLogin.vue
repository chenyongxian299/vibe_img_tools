<template>
  <div class="login-page">
    <div class="login-container">
      <div class="login-card">
        <div class="login-header">
          <h2 class="login-title">用户登录</h2>
          <p class="login-subtitle">使用手机号+验证码登录，未注册将自动注册</p>
          <p class="login-tips">验证码固定为：111111</p>
        </div>

        <el-form
          ref="loginFormRef"
          :model="loginForm"
          :rules="loginRules"
          class="login-form"
          @submit.prevent="handleLogin"
        >
          <el-form-item prop="phoneNumber">
            <el-input
              v-model="loginForm.phoneNumber"
              placeholder="请输入手机号码"
              size="large"
              :prefix-icon="Phone"
              maxlength="11"
              @input="handlePhoneInput"
            />
          </el-form-item>

          <el-form-item prop="verificationCode">
            <el-input
              v-model="loginForm.verificationCode"
              placeholder="请输入验证码"
              size="large"
              :prefix-icon="Message"
              maxlength="6"
            >
              <template #append>
                <el-button
                  :disabled="!canSendCode || countdown > 0"
                  @click="handleSendCode"
                >
                  {{ countdown > 0 ? `${countdown}s后重试` : '获取验证码' }}
                </el-button>
              </template>
            </el-input>
          </el-form-item>

          <el-form-item>
            <el-button
              type="primary"
              size="large"
              class="login-button"
              :loading="loading"
              @click="handleLogin"
            >
              登录 / 注册
            </el-button>
          </el-form-item>

          <div class="login-footer">
            <p class="admin-login-link">
              我是管理员？
              <el-link type="primary" :underline="false" @click="handleAdminLogin">
                前往管理员登录
              </el-link>
            </p>
          </div>
        </el-form>
      </div>

      <div class="login-features">
        <h3>用户登录特色</h3>
        <ul class="features-list">
          <li>
            <el-icon><Check /></el-icon>
            <span>无需注册，手机号直接登录</span>
          </li>
          <li>
            <el-icon><Check /></el-icon>
            <span>验证码固定为111111，方便测试</span>
          </li>
          <li>
            <el-icon><Check /></el-icon>
            <span>自动生成用户名和头像</span>
          </li>
          <li>
            <el-icon><Check /></el-icon>
            <span>完整的使用工具权限</span>
          </li>
          <li>
            <el-icon><Check /></el-icon>
            <span>查看个人处理历史记录</span>
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { useRouter } from 'vue-router'
import { Phone, Message, Check } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus/es/components/form'
import { useUserStore } from '@/stores/userStore'

const router = useRouter()
const loading = ref(false)
const countdown = ref(0)
const canSendCode = ref(false)
let countdownTimer: NodeJS.Timeout | null = null

const loginFormRef = ref<FormInstance>()
const loginForm = reactive({
  phoneNumber: '',
  verificationCode: ''
})

// 手机号输入处理
const handlePhoneInput = () => {
  // 简单验证手机号格式（11位数字）
  const phoneRegex = /^1[3-9]\d{9}$/
  canSendCode.value = phoneRegex.test(loginForm.phoneNumber)
}

// 发送验证码
const handleSendCode = () => {
  if (!canSendCode.value) {
    ElMessage.warning('请输入正确的手机号')
    return
  }

  // 在实际应用中，这里会调用发送验证码API
  // 但根据需求，验证码硬编码为111111，所以这里直接显示成功消息
  ElMessage.success(`验证码已发送到 ${loginForm.phoneNumber}，验证码固定为：111111`)

  // 启动倒计时
  countdown.value = 60
  countdownTimer = setInterval(() => {
    countdown.value--
    if (countdown.value <= 0 && countdownTimer) {
      clearInterval(countdownTimer)
      countdownTimer = null
    }
  }, 1000)
}

// 表单验证规则
const loginRules: FormRules = {
  phoneNumber: [
    { required: true, message: '请输入手机号', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号格式', trigger: 'blur' }
  ],
  verificationCode: [
    { required: true, message: '请输入验证码', trigger: 'blur' },
    { pattern: /^\d{6}$/, message: '验证码为6位数字', trigger: 'blur' }
  ]
}

const handleLogin = async () => {
  if (!loginFormRef.value) return

  const isValid = await loginFormRef.value.validate()
  if (!isValid) return

  loading.value = true

  try {
    const userStore = useUserStore()
    const result = await userStore.userLogin({
      phoneNumber: loginForm.phoneNumber,
      verificationCode: loginForm.verificationCode
    })

    if (result.success) {
      // 登录成功，跳转到首页或重定向页面
      const redirect = router.currentRoute.value.query.redirect as string
      if (redirect) {
        router.push(redirect)
      } else {
        router.push('/')
      }

      ElMessage.success(result.message || '登录成功')
    } else {
      // 登录失败，显示错误信息
      ElMessage.error(result.error || '登录失败，请检查手机号和验证码')
    }
  } catch (error) {
    console.error('登录失败:', error)
    ElMessage.error('登录失败，请稍后重试')
  } finally {
    loading.value = false
  }
}

const handleAdminLogin = () => {
  router.push('/admin/login')
}

// 组件销毁时清除定时器
import { onUnmounted } from 'vue'
onUnmounted(() => {
  if (countdownTimer) {
    clearInterval(countdownTimer)
    countdownTimer = null
  }
})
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
  margin-bottom: 8px;
}

.login-tips {
  color: #f56c6c;
  font-size: 0.9rem;
  background-color: #fef0f0;
  padding: 8px 12px;
  border-radius: 4px;
  display: inline-block;
}

.login-form {
  margin-bottom: 30px;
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

.admin-login-link {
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