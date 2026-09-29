<template>
  <div v-if="loading" class="container-page py-20 text-center text-gray-400">加载中...</div>
  <div v-else-if="article" class="container-page py-10">
    <div class="fixed top-16 left-0 right-0 h-0.5 bg-gray-100 dark:bg-gray-800 z-30">
      <div class="h-full bg-primary-600 transition-all" :style="{ width: progress + '%' }"></div>
    </div>

    <div class="flex gap-8">
      <article class="flex-1 min-w-0 max-w-3xl">
        <header class="mb-8">
          <div class="flex items-center gap-2 mb-3 text-sm">
            <router-link v-if="article.category" :to="`/category/${article.category.slug}`"
              class="tag-pill">{{ article.category.name }}</router-link>
          </div>
          <h1 class="text-3xl sm:text-4xl font-bold leading-tight">{{ article.title }}</h1>
          <div class="mt-4 flex flex-wrap items-center gap-3 text-sm text-gray-500">
            <router-link :to="`/author/${article.author?.username || article.author?.id}`" class="flex items-center gap-2 hover:text-primary-600">
              <div class="w-8 h-8 rounded-full bg-primary-100 dark:bg-primary-900 grid place-items-center overflow-hidden">
                <img v-if="article.author?.avatar" :src="article.author.avatar" class="w-full h-full object-cover" />
                <span v-else class="text-primary-600 text-xs font-bold">
                  {{ article.author?.nickname?.[0] || 'U' }}
                </span>
              </div>
              <span>{{ article.author?.nickname || article.author?.username }}</span>
            </router-link>
            <span>·</span>
            <span>{{ formatDate(article.publishedAt || article.createdAt) }}</span>
            <span>·</span>
            <span>{{ article.readingTime }} 分钟阅读</span>
            <span>·</span>
            <span>👁 {{ article.viewCount }}</span>
          </div>
          <div v-if="article.tags?.length" class="mt-3 flex flex-wrap gap-1.5">
            <router-link v-for="t in article.tags" :key="t.id" :to="`/tags/${t.slug}`"
              class="tag-pill">{{ t.name }}</router-link>
          </div>
        </header>

        <div v-if="article.cover" class="mb-8 rounded-2xl overflow-hidden shadow-lg">
          <img :src="article.cover" :alt="article.title" class="w-full h-64 sm:h-80 object-cover" />
        </div>

        <div class="prose-content" :style="{ fontSize: themeStore.fontSize + 'px' }" v-html="html"></div>

        <div class="mt-10 py-6 border-t border-gray-100 dark:border-gray-800 flex flex-wrap gap-3 justify-center">
          <button class="btn-ghost border border-gray-200 dark:border-gray-700"
            :class="{ '!text-primary-600 !border-primary-300': liked }"
            @click="toggleLike">❤ {{ article.likeCount }}</button>
          <button class="btn-ghost border border-gray-200 dark:border-gray-700"
            :class="{ '!text-yellow-600 !border-yellow-300': collected }"
            @click="toggleCollect">⭐ 收藏</button>
          <!-- 社交分享按钮 -->
          <a :href="shareLinks.weibo" target="_blank" class="btn-ghost border border-gray-200 dark:border-gray-700 hover:!text-red-500 hover:!border-red-300" title="分享到微博">📢 微博</a>
          <a :href="shareLinks.qq" target="_blank" class="btn-ghost border border-gray-200 dark:border-gray-700 hover:!text-sky-500 hover:!border-sky-300" title="分享到QQ">💬 QQ</a>
          <a :href="shareLinks.twitter" target="_blank" class="btn-ghost border border-gray-200 dark:border-gray-700 hover:!text-sky-400 hover:!border-sky-300" title="分享到Twitter">🐦 Twitter</a>
          <button class="btn-ghost border border-gray-200 dark:border-gray-700" @click="copyLink">🔗 复制链接</button>
        </div>

        <!-- 上一篇 / 下一篇 -->
        <nav v-if="prev || next" class="mt-8 grid sm:grid-cols-2 gap-4">
          <router-link v-if="prev" :to="`/article/${prev.slug}`"
            class="card p-4 hover:border-primary-300 group flex items-center gap-3">
            <span class="text-2xl shrink-0">←</span>
            <div class="min-w-0">
              <p class="text-xs text-gray-400">上一篇</p>
              <p class="text-sm font-medium group-hover:text-primary-600 truncate">{{ prev.title }}</p>
            </div>
          </router-link>
          <div v-else></div>
          <router-link v-if="next" :to="`/article/${next.slug}`"
            class="card p-4 hover:border-primary-300 group flex items-center gap-3 text-right sm:flex-row-reverse">
            <span class="text-2xl shrink-0">→</span>
            <div class="min-w-0">
              <p class="text-xs text-gray-400">下一篇</p>
              <p class="text-sm font-medium group-hover:text-primary-600 truncate">{{ next.title }}</p>
            </div>
          </router-link>
        </nav>

        <section v-if="related.length" class="mt-10">
          <h2 class="text-xl font-bold mb-4 flex items-center gap-2">
            <span>📖</span> 相关文章
          </h2>
          <div class="grid sm:grid-cols-2 gap-4">
            <router-link v-for="r in related" :key="r.id" :to="`/article/${r.slug}`"
              class="card p-4 flex gap-3 hover:border-primary-300 group">
              <div class="w-20 h-20 rounded-lg overflow-hidden shrink-0 bg-gray-100 dark:bg-gray-700">
                <img v-if="r.cover" :src="r.cover" :alt="r.title" class="w-full h-full object-cover" />
                <span v-else class="w-full h-full grid place-items-center text-2xl">📄</span>
              </div>
              <div class="min-w-0">
                <h3 class="font-medium text-sm group-hover:text-primary-600 line-clamp-2">{{ r.title }}</h3>
                <p v-if="r.summary" class="mt-1 text-xs text-gray-500 line-clamp-2">{{ r.summary }}</p>
                <p class="mt-1 text-xs text-gray-400">👁 {{ r.viewCount }}</p>
              </div>
            </router-link>
          </div>
        </section>

        <CommentSection :article-id="article.id" />
      </article>

      <aside class="hidden xl:block w-56 shrink-0">
        <TableOfContents :html="html" />
      </aside>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue';
