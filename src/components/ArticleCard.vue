<template>
  <article class="card overflow-hidden group">
    <router-link v-if="article.cover" :to="`/article/${article.slug}`" class="block relative overflow-hidden">
      <img :src="article.cover" :alt="article.title"
        class="w-full h-44 object-cover group-hover:scale-105 transition-transform duration-300" />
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
        <span>👁 {{ article.viewCount }}</span>
        <span>❤ {{ article.likeCount }}</span>
      </div>
      <div v-if="article.tags?.length" class="mt-2 flex flex-wrap gap-1.5">
        <router-link v-for="t in article.tags" :key="t.id" :to="`/tags/${t.slug}`"
          class="tag-pill">{{ t.name }}</router-link>
      </div>
    </div>
  </article>
</template>

<script setup>
import { formatDate } from '@/utils/format';
defineProps({ article: { type: Object, required: true } });
</script>
