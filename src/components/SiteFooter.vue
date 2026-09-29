<template>
  <footer class="mt-6 relative">
    <!-- 卡通波浪装饰 -->
    <svg class="w-full h-10 text-purple-200/50 dark:text-purple-900/30" viewBox="0 0 1440 60" preserveAspectRatio="none" fill="currentColor">
      <path d="M0,30 C240,60 480,0 720,30 C960,60 1200,0 1440,30 L1440,60 L0,60 Z"/>
    </svg>
    <div class="bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/10 dark:from-indigo-900/20 dark:via-purple-900/20 dark:to-pink-900/20 border-t border-purple-200/30 dark:border-gray-800">
      <div class="container-page py-7 text-sm text-gray-500 dark:text-gray-400">
        <div class="flex flex-col sm:flex-row justify-between items-center gap-4">
          <div class="flex items-center gap-2">
            <span class="text-2xl">🌟</span>
            <p>© {{ year }} 星途 · 用输出倒逼输入</p>
          </div>
          <div class="flex flex-wrap justify-center gap-4 items-center">
            <a href="/rss.xml" title="RSS 订阅源，复制链接到 RSS 阅读器即可订阅"
              class="hover:text-orange-600 flex items-center gap-1">📡 RSS 订阅</a>
            <a href="https://github.com" target="_blank" class="hover:text-primary-600 flex items-center gap-1">🐙 GitHub</a>
            <span class="text-lg">🚀</span>
          </div>
        </div>
      </div>
    </div>
  </footer>
</template>

<script setup>
const year = new Date().getFullYear();
</script>
