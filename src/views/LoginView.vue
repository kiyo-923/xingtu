<template>
  <div class="container-page py-20 max-w-md">
    <div class="card p-8">
      <h1 class="text-2xl font-bold text-center mb-6">登录</h1>
      <form @submit.prevent="submit" class="space-y-4">
        <div>
          <label class="block text-sm mb-1">用户名 / 邮箱</label>
          <input v-model="form.account" class="input" required />
        </div>
        <div>
          <label class="block text-sm mb-1">密码</label>
          <input v-model="form.password" type="password" class="input" required />
        </div>
        <p v-if="error" class="text-sm text-red-500">{{ error }}</p>
        <button type="submit" class="btn-primary w-full" :disabled="loading">
          {{ loading ? '登录中...' : '登录' }}
        </button>
      </form>
      <p class="mt-4 text-center text-sm text-gray-500">
        还没有账号？
        <router-link to="/register" class="text-primary-600 hover:underline">立即注册</router-link>
      </p>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { authApi } from '@/api';
import { useUserStore } from '@/stores/user';

const router = useRouter();
const route = useRoute();
const userStore = useUserStore();

const form = ref({ account: '', password: '' });
const loading = ref(false);
const error = ref('');

async function submit() {
  loading.value = true;
  error.value = '';
  try {
    const data = await authApi.login(form.value);
    userStore.setAuth(data.token, data.user);
    router.push(route.query.redirect || '/');
  } catch (e) {
    error.value = e.message || '登录失败';
  } finally {
    loading.value = false;
  }
}
</script>