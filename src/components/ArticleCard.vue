<template>
  <article class="glass-card overflow-hidden group">
    <router-link v-if="coverUrl" :to="`/article/${article.slug}`" class="block relative overflow-hidden bg-white/20 dark:bg-white/5">
      <img :src="coverUrl" :alt="article.title"
        class="w-full h-44 object-contain" />
      <span v-if="article.isFeatured"
        class="absolute top-3 left-3 px-2 py-1 text-xs font-bold text-white bg-primary-600 rounded-full shadow">
        精选
      </span>
    </router-link>
    <div class="p-5">
      <div class="flex items-center gap-2 mb-2">
        <span v-if="article.category" class="text-xs font-medium text-primary-600">
          {{ article.category.name }}
        </span>
        <span v-if="article.status && article.status !== 'published'"
          class="text-xs font-medium px-2 py-0.5 rounded-full"
          :class="statusBadgeClass(article.status)">
          {{ statusLabel(article.status) }}
        </span>
      </div>
      <router-link :to="`/article/${article.slug}`">
        <h3 class="font-bold text-lg group-hover:text-primary-600 line-clamp-2">
          {{ article.title }}
        </h3>
      </router-link>
      <p v-if="article.summary" class="mt-2 text-sm text-gray-500 dark:text-gray-400 line-clamp-2">
        {{ article.summary }}
      </p>
      <div class="mt-3 flex flex-wrap items-center gap-3 text-xs text-gray-400">
        <span>{{ article.author?.nickname || article.author?.username }}</span>
        <span>{{ formatDate(article.publishedAt || article.createdAt) }}</span>
        <span>{{ article.readingTime }} min</span>
        <span class="inline-flex items-center gap-1"><AppIcon name="eye" class="w-3.5 h-3.5 text-gray-400" /> {{ article.viewCount }}</span>
        <span class="inline-flex items-center gap-1"><AppIcon name="heart" class="w-3.5 h-3.5 text-gray-400" /> {{ article.likeCount }}</span>
      </div>
      <div v-if="article.tags?.length" class="mt-2 flex flex-wrap gap-1.5">
        <router-link v-for="t in article.tags" :key="t.id" :to="`/tags/${t.slug}`"
          class="tag-pill">{{ t.name }}</router-link>
      </div>
    </div>
  </article>
</template>

<script setup>
import { computed } from 'vue';
import { formatDate } from '@/utils/format';
import AppIcon from '@/components/AppIcon.vue';
const props = defineProps({ article: { type: Object, required: true } });
const coverUrl = computed(() => {
  const c = props.article?.cover;
  if (!c) return '';
  if (Array.isArray(c)) return c[0] || '';
  return c;
});

function statusLabel(s) {
  return { draft: '草稿', private: '私密', scheduled: '定时', pending: '待审核' }[s] || s;
}
function statusBadgeClass(s) {
  return {
    draft: 'bg-gray-100 text-gray-500',
    private: 'bg-amber-100 text-amber-600',
    scheduled: 'bg-blue-100 text-blue-600',
    pending: 'bg-orange-100 text-orange-600',
  }[s] || 'bg-gray-100 text-gray-500';
}
</script>

<style scoped>
/* 毛玻璃质感文章卡片 */
.glass-card {
  background: rgba(255, 255, 255, 0.7);
  -webkit-backdrop-filter: blur(12px);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.5);
  border-radius: 16px;
  box-shadow: 0 8px 32px rgba(31, 38, 135, 0.05);
  transition:
    transform 0.3s ease,
    box-shadow 0.3s ease,
    border-color 0.3s ease,
    background-color 0.3s ease;
}

.glass-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 16px 40px rgba(31, 38, 135, 0.1);
  border-color: rgba(255, 255, 255, 0.75);
}

/* 深色模式：深色半透明玻璃 + 淡白描边，避免整块发白刺眼 */
:global(.dark) .glass-card {
  background: rgba(24, 32, 46, 0.6);
  border-color: rgba(255, 255, 255, 0.08);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.28);
}

:global(.dark) .glass-card:hover {
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.38);
  border-color: rgba(255, 255, 255, 0.16);
}

/* 不支持 backdrop-filter 的浏览器回退为较实的白底，保证文字可读 */
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .glass-card { background: rgba(255, 255, 255, 0.92); }
  :global(.dark) .glass-card { background: rgba(24, 32, 46, 0.92); }
}

@media (prefers-reduced-motion: reduce) {
  .glass-card:hover { transform: none; }
}
</style>
