<template>
  <div class="relative overflow-hidden">
    <!-- 页头 -->
    <section class="container-page pt-12 pb-6 text-center relative z-10">
      <div class="inline-block mb-3 px-4 py-1.5 rounded-full bg-gradient-to-r from-indigo-500 to-pink-500 text-white text-sm font-bold shadow-lg">
        👥 发现志同道合的学习者
      </div>
      <h1 class="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
        搜索用户
      </h1>

      <!-- Tab 切换 -->
      <div class="mt-6 flex justify-center gap-3">
        <button v-for="t in tabs" :key="t.value"
          @click="switchTab(t.value)"
          class="btn !py-2 !px-5 text-sm font-medium transition-all whitespace-nowrap"
          :class="activeTab === t.value ? 'btn-primary' : 'btn-ghost'">
          {{ t.icon }} {{ t.label }}
          <span v-if="t.count > 0" class="ml-1 text-xs opacity-80">({{ t.count }})</span>
        </button>
      </div>

      <!-- 搜索框（仅发现tab显示） -->
      <div v-if="activeTab === 'discover'" class="mt-5 max-w-xl mx-auto">
        <div class="card flex items-center gap-2 px-4 py-2.5">
          <svg class="w-5 h-5 text-gray-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input v-model="keyword" @keyup.enter="doSearch"
            class="flex-1 min-w-0 bg-transparent outline-none text-sm"
            placeholder="输入用户名或昵称，如：admin、学习..." />
          <button v-if="keyword" class="text-gray-300 hover:text-gray-500 text-sm shrink-0" @click="clearSearch">✕</button>
          <button class="btn-primary text-sm shrink-0" @click="doSearch">搜索</button>
        </div>
        <p class="mt-2 text-xs text-gray-400">
          {{ searched ? `找到 ${list.length} 个用户` : '直接浏览全部用户，或输入关键词查找' }}
        </p>
      </div>
    </section>

    <div class="container-page pb-16 relative z-10">
      <!-- 加载中 -->
      <div v-if="loading" class="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div v-for="i in 6" :key="i" class="card animate-pulse h-44"></div>
      </div>

      <!-- 未登录提示 -->
      <div v-else-if="!isLoggedIn && (activeTab === 'following' || activeTab === 'followers')" class="card py-20 text-center">
        <div class="text-5xl mb-3 opacity-60">🔐</div>
        <p class="text-gray-500">请先登录查看关注列表</p>
        <router-link to="/login" class="btn-primary text-sm mt-3 inline-block">去登录</router-link>
      </div>

      <!-- 无结果 -->
      <div v-else-if="!list.length" class="card py-20 text-center">
        <div class="text-5xl mb-3 opacity-60">
          {{ activeTab === 'discover' ? '🔍' : activeTab === 'following' ? '📭' : '💫' }}
        </div>
        <p class="text-gray-500">
          {{ activeTab === 'discover' ? '没有找到相关用户' : activeTab === 'following' ? '你还没有关注任何人' : '还没有粉丝关注你' }}
        </p>
        <p v-if="activeTab === 'discover'" class="text-xs text-gray-400 mt-1">换个用户名或昵称试试</p>
      </div>

      <!-- 用户列表 -->
      <div v-else class="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div v-for="u in list" :key="u.id"
          class="card p-5 flex flex-col items-center text-center hover:border-primary-300 transition-colors">
          <div class="w-16 h-16 rounded-full bg-gradient-to-br from-primary-400 to-purple-500 grid place-items-center overflow-hidden shadow">
            <img v-if="u.avatar" :src="resolveSrc(u.avatar)" class="w-full h-full object-cover" />
            <span class="text-xl font-bold text-white">{{ u.nickname?.[0] || u.username?.[0] }}</span>
          </div>
          <div class="mt-3 flex items-center gap-1.5">
            <h3 class="font-bold">{{ u.nickname || u.username }}</h3>
            <span v-if="u.role === 'admin'" class="px-1.5 py-0.5 text-[10px] font-bold rounded bg-red-100 text-red-500">管理员</span>
            <span v-else-if="u.role === 'author'" class="px-1.5 py-0.5 text-[10px] font-bold rounded bg-purple-100 text-purple-500">作者</span>
          </div>
          <p class="text-xs text-gray-400 mt-0.5">@{{ u.username }}</p>
          <p v-if="u.bio" class="mt-2 text-xs text-gray-500 dark:text-gray-400 line-clamp-2 min-h-[2rem]">{{ u.bio }}</p>
          <div v-else class="min-h-[2rem]"></div>
          <div class="mt-2 w-full flex items-center justify-between text-xs">
            <span class="text-gray-400">📝 {{ u.articleCount }} 篇文章</span>
            <router-link :to="`/author/${u.username}`" class="text-primary-600 font-bold hover:underline">查看主页 →</router-link>
          </div>
          <!-- 关注按钮 -->
          <button v-if="isLoggedIn && u.id !== currentUser?.id"
            @click="toggleFollow(u)"
            class="mt-3 w-full text-xs px-3 py-1.5 rounded-full font-medium transition-colors"
            :class="u.isFollowing ? 'bg-gray-100 dark:bg-gray-800 text-gray-500 hover:bg-red-50 hover:text-red-500' : 'bg-primary-500 text-white hover:bg-primary-600'">
            {{ u.isFollowing ? '已关注' : '+ 关注' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { userApi, followApi } from '@/api';
import { useUserStore } from '@/stores/user';

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();

const isLoggedIn = computed(() => userStore.isLoggedIn);
const currentUser = computed(() => userStore.user);

const keyword = ref(route.query.keyword || '');
const activeTab = ref(route.query.tab || 'discover');
const list = ref([]);
const loading = ref(false);
const searched = ref(false);
const stats = ref({ followingCount: 0, followersCount: 0 });

const tabs = computed(() => [
  { value: 'discover', icon: '🔍', label: '发现', count: 0 },
  { value: 'following', icon: '👥', label: '我的关注', count: stats.value.followingCount },
  { value: 'followers', icon: '❤️', label: '我的粉丝', count: stats.value.followersCount },
]);

function resolveSrc(a) {
  if (!a) return '';
  if (/^(https?:|data:|blob:|\/)/.test(a)) return a;
  return `/${a}`;
}

async function loadList() {
  loading.value = true;
  try {
    if (activeTab.value === 'discover') {
      list.value = await userApi.search(keyword.value.trim() || '');
    } else if (activeTab.value === 'following') {
      list.value = await followApi.following();
    } else if (activeTab.value === 'followers') {
      list.value = await followApi.followers();
    }
  } catch (e) {
    list.value = [];
  } finally {
    loading.value = false;
  }
}

async function loadStats() {
  if (isLoggedIn.value) {
    try {
      stats.value = await followApi.stats();
    } catch { /* 忽略 */ }
  }
}

function switchTab(t) {
  activeTab.value = t;
  const query = { tab: t };
  if (t === 'discover' && keyword.value.trim()) query.keyword = keyword.value.trim();
  router.replace({ path: '/users', query });
  loadList();
}

function doSearch() {
  searched.value = true;
  router.replace({ path: '/users', query: { tab: 'discover', keyword: keyword.value.trim() } });
  loadList();
}

function clearSearch() {
  keyword.value = '';
  router.replace({ path: '/users', query: { tab: 'discover' } });
  searched.value = false;
  loadList();
}

async function toggleFollow(u) {
  try {
    const data = await followApi.toggle(u.id);
    u.isFollowing = data.following;
    await loadStats();
    // 如果在关注列表且取消关注，移除该项
    if (activeTab.value === 'following' && !data.following) {
      await loadList();
    }
  } catch (e) {
    alert('请先登录');
  }
}

// 浏览器前进/后退同步
watch(() => [route.query.keyword, route.query.tab], ([kw, t]) => {
  keyword.value = kw || '';
  activeTab.value = t || 'discover';
  searched.value = !!kw;
  loadList();
}, { immediate: true });

watch(() => userStore.isLoggedIn, () => {
  loadStats();
  loadList();
});

loadStats();
</script>
