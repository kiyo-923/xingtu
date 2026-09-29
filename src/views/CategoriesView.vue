<template>
  <div class="container-page py-10">
    <h1 class="text-2xl font-bold mb-6">全部分类</h1>
    <div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
      <router-link v-for="c in categories" :key="c.id" :to="`/category/${c.slug}`"
        class="card p-6 hover:border-primary-300">
        <h3 class="font-bold text-lg">{{ c.name }}</h3>
        <p class="mt-2 text-sm text-gray-500 line-clamp-2">{{ c.description || '暂无描述' }}</p>
        <p class="mt-4 text-sm text-primary-600">{{ c.articleCount }} 篇文章 →</p>
      </router-link>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { categoryApi } from '@/api';

const categories = ref([]);
onMounted(async () => {
  categories.value = await categoryApi.list();
});
</script>