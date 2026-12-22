<template>
  <div class="max-w-4xl mx-auto py-10">
    <div v-if="loading" class="py-20 text-center text-gray-400">加载中...</div>
    <template v-else-if="series">
      <header class="card p-6 sm:p-8">
        <div class="flex items-start gap-4">
          <div v-if="series.cover" class="w-24 h-24 rounded-xl overflow-hidden shrink-0 bg-gray-100 dark:bg-gray-700">
            <img :src="resolveImg(series.cover)" :alt="series.title" class="w-full h-full object-cover" />
          </div>
          <div class="min-w-0">
            <p class="text-xs text-gray-400 flex items-center gap-1">
              <AppIcon name="book" class="w-3.5 h-3.5" /> 专栏
            </p>
            <h1 class="text-2xl sm:text-3xl font-bold mt-1">{{ series.title }}</h1>
            <p v-if="series.description" class="mt-2 text-sm text-gray-500 whitespace-pre-wrap">{{ series.description }}</p>
            <p class="mt-3 text-xs text-gray-400">共 {{ articles.length }} 篇</p>
          </div>
        </div>
      </header>

      <section class="mt-6 space-y-3">
        <router-link v-for="(a, i) in articles" :key="a.id" :to="`/article/${a.slug}`"
          class="card p-4 flex items-center gap-4 hover:border-primary-300 group">
          <span class="w-8 h-8 shrink-0 rounded-full bg-primary-50 dark:bg-primary-900/30 text-primary-600 grid place-items-center text-sm font-bold">{{ i + 1 }}</span>
          <div class="min-w-0 flex-1">
            <h2 class="font-medium group-hover:text-primary-600 truncate">{{ a.title }}</h2>
            <p v-if="a.summary" class="text-xs text-gray-500 truncate mt-1">{{ a.summary }}</p>
          </div>
          <span class="text-xs text-gray-400 shrink-0">{{ formatDate(a.publishedAt) }}</span>
        </router-link>
        <p v-if="!articles.length" class="text-center text-sm text-gray-400 py-12">这个专栏还没有文章</p>
      </section>
    </template>
    <div v-else class="text-center py-20 text-gray-400">专栏不存在</div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue';
import { useRoute } from 'vue-router';
import { seriesApi } from '@/api';
import { formatDate } from '@/utils/format';
import AppIcon from '@/components/AppIcon.vue';

const route = useRoute();
const series = ref(null);
const articles = ref([]);
const loading = ref(true);

function resolveImg(u) {
  if (!u) return '';
  if (/^(https?:|data:|blob:|\/)/.test(u)) return u;
  return `/${u}`;
}

async function fetchData() {
  loading.value = true;
  try {
    const data = await seriesApi.detail(route.params.idOrSlug);
    series.value = data.series;
    articles.value = data.articles || [];
    document.title = `${data.series.title} - 星途`;
  } catch {
    series.value = null;
    articles.value = [];
  } finally {
    loading.value = false;
  }
}

onMounted(fetchData);
watch(() => route.params.idOrSlug, fetchData);
</script>
