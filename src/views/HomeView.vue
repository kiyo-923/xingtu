<template>
  <div class="relative overflow-hidden">
    <!-- 浮动卡通装饰 -->
    <svg class="absolute top-10 left-4 w-16 h-16 text-pink-300/60 animate-bounce" style="animation-duration: 3s" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.4 7.4H22l-6 4.6 2.3 7.4-6.3-4.6L5.7 21.4 8 14 2 9.4h7.6z"/></svg>
    <svg class="absolute top-32 right-8 w-12 h-12 text-purple-300/50 animate-pulse" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="10"/></svg>
    <svg class="absolute top-60 left-12 w-10 h-10 text-yellow-300/50 animate-spin" style="animation-duration: 8s" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l1.5 5L19 5l-3.5 4 5 3-5 1 1.5 5L12 18l-5 3 1.5-5-5-1 5-3L5 5l5.5 2z"/></svg>
    <svg class="absolute top-96 right-16 w-14 h-14 text-cyan-300/40 animate-pulse" style="animation-duration: 2s" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.5 2 2 6 2 11c0 2.5 1 4.5 2.5 6L4 22l4-1.5C9.5 21.5 10.7 22 12 22c5.5 0 10-4 10-11S17.5 2 12 2z"/></svg>
    <div class="absolute top-20 right-1/4 text-4xl opacity-40 animate-bounce" style="animation-duration: 4s">🚀</div>
    <div class="absolute top-48 left-1/4 text-3xl opacity-30 animate-pulse">☁️</div>

    <section class="container-page py-12 text-center relative z-10">
      <div class="inline-block mb-4 px-4 py-1.5 rounded-full bg-gradient-to-r from-pink-500 to-purple-500 text-white text-sm font-bold shadow-lg">
        ✨ 学习是一场星际旅行
      </div>
      <h1 class="text-5xl sm:text-6xl font-bold tracking-tight bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
        用输出倒逼输入
      </h1>
      <p class="mt-6 text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
        一个以学习为主题的博客，记录笔记、分享方法、构建你的学习闭环。
      </p>
      <div class="mt-8 flex justify-center gap-3">
        <router-link to="/articles" class="btn-primary text-base px-6 py-2.5 shadow-lg shadow-primary-500/30">📖 开始阅读</router-link>
        <router-link to="/roadmaps" class="btn-ghost border-2 border-purple-300 text-purple-600 hover:bg-purple-50 text-base px-6 py-2.5">🗺️ 学习路线</router-link>
      </div>
    </section>

    <div class="container-page grid lg:grid-cols-3 gap-8 pb-4 relative z-10 items-start">
      <div ref="leftColRef" class="lg:col-span-2">
        <div class="flex items-center justify-between mb-4">
          <h2 class="text-xl font-bold flex items-center gap-2">📝 最新文章</h2>
          <router-link to="/articles" class="text-sm text-primary-600 hover:underline">全部 →</router-link>
        </div>
        <div v-if="loading" class="grid md:grid-cols-2 gap-4">
          <div v-for="i in 4" :key="i" class="card animate-pulse">
            <div class="h-44 bg-gray-200 dark:bg-gray-700 rounded-t-xl"></div>
            <div class="p-5">
              <div class="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4 mb-2"></div>
              <div class="h-3 bg-gray-100 dark:bg-gray-800 rounded w-full"></div>
            </div>
          </div>
        </div>
        <div v-else class="grid md:grid-cols-2 gap-4">
          <ArticleCard v-for="a in latest" :key="a.id" :article="a" />
        </div>
      </div>

      <aside ref="asideRef" class="space-y-6 lg:flex lg:flex-col lg:sticky lg:top-20"
        :style="{ maxHeight: asideMaxHeight ? asideMaxHeight + 'px' : undefined }">
        <div class="card p-5">
          <h3 class="font-bold mb-3 flex items-center gap-2">🔥 热门文章</h3>
          <ul class="space-y-3">
            <li v-for="(a, i) in hot" :key="a.id" class="flex gap-3 items-start">
              <span class="font-bold shrink-0 text-lg"
                :class="i === 0 ? 'text-yellow-500' : i === 1 ? 'text-gray-400' : i === 2 ? 'text-orange-400' : 'text-gray-300'">
                {{ ['🥇','🥈','🥉','4️⃣','5️⃣'][i] || (i+1) }}
              </span>
              <router-link :to="`/article/${a.slug}`" class="text-sm hover:text-primary-600 line-clamp-2">
                {{ a.title }}
              </router-link>
            </li>
          </ul>
        </div>

        <div class="card p-5 bg-gradient-to-br from-purple-100/80 to-pink-100/80 dark:from-purple-900/30 dark:to-gray-800 border-purple-200/50 dark:border-gray-700">
          <h3 class="font-bold mb-2 flex items-center gap-2">📬 订阅更新</h3>
          <p class="text-sm text-gray-500 dark:text-gray-400 mb-3">定期收到精选学习内容</p>
          <div class="flex gap-2">
            <input v-model="email" placeholder="your@email.com" class="input text-sm" />
            <button class="btn-primary text-sm" @click="subscribe">订阅</button>
          </div>
          <div class="mt-3 pt-3 border-t border-purple-200/60 dark:border-gray-700 flex items-center justify-between text-xs">
            <span class="text-gray-500 dark:text-gray-400">也可以通过 RSS 阅读器订阅：</span>
            <a href="/rss.xml" class="text-orange-500 hover:text-orange-600 font-bold flex items-center gap-1">📡 RSS 源</a>
          </div>
        </div>

        <DailyPlan />

        <!-- 快速访问：填充剩余空间，大小随待办事项动态变化 -->
        <div class="card p-5 lg:flex-1 lg:flex lg:flex-col lg:min-h-0">
          <h3 class="font-bold mb-3 flex items-center gap-2 shrink-0">⚡ 快速访问</h3>
          <div class="grid grid-cols-3 gap-2 lg:flex-1 lg:overflow-y-auto lg:content-start">
            <router-link v-for="q in quickLinks" :key="q.path" :to="q.path"
              class="px-2 py-2.5 rounded-lg text-xs text-center bg-gray-50 dark:bg-gray-800 hover:bg-primary-50 dark:hover:bg-primary-900/30 hover:text-primary-600 transition-colors">
              <div class="text-lg">{{ q.icon }}</div>
              <div class="mt-0.5">{{ q.name }}</div>
            </router-link>
          </div>
        </div>
      </aside>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick, watch } from 'vue';
