<template>
  <div class="container-page py-10">
    <h1 class="text-2xl font-bold mb-2">{{ category?.name || '加载中...' }}</h1>
    <p v-if="category?.description" class="text-gray-500 mb-6">{{ category.description }}</p>
    <div class="grid md:grid-cols-2 gap-4">
      <ArticleCard v-for="a in list" :key="a.id" :article="a" />
    </div>
    <div v-if="!loading && !list.length" class="text-center py-20 text-gray-400">该分类下暂无文章</div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { categoryApi, articleApi } from '@/api';
import ArticleCard from '@/components/ArticleCard.vue';

const route = useRoute();
const category = ref(null);
const list = ref([]);
const loading = ref(true);

async function load() {
  loading.value = true;
  try {
    const slug = route.params.slug;
    category.value = await categoryApi.detail(slug);
    const data = await articleApi.list({ category: slug, pageSize: 20 });
    list.value = data.list;
  } finally {
    loading.value = false;
  }
}

watch(() => route.params.slug, load, { immediate: true });
</script>