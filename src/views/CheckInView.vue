<template>
  <div class="py-10">
    <h1 class="text-2xl font-bold mb-6">学习打卡</h1>

    <div class="grid grid-cols-3 gap-4 mb-8">
      <div class="card p-5 text-center">
        <div class="text-3xl font-bold text-primary-600">{{ stats.streak || 0 }}</div>
        <div class="text-sm text-gray-500 mt-1">连续打卡（天）</div>
      </div>
      <div class="card p-5 text-center">
        <div class="text-3xl font-bold text-primary-600">{{ stats.total || 0 }}</div>
        <div class="text-sm text-gray-500 mt-1">累计打卡（次）</div>
      </div>
      <div class="card p-5 text-center">
        <div class="text-3xl font-bold text-primary-600">{{ Math.round((stats.totalDuration || 0) / 60) }}</div>
        <div class="text-sm text-gray-500 mt-1">累计学习（小时）</div>
      </div>
    </div>

    <div class="card p-6 mb-8">
      <h2 class="font-bold mb-4">{{ today }} 今日学习</h2>
      <textarea v-model="form.content" rows="3" placeholder="今天学了什么？有什么收获？"
        class="input resize-none"></textarea>
      <div class="mt-3 flex flex-wrap gap-3 items-center">
        <div class="flex items-center gap-2">
          <label class="text-sm">学习时长（分钟）</label>
          <input v-model.number="form.duration" type="number" min="0" class="input !w-24 text-sm" />
        </div>
        <button class="btn-primary text-sm ml-auto" :disabled="submitting" @click="submit">
          {{ submitting ? '提交中...' : '打卡' }}
        </button>
      </div>
    </div>

    <h2 class="font-bold mb-4">最近打卡</h2>
    <div class="space-y-3">
      <div v-for="r in stats.records" :key="r.id" class="card p-4">
        <div class="flex items-center justify-between text-sm">
          <span class="font-medium">{{ r.date }}</span>
          <span class="text-gray-400">{{ r.duration }} 分钟</span>
        </div>
        <p v-if="r.content" class="mt-2 text-sm text-gray-600 dark:text-gray-400">{{ r.content }}</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { checkInApi } from '@/api';
import { messageAlert } from '@/composables/useMessage';

const stats = ref({});
const form = ref({ content: '', duration: 0 });
const submitting = ref(false);
const today = new Date().toISOString().slice(0, 10);

async function load() {
  try {
    stats.value = await checkInApi.stats();
  } catch (e) {
    messageAlert(e?.message || '打卡数据加载失败', { type: 'error' });
  }
}

async function submit() {
  submitting.value = true;
  try {
    await checkInApi.checkIn(form.value);
    form.value = { content: '', duration: 0 };
    await load();
  } catch (e) {
    messageAlert(e?.message || '打卡失败，请稍后重试', { type: 'error' });
  } finally {
    submitting.value = false;
  }
}

onMounted(load);
</script>