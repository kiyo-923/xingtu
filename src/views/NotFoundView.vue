<template>
  <div class="relative overflow-hidden">
    <div class="py-24 text-center relative z-10">
      <div class="inline-block mb-6 px-4 py-1.5 rounded-full bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 text-sm font-medium">
        迷失在星海中
      </div>
      <h1 class="text-8xl sm:text-9xl font-bold text-gray-200 dark:text-gray-700">
        404
      </h1>
      <p class="mt-6 text-lg text-gray-600 dark:text-gray-300">
        哎呀，你要找的页面飘到另一颗星球去了
      </p>
      <p class="mt-2 text-sm text-gray-400">
        可能是链接已失效，或者从未存在过。
      </p>
      <div class="mt-8 flex flex-wrap justify-center gap-3">
        <router-link to="/" class="btn-primary px-6 py-2.5 inline-flex items-center gap-1.5"><AppIcon name="home" class="w-4 h-4" /> 返回首页</router-link>
        <router-link to="/articles" class="btn-ghost border border-gray-300 dark:border-gray-600 px-6 py-2.5 inline-flex items-center gap-1.5"><AppIcon name="book" class="w-4 h-4" /> 浏览文章</router-link>
      </div>

      <div class="mt-12 grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-2xl mx-auto">
        <router-link v-for="q in quickLinks" :key="q.path" :to="q.path"
          class="card p-4 hover:border-primary-300 text-center">
          <AppIcon :name="q.icon" class="w-7 h-7 mx-auto text-gray-500 dark:text-gray-400" />
          <div class="mt-1 text-sm font-medium">{{ q.name }}</div>
        </router-link>
      </div>
    </div>
  </div>
</template>

<script setup>
import AppIcon from '@/components/AppIcon.vue';

const quickLinks = [
  { path: '/articles', name: '文章', icon: 'book' },
  { path: '/resources', name: '资源', icon: 'box' },
  { path: '/roadmaps', name: '路线', icon: 'map' },
];
</script>
