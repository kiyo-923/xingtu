<template>
  <div class="py-10">
    <h1 class="text-2xl font-bold mb-6">
      搜索结果：<span class="text-primary-600">{{ keyword }}</span>
      <span class="text-base font-normal text-gray-400">（共 {{ totalAll }} 条）</span>
    </h1>

    <div v-if="loading" class="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <div v-for="i in 4" :key="i" class="card animate-pulse h-48"></div>
    </div>

    <div v-else-if="!totalAll" class="text-center py-20 text-gray-400">
      没有找到相关内容，换个关键词试试？
    </div>

    <div v-else class="space-y-10">
      <!-- 用户 -->
      <section v-if="users.length">
        <h2 class="text-lg font-bold mb-3 flex items-center gap-2"><AppIcon name="users" class="w-5 h-5" /> 用户 <span class="text-sm font-normal text-gray-400">{{ users.length }}</span></h2>
        <div class="grid sm:grid-cols-2 gap-3">
          <router-link v-for="u in users" :key="u.id" :to="`/author/${u.username}`"
            class="card p-4 flex items-center gap-3 hover:border-primary-300 transition-colors">
            <img :src="u.avatar || defaultAvatar" class="w-11 h-11 rounded-full object-cover shrink-0 bg-gray-100 dark:bg-gray-800" />
            <div class="min-w-0">
              <p class="font-bold truncate flex items-center gap-1.5">
                <span class="truncate">{{ u.nickname || u.username }}</span>
                <span v-if="u.role === 'admin'" class="px-1.5 py-0.5 text-[10px] font-bold rounded bg-red-100 text-red-500 shrink-0">管理员</span>
                <span v-else-if="u.role === 'author'" class="px-1.5 py-0.5 text-[10px] font-bold rounded bg-purple-100 text-purple-500 shrink-0">作者</span>
              </p>
              <p class="text-xs text-gray-400 truncate">@{{ u.username }}</p>
              <p v-if="u.bio" class="text-sm text-gray-500 dark:text-gray-400 truncate mt-0.5">{{ u.bio }}</p>
            </div>
          </router-link>
        </div>
      </section>

      <!-- 分类 -->
      <section v-if="categories.length">
        <h2 class="text-lg font-bold mb-3 flex items-center gap-2"><AppIcon name="folder" class="w-5 h-5" /> 分类 <span class="text-sm font-normal text-gray-400">{{ categories.length }}</span></h2>
        <div class="flex flex-wrap gap-2">
          <router-link v-for="c in categories" :key="c.id" :to="`/articles?category=${c.slug}`"
            class="px-4 py-2 rounded-full text-sm border bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:border-primary-400 hover:text-primary-600 transition-colors">
            {{ c.name }}
            <span class="ml-1 opacity-60">{{ c.articleCount }} 篇</span>
          </router-link>
        </div>
      </section>

      <!-- 标签 -->
      <section v-if="tags.length">
        <h2 class="text-lg font-bold mb-3 flex items-center gap-2"><AppIcon name="tag" class="w-5 h-5" /> 标签 <span class="text-sm font-normal text-gray-400">{{ tags.length }}</span></h2>
        <div class="flex flex-wrap gap-2">
          <router-link v-for="t in tags" :key="t.id" :to="`/tags/${t.slug}`"
            class="px-4 py-2 rounded-full text-sm border bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 hover:border-primary-400 hover:text-primary-600 transition-colors">
            # {{ t.name }}
            <span class="ml-1 opacity-60">{{ t.articleCount }} 篇</span>
          </router-link>
        </div>
      </section>

      <!-- 文章 -->
      <section v-if="list.length">
        <h2 class="text-lg font-bold mb-3 flex items-center gap-2"><AppIcon name="file-text" class="w-5 h-5" /> 文章 <span class="text-sm font-normal text-gray-400">{{ total }}</span></h2>
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <ArticleCard v-for="a in list" :key="a.id" :article="a" />
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue';
import { useRoute } from 'vue-router';
import { searchApi } from '@/api';
import { messageAlert } from '@/composables/useMessage';
import AppIcon from '@/components/AppIcon.vue';
import ArticleCard from '@/components/ArticleCard.vue';

const route = useRoute();
const list = ref([]);
const total = ref(0);
const users = ref([]);
const categories = ref([]);
const tags = ref([]);
const loading = ref(false);
const keyword = ref('');
const defaultAvatar = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%23a78bfa"%3Ccircle cx="12" cy="12" r="12" opacity=".2"/%3Ccircle cx="12" cy="9" r="4"/%3Cpath d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7z"/%3C/svg%3E';

const totalAll = computed(() =>
  total.value + users.value.length + categories.value.length + tags.value.length
);

async function load() {
  keyword.value = route.query.keyword || '';
  if (!keyword.value) {
    list.value = [];
    users.value = [];
    categories.value = [];
    tags.value = [];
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
    users.value = data.users || [];
    categories.value = data.categories || [];
    tags.value = data.tags || [];
  } catch (e) {
    messageAlert(e?.message || '搜索失败，请稍后重试', { type: 'error' });
  } finally {
    loading.value = false;
  }
}

watch(() => route.query, load, { immediate: true });
</script>
