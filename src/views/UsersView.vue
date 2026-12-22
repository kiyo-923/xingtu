<template>
  <div class="relative overflow-hidden">
    <!-- 页头 -->
    <section class="pt-12 pb-6 text-center relative z-10">
      <div class="inline-block mb-3 px-4 py-1.5 rounded-full bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 text-sm font-medium">
        <AppIcon name="users" class="w-4 h-4 inline -mt-0.5" /> 发现志同道合的学习者
      </div>
      <h1 class="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-gray-50">
        搜索用户
      </h1>

      <!-- Tab 切换 -->
      <div class="mt-6 flex justify-center gap-3">
        <button v-for="t in tabs" :key="t.value"
          @click="switchTab(t.value)"
          class="btn !py-2 !px-5 text-sm font-medium transition-all whitespace-nowrap"
          :class="activeTab === t.value ? 'btn-primary' : 'btn-ghost'">
          <AppIcon :name="t.icon" class="w-4 h-4 inline -mt-0.5" /> {{ t.label }}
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
          <button v-if="keyword" class="text-gray-300 hover:text-gray-500 shrink-0 grid place-items-center" @click="clearSearch"><AppIcon name="x" class="w-3.5 h-3.5" /></button>
          <button class="btn-primary text-sm shrink-0" @click="doSearch">搜索</button>
        </div>
        <p class="mt-2 text-xs text-gray-400">
          {{ searched ? `找到 ${list.length} 个用户` : '直接浏览全部用户，或输入关键词查找' }}
        </p>
      </div>
    </section>

    <div class="pb-16 relative z-10">
      <!-- 加载中 -->
      <div v-if="loading" class="space-y-3">
        <div v-for="i in 6" :key="i" class="card animate-pulse h-16"></div>
      </div>

      <!-- 加载失败 -->
      <div v-else-if="error" class="card py-20 text-center">
        <p class="text-gray-500">{{ error }}</p>
        <button class="btn-ghost border border-gray-200 dark:border-gray-700 text-sm mt-3" @click="loadList">重试</button>
      </div>

      <!-- 未登录提示 -->
      <div v-else-if="!isLoggedIn && (activeTab === 'following' || activeTab === 'followers')" class="card py-20 text-center">
        <div class="mb-3 flex justify-center opacity-60"><AppIcon name="shield-check" class="w-12 h-12 text-gray-400" /></div>
        <p class="text-gray-500">请先登录查看关注列表</p>
        <router-link to="/login" class="btn-primary text-sm mt-3 inline-block">去登录</router-link>
      </div>

      <!-- 无结果 -->
      <div v-else-if="!list.length" class="card py-20 text-center">
        <div class="mb-3 flex justify-center opacity-60">
          <AppIcon :name="activeTab === 'discover' ? 'search' : activeTab === 'following' ? 'mail' : 'sparkles'" class="w-12 h-12 text-gray-400" />
        </div>
        <p class="text-gray-500">
          {{ activeTab === 'discover' ? '没有找到相关用户' : activeTab === 'following' ? '你还没有关注任何人' : '还没有粉丝关注你' }}
        </p>
        <p v-if="activeTab === 'discover'" class="text-xs text-gray-400 mt-1">换个用户名或昵称试试</p>
      </div>

      <!-- 用户列表（抖音风格横向列表） -->
      <div v-else class="space-y-2">
        <div v-for="u in list" :key="u.id"
          class="card p-4 flex items-center gap-4 hover:border-primary-300 transition-colors">
          <!-- 头像 -->
          <router-link :to="`/author/${u.username}`"
            class="w-12 h-12 shrink-0 rounded-full bg-primary-500 grid place-items-center overflow-hidden shadow-sm hover:ring-2 hover:ring-primary-300 transition-shadow">
            <img v-if="u.avatar" :src="resolveSrc(u.avatar)" class="w-full h-full object-cover" />
            <span class="text-lg font-bold text-white">{{ u.nickname?.[0] || u.username?.[0] }}</span>
          </router-link>

          <!-- 中间信息 -->
          <div class="flex-1 min-w-0">
            <div class="flex items-center gap-1.5">
              <router-link :to="`/author/${u.username}`" class="font-bold truncate hover:text-primary-600 transition-colors">
                {{ u.nickname || u.username }}
              </router-link>
              <span v-if="u.role === 'admin'" class="px-1.5 py-0.5 text-[10px] font-bold rounded bg-red-100 text-red-500 shrink-0">管理员</span>
              <span v-else-if="u.role === 'author'" class="px-1.5 py-0.5 text-[10px] font-bold rounded bg-purple-100 text-purple-500 shrink-0">作者</span>
            </div>
            <p class="text-xs text-gray-400 truncate">@{{ u.username }}</p>
            <p v-if="u.bio" class="text-xs text-gray-500 dark:text-gray-400 line-clamp-1 mt-0.5">{{ u.bio }}</p>
            <div class="flex items-center gap-3 mt-1 text-xs text-gray-400">
              <span class="inline-flex items-center gap-1"><AppIcon name="file-text" class="w-3.5 h-3.5" /> {{ u.articleCount }} 篇</span>
            </div>
          </div>

          <!-- 右侧关注按钮 -->
          <button v-if="isLoggedIn && u.id !== currentUser?.id"
            @click="toggleFollow(u)"
            class="shrink-0 text-xs px-5 py-2 rounded-full font-bold transition-all"
            :class="u.isFollowing
              ? 'bg-gray-100 dark:bg-gray-800 text-gray-500 hover:bg-red-50 hover:text-red-500 hover:border-red-200 border border-gray-200 dark:border-gray-700'
              : 'bg-primary-600 text-white hover:bg-primary-700'">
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
import { messageAlert } from '@/composables/useMessage';
import AppIcon from '@/components/AppIcon.vue';

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();

const isLoggedIn = computed(() => userStore.isLoggedIn);
const currentUser = computed(() => userStore.user);

const keyword = ref(route.query.keyword || '');
const activeTab = ref(route.query.tab || 'discover');
const list = ref([]);
const loading = ref(false);
const error = ref('');
const searched = ref(false);
const stats = ref({ followingCount: 0, followersCount: 0 });

const tabs = computed(() => [
  { value: 'discover', icon: 'search', label: '发现', count: 0 },
  { value: 'following', icon: 'users', label: '我的关注', count: stats.value.followingCount },
  { value: 'followers', icon: 'heart', label: '我的粉丝', count: stats.value.followersCount },
]);

function resolveSrc(a) {
  if (!a) return '';
  if (/^(https?:|data:|blob:|\/)/.test(a)) return a;
  return `/${a}`;
}

async function loadList() {
  loading.value = true;
  error.value = '';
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
    error.value = e?.message || '加载失败，请稍后重试';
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
    // 后端直接把最新的关注数/粉丝数一起返回，避免二次请求造成数字与列表短暂不一致
    if (typeof data.followingCount === 'number') {
      stats.value = { followingCount: data.followingCount, followersCount: data.followersCount };
    } else {
      await loadStats();
    }
    // 关注 / 粉丝 列表里的关系已变化，需要重新拉取，保证列表与顶部数字一致
    if (activeTab.value !== 'discover') await loadList();
  } catch (e) {
    await messageAlert(e?.message || '请先登录', { type: 'warning' });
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
