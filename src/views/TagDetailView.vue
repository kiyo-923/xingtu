<template>
  <div class="py-10">
    <header class="mb-8">
      <p class="text-sm text-gray-500 mb-1">
        <span>标签</span>
        <span class="mx-1">/</span>
      </p>
      <h1 class="text-3xl font-bold">
        <span class="tag-pill !text-base !px-3 !py-1">{{ tag?.name || '...' }}</span>
        <span class="ml-2 text-gray-400 text-xl">标签下的文章</span>
      </h1>
    </header>

    <div v-if="loading" class="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <div v-for="i in 4" :key="i" class="card p-5 animate-pulse h-32"></div>
    </div>
    <div v-else-if="error" class="text-center py-20 text-gray-400">
      {{ error }}
      <div class="mt-3">
        <button class="btn-ghost border border-gray-200 dark:border-gray-700 text-sm" @click="load">重试</button>
      </div>
    </div>
    <div v-else-if="!list.length" class="text-center py-20 text-gray-400">该标签下暂无文章</div>
    <div v-else class="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <ArticleCard v-for="a in list" :key="a.id" :article="a" />
    </div>

    <Pagination v-if="total > 0" :page="page" :total-pages="totalPages" @change="onPageChange" />
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue';
import { useRoute } from 'vue-router';
import { articleApi, tagApi } from '@/api';
import ArticleCard from '@/components/ArticleCard.vue';
import Pagination from '@/components/Pagination.vue';

const route = useRoute();
const tag = ref(null);
const list = ref([]);
const loading = ref(true);
const page = ref(1);
const total = ref(0);
const totalPages = ref(1);
const error = ref('');

async function load() {
  loading.value = true;
  error.value = '';
  try {
    const slug = route.params.slug;
    tag.value = await tagApi.detail(slug);
    const data = await articleApi.list({ page: page.value, pageSize: 10, tag: slug });
    list.value = data.list;
    total.value = data.total;
    totalPages.value = data.totalPages;
  } catch (e) {
    list.value = [];
    total.value = 0;
    error.value = e?.message || '加载失败，请稍后重试';
  } finally {
    loading.value = false;
  }
}

function onPageChange(p) {
  page.value = p;
  load();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

onMounted(load);
watch(() => route.params.slug, load);
</script>
