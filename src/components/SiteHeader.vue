<template>
  <header class="sticky top-0 z-40 bg-white/70 dark:bg-gray-900/70 backdrop-blur-md border-b border-white/40 dark:border-gray-800/60">
    <div class="container-page h-16 flex items-center justify-between gap-4">
      <router-link to="/" class="flex items-center gap-2 font-bold text-lg shrink-0">
        <img src="/logo.svg" alt="星途" class="w-8 h-8 rounded-lg" />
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
        <button class="md:hidden btn-ghost !px-2" @click="mobileOpen = !mobileOpen" title="菜单">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path v-if="!mobileOpen" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
              d="M4 6h16M4 12h16M4 18h16" />
            <path v-else stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
              d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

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
          <router-link v-if="userStore.isAuthor" to="/admin" class="btn-ghost !px-2" title="后台">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </router-link>
          <div class="relative group">
            <button class="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-primary-100 dark:bg-primary-900 grid place-items-center overflow-hidden">
              <img v-if="userStore.user?.avatar" :src="userStore.user.avatar" class="w-full h-full object-cover" />
              <span v-else class="text-primary-600 text-sm font-bold">
                {{ userStore.user?.nickname?.[0] || 'U' }}
              </span>
            </button>
            <div class="absolute right-0 mt-2 w-40 py-1 bg-white dark:bg-gray-800 rounded-lg shadow-lg
                        border border-gray-100 dark:border-gray-700
                        opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all">
              <router-link to="/profile" class="block px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700">个人中心</router-link>
              <router-link to="/checkin" class="block px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700">学习打卡</router-link>
              <button class="block w-full text-left px-4 py-2 text-sm text-red-500 hover:bg-gray-100 dark:hover:bg-gray-700" @click="handleLogout">
                退出登录
              </button>
            </div>
          </div>
        </template>
        <template v-else>
          <router-link to="/login" class="btn-ghost text-sm">登录</router-link>
          <router-link to="/register" class="btn-primary text-sm">注册</router-link>
        </template>
      </div>
    </div>

    <!-- 移动端抽屉菜单 -->
    <Teleport to="body">
      <transition name="fade">
        <div v-if="mobileOpen" class="fixed inset-0 z-40 bg-black/40 md:hidden" @click="mobileOpen = false"></div>
      </transition>
      <transition name="slide">
        <nav v-if="mobileOpen" class="fixed top-0 right-0 z-50 h-full w-64 max-w-[80%] p-4 pt-20
                        bg-white dark:bg-gray-900 shadow-2xl md:hidden overflow-y-auto">
          <router-link v-for="item in navItems" :key="item.path" :to="item.path"
            class="block px-4 py-3 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800"
            :class="{ '!text-primary-600 !bg-primary-50 dark:!bg-primary-900/30': isActive(item.path) }"
            @click="mobileOpen = false">
            {{ item.name }}
          </router-link>
          <div class="mt-4 pt-4 border-t border-gray-100 dark:border-gray-800 space-y-2">
            <template v-if="userStore.isLoggedIn">
              <router-link to="/profile" class="block px-4 py-2 text-sm rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800" @click="mobileOpen = false">👤 个人中心</router-link>
              <router-link to="/checkin" class="block px-4 py-2 text-sm rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800" @click="mobileOpen = false">✅ 学习打卡</router-link>
              <router-link v-if="userStore.isAuthor" to="/admin" class="block px-4 py-2 text-sm rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800" @click="mobileOpen = false">📝 创作后台</router-link>
              <button class="block w-full text-left px-4 py-2 text-sm text-red-500 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800" @click="mobileOpen = false; handleLogout()">
                退出登录
              </button>
            </template>
            <template v-else>
              <router-link to="/login" class="block px-4 py-2 text-sm rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800" @click="mobileOpen = false">登录</router-link>
              <router-link to="/register" class="block px-4 py-2 text-sm rounded-lg bg-primary-600 text-white" @click="mobileOpen = false">注册</router-link>
            </template>
          </div>
        </nav>
      </transition>
    </Teleport>

    <Teleport to="body">
      <div v-if="showSearch" class="fixed inset-0 z-50 bg-black/50 flex items-start justify-center pt-32" @click.self="showSearch = false">
        <div class="w-full max-w-lg mx-4 card p-2">
          <input v-model="keyword" @keyup.enter="doSearch" autofocus
            placeholder="搜索文章..." class="input !border-0 !ring-0 text-lg" />
        </div>
      </div>
    </Teleport>
  </header>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useUserStore } from '@/stores/user';
import { useThemeStore } from '@/stores/theme';
import NotificationBell from './NotificationBell.vue';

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
  { path: '/gallery', name: '多媒体' },
  { path: '/users', name: '用户' },
  { path: '/categories', name: '分类' },
  { path: '/tags', name: '标签' },
  { path: '/resources', name: '资源' },
  { path: '/roadmaps', name: '路线' },
  { path: '/archive', name: '归档' },
  { path: '/about', name: '关于' },
];

const showSearch = ref(false);
const keyword = ref('');
const mobileOpen = ref(false);

watch(() => route.fullPath, () => { mobileOpen.value = false; });

function isActive(path) {
  if (path === '/') return route.path === '/';
  return route.path.startsWith(path);
}

function doSearch() {
  if (!keyword.value.trim()) return;
  router.push({ path: '/search', query: { keyword: keyword.value } });
  showSearch.value = false;
  keyword.value = '';
}

function handleLogout() {
  userStore.logout();
  router.push('/');
}
</script>