import { useRoute } from 'vue-router';
import { articleApi } from '@/api';
import { renderMarkdown } from '@/utils/markdown';
import { formatDate } from '@/utils/format';
import { useUserStore } from '@/stores/user';
import { useThemeStore } from '@/stores/theme';
import CommentSection from '@/components/CommentSection.vue';
import TableOfContents from '@/components/TableOfContents.vue';

const route = useRoute();
const userStore = useUserStore();
const themeStore = useThemeStore();

const article = ref(null);
const related = ref([]);
const prev = ref(null);
const next = ref(null);
const loading = ref(true);
const html = ref('');
const liked = ref(false);
const collected = ref(false);
const progress = ref(0);

// 社交分享链接
const shareLinks = computed(() => {
  const url = encodeURIComponent(window.location.href);
  const title = encodeURIComponent(article.value?.title || '星途');
  return {
    weibo: `https://service.weibo.com/share/share.php?url=${url}&title=${title}`,
    qq: `https://connect.qq.com/widget/shareqq/index.html?url=${url}&title=${title}`,
    twitter: `https://twitter.com/intent/tweet?url=${url}&text=${title}`,
  };
});

const fetchData = async () => {
  loading.value = true;
  try {
    const data = await articleApi.detail(route.params.idOrSlug);
    article.value = data.article;
    related.value = data.related || [];
    prev.value = data.prev || null;
    next.value = data.next || null;
    html.value = renderMarkdown(data.article.content || '');
    // SEO meta 标签
    const a = data.article;
    document.title = `${a.title} - 星途`;
    setMeta('description', a.summary || a.content?.slice(0, 150));
    setMeta('keywords', a.tags?.map(t => t.name).join(',') || a.title);
    setMeta('og:title', a.title, 'property');
    setMeta('og:description', a.summary || '', 'property');
    setMeta('og:type', 'article', 'property');
  } finally {
    loading.value = false;
  }
};

function setMeta(name, content, attr = 'name') {
  let el = document.querySelector(`meta[${attr}="${name}"]`);
  if (!el) { el = document.createElement('meta'); el.setAttribute(attr, name); document.head.appendChild(el); }
  el.setAttribute('content', content || '');
}

async function toggleLike() {
  if (!userStore.isLoggedIn) return alert('请先登录');
  const res = await articleApi.like(article.value.id);
  liked.value = res.liked;
  article.value.likeCount = res.likeCount;
}

async function toggleCollect() {
  if (!userStore.isLoggedIn) return alert('请先登录');
  const res = await articleApi.collect(article.value.id);
  collected.value = res.collected;
}

function copyLink() {
  navigator.clipboard.writeText(window.location.href).then(() => {
    alert('链接已复制，去分享给朋友吧！');
  });
}

function onScroll() {
  const h = document.documentElement;
  const p = (h.scrollTop / (h.scrollHeight - h.clientHeight)) * 100;
  progress.value = Math.min(100, Math.max(0, p));
}

onMounted(() => {
  fetchData();
  window.addEventListener('scroll', onScroll);
});
onUnmounted(() => window.removeEventListener('scroll', onScroll));
watch(() => route.params.idOrSlug, fetchData);
</script>