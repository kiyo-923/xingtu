<template>
  <div class="relative overflow-hidden">
    <!-- 浮动卡通装饰 -->
    <div class="absolute top-10 left-1/4 text-5xl opacity-30 animate-bounce" style="animation-duration: 3s">🛰️</div>
    <div class="absolute top-24 right-1/4 text-4xl opacity-20 animate-pulse">⭐</div>
    <div class="absolute top-40 left-1/3 text-3xl opacity-20 animate-spin" style="animation-duration: 10s">🪐</div>

    <div class="container-page py-24 text-center relative z-10">
      <div class="inline-block mb-6 px-4 py-1.5 rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 text-white text-sm font-bold shadow-lg">
        🌌 迷失在星海中
      </div>
      <h1 class="text-8xl sm:text-9xl font-bold bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
        404
      </h1>
      <p class="mt-6 text-lg text-gray-600 dark:text-gray-300">
        哎呀，你要找的页面飘到另一颗星球去了 🚀
      </p>
      <p class="mt-2 text-sm text-gray-400">
        可能是链接已失效，或者从未存在过。
      </p>
      <div class="mt-8 flex flex-wrap justify-center gap-3">
        <router-link to="/" class="btn-primary px-6 py-2.5">🏠 返回首页</router-link>
        <router-link to="/articles" class="btn-ghost border-2 border-purple-300 text-purple-600 px-6 py-2.5">📖 浏览文章</router-link>
      </div>

      <div class="mt-12 grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-2xl mx-auto">
        <router-link v-for="q in quickLinks" :key="q.path" :to="q.path"
          class="card p-4 hover:border-primary-300 text-center">
          <div class="text-2xl">{{ q.icon }}</div>
          <div class="mt-1 text-sm font-medium">{{ q.name }}</div>
        </router-link>
      </div>
    </div>
  </div>
</template>

<script setup>
const quickLinks = [
  { path: '/articles', name: '文章', icon: '📖' },
  { path: '/tags', name: '标签', icon: '🔖' },
  { path: '/resources', name: '资源', icon: '📦' },
  { path: '/roadmaps', name: '路线', icon: '🗺️' },
];
</script>
