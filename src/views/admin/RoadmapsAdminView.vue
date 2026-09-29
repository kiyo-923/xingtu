<template>
  <div>
    <h2 class="font-bold mb-4">学习路线管理</h2>
    <div class="grid sm:grid-cols-2 gap-4">
      <div v-for="r in list" :key="r.id" class="card p-5">
        <h3 class="font-bold">{{ r.title }}</h3>
        <p class="text-sm text-gray-500 mt-1 line-clamp-2">{{ r.description }}</p>
        <p class="mt-2 text-xs text-gray-400">{{ r.nodes?.length || 0 }} 个节点</p>
        <button class="mt-3 text-sm text-red-500 hover:underline" @click="remove(r.id)">删除</button>
      </div>
    </div>
    <div v-if="!list.length" class="text-center py-10 text-gray-400">暂无路线</div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { roadmapApi } from '@/api';

const list = ref([]);
async function load() {
  list.value = await roadmapApi.list();
}
async function remove(id) {
  if (!confirm('确定删除？')) return;
  await roadmapApi.remove(id);
  await load();
}
onMounted(load);
</script>