<template>
  <div class="container-page py-10">
    <header class="text-center mb-8">
      <h1 class="text-3xl font-bold">📦 精选资源</h1>
      <p class="mt-2 text-gray-500">整理学习路上用得上的书籍、课程、工具与网站</p>
    </header>

    <div class="flex flex-wrap justify-center gap-2 mb-8">
      <button v-for="t in types" :key="t.value"
        @click="filterType = t.value"
        class="btn !py-1.5 !px-3 text-sm"
        :class="filterType === t.value ? 'btn-primary' : 'btn-ghost'">
        {{ t.label }}
      </button>
    </div>

    <div v-if="loading" class="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
      <div v-for="i in 6" :key="i" class="card p-5 animate-pulse h-48"></div>
    </div>
    <div v-else-if="!filteredList.length" class="text-center py-20 text-gray-400">暂无资源</div>
    <div v-else class="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
      <a v-for="r in filteredList" :key="r.id" :href="r.url" target="_blank"
        class="card overflow-hidden group hover:border-primary-300 block">
        <div class="relative h-28 overflow-hidden">
          <img v-if="r.cover" :src="r.cover" :alt="r.name"
            class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
          <div v-else class="w-full h-full grid place-items-center text-4xl"
            :class="typeBg(r.type)">{{ typeIcon(r.type) }}</div>
          <span class="absolute top-2 right-2 px-2 py-0.5 text-xs font-bold text-white rounded-full"
            :class="typeBg(r.type)">{{ typeLabel(r.type) }}</span>
        </div>
        <div class="p-4">
          <h3 class="font-bold line-clamp-1 group-hover:text-primary-600">{{ r.name }}</h3>
          <p class="mt-1 text-sm text-gray-500 line-clamp-2">{{ r.description }}</p>
          <div class="mt-3 flex items-center justify-between">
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
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { resourceApi } from '@/api';

const list = ref([]);
const loading = ref(true);
const filterType = ref('all');

const types = [
  { value: 'all', label: '全部' },
  { value: 'book', label: '📚 书籍' },
  { value: 'course', label: '🎓 课程' },
  { value: 'tool', label: '🛠️ 工具' },
  { value: 'website', label: '🌐 网站' },
];

const typeMap = {
  book: { label: '书籍', icon: '📚', bg: 'bg-amber-500' },
  course: { label: '课程', icon: '🎓', bg: 'bg-violet-500' },
  tool: { label: '工具', icon: '🛠️', bg: 'bg-emerald-500' },
  website: { label: '网站', icon: '🌐', bg: 'bg-sky-500' },
  template: { label: '模板', icon: '📋', bg: 'bg-pink-500' },
};

const filteredList = computed(() =>
  filterType.value === 'all' ? list.value : list.value.filter((r) => r.type === filterType.value)
);

function typeLabel(t) { return typeMap[t]?.label || t; }
function typeIcon(t) { return typeMap[t]?.icon || '📦'; }
function typeBg(t) { return typeMap[t]?.bg || 'bg-gray-500'; }

onMounted(async () => {
  loading.value = true;
  try {
    const data = await resourceApi.list();
    list.value = data.list;
  } finally {
    loading.value = false;
  }
});
</script>
