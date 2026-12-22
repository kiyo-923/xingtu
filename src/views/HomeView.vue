<template>
  <div class="relative overflow-hidden">
    <!-- 背景漂浮装饰：固定在最底层，不参与交互 -->
    <div class="home-bg-floats" aria-hidden="true">
      <!-- 纸飞机 1 -->
      <svg class="float-item plane plane-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M21.5 3.5 2.8 10.4c-.8.3-.8 1.4 0 1.7l6.2 2.3 2.3 6.2c.3.8 1.4.8 1.7 0L21.5 3.5z" />
        <path d="M21.5 3.5 9 14.4" />
      </svg>
      <!-- 纸飞机 2 -->
      <svg class="float-item plane plane-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M21.5 3.5 2.8 10.4c-.8.3-.8 1.4 0 1.7l6.2 2.3 2.3 6.2c.3.8 1.4.8 1.7 0L21.5 3.5z" />
        <path d="M21.5 3.5 9 14.4" />
      </svg>
      <!-- 虚线小圆环 -->
      <svg class="float-item ring" viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="1.6">
        <circle cx="50" cy="50" r="46" stroke-dasharray="6 9" stroke-linecap="round" />
      </svg>
    </div>

    <!-- 缓慢飘落的学习元素（JS 随机生成） -->
    <div class="home-falling" aria-hidden="true">
      <div v-for="g in fallingGlyphs" :key="g.id" class="fall-item"
        :style="{
          left: g.left + '%',
          fontSize: g.size + 'px',
          animationDuration: g.duration + 's',
          animationDelay: g.delay + 's',
          opacity: g.opacity,
        }">
        <span class="fall-inner"
          :style="{
            animationDuration: g.swayDuration + 's',
            animationDelay: g.swayDelay + 's',
            '--sway': g.sway + 'px',
            '--spin': g.spin + 'deg',
          }">
          <svg v-if="g.icon === 'book'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
            <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5V5.5z" />
            <path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20" />
          </svg>
          <svg v-else-if="g.icon === 'bulb'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
            <path d="M9 18h6M10 21h4" />
            <path d="M12 3a6 6 0 0 0-3.5 10.9c.5.4.8 1 .8 1.6V16h5.4v-.5c0-.6.3-1.2.8-1.6A6 6 0 0 0 12 3z" />
          </svg>
          <template v-else>{{ g.char }}</template>
        </span>
      </div>
    </div>

    <section class="py-12 text-center relative z-10">
      <div class="inline-block mb-4 px-4 py-1.5 rounded-full bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 text-sm font-medium">
        <AppIcon name="sparkles" class="w-4 h-4 inline -mt-0.5" /> 学习是一场星际旅行
      </div>
      <h1 class="text-5xl sm:text-6xl font-bold tracking-tight text-gray-900 dark:text-gray-50">
        用输出倒逼输入
      </h1>
      <p class="mt-6 text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
        一个以学习为主题的博客，记录笔记、分享方法、构建你的学习闭环。
      </p>
      <div class="mt-8 flex justify-center gap-3">
        <router-link to="/articles" class="btn-primary text-base px-6 py-2.5 inline-flex items-center gap-1.5"><AppIcon name="book" class="w-4 h-4" /> 开始阅读</router-link>
        <router-link to="/roadmaps" class="btn-ghost border border-gray-300 dark:border-gray-600 text-base px-6 py-2.5 inline-flex items-center gap-1.5"><AppIcon name="map" class="w-4 h-4" /> 学习路线</router-link>
      </div>
    </section>

    <div class="grid lg:grid-cols-3 gap-8 pb-4 relative z-10 items-start">
      <div ref="leftColRef" class="lg:col-span-2">
        <div class="flex items-center justify-between mb-4">
          <h2 class="text-xl font-bold flex items-center gap-2"><AppIcon name="file-text" class="w-5 h-5" /> 最新文章</h2>
          <router-link to="/articles" class="text-sm text-primary-600 hover:underline">全部 →</router-link>
        </div>
        <div v-if="loading" class="grid grid-cols-2 lg:grid-cols-3 gap-4">
          <div v-for="i in 4" :key="i" class="card animate-pulse">
            <div class="h-44 bg-gray-200 dark:bg-gray-700 rounded-t-xl"></div>
            <div class="p-5">
              <div class="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4 mb-2"></div>
              <div class="h-3 bg-gray-100 dark:bg-gray-800 rounded w-full"></div>
            </div>
          </div>
        </div>
        <div v-else class="grid grid-cols-2 lg:grid-cols-3 gap-4">
          <ArticleCard v-for="a in latest" :key="a.id" :article="a" />
        </div>
      </div>

      <aside ref="asideRef" class="space-y-6 lg:flex lg:flex-col lg:sticky lg:top-20 lg:h-[var(--aside-h)]"
        :style="{ '--aside-h': asideMaxHeight ? asideMaxHeight + 'px' : 'auto' }">
        <div class="card p-5 shrink-0">
          <h3 class="font-bold mb-3 flex items-center gap-2"><AppIcon name="flame" class="w-5 h-5" /> 热门文章</h3>
          <ul class="space-y-3">
            <li v-for="(a, i) in hot" :key="a.id" class="flex gap-3 items-start">
              <span class="w-6 h-6 shrink-0 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center text-xs font-bold"
                :class="i < 3 ? 'text-amber-500' : 'text-gray-400'">
                {{ i + 1 }}
              </span>
              <router-link :to="`/article/${a.slug}`" class="text-sm hover:text-primary-600 line-clamp-2">
                {{ a.title }}
              </router-link>
            </li>
          </ul>
        </div>

        <div class="card p-5 shrink-0">
          <h3 class="font-bold mb-2 flex items-center gap-2"><AppIcon name="mail" class="w-5 h-5" /> 订阅更新</h3>
          <p class="text-sm text-gray-500 dark:text-gray-400 mb-3">定期收到精选学习内容</p>
          <div class="flex gap-2">
            <input v-model="email" placeholder="your@email.com" class="input text-sm" />
            <button class="btn-primary text-sm" @click="subscribe">订阅</button>
          </div>
          <div class="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700 flex items-center justify-between text-xs">
            <span class="text-gray-500 dark:text-gray-400">也可以通过 RSS 阅读器订阅：</span>
            <a href="/rss.xml" class="text-orange-500 hover:text-orange-600 font-bold flex items-center gap-1"><AppIcon name="rss" class="w-4 h-4" /> RSS 源</a>
          </div>
        </div>

        <DailyPlan />
      </aside>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick, watch } from 'vue';
