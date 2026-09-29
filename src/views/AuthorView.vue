<template>
  <div class="container-page py-10 max-w-4xl">
    <div v-if="loading" class="text-center py-20 text-gray-400">加载中...</div>
    <template v-else-if="author">
      <header class="card p-6 mb-8 flex flex-col sm:flex-row items-center gap-6">
        <div class="w-24 h-24 rounded-full bg-primary-100 dark:bg-primary-900 grid place-items-center overflow-hidden shrink-0">
          <img v-if="author.avatar" :src="author.avatar" class="w-full h-full object-cover" />
          <span v-else class="text-3xl font-bold text-primary-600">{{ author.nickname?.[0] || 'U' }}</span>
        </div>
        <div class="text-center sm:text-left">
          <h1 class="text-2xl font-bold">{{ author.nickname || author.username }}</h1>
          <p class="text-sm text-gray-500">@{{ author.username }}</p>
          <p v-if="author.bio" class="mt-2 text-gray-600 dark:text-gray-300">{{ author.bio }}</p>
          <p class="mt-3 text-sm text-primary-600">已发布 {{ total }} 篇文章</p>
        </div>
      </header>

      <h2 class="text-xl font-bold mb-4">📝 文章列表</h2>
      <div v-if="!list.length" class="text-center py-20 text-gray-400">该作者暂无文章</div>
      <div v-else class="grid md:grid-cols-2 gap-4">
        <ArticleCard v-for="a in list" :key="a.id" :article="a" />
      </div>

      <Pagination v-if="total > 0" :page="page" :total-pages="totalPages" @change="onPageChange" />
    </template>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue';
import { useRoute } from 'vue-router';
import { articleApi } from '@/api';
import ArticleCard from '@/components/ArticleCard.vue';
import Pagination from '@/components/Pagination.vue';

const route = useRoute();
const author = ref(null);
const list = ref([]);
const loading = ref(true);
const page = ref(1);
const total = ref(0);
const totalPages = ref(1);

async function load() {
  loading.value = true;
  try {
    const data = await articleApi.author(route.params.idOrUsername, { page: page.value, pageSize: 10 });
    author.value = data.author;
    list.value = data.list;
    total.value = data.total;
    totalPages.value = data.totalPages;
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
watch(() => route.params.idOrUsername, load);
</script>
