<template>
  <footer class="mt-6 relative">
    <svg class="w-full h-10 text-gray-200/70 dark:text-gray-800" viewBox="0 0 1440 60" preserveAspectRatio="none" fill="currentColor">
      <path d="M0,30 C240,60 480,0 720,30 C960,60 1200,0 1440,30 L1440,60 L0,60 Z"/>
    </svg>
    <div class="bg-white dark:bg-gray-800 border-t border-gray-100 dark:border-gray-700">
      <div class="container-page py-7 text-sm text-gray-500 dark:text-gray-400">
        <div class="flex flex-col sm:flex-row justify-between items-center gap-4">
          <div class="flex items-center gap-2">
            <AppIcon name="star" class="w-6 h-6 text-amber-400" />
            <p>© {{ year }} 星途 · 用输出倒逼输入</p>
          </div>
          <div class="flex flex-wrap justify-center gap-4 items-center">
            <a href="/rss.xml" title="RSS 订阅源，复制链接到 RSS 阅读器即可订阅"
              class="hover:text-orange-600 flex items-center gap-1"><AppIcon name="rss" class="w-4 h-4" /> RSS 订阅</a>
            <a href="https://github.com" target="_blank" class="hover:text-primary-600 flex items-center gap-1"><AppIcon name="github" class="w-4 h-4" /> GitHub</a>
            <AppIcon name="rocket" class="w-5 h-5 text-gray-400" />
          </div>
        </div>
      </div>
    </div>
  </footer>
</template>

<script setup>
import AppIcon from '@/components/AppIcon.vue';

const year = new Date().getFullYear();
</script>
