<template>
  <div class="py-20 max-w-md mx-auto">
    <div class="card p-8">
      <h1 class="text-2xl font-bold text-center mb-6">登录</h1>
      <p v-if="route.query.registered" class="mb-4 p-3 rounded-lg bg-green-50 dark:bg-green-900/20 text-green-600 text-sm text-center">
        注册成功，请输入密码登录
      </p>
      <p v-if="prefilledUsername" class="mb-2 text-xs text-gray-500 text-center">
        已为您填充用户名，请输入密码完成登录
      </p>
      <form @submit.prevent="submit" class="space-y-4">
        <div>
          <label class="block text-sm mb-1">用户名 / 邮箱</label>
          <input v-model="form.account" class="input" :readonly="!!prefilledUsername" required />
        </div>
        <div>
          <label class="block text-sm mb-1">密码</label>
          <div class="relative">
            <input ref="pwdRef" v-model="form.password" :type="showPwd ? 'text' : 'password'" class="input pr-10" required />
            <button type="button" @click="showPwd = !showPwd"
              class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-primary-500">
              <AppIcon :name="showPwd ? 'eye-off' : 'eye'" class="w-4 h-4" />
            </button>
          </div>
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
import { ref, computed, onMounted } from 'vue';
import AppIcon from '@/components/AppIcon.vue';
import { useRouter, useRoute } from 'vue-router';
import { authApi } from '@/api';
import { useUserStore } from '@/stores/user';

const router = useRouter();
const route = useRoute();
const userStore = useUserStore();

const pwdRef = ref(null);
const prefilledUsername = computed(() => route.query.username || '');
const form = ref({ account: route.query.username || '', password: '' });
const showPwd = ref(false);
const loading = ref(false);
const error = ref('');

onMounted(() => {
  if (prefilledUsername.value && pwdRef.value) pwdRef.value.focus();
});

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