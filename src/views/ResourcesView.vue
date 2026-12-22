<template>
  <div class="py-10">
    <!-- 顶部资源概览 -->
    <header class="relative overflow-hidden rounded-3xl border border-primary-100/70 dark:border-primary-900/40
      bg-gradient-to-br from-primary-50 via-white to-sky-50 dark:from-primary-900/30 dark:via-gray-900 dark:to-gray-900
      p-6 sm:p-10 mb-8">
      <div class="absolute -top-16 -right-10 w-56 h-56 rounded-full bg-primary-200/40 dark:bg-primary-700/20 blur-2xl"></div>
      <div class="absolute -bottom-20 left-1/3 w-48 h-48 rounded-full bg-sky-200/40 dark:bg-sky-700/20 blur-2xl"></div>
      <div class="relative">
        <h1 class="text-3xl sm:text-4xl font-bold flex items-center gap-3">
          <span class="grid place-items-center w-12 h-12 rounded-2xl bg-primary-600 text-white shadow-lg shadow-primary-600/30">
            <AppIcon name="box" class="w-7 h-7" />
          </span>
          精选资源
        </h1>
        <p class="mt-3 text-gray-600 dark:text-gray-300 max-w-2xl">
          整理学习路上用得上的书籍、课程、工具、网站与模板，帮你少走弯路、快速找到靠谱资料。
        </p>
        <div class="mt-5 flex flex-wrap gap-2">
          <span class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium
            bg-white/80 dark:bg-gray-800/80 border border-gray-200/70 dark:border-gray-700 text-gray-600 dark:text-gray-300">
            <AppIcon name="sparkles" class="w-3.5 h-3.5 text-primary-500" /> 共 {{ total }} 个资源
          </span>
          <span v-for="t in typeOptions" :key="t.value"
            class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium
              bg-white/80 dark:bg-gray-800/80 border border-gray-200/70 dark:border-gray-700 text-gray-600 dark:text-gray-300">
            <AppIcon :name="typeMap[t.value].icon" class="w-3.5 h-3.5" :class="typeMap[t.value].text" />
            {{ t.label }} {{ typeCount(t.value) }}
          </span>
        </div>
      </div>
    </header>

    <!-- 搜索与排序 -->
    <div class="flex flex-col sm:flex-row gap-3 mb-5">
      <div class="relative flex-1">
        <AppIcon name="search" class="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input v-model="keyword" class="input !pl-9 !pr-9" placeholder="搜索资源名称、描述或网址…" />
        <button v-if="keyword" type="button" title="清空搜索"
          class="absolute right-2 top-1/2 -translate-y-1/2 grid place-items-center w-6 h-6 rounded-full
            text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:text-gray-200 dark:hover:bg-gray-700 transition-colors"
          @click="keyword = ''">
          <AppIcon name="x" class="w-4 h-4" />
        </button>
      </div>
      <select v-model="sort" class="input !w-auto text-sm">
        <option value="rating">评分最高</option>
        <option value="latest">最新收录</option>
        <option value="name">名称排序</option>
      </select>
    </div>

    <!-- 类型筛选 -->
    <div class="flex flex-wrap gap-2 mb-8">
      <button v-for="t in typeTabs" :key="t.value" @click="filterType = t.value"
        class="px-4 py-1.5 rounded-full text-sm border transition-colors"
        :class="filterType === t.value
          ? 'bg-primary-600 border-primary-600 text-white'
          : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-primary-400 hover:text-primary-600'">
        {{ t.label }}
        <span class="ml-0.5 opacity-70">{{ t.value === 'all' ? total : typeCount(t.value) }}</span>
      </button>
    </div>

    <div v-if="loading" class="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
      <div v-for="i in 9" :key="i" class="card overflow-hidden animate-pulse">
        <div class="h-32 bg-gray-100 dark:bg-gray-700/60"></div>
        <div class="p-4 space-y-3">
          <div class="h-4 w-2/3 rounded bg-gray-100 dark:bg-gray-700/60"></div>
          <div class="h-3 w-full rounded bg-gray-100 dark:bg-gray-700/60"></div>
          <div class="h-3 w-1/2 rounded bg-gray-100 dark:bg-gray-700/60"></div>
        </div>
      </div>
    </div>

    <div v-else-if="!filteredList.length" class="card p-12 text-center">
      <AppIcon name="box" class="w-12 h-12 mx-auto text-gray-300 dark:text-gray-600" />
      <p class="mt-3 text-gray-500">没有找到匹配的资源</p>
      <button class="btn-ghost mt-4 border border-gray-200 dark:border-gray-700" @click="resetFilters">清除筛选</button>
    </div>

    <template v-else>
      <p class="mb-4 text-sm text-gray-400">共找到 {{ filteredList.length }} 个资源</p>
      <div class="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        <a v-for="r in filteredList" :key="r.id" :href="r.url" target="_blank" rel="noopener noreferrer"
          class="card overflow-hidden group flex flex-col hover:-translate-y-1 hover:border-primary-300 transition-all duration-300">
          <div class="relative h-32 overflow-hidden shrink-0">
            <img v-if="r.cover" :src="r.cover" :alt="r.name"
              class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
            <div v-else class="w-full h-full grid place-items-center text-white"
              :class="typeMap[r.type]?.bg || 'bg-gray-500'"><AppIcon :name="typeIcon(r.type)" class="w-10 h-10" /></div>
            <div class="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/50 to-transparent"></div>
            <span class="absolute top-2 left-2 px-2 py-0.5 text-xs font-bold text-white rounded-full"
              :class="typeMap[r.type]?.bg || 'bg-gray-500'">{{ typeLabel(r.type) }}</span>
            <span v-if="r.rating >= 4.8"
              class="absolute top-2 right-2 inline-flex items-center gap-1 px-2 py-0.5 text-xs font-bold rounded-full bg-yellow-400 text-yellow-900">
              <AppIcon name="sparkles" class="w-3 h-3" /> 精选
            </span>
            <span v-if="hostOf(r.url)" class="absolute bottom-2 left-2 inline-flex items-center gap-1 text-[11px] text-white/90">
              <AppIcon name="external-link" class="w-3 h-3" /> {{ hostOf(r.url) }}
            </span>
          </div>
          <div class="p-4 flex flex-col flex-1">
            <h3 class="font-bold line-clamp-1 group-hover:text-primary-600">{{ r.name }}</h3>
            <p class="mt-1 text-sm text-gray-500 line-clamp-2 flex-1">{{ r.description || '暂无描述' }}</p>
            <div class="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700/60 flex items-center justify-between">
              <div class="flex items-center gap-0.5 text-yellow-500">
                <span v-for="i in 5" :key="i">
                  <svg class="w-4 h-4" :class="i <= Math.round(r.rating) ? 'fill-current' : 'fill-gray-200 dark:fill-gray-700'" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.539 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.46a1 1 0 00.951-.69l1.07-3.292z"/>
                  </svg>
                </span>
                <span class="ml-1 text-xs text-gray-500">{{ r.rating }}</span>
              </div>
              <span class="text-xs text-primary-600 group-hover:underline">访问 →</span>
            </div>
          </div>
        </a>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { resourceApi } from '@/api';
