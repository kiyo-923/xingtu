<template>
  <div class="min-h-screen flex bg-gray-50 dark:bg-gray-900">
    <aside class="w-56 bg-white dark:bg-gray-800 border-r border-gray-100 dark:border-gray-700 flex flex-col">
      <div class="h-16 flex items-center px-4 border-b border-gray-100 dark:border-gray-700">
        <router-link to="/" class="flex items-center gap-2 font-bold text-primary-600">
          <img src="/logo.svg" alt="星途" class="w-6 h-6 rounded" />
          <span>← 星途</span>
        </router-link>
      </div>
      <nav class="flex-1 p-3 space-y-1">
        <router-link v-for="item in menus" :key="item.path" :to="item.path"
          class="flex items-center gap-2 px-3 py-2 rounded-lg text-sm hover:bg-gray-100 dark:hover:bg-gray-700"
          :class="{ '!bg-primary-50 !text-primary-600 dark:!bg-primary-900/30': route.path === item.path }">
          <span>{{ item.icon }}</span>
          <span>{{ item.name }}</span>
        </router-link>
      </nav>
    </aside>

    <div class="flex-1 flex flex-col">
      <header class="h-16 bg-white dark:bg-gray-800 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between px-6">
        <h1 class="font-bold">{{ currentTitle }}</h1>
        <div class="flex items-center gap-3 text-sm">
          <span class="text-gray-500">{{ userStore.user?.nickname }}</span>
          <button class="text-red-500 hover:underline" @click="logout">退出</button>
        </div>
      </header>
      <main class="flex-1 p-6 overflow-auto">
        <router-view />
      </main>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useUserStore } from '@/stores/user';

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();

const menus = [
  { path: '/admin/dashboard', name: '仪表盘', icon: '📊' },
  { path: '/admin/articles', name: '文章管理', icon: '📝' },
  { path: '/admin/article/new', name: '写文章', icon: '✍️' },
  { path: '/admin/categories', name: '分类管理', icon: '🗂️' },
  { path: '/admin/roadmaps', name: '路线管理', icon: '🗺️' },
];

const currentTitle = computed(() => {
  const m = menus.find((x) => x.path === route.path);
  return m?.name || '管理后台';
});

function logout() {
  userStore.logout();
  router.push('/login');
}
</script>