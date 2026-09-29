<template>
  <div class="container-page py-20 max-w-md">
    <div class="card p-8">
      <h1 class="text-2xl font-bold text-center mb-6">注册</h1>
      <form @submit.prevent="submit" class="space-y-4">
        <div>
          <label class="block text-sm mb-1">用户名</label>
          <input v-model="form.username" class="input" required minlength="3" />
        </div>
        <div>
          <label class="block text-sm mb-1">邮箱</label>
          <input v-model="form.email" type="email" class="input" required />
        </div>
        <div>
          <label class="block text-sm mb-1">密码</label>
          <input v-model="form.password" type="password" class="input" required minlength="6" />
        </div>
        <p v-if="error" class="text-sm text-red-500">{{ error }}</p>
        <button type="submit" class="btn-primary w-full" :disabled="loading">
          {{ loading ? '注册中...' : '注册' }}
        </button>
      </form>
      <p class="mt-4 text-center text-sm text-gray-500">
        已有账号？
        <router-link to="/login" class="text-primary-600 hover:underline">去登录</router-link>
      </p>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { authApi } from '@/api';
import { useUserStore } from '@/stores/user';

const router = useRouter();
const userStore = useUserStore();
const form = ref({ username: '', email: '', password: '' });
const loading = ref(false);
const error = ref('');

async function submit() {
  loading.value = true;
  error.value = '';
  try {
    const data = await authApi.register(form.value);
    userStore.setAuth(data.token, data.user);
    router.push('/');
  } catch (e) {
    error.value = e.message || '注册失败';
  } finally {
    loading.value = false;
  }
}
</script>