import { articleApi } from '@/api';
import ArticleCard from '@/components/ArticleCard.vue';
import DailyPlan from '@/components/DailyPlan.vue';
import AppIcon from '@/components/AppIcon.vue';
import { messageAlert } from '@/composables/useMessage';

const latest = ref([]);
const hot = ref([]);
const loading = ref(true);
const email = ref('');

// ===== 飘落的学习元素 =====
const GLYPHS = ['A', 'B', 'C', 'x', 'y', 'z', 'π', '∑', '√', '∞', '</>', '{ }', '=>', '#'];

function rand(min, max) {
  return Math.random() * (max - min) + min;
}

function createFallingGlyphs(count = 26) {
  const icons = ['book', 'bulb'];
  const items = [];
  for (let i = 0; i < count; i += 1) {
    // 每 9 个里掺 1 个 SVG 图标，其余为文字字符
    const useIcon = i % 9 === 8;
    const duration = rand(15, 30);           // 视差：各自下落速度不同
    items.push({
      id: `g-${i}`,
      char: GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
      icon: useIcon ? icons[Math.floor(Math.random() * icons.length)] : null,
      left: rand(0, 98),                     // 随机水平起始位置
      size: rand(16, 34),                    // 随机字号，形成远近层次
      opacity: rand(0.85, 1),                // 只做轻微变化，避免二次削弱颜色
      duration,
      delay: -rand(0, duration),             // 负延迟：打开页面时已铺满屏幕
      sway: rand(8, 22),                     // 水平摇摆幅度 px
      swayDuration: rand(3.5, 7),
      swayDelay: -rand(0, 7),
      spin: rand(-28, 28) * (Math.random() < 0.5 ? 1 : -1), // 自身旋转幅度
    });
  }
  return items;
}

