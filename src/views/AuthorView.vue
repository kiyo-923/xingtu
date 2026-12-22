<template>
  <div class="py-10">
    <div v-if="loading" class="text-center py-20 text-gray-400">加载中...</div>
    <template v-else-if="author">
      <header class="card p-6 mb-6 flex flex-col sm:flex-row items-center gap-6">
        <div class="w-24 h-24 rounded-full bg-primary-100 dark:bg-primary-900 grid place-items-center overflow-hidden shrink-0">
          <img v-if="author.avatar" :src="author.avatar" class="w-full h-full object-cover" />
          <span v-else class="text-3xl font-bold text-primary-600">{{ author.nickname?.[0] || 'U' }}</span>
        </div>
        <div class="text-center sm:text-left">
          <h1 class="text-2xl font-bold">{{ author.nickname || author.username }}</h1>
          <p class="text-sm text-gray-500">@{{ author.username }}</p>
          <p v-if="author.bio" class="mt-2 text-gray-600 dark:text-gray-300">{{ author.bio }}</p>
          <div class="mt-3 flex flex-wrap justify-center sm:justify-start gap-x-4 gap-y-1 text-sm text-gray-500">
            <span><b class="text-gray-700 dark:text-gray-300">{{ stats.articles || 0 }}</b> 文章</span>
            <span>{{ stats.collections ?? '—' }} 收藏</span>
            <span>{{ stats.likes ?? '—' }} 点赞</span>
            <span>{{ stats.following ?? '—' }} 关注</span>
            <span>{{ stats.followers ?? '—' }} 粉丝</span>
          </div>
        </div>
      </header>

      <div class="flex gap-1 border-b border-gray-200 dark:border-gray-700 overflow-x-auto mb-6">
        <button v-for="t in tabs" :key="t.key" @click="activeTab = t.key"
          class="px-4 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 transition-colors inline-flex items-center gap-1.5"
          :class="activeTab === t.key
            ? '!border-primary-500 !text-primary-600'
            : 'border-transparent text-gray-500 hover:text-gray-700'">
          {{ t.label }}
          <span v-if="t.count !== null && t.count !== undefined" class="text-xs text-gray-400">{{ t.count }}</span>
          <AppIcon v-if="t.locked" name="lock" class="w-3 h-3 text-gray-300" />
        </button>
      </div>

      <!-- 文章 -->
      <template v-if="activeTab === 'articles'">
        <div v-if="!list.length" class="text-center py-20 text-gray-400">该作者暂无文章</div>
        <div v-else class="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <ArticleCard v-for="a in list" :key="a.id" :article="a" />
        </div>
        <Pagination v-if="total > 0" :page="page" :total-pages="totalPages" @change="onPageChange" />
      </template>

      <!-- 收藏 / 点赞 -->
      <template v-else-if="activeTab === 'collections' || activeTab === 'likes'">
        <div v-if="!permissions[activeTab]" class="card p-12 text-center">
          <AppIcon name="lock" class="w-8 h-8 mx-auto text-gray-300 mb-3" />
          <p class="text-sm text-gray-500">该用户未公开{{ activeTab === 'collections' ? '收藏' : '点赞' }}内容</p>
        </div>
        <div v-else-if="!sections[activeTab]?.length" class="text-center py-20 text-gray-400">暂无内容</div>
        <div v-else class="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <ArticleCard v-for="a in sections[activeTab]" :key="a.id" :article="a" />
        </div>
      </template>

      <!-- 笔记 -->
      <template v-else-if="activeTab === 'notes'">
        <div v-if="!permissions.notes" class="card p-12 text-center">
          <AppIcon name="lock" class="w-8 h-8 mx-auto text-gray-300 mb-3" />
          <p class="text-sm text-gray-500">该用户未公开阅读笔记</p>
        </div>
        <div v-else-if="!sections.notes?.length" class="text-center py-20 text-gray-400">暂无笔记</div>
        <div v-else class="space-y-3">
          <div v-for="n in sections.notes" :key="n.id" class="card p-4">
            <router-link v-if="n.article" :to="`/article/${n.article.slug}`"
              class="text-sm font-medium text-primary-600 hover:underline inline-flex items-center gap-1">
              <AppIcon name="file-text" class="w-3.5 h-3.5" />
              {{ n.article.title }}
            </router-link>
            <p class="mt-2 text-sm text-gray-600 dark:text-gray-300 whitespace-pre-wrap">{{ n.content }}</p>
            <p class="mt-2 text-xs text-gray-400">{{ fromNow(n.updatedAt || n.createdAt) }}</p>
          </div>
        </div>
      </template>

      <!-- 关注与粉丝 -->
      <template v-else-if="activeTab === 'follows'">
        <div v-if="!permissions.follows" class="card p-12 text-center">
          <AppIcon name="lock" class="w-8 h-8 mx-auto text-gray-300 mb-3" />
          <p class="text-sm text-gray-500">该用户未公开关注与粉丝列表</p>
        </div>
        <div v-else class="grid md:grid-cols-2 gap-6">
          <section>
            <h3 class="font-bold mb-3">关注 <span class="text-sm text-gray-400">{{ sections.following?.length || 0 }}</span></h3>
            <div v-if="!sections.following?.length" class="card p-8 text-center text-sm text-gray-400">暂无关注</div>
            <div v-else class="space-y-2">
              <router-link v-for="u in sections.following" :key="u.id" :to="`/author/${u.username}`"
                class="card p-3 flex items-center gap-3 hover:border-primary-300 transition-colors">
                <div class="w-10 h-10 rounded-full bg-primary-100 dark:bg-primary-900 grid place-items-center overflow-hidden shrink-0">
                  <img v-if="u.avatar" :src="u.avatar" class="w-full h-full object-cover" />
                  <span v-else class="text-sm font-bold text-primary-600">{{ u.nickname?.[0] || 'U' }}</span>
                </div>
                <div class="min-w-0">
                  <p class="text-sm font-medium truncate">{{ u.nickname || u.username }}</p>
                  <p class="text-xs text-gray-400 truncate">@{{ u.username }}</p>
                </div>
              </router-link>
            </div>
          </section>
          <section>
            <h3 class="font-bold mb-3">粉丝 <span class="text-sm text-gray-400">{{ sections.followers?.length || 0 }}</span></h3>
            <div v-if="!sections.followers?.length" class="card p-8 text-center text-sm text-gray-400">暂无粉丝</div>
            <div v-else class="space-y-2">
              <router-link v-for="u in sections.followers" :key="u.id" :to="`/author/${u.username}`"
                class="card p-3 flex items-center gap-3 hover:border-primary-300 transition-colors">
                <div class="w-10 h-10 rounded-full bg-primary-100 dark:bg-primary-900 grid place-items-center overflow-hidden shrink-0">
                  <img v-if="u.avatar" :src="u.avatar" class="w-full h-full object-cover" />
                  <span v-else class="text-sm font-bold text-primary-600">{{ u.nickname?.[0] || 'U' }}</span>
                </div>
                <div class="min-w-0">
                  <p class="text-sm font-medium truncate">{{ u.nickname || u.username }}</p>
                  <p class="text-xs text-gray-400 truncate">@{{ u.username }}</p>
                </div>
              </router-link>
            </div>
          </section>
        </div>
      </template>
    </template>

    <div v-else-if="privateProfile" class="card max-w-lg mx-auto p-10 text-center">
      <div class="w-14 h-14 mx-auto rounded-full bg-gray-100 dark:bg-gray-800 grid place-items-center mb-4">
        <AppIcon name="lock" class="w-6 h-6 text-gray-400" />
      </div>
      <h2 class="text-lg font-bold">该用户已开启主页隐私保护</h2>
      <p class="mt-2 text-sm text-gray-500">对方设置了主页仅自己可见，暂时无法查看其内容。</p>
      <router-link to="/" class="btn-primary inline-flex mt-5">返回首页</router-link>
    </div>
    <div v-else class="text-center py-20 text-gray-400">{{ errorText || '加载失败' }}</div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue';
