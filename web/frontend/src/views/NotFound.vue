<template>
  <div class="not-found">
    <div class="container">
      <h1>404</h1>
      <p>页面未找到</p>
      <p>抱歉，您访问的页面不存在。</p>
      <el-button type="primary" @click="goHome">返回首页</el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'

const router = useRouter()

const goHome = () => {
  router.push('/')
}
</script>

<style scoped>
.not-found {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 60vh;
  text-align: center;
}

.container {
  max-width: 500px;
  margin: 0 auto;
  padding: 40px;
}

h1 {
  font-size: 120px;
  font-weight: bold;
  color: #f56c6c;
  margin: 0;
  line-height: 1;
}

p {
  font-size: 18px;
  color: #606266;
  margin: 20px 0;
}

.el-button {
  margin-top: 30px;
}
</style>