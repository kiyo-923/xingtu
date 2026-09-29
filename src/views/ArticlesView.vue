<template>
  <div class="container-page py-10">
    <div class="flex items-center justify-between mb-6">
      <h1 class="text-2xl font-bold">全部文章</h1>
      <select v-model="sort" class="input !w-auto text-sm" @change="load">
        <option value="latest">最新</option>
        <option value="hot">最热</option>
        <option value="like">最多点赞</option>
      </select>
    </div>

    <div v-if="loading" class="grid md:grid-cols-2 gap-4">
      <div v-for="i in 4" :key="i" class="card p-5 animate-pulse h-32"></div>
    </div>
    <div v-else-if="!list.length" class="text-center py-20 text-gray-400">暂无文章</div>
    <div v-else class="grid md:grid-cols-2 gap-4">
      <ArticleCard v-for="a in list" :key="a.id" :article="a" />
    </div>

    <Pagination v-if="total > 0" :page="page" :total-pages="totalPages" @change="onPageChange" />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { articleApi } from '@/api';
import ArticleCard from '@/components/ArticleCard.vue';
import Pagination from '@/components/Pagination.vue';

const list = ref([]);
const loading = ref(true);
const page = ref(1);
const total = ref(0);
const totalPages = ref(1);
const sort = ref('latest');

async function load() {
  loading.value = true;
  try {
    const data = await articleApi.list({ page: page.value, pageSize: 10, sort: sort.value });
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
</script>