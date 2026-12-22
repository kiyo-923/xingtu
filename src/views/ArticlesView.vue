<template>
  <div class="py-10">
    <div class="flex items-center justify-between mb-4">
      <h1 class="text-2xl font-bold">{{ activeCategoryName ? activeCategoryName : '全部文章' }}</h1>
      <select v-model="sort" class="input !w-auto text-sm" @change="load">
        <option value="latest">最新</option>
        <option value="hot">最热</option>
        <option value="like">最多点赞</option>
      </select>
    </div>

    <!-- 分类筛选（原分类页已合并至此） -->
    <div class="flex flex-wrap gap-2 mb-6">
      <button @click="pickCategory(null)"
        class="px-4 py-1.5 rounded-full text-sm border transition-colors"
        :class="!activeCategory
          ? 'bg-primary-600 border-primary-600 text-white'
          : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-primary-400 hover:text-primary-600'">
        全部
      </button>
      <button v-for="c in categories" :key="c.id" @click="pickCategory(c.slug)"
        class="px-4 py-1.5 rounded-full text-sm border transition-colors"
        :class="activeCategory === c.slug
          ? 'bg-primary-600 border-primary-600 text-white'
          : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-primary-400 hover:text-primary-600'">
        {{ c.name }}
        <span class="ml-0.5 opacity-70">{{ c.articleCount }}</span>
      </button>
    </div>

    <div v-if="loading" class="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <div v-for="i in 6" :key="i" class="card p-5 animate-pulse h-32"></div>
    </div>
    <div v-else-if="!list.length" class="text-center py-20 text-gray-400">该分类下暂无文章</div>
    <div v-else class="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <ArticleCard v-for="a in list" :key="a.id" :article="a" />
    </div>

    <Pagination v-if="total > 0" :page="page" :total-pages="totalPages" @change="onPageChange" />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { articleApi, categoryApi } from '@/api';
import { messageAlert } from '@/composables/useMessage';
import ArticleCard from '@/components/ArticleCard.vue';
import Pagination from '@/components/Pagination.vue';

const route = useRoute();
const router = useRouter();
const list = ref([]);
const loading = ref(true);
const page = ref(1);
const total = ref(0);
const totalPages = ref(1);
const sort = ref('latest');
const categories = ref([]);
const activeCategory = ref(route.query.category || null);

const activeCategoryName = computed(() =>
  categories.value.find(c => c.slug === activeCategory.value)?.name || ''
);

async function load() {
  loading.value = true;
  try {
    const params = { page: page.value, pageSize: 10, sort: sort.value };
    if (activeCategory.value) params.category = activeCategory.value;
    const data = await articleApi.list(params);
    list.value = data.list;
    total.value = data.total;
    totalPages.value = data.totalPages;
  } catch (e) {
    messageAlert(e?.message || '文章列表加载失败，请稍后重试', { type: 'error' });
  } finally {
    loading.value = false;
  }
}

function pickCategory(slug) {
  activeCategory.value = slug;
  page.value = 1;
  // 同步到 URL 查询参数，便于分享/刷新后保留筛选状态
  router.replace({ query: slug ? { category: slug } : {} });
  load();
}

function onPageChange(p) {
  page.value = p;
  load();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// 从其他页面带 ?category=xxx 跳转进来时自动切换筛选
watch(() => route.query.category, (v) => {
  if ((v || null) !== activeCategory.value) {
    activeCategory.value = v || null;
    page.value = 1;
    load();
  }
});

onMounted(async () => {
  load();
  categories.value = await categoryApi.list();
});
</script>
