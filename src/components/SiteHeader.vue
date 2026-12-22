<template>
  <header class="sticky top-0 z-40 bg-white/70 dark:bg-gray-900/70 backdrop-blur-md border-b border-white/40 dark:border-gray-800/60">
    <div class="container-page h-16 flex items-center justify-between gap-4">
      <router-link to="/" class="flex items-center gap-2 font-bold text-lg shrink-0">
        <img src="/logo.png" alt="星途" class="w-8 h-8 rounded-lg object-contain" />
        <span class="hidden sm:inline">星途</span>
      </router-link>

      <nav class="hidden md:flex items-center gap-1">
        <router-link v-for="item in navItems" :key="item.path" :to="item.path"
          class="px-2.5 py-2 rounded-lg text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 whitespace-nowrap"
          :class="{ '!text-primary-600 !bg-primary-50 dark:!bg-primary-900/30': isActive(item.path) }">
          {{ item.name }}
        </router-link>
      </nav>

      <div class="flex items-center gap-2">
        <div class="relative" ref="menuRoot">
          <button class="btn-ghost !px-2" @click="menuOpen = !menuOpen" title="后台管理">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <div v-if="menuOpen"
            class="absolute right-0 mt-2 w-44 py-1 bg-white dark:bg-gray-800 rounded-lg shadow-lg
                   border border-gray-100 dark:border-gray-700 z-50">
            <router-link v-if="isAdmin" to="/admin/review" @click="closeMenu"
              class="flex items-center px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700"><AppIcon name="shield-check" class="w-4 h-4 mr-2" /> 文章管理</router-link>
            <router-link v-if="isAdmin" to="/admin/dashboard" @click="closeMenu"
              class="flex items-center px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700"><AppIcon name="wrench" class="w-4 h-4 mr-2" /> 后台管理</router-link>
            <router-link to="/admin/article/new" @click="closeMenu"
              class="flex items-center px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700"><AppIcon name="pen" class="w-4 h-4 mr-2" /> 写下笔记</router-link>
            <router-link v-if="isAdmin" to="/admin/categories" @click="closeMenu"
              class="flex items-center px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700"><AppIcon name="folder" class="w-4 h-4 mr-2" /> 功能管理</router-link>
            <div class="my-1 border-t border-gray-200 dark:border-gray-600"></div>
            <router-link to="/about" @click="closeMenu"
              class="flex items-center px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700"><AppIcon name="star" class="w-4 h-4 mr-2" /> 关于星途</router-link>
          </div>
        </div>
        <button class="btn-ghost !px-2" @click="showSearch = true" title="搜索">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </button>
        <NotificationBell v-if="userStore.isLoggedIn" />
        <button class="btn-ghost !px-2" @click="cycleFontSize" title="字号 ({{ fontSizeLabel }})">
          <span class="text-sm font-bold">{{ fontSizeLabel }}</span>
        </button>
        <button class="btn-ghost !px-2" @click="themeStore.toggle()" title="切换主题">
          <svg v-if="themeStore.theme === 'light'" class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
              d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
          </svg>
          <svg v-else class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
              d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
          </svg>
        </button>

        <template v-if="userStore.isLoggedIn">
          <div class="relative" ref="userMenuRoot">
            <button class="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-primary-100 dark:bg-primary-900 grid place-items-center overflow-hidden" @click.stop="userMenuOpen = !userMenuOpen" title="我的账户">
              <img v-if="userStore.user?.avatar" :src="userStore.user.avatar" class="w-full h-full object-cover" />
              <span v-else class="text-primary-600 text-sm font-bold">
                {{ userStore.user?.nickname?.[0] || 'U' }}
              </span>
            </button>
            <Transition name="fade">
              <div v-if="userMenuOpen"
                class="absolute right-0 mt-2 w-40 py-1 bg-white dark:bg-gray-800 rounded-lg shadow-lg
                       border border-gray-100 dark:border-gray-700 z-50">
                <router-link to="/profile" @click="userMenuOpen = false"
                  class="block px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700">个人中心</router-link>
                <router-link to="/checkin" @click="userMenuOpen = false"
                  class="block px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700">学习打卡</router-link>
                <button class="block w-full text-left px-4 py-2 text-sm text-red-500 hover:bg-gray-100 dark:hover:bg-gray-700" @click="handleLogout">
                  退出登录
                </button>
              </div>
            </Transition>
          </div>
        </template>
        <template v-else>
          <router-link to="/login" class="btn-ghost text-sm">登录</router-link>
          <router-link to="/register" class="btn-primary text-sm">注册</router-link>
        </template>
      </div>
    </div>

    <Teleport to="body">
      <div v-if="showSearch" class="fixed inset-0 z-50 bg-black/50 flex items-start justify-center pt-24 md:pt-32" @click.self="closeSearch">
        <div class="w-full max-w-lg mx-4">
          <div class="card p-2">
            <input v-model="keyword" @input="onInput" @keydown.down.prevent="move(1)" @keydown.up.prevent="move(-1)"
              @keydown.esc="closeSearch" @keyup.enter="onEnter" autofocus
              placeholder="全站搜索：文章、用户、分类、标签…" class="input !border-0 !ring-0 text-lg" />
          </div>

          <!-- 实时联想 -->
          <div v-if="keyword.trim()" class="mt-2 card overflow-hidden">
            <div v-if="suggestLoading" class="px-4 py-3 text-sm text-gray-400">搜索中…</div>
            <template v-else>
              <button v-for="(item, idx) in flatSuggest" :key="item.key" type="button"
                class="w-full text-left px-4 py-2.5 flex items-center gap-2 text-sm hover:bg-primary-50 dark:hover:bg-primary-900/30"
                :class="idx === activeIdx ? 'bg-primary-50 dark:bg-primary-900/30' : ''"
                @mouseenter="activeIdx = idx" @click="goItem(item)">
                <span class="shrink-0 text-[11px] px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-500">{{ item.tag }}</span>
                <span class="truncate">{{ item.label }}</span>
              </button>
              <div v-if="!flatSuggest.length" class="px-4 py-3 text-sm text-gray-400">没有匹配的内容，按回车查看全部结果</div>
              <button type="button"
                class="w-full text-left px-4 py-2.5 text-sm border-t border-gray-100 dark:border-gray-800 text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/30"
                @click="doSearch">
                查看「{{ keyword.trim() }}」的全部搜索结果
              </button>
            </template>
          </div>
        </div>
      </div>
    </Teleport>
  </header>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { searchApi } from '@/api';
