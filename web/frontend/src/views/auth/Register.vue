<template>
  <div class="register-page">
    <div class="register-container">
      <div class="register-card">
        <div class="register-header">
          <h2 class="register-title">用户注册</h2>
          <p class="register-subtitle">使用手机号+验证码登录，未注册将自动注册</p>
          <p class="register-tips">验证码固定为：111111</p>
        </div>

        <div class="register-info-card">
          <div class="info-icon">
            <el-icon :size="60" color="#409eff">
              <Message />
            </el-icon>
          </div>
          <h3 class="info-title">手机号一键注册</h3>
          <p class="info-description">
            我们的用户系统已升级！现在只需使用手机号+验证码即可登录，
            如果手机号未注册，系统将自动为您创建账户。
          </p>
          <div class="info-features">
            <div class="info-feature">
              <el-icon color="#67c23a"><Check /></el-icon>
              <span>无需填写繁琐信息</span>
            </div>
            <div class="info-feature">
              <el-icon color="#67c23a"><Check /></el-icon>
              <span>验证码固定为111111（测试环境）</span>
            </div>
            <div class="info-feature">
              <el-icon color="#67c23a"><Check /></el-icon>
              <span>自动生成用户名和头像</span>
            </div>
            <div class="info-feature">
              <el-icon color="#67c23a"><Check /></el-icon>
              <span>完整的使用工具权限</span>
            </div>
          </div>

          <el-button
            type="primary"
            size="large"
            class="info-button"
            @click="handleGoToUserLogin"
          >
            前往用户登录/注册
          </el-button>

          <div class="info-footer">
            <p class="admin-login-link">
              我是管理员？
              <el-link type="primary" :underline="false" @click="handleGoToAdminLogin">
                前往管理员登录
              </el-link>
            </p>
          </div>
        </div>
      </div>

      <div class="register-features">
        <h3>注册即可享受</h3>
        <ul class="features-list">
          <li>
            <el-icon><Check /></el-icon>
            <span>免费的AI图片处理额度</span>
          </li>
          <li>
            <el-icon><Check /></el-icon>
            <span>支持多种模型和配置</span>
          </li>
          <li>
            <el-icon><Check /></el-icon>
            <span>个人历史记录查看</span>
          </li>
          <li>
            <el-icon><Check /></el-icon>
            <span>专属配置保存和分享</span>
          </li>
          <li>
            <el-icon><Check /></el-icon>
            <span>优先体验新工具和功能</span>
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import { Message, Check } from '@element-plus/icons-vue'

const router = useRouter()

const handleGoToUserLogin = () => {
  router.push('/login')
}

const handleGoToAdminLogin = () => {
  router.push('/admin/login')
}
</script>

<style scoped>
.register-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
  padding: 20px;
}

.register-container {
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

.register-card {
  max-width: 400px;
}

.register-header {
  text-align: center;
  margin-bottom: 40px;
}

.register-title {
  font-size: 2rem;
  font-weight: 700;
  color: #333;
  margin-bottom: 10px;
}

.register-subtitle {
  color: #666;
  font-size: 1rem;
}

.register-form {
  margin-bottom: 30px;
}

.register-agreement {
  width: 100%;
}

.register-agreement .el-checkbox {
  display: flex;
  align-items: flex-start;
}

.register-button {
  width: 100%;
  height: 48px;
  font-size: 1rem;
}

.register-footer {
  text-align: center;
  padding-top: 20px;
  border-top: 1px solid #eee;
}

.login-link {
  color: #666;
}

.register-features {
  border-left: 1px solid #eee;
  padding-left: 60px;
}

.register-features h3 {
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
  .register-container {
    grid-template-columns: 1fr;
    gap: 40px;
    padding: 40px;
  }

  .register-features {
    border-left: none;
    border-top: 1px solid #eee;
    padding-left: 0;
    padding-top: 40px;
  }

  .register-card {
    max-width: 100%;
  }
}

@media (max-width: 480px) {
  .register-container {
    padding: 30px 20px;
  }

  .register-title {
    font-size: 1.5rem;
  }
}
</style>