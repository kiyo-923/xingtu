<template>
  <div class="py-10">
    <h1 class="text-2xl font-bold mb-2">{{ category?.name || '加载中...' }}</h1>
    <p v-if="category?.description" class="text-gray-500 mb-6">{{ category.description }}</p>
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <ArticleCard v-for="a in list" :key="a.id" :article="a" />
    </div>
    <div v-if="!loading && !list.length" class="text-center py-20 text-gray-400">
      {{ error || '该分类下暂无文章' }}
      <div v-if="error" class="mt-3">
        <button class="btn-ghost border border-gray-200 dark:border-gray-700 text-sm" @click="load">重试</button>
      </div>
    </div>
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
const error = ref('');

async function load() {
  loading.value = true;
  error.value = '';
  try {
    const slug = route.params.slug;
    category.value = await categoryApi.detail(slug);
    const data = await articleApi.list({ category: slug, pageSize: 20 });
    list.value = data.list;
  } catch (e) {
    list.value = [];
    error.value = e?.message || '加载失败，请稍后重试';
  } finally {
    loading.value = false;
  }
}

watch(() => route.params.slug, load, { immediate: true });
</script>