import { useUserStore } from '@/stores/user';
import { useThemeStore } from '@/stores/theme';
import { useClickOutside } from '@/composables/useClickOutside';
import NotificationBell from './NotificationBell.vue';
import AppIcon from '@/components/AppIcon.vue';

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();
const themeStore = useThemeStore();

// 字体大小调节：小/中/大 三档循环
const fontSizes = ['小', '中', '大'];
const fontPx = { '小': '14px', '中': '16px', '大': '18px' };
const fontSize = ref(localStorage.getItem('fontSize') || '中');
const fontSizeLabel = computed(() => fontSize.value);
function cycleFontSize() {
  const idx = fontSizes.indexOf(fontSize.value);
  fontSize.value = fontSizes[(idx + 1) % fontSizes.length];
  localStorage.setItem('fontSize', fontSize.value);
  document.documentElement.style.fontSize = fontPx[fontSize.value];
}
onMounted(() => { document.documentElement.style.fontSize = fontPx[fontSize.value]; });

const navItems = [
  { path: '/', name: '首页' },
  { path: '/articles', name: '文章' },
  { path: '/gallery', name: '朋友圈' },
  { path: '/users', name: '用户' },
  { path: '/resources', name: '资源' },
  { path: '/roadmaps', name: '路线' },
  { path: '/archive', name: '归档' },
];

const showSearch = ref(false);
const keyword = ref('');
const menuOpen = ref(false);
const userMenuOpen = ref(false);
const menuRoot = ref(null);
const userMenuRoot = ref(null);
const isAdmin = computed(() => userStore.user?.role === 'admin');

function closeMenu() {
  menuOpen.value = false;
}

// 统一交互：点击浮层外部空白区域关闭
useClickOutside(menuRoot, () => { closeMenu(); });
useClickOutside(userMenuRoot, () => { userMenuOpen.value = false; });

function isActive(path) {
  if (path === '/') return route.path === '/';
  return route.path.startsWith(path);
}

function doSearch() {
  if (!keyword.value.trim()) return;
  router.push({ path: '/search', query: { keyword: keyword.value } });
  closeSearch();
}

// ===== 搜索联想（模糊匹配，输入即出备选）=====
const suggestData = ref({ articles: [], tags: [], categories: [], users: [] });
const suggestLoading = ref(false);
const activeIdx = ref(-1);
let suggestTimer = null;

const flatSuggest = computed(() => [
  ...suggestData.value.articles.map((a) => ({ key: 'a' + a.id, tag: '文章', label: a.title, to: `/article/${a.slug}` })),
  ...suggestData.value.tags.map((t) => ({ key: 't' + t.id, tag: '标签', label: t.name, to: `/tags/${t.slug}` })),
  ...suggestData.value.categories.map((c) => ({ key: 'c' + c.id, tag: '分类', label: c.name, to: `/category/${c.slug}` })),
  ...suggestData.value.users.map((u) => ({ key: 'u' + u.id, tag: '用户', label: u.nickname || u.username, to: `/author/${u.username || u.id}` })),
]);

function resetSuggest() {
  clearTimeout(suggestTimer);
  suggestData.value = { articles: [], tags: [], categories: [], users: [] };
  suggestLoading.value = false;
  activeIdx.value = -1;
}

function onInput() {
  activeIdx.value = -1;
  clearTimeout(suggestTimer);
  const q = keyword.value.trim();
  if (!q) return resetSuggest();
  suggestLoading.value = true;
  suggestTimer = setTimeout(async () => {
    try {
      const data = await searchApi.suggest(q);
      if (keyword.value.trim() !== q) return; // 丢弃过期响应
      suggestData.value = data;
    } catch {
      suggestData.value = { articles: [], tags: [], categories: [], users: [] };
    } finally {
      suggestLoading.value = false;
    }
  }, 250);
}

function move(delta) {
  const len = flatSuggest.value.length;
  if (!len) return;
  activeIdx.value = Math.min(len - 1, Math.max(0, activeIdx.value + delta));
}

function goItem(item) {
  router.push(item.to);
  closeSearch();
}

function onEnter() {
  const item = flatSuggest.value[activeIdx.value];
  if (item) goItem(item);
  else doSearch();
}

function closeSearch() {
  showSearch.value = false;
  keyword.value = '';
  resetSuggest();
}

onUnmounted(() => clearTimeout(suggestTimer));

function handleLogout() {
  userMenuOpen.value = false;
  userStore.logout();
  router.push('/');
}
</script>