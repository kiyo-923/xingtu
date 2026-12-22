<template>
  <div class="py-20 max-w-md mx-auto">
    <div class="card p-8">
      <h1 class="text-2xl font-bold text-center mb-6">注册</h1>
      <form @submit.prevent="submit" class="space-y-4">
        <div>
          <label class="block text-sm mb-1">用户名</label>
          <input v-model="form.username" class="input" autocomplete="off" required minlength="3" />
        </div>
        <div>
          <label class="block text-sm mb-1">邮箱</label>
          <input v-model="form.email" type="email" class="input" autocomplete="off" required
            :disabled="codeSended && !canResend" />
        </div>
        <div>
          <label class="block text-sm mb-1">验证码</label>
          <div class="flex gap-2">
            <input v-model="form.code" class="input flex-1" placeholder="6 位验证码" maxlength="6" autocomplete="off" required />
            <button type="button" class="btn-ghost shrink-0 text-sm" :disabled="countdown > 0 || sending"
              @click="sendCode">
              {{ sending ? '发送中' : countdown > 0 ? `${countdown}s` : '获取验证码' }}
            </button>
          </div>
          <p v-if="codeSended && !devCode" class="mt-1 text-xs text-green-500 flex items-center gap-1">
            <AppIcon name="mail" class="w-3.5 h-3.5" /> 验证码已发送至邮箱，5 分钟内有效
          </p>
          <p v-if="devCode" class="mt-1 text-xs text-amber-600">
            开发模式验证码：<span class="font-bold">{{ devCode }}</span>（未配置 SMTP 时返回）
          </p>
        </div>
        <div>
          <label class="block text-sm mb-1">密码</label>
          <div class="relative">
            <input v-model="form.password" :type="showPwd ? 'text' : 'password'" class="input pr-10" autocomplete="new-password" required minlength="6" />
            <button type="button" @click="showPwd = !showPwd"
              class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-primary-500">
              <AppIcon :name="showPwd ? 'eye-off' : 'eye'" class="w-5 h-5" />
            </button>
          </div>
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
import { ref, computed, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import { authApi } from '@/api';
import AppIcon from '@/components/AppIcon.vue';

const router = useRouter();
const form = ref({ username: '', email: '', password: '', code: '' });
const showPwd = ref(false);
const loading = ref(false);
const sending = ref(false);
const codeSended = ref(false);
const countdown = ref(0);
const devCode = ref('');
const error = ref('');
let timer = null;

const canResend = computed(() => countdown.value === 0);

async function sendCode() {
  if (!form.value.email) {
    error.value = '请先输入邮箱';
    return;
  }
  sending.value = true;
  error.value = '';
  devCode.value = '';
  try {
    const r = await authApi.sendCode(form.value.email);
    codeSended.value = true;
    countdown.value = 60;
    if (r.dev && r.code) devCode.value = r.code;
    timer = setInterval(() => {
      countdown.value -= 1;
      if (countdown.value <= 0) {
        clearInterval(timer);
        timer = null;
      }
    }, 1000);
  } catch (e) {
    error.value = e.message || '验证码发送失败';
  } finally {
    sending.value = false;
  }
}

async function submit() {
  loading.value = true;
  error.value = '';
  try {
    const { username } = form.value;
    await authApi.register(form.value);
    form.value = { username: '', email: '', password: '', code: '' };
    codeSended.value = false;
    countdown.value = 0;
    if (timer) { clearInterval(timer); timer = null; }
    router.push({ path: '/login', query: { registered: '1', username } });
  } catch (e) {
    error.value = e.message || '注册失败';
  } finally {
    loading.value = false;
  }
}

onUnmounted(() => { if (timer) clearInterval(timer); });
</script>