import { articleApi } from '@/api';
import ArticleCard from '@/components/ArticleCard.vue';
import DailyPlan from '@/components/DailyPlan.vue';

const latest = ref([]);
const hot = ref([]);
const loading = ref(true);
const email = ref('');

const leftColRef = ref(null);
const asideRef = ref(null);
const asideMaxHeight = ref(0);

const quickLinks = [
  { path: '/tags', name: '标签', icon: '🔖' },
  { path: '/resources', name: '资源', icon: '📦' },
  { path: '/archive', name: '归档', icon: '📅' },
  { path: '/roadmaps', name: '路线', icon: '🗺️' },
  { path: '/gallery', name: '多媒体', icon: '🎨' },
  { path: '/users', name: '用户', icon: '👥' },
  { path: '/about', name: '关于', icon: 'ℹ️' },
  { path: '/checkin', name: '打卡', icon: '✅' },
  { path: '/categories', name: '分类', icon: '🏷️' },
];

function updateMaxHeight() {
  if (!leftColRef.value) return;
  // 侧边栏高度 = 左侧文章列高度，使快速访问底部与文章底部齐平
  asideMaxHeight.value = leftColRef.value.scrollHeight;
}

let resizeObserver = null;

onMounted(async () => {
  try {
    const [a] = await Promise.all([
      articleApi.list({ pageSize: 6, sort: 'latest' }),
    ]);
    latest.value = a.list;

    const h = await articleApi.list({ pageSize: 5, sort: 'hot' });
    hot.value = h.list;
  } finally {
    loading.value = false;
  }

  await nextTick();
  updateMaxHeight();

  // 监听左侧列高变化
  if (leftColRef.value) {
    resizeObserver = new ResizeObserver(updateMaxHeight);
    resizeObserver.observe(leftColRef.value);
  }
  window.addEventListener('resize', updateMaxHeight);
});

// 待办事项变化后重新计算
watch(() => loading.value, async () => {
  await nextTick();
  updateMaxHeight();
});

onUnmounted(() => {
  if (resizeObserver) resizeObserver.disconnect();
  window.removeEventListener('resize', updateMaxHeight);
});

function subscribe() {
  if (!email.value) return;
  alert('订阅成功！');
  email.value = '';
}
</script>
