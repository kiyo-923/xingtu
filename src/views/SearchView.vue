<template>
  <div class="container-page py-10">
    <h1 class="text-2xl font-bold mb-2">
      搜索结果：<span class="text-primary-600">{{ keyword }}</span>
      <span class="text-base font-normal text-gray-400">（{{ total }} 条）</span>
    </h1>
    <p class="mb-6 text-sm">
      <router-link v-if="keyword" :to="`/users?keyword=${encodeURIComponent(keyword)}`"
        class="text-primary-600 hover:underline">
        👥 顺便在用户中搜索「{{ keyword }}」 →
      </router-link>
    </p>
    <div v-if="loading" class="grid md:grid-cols-2 gap-4">
      <div v-for="i in 4" :key="i" class="card animate-pulse h-48"></div>
    </div>
    <div v-else-if="!list.length" class="text-center py-20 text-gray-400">
      没有找到相关文章，换个关键词试试？
    </div>
    <div v-else class="grid md:grid-cols-2 gap-4">
      <ArticleCard v-for="a in list" :key="a.id" :article="a" />
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { searchApi } from '@/api';
import ArticleCard from '@/components/ArticleCard.vue';

const route = useRoute();
const list = ref([]);
const total = ref(0);
const loading = ref(false);
const keyword = ref('');

async function load() {
  keyword.value = route.query.keyword || '';
  if (!keyword.value) {
    list.value = [];
    total.value = 0;
    return;
  }
  loading.value = true;
  try {
    const data = await searchApi.search({
      keyword: keyword.value,
      tag: route.query.tag,
      category: route.query.category,
    });
    list.value = data.list;
    total.value = data.total;
  } finally {
    loading.value = false;
  }
}

watch(() => route.query, load, { immediate: true });
</script>