<template>
  <div>
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <div v-for="s in stats" :key="s.label" class="card p-5">
        <div class="text-sm text-gray-500">{{ s.label }}</div>
        <div class="mt-2 text-3xl font-bold" :class="s.color">{{ s.value }}</div>
      </div>
    </div>

    <div class="mt-6 card p-6">
      <h2 class="font-bold mb-4">快捷操作</h2>
      <div class="flex flex-wrap gap-3">
        <router-link to="/admin/article/new" class="btn-primary">✍️ 写新文章</router-link>
        <router-link to="/admin/articles" class="btn-ghost border border-gray-200 dark:border-gray-700">📝 文章列表</router-link>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { articleApi } from '@/api';

const stats = ref([
  { label: '文章总数', value: 0, color: 'text-primary-600' },
  { label: '总浏览量', value: 0, color: 'text-green-600' },
  { label: '总点赞数', value: 0, color: 'text-red-500' },
  { label: '总评论数', value: 0, color: 'text-yellow-600' },
]);

onMounted(async () => {
  const data = await articleApi.list({ pageSize: 100 });
  const totalViews = data.list.reduce((s, a) => s + (a.viewCount || 0), 0);
  const totalLikes = data.list.reduce((s, a) => s + (a.likeCount || 0), 0);
  const totalComments = data.list.reduce((s, a) => s + (a.commentCount || 0), 0);
  stats.value[0].value = data.total;
  stats.value[1].value = totalViews;
  stats.value[2].value = totalLikes;
  stats.value[3].value = totalComments;
});
</script>