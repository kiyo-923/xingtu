<template>
  <div class="container-page py-10 max-w-3xl">
    <header class="text-center mb-8">
      <h1 class="text-3xl font-bold">📅 文章归档</h1>
      <p class="mt-2 text-gray-500">共 {{ totalCount }} 篇文章，按时间线整理</p>
    </header>

    <div v-if="loading" class="text-center py-20 text-gray-400">加载中...</div>
    <div v-else-if="!groups.length" class="text-center py-20 text-gray-400">暂无文章</div>
    <div v-else class="space-y-8">
      <section v-for="g in groups" :key="g.year + '-' + g.month" class="archive-group">
        <h2 class="text-xl font-bold flex items-center gap-2 mb-4 pb-2 border-b border-gray-200 dark:border-gray-700">
          <span class="inline-block w-2 h-2 rounded-full"
            style="background: linear-gradient(135deg, #6366f1, #ec4899);"></span>
          {{ g.year }} 年 {{ g.month }} 月
          <span class="text-sm font-normal text-gray-400">· {{ g.count }} 篇</span>
        </h2>
        <ul class="space-y-3 pl-6 border-l-2 border-primary-200 dark:border-primary-900/50">
          <li v-for="item in g.items" :key="item.id" class="relative">
            <span class="absolute -left-[1.65rem] top-1.5 w-2.5 h-2.5 rounded-full bg-primary-400 border-2 border-white dark:border-gray-800"></span>
            <router-link :to="`/article/${item.slug}`"
              class="block card p-3 hover:border-primary-300 group">
              <div class="flex items-center justify-between gap-3">
                <h3 class="font-medium group-hover:text-primary-600 line-clamp-1">{{ item.title }}</h3>
                <span class="text-xs text-gray-400 shrink-0">{{ formatDate(item.date) }}</span>
              </div>
            </router-link>
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { articleApi } from '@/api';
import { formatDate } from '@/utils/format';

const groups = ref([]);
const loading = ref(true);
const totalCount = computed(() => groups.value.reduce((s, g) => s + g.count, 0));

onMounted(async () => {
  loading.value = true;
  try {
    groups.value = await articleApi.archive();
  } finally {
    loading.value = false;
  }
});
</script>
