<template>
  <div class="container-page py-10">
    <header class="text-center mb-8">
      <h1 class="text-3xl font-bold">🔖 标签云</h1>
      <p class="mt-2 text-gray-500">共 {{ tags.length }} 个标签，点击浏览相关文章</p>
    </header>

    <div v-if="loading" class="text-center py-20 text-gray-400">加载中...</div>
    <div v-else-if="!tags.length" class="text-center py-20 text-gray-400">暂无标签</div>
    <div v-else class="flex flex-wrap gap-3 justify-center">
      <router-link v-for="t in tags" :key="t.id" :to="`/tags/${t.slug}`"
        class="tag-cloud"
        :style="{ fontSize: tagSize(t.articleCount) + 'rem' }">
        {{ t.name }}
        <span class="tag-count">{{ t.articleCount }}</span>
      </router-link>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { tagApi } from '@/api';

const tags = ref([]);
const loading = ref(true);

function tagSize(count) {
  const max = Math.max(1, ...tags.value.map((t) => t.articleCount));
  return Math.max(0.85, 0.85 + (count / max) * 0.9);
}

onMounted(async () => {
  loading.value = true;
  try {
    tags.value = await tagApi.list();
  } finally {
    loading.value = false;
  }
});
</script>

<style scoped>
.tag-cloud {
  display: inline-flex; align-items: center; gap: 0.25rem;
  padding: 0.375rem 0.875rem; border-radius: 9999px;
  font-weight: 600; line-height: 1.4;
  background: linear-gradient(135deg, #e0e7ff 0%, #fce7f3 50%, #fae8ff 100%);
  color: #4f46e5;
  border: 1px solid rgba(129, 140, 248, 0.3);
  transition: all 0.15s;
  text-decoration: none;
}
.tag-cloud:hover {
  transform: translateY(-2px) scale(1.05);
  box-shadow: 0 6px 16px -4px rgba(139, 92, 246, 0.4);
  background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #ec4899 100%);
  color: #fff;
}
.tag-count {
  font-size: 0.7rem; opacity: 0.7;
  background: rgba(255, 255, 255, 0.5);
  padding: 0 0.3rem; border-radius: 9999px;
}
.tag-cloud:hover .tag-count { background: rgba(255, 255, 255, 0.3); }

:global(.dark) .tag-cloud {
  background: linear-gradient(135deg, #312e81 0%, #581c87 50%, #701a75 100%);
  color: #c7d2fe;
  border-color: rgba(129, 140, 248, 0.4);
}
:global(.dark) .tag-cloud:hover { color: #fff; }
</style>