import AppIcon from '@/components/AppIcon.vue';

const list = ref([]);
const loading = ref(true);
const filterType = ref('all');
const keyword = ref('');
const sort = ref('rating');

const typeOptions = [
  { value: 'book', label: '书籍' },
  { value: 'course', label: '课程' },
  { value: 'tool', label: '工具' },
  { value: 'website', label: '网站' },
  { value: 'template', label: '模板' },
];

const typeTabs = [{ value: 'all', label: '全部' }, ...typeOptions];

const typeMap = {
  book: { label: '书籍', icon: 'book', bg: 'bg-amber-500', text: 'text-amber-500' },
  course: { label: '课程', icon: 'cap', bg: 'bg-violet-500', text: 'text-violet-500' },
  tool: { label: '工具', icon: 'wrench', bg: 'bg-emerald-500', text: 'text-emerald-500' },
  website: { label: '网站', icon: 'globe', bg: 'bg-sky-500', text: 'text-sky-500' },
  template: { label: '模板', icon: 'clipboard', bg: 'bg-pink-500', text: 'text-pink-500' },
};

const total = computed(() => list.value.length);

function typeCount(type) {
  return list.value.filter((r) => r.type === type).length;
}

const filteredList = computed(() => {
  const kw = keyword.value.trim().toLowerCase();
  const arr = list.value.filter((r) => {
    if (filterType.value !== 'all' && r.type !== filterType.value) return false;
    if (!kw) return true;
    return `${r.name} ${r.description || ''} ${r.url || ''}`.toLowerCase().includes(kw);
  });
  return [...arr].sort((a, b) => {
    if (sort.value === 'name') return a.name.localeCompare(b.name, 'zh-CN');
    if (sort.value === 'latest') return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
    return (b.rating || 0) - (a.rating || 0);
  });
});

function typeLabel(t) { return typeMap[t]?.label || t; }
function typeIcon(t) { return typeMap[t]?.icon || 'box'; }

function hostOf(url) {
  if (!url) return '';
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; }
}

function resetFilters() {
  filterType.value = 'all';
  keyword.value = '';
  sort.value = 'rating';
}

onMounted(async () => {
  loading.value = true;
  try {
    const data = await resourceApi.list();
    list.value = data.list || [];
  } finally {
    loading.value = false;
  }
});
</script>
