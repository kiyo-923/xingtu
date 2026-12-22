<template>
  <div class="h-screen overflow-hidden flex bg-gray-50 dark:bg-gray-900">
    <aside class="w-56 shrink-0 h-full bg-white dark:bg-gray-800 border-r border-gray-100 dark:border-gray-700 flex flex-col overflow-hidden">
      <div class="h-16 shrink-0 flex items-center px-4 border-b border-gray-100 dark:border-gray-700">
        <router-link to="/" class="flex items-center gap-2 font-bold text-primary-600">
          <img src="/logo.png" alt="星途" class="w-6 h-6 rounded object-contain" />
          <span>← 星途</span>
        </router-link>
      </div>
      <!-- 分组切换：文章管理 / 后台管理 / 写下笔记 / 功能管理 -->
      <div class="p-3 border-b border-gray-100 dark:border-gray-700">
        <div class="grid grid-cols-2 gap-1 p-1 bg-gray-100 dark:bg-gray-700/40 rounded-lg">
          <router-link v-for="g in switchableGroups" :key="g.key" :to="g.to"
            class="px-2 py-1.5 text-xs font-medium text-center rounded-md transition-colors"
            :class="activeGroup === g.key
              ? 'bg-white dark:bg-gray-800 text-primary-600 shadow-sm'
              : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'">
            {{ g.name }}
          </router-link>
        </div>
      </div>
      <nav class="flex-1 min-h-0 overflow-y-auto p-3 space-y-1">
        <router-link v-for="item in menus" :key="item.path" :to="item.path"
          class="flex items-center gap-2 px-3 py-2 rounded-lg text-sm hover:bg-gray-100 dark:hover:bg-gray-700"
          :class="{ '!bg-primary-50 !text-primary-600 dark:!bg-primary-900/30': route.path === item.path }">
          <AppIcon :name="item.icon" class="w-4 h-4 shrink-0" />
          <span>{{ item.name }}</span>
        </router-link>
      </nav>
    </aside>

    <div class="flex-1 min-w-0 flex flex-col overflow-hidden">
      <header class="h-16 shrink-0 bg-white dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between px-6">
        <h1 class="font-bold">{{ currentTitle }}</h1>
        <div class="flex items-center gap-3 text-sm">
          <span class="text-gray-500">{{ userStore.user?.nickname }}</span>
          <button class="text-red-500 hover:underline" @click="logout">退出</button>
        </div>
      </header>
      <main class="flex-1 min-h-0 p-6 overflow-auto">
        <router-view />
      </main>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useUserStore } from '@/stores/user';
import AppIcon from '@/components/AppIcon.vue';

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();

const allMenus = [
  // ===== 文章管理（审核类）=====
  { path: '/admin/review', name: '文章审核', icon: 'shield-check', roles: ['admin'], group: 'article' },
  { path: '/admin/comments', name: '文章评论管理', icon: 'chat', roles: ['admin'], group: 'article' },

  // ===== 后台管理（系统类）=====
  { path: '/admin/dashboard', name: '仪表盘', icon: 'dashboard', roles: ['admin'], group: 'system' },
  { path: '/admin/announcements', name: '公告管理', icon: 'megaphone', roles: ['admin'], group: 'system' },
  { path: '/admin/users', name: '用户管理', icon: 'users', roles: ['admin'], group: 'system' },
  { path: '/admin/settings', name: '站点设置', icon: 'settings', roles: ['admin'], group: 'system' },

  // ===== 写下笔记（个人创作类）=====
  { path: '/admin/article/new', name: '写下笔记', icon: 'pen', roles: ['admin', 'author', 'user'], group: 'write' },
  { path: '/admin/article-comments', name: '我的文章评论', icon: 'chat', roles: ['admin', 'author', 'user'], group: 'write' },
  { path: '/admin/articles', name: '我的文章列表', icon: 'file-text', roles: ['admin', 'author', 'user'], group: 'write' },

  // ===== 功能管理（其余全部）=====
  { path: '/admin/categories', name: '分类管理', icon: 'folder', roles: ['admin'], group: 'feature' },
  { path: '/admin/tags', name: '标签管理', icon: 'tag', roles: ['admin'], group: 'feature' },
  { path: '/admin/series', name: '专栏管理', icon: 'book', roles: ['admin'], group: 'feature' },
  { path: '/admin/media', name: '媒体管理', icon: 'image', roles: ['admin'], group: 'feature' },
  { path: '/admin/galleries', name: '相册管理', icon: 'camera', roles: ['admin'], group: 'feature' },
  { path: '/admin/resources', name: '资源管理', icon: 'box', roles: ['admin'], group: 'feature' },
  { path: '/admin/roadmaps', name: '路线管理', icon: 'map', roles: ['admin'], group: 'feature' },
];

const role = computed(() => userStore.user?.role || 'user');
const isAdmin = computed(() => role.value === 'admin');

// 分组切换器：管理员四个分组，普通用户只有「写下笔记」
const switchableGroups = computed(() => {
  const all = [
    { key: 'article', name: '文章管理', to: '/admin/review' },
    { key: 'system', name: '后台管理', to: '/admin/dashboard' },
    { key: 'write', name: '写下笔记', to: '/admin/article/new' },
    { key: 'feature', name: '功能管理', to: '/admin/categories' },
  ];
  return isAdmin.value ? all : all.filter((g) => g.key === 'write');
});

// 当前所在分组：按路由反查，编辑页归入「写下笔记」
const activeGroup = computed(() => {
  const hit = allMenus.find((m) => m.path === route.path);
  if (hit) return hit.group;
  return 'write';
});

// 侧边栏只展示当前分组内的功能
const menus = computed(() =>
  allMenus.filter((m) => m.group === activeGroup.value && m.roles.includes(role.value))
);

const currentTitle = computed(() => {
  const m = menus.value.find((x) => x.path === route.path);
  return m?.name || '管理后台';
});

function logout() {
  userStore.logout();
  router.push('/login');
}
</script>