const fallingGlyphs = createFallingGlyphs();

const leftColRef = ref(null);
const asideRef = ref(null);
const asideMaxHeight = ref(0);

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
  } catch (e) {
    messageAlert(e?.message || '首页内容加载失败，请刷新重试', { type: 'error' });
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

async function subscribe() {
  if (!email.value) return;
  await messageAlert('订阅成功！', { type: 'success' });
  email.value = '';
}
</script>

<style scoped>
/* 固定在视口最底层的漂浮装饰，不随滚动、不挡点击 */
.home-bg-floats {
  position: fixed;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  overflow: hidden;
}

.float-item {
  position: absolute;
  color: #38bdf8; /* sky-400 */
  opacity: 0.28;
  will-change: transform;
}

:global(.dark) .float-item {
  color: #7dd3fc;
  opacity: 0.18;
}

/* 纸飞机 1：左上，较大 */
.plane-1 {
  top: 14%;
  left: 6%;
  width: 104px;
  height: 104px;
  animation: float-a 14s ease-in-out infinite;
}

/* 纸飞机 2：右下偏上，较小，方向不同 */
.plane-2 {
  top: 64%;
  right: 8%;
  width: 68px;
  height: 68px;
  opacity: 0.22;
  transform: rotate(18deg);
  animation: float-b 18s ease-in-out infinite;
}

/* 虚线圆环：中右侧 */
.ring {
  top: 30%;
  right: 14%;
  width: 92px;
  height: 92px;
  opacity: 0.3;
  animation: float-c 16s ease-in-out infinite;
}

@keyframes float-a {
  0%, 100% { transform: translate3d(0, 0, 0) rotate(-4deg); }
  50%      { transform: translate3d(6px, -24px, 0) rotate(6deg); }
}

@keyframes float-b {
  0%, 100% { transform: translate3d(0, 0, 0) rotate(18deg); }
  50%      { transform: translate3d(-14px, -18px, 0) rotate(8deg); }
}

@keyframes float-c {
  0%, 100% { transform: translate3d(0, 0, 0) rotate(0deg); }
  50%      { transform: translate3d(-10px, -20px, 0) rotate(-10deg); }
}

/* 尊重系统「减少动态效果」设置 */
@media (prefers-reduced-motion: reduce) {
  .float-item { animation: none; }
}

/* ===== 飘落的学习元素（全屏、最底层、穿透点击） ===== */
.home-falling {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  z-index: -1;
  pointer-events: none;
  overflow: hidden;
}

.fall-item {
  position: absolute;
  top: -10%;
  line-height: 1;
  will-change: transform;
  animation-name: glyph-fall;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
}

.fall-inner {
  display: inline-block;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-weight: 500;
  color: rgba(59, 130, 246, 0.38);
  will-change: transform;
  animation-name: glyph-sway;
  animation-timing-function: ease-in-out;
  animation-iteration-count: infinite;
}

.fall-inner svg {
  width: 1em;
  height: 1em;
  display: block;
}

:global(.dark) .fall-inner {
  color: rgba(147, 197, 253, 0.34);
}

/* 垂直下落：从屏幕上方到屏幕下方 */
@keyframes glyph-fall {
  from { transform: translate3d(0, -10vh, 0); }
  to   { transform: translate3d(0, 110vh, 0); }
}

/* 水平正弦摇摆 + 自身旋转（用 4 段关键帧近似正弦曲线） */
@keyframes glyph-sway {
  0%   { transform: translateX(calc(var(--sway) * -1)) rotate(calc(var(--spin) * -0.25)); }
  25%  { transform: translateX(0) rotate(calc(var(--spin) * 0.15)); }
  50%  { transform: translateX(var(--sway)) rotate(calc(var(--spin) * 0.3)); }
  75%  { transform: translateX(0) rotate(calc(var(--spin) * -0.15)); }
  100% { transform: translateX(calc(var(--sway) * -1)) rotate(calc(var(--spin) * -0.25)); }
}

@media (prefers-reduced-motion: reduce) {
  .home-falling { display: none; }
}
</style>
