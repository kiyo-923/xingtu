<template>
  <div class="py-10">
    <div class="mb-8">
      <h1 class="text-2xl font-bold flex items-center gap-2"><AppIcon name="map" class="w-6 h-6" /> 学习路线</h1>
      <p class="mt-2 text-sm text-gray-500">系统化的知识路径，按顺序打卡节点，一步步完成进阶</p>
    </div>

    <div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
      <router-link v-for="r in roadmaps" :key="r.id" :to="`/roadmap/${r.id}`"
        class="card overflow-hidden flex flex-col transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-primary-200/50 group">
        <div class="h-36 overflow-hidden shrink-0 bg-gray-100 dark:bg-gray-800">
          <img :src="r.cover" :alt="r.title"
            class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy" />
        </div>
        <div class="p-5 flex-1 flex flex-col">
          <div class="flex items-start justify-between gap-2">
            <h3 class="font-bold text-base leading-snug">{{ r.title }}</h3>
            <span class="px-2 py-0.5 text-xs font-bold rounded-full shrink-0"
              :class="difficultyClass(r.difficulty)">{{ difficultyLabel(r.difficulty) }}</span>
          </div>
          <p class="mt-2 text-sm text-gray-500 line-clamp-2 flex-1">{{ r.description }}</p>
          <div class="mt-4 pt-3 border-t border-gray-100 dark:border-gray-700 flex items-center gap-4 text-xs text-gray-400">
            <span class="inline-flex items-center gap-1"><AppIcon name="flag" class="w-3.5 h-3.5" /> {{ r.nodes?.length || 0 }} 个节点</span>
            <span v-if="nodeArticleCount(r)" class="inline-flex items-center gap-1"><AppIcon name="file-text" class="w-3.5 h-3.5" /> {{ nodeArticleCount(r) }} 篇配套</span>
            <span class="ml-auto text-primary-600 font-semibold group-hover:translate-x-0.5 transition-transform">开始 →</span>
          </div>
        </div>
      </router-link>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { roadmapApi } from '@/api';
import AppIcon from '@/components/AppIcon.vue';

const roadmaps = ref([]);
onMounted(async () => {
  roadmaps.value = await roadmapApi.list();
});

function difficultyLabel(d) {
  return { beginner: '入门', intermediate: '进阶', advanced: '高级' }[d] || d;
}

function difficultyClass(d) {
  return {
    beginner: 'bg-green-100 text-green-600 dark:bg-green-900/50 dark:text-green-400',
    intermediate: 'bg-amber-100 text-amber-600 dark:bg-amber-900/50 dark:text-amber-400',
    advanced: 'bg-purple-100 text-purple-600 dark:bg-purple-900/50 dark:text-purple-400',
  }[d] || 'bg-gray-100 text-gray-500';
}

function nodeArticleCount(r) {
  return (r.nodes || []).reduce((sum, n) => sum + (n.articleIds?.length || 0), 0);
}
</script>
