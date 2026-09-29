<template>
  <div class="container-page py-10">
    <h1 class="text-2xl font-bold mb-6">学习路线</h1>
    <div class="grid sm:grid-cols-2 gap-4">
      <router-link v-for="r in roadmaps" :key="r.id" :to="`/roadmap/${r.id}`"
        class="card p-6 hover:border-primary-300">
        <div class="flex items-start justify-between">
          <h3 class="font-bold text-lg">{{ r.title }}</h3>
          <span class="tag-pill">{{ difficultyLabel(r.difficulty) }}</span>
        </div>
        <p class="mt-2 text-sm text-gray-500 line-clamp-2">{{ r.description }}</p>
        <p class="mt-4 text-sm text-primary-600">{{ r.nodes?.length || 0 }} 个学习节点 →</p>
      </router-link>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { roadmapApi } from '@/api';

const roadmaps = ref([]);
onMounted(async () => {
  roadmaps.value = await roadmapApi.list();
});

function difficultyLabel(d) {
  return { beginner: '入门', intermediate: '进阶', advanced: '高级' }[d] || d;
}
</script>