import { useRoute } from 'vue-router';
import { articleApi } from '@/api';
import ArticleCard from '@/components/ArticleCard.vue';
import Pagination from '@/components/Pagination.vue';
import AppIcon from '@/components/AppIcon.vue';
import { fromNow } from '@/utils/format';

const route = useRoute();
const author = ref(null);
const list = ref([]);
const loading = ref(true);
const page = ref(1);
const total = ref(0);
const totalPages = ref(1);
const privateProfile = ref(false);
const errorText = ref('');

const activeTab = ref('articles');
const stats = ref({});
const permissions = ref({});
const sections = ref({});

const tabs = computed(() => [
  { key: 'articles', label: '文章', count: stats.value.articles ?? 0 },
  { key: 'collections', label: '收藏', count: stats.value.collections, locked: !permissions.value.collections },
  { key: 'likes', label: '点赞', count: stats.value.likes, locked: !permissions.value.likes },
  { key: 'notes', label: '笔记', count: stats.value.notes, locked: !permissions.value.notes },
  { key: 'follows', label: '关注', count: stats.value.following, locked: !permissions.value.follows },
]);

async function load() {
  loading.value = true;
  privateProfile.value = false;
  errorText.value = '';
  activeTab.value = 'articles';
  try {
    const data = await articleApi.author(route.params.idOrUsername, { page: page.value, pageSize: 10 });
    author.value = data.author;
    list.value = data.list;
    total.value = data.total;
    totalPages.value = data.totalPages;
    stats.value = data.stats || {};
    permissions.value = data.permissions || {};
    sections.value = data.sections || {};
  } catch (e) {
    errorText.value = e?.message || '加载失败';
    privateProfile.value = e?.code === 403 || /隐私/.test(errorText.value);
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
watch(() => route.params.idOrUsername, () => {
  page.value = 1;
  load();
});
</script>
