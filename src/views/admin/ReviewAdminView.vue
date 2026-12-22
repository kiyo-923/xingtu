<template>
  <div>
    <h2 class="font-bold text-lg mb-4 flex items-center gap-2"><AppIcon name="shield-check" class="w-5 h-5" /> 审核中心</h2>

    <div class="flex gap-2 mb-4">
      <button class="px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-1.5"
        :class="tab === 'articles' ? 'bg-primary-600 text-white' : 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700'"
        @click="tab = 'articles'"><AppIcon name="file-text" class="w-4 h-4" /> 待审文章（{{ articleTotal }}）</button>
      <button class="px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-1.5"
        :class="tab === 'comments' ? 'bg-primary-600 text-white' : 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700'"
        @click="tab = 'comments'"><AppIcon name="chat" class="w-4 h-4" /> 待审评论（{{ commentTotal }}）</button>
    </div>

    <!-- 待审文章 -->
    <div v-if="tab === 'articles'">
      <div v-if="!articles.length" class="card p-8 text-center text-gray-400 text-sm">暂无待审核文章</div>
      <div v-else class="space-y-4">
        <div v-for="a in articles" :key="a.id" class="card p-5">
          <div class="flex items-start gap-4">
            <img v-if="a.cover" :src="a.cover" class="w-20 h-14 rounded-lg object-cover shrink-0" />
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-2">
                <h3 class="font-bold truncate">{{ a.title }}</h3>
                <span v-if="a.category" class="px-2 py-0.5 text-xs rounded-full bg-primary-50 text-primary-600">{{ a.category.name }}</span>
              </div>
              <p class="mt-1 text-sm text-gray-500 line-clamp-2">{{ a.summary || a.content?.slice(0, 100) }}</p>
              <p class="mt-2 text-xs text-gray-400">
                作者：{{ a.author?.nickname || a.author?.username }} · 提交于 {{ formatDate(a.createdAt) }}
              </p>
            </div>
          </div>
          <div class="mt-4 flex gap-3">
            <button class="btn-primary text-sm flex items-center gap-1" @click="approveArticle(a)"><AppIcon name="check" class="w-4 h-4" /> 通过并发布</button>
            <button class="btn-ghost border border-red-200 text-red-500 text-sm hover:bg-red-50 flex items-center gap-1" @click="rejectArticle(a)"><AppIcon name="x" class="w-4 h-4" /> 退回草稿</button>
            <router-link :to="`/article/${a.slug || a.id}`" target="_blank" class="text-sm text-gray-500 hover:text-primary-600 self-center">预览</router-link>
          </div>
        </div>
      </div>
    </div>

    <!-- 待审评论 -->
    <div v-else>
      <div v-if="!comments.length" class="card p-8 text-center text-gray-400 text-sm">暂无待审核评论</div>
      <div v-else class="space-y-4">
        <div v-for="c in comments" :key="c.id" class="card p-5">
          <div class="flex items-start gap-3">
            <img :src="c.user?.avatar" class="w-9 h-9 rounded-full object-cover shrink-0" />
            <div class="flex-1 min-w-0">
              <div class="flex items-center gap-2">
                <span class="font-medium text-sm">{{ c.user?.nickname || c.user?.username }}</span>
                <span class="text-xs text-gray-400">在《{{ c.Article?.title || '未知文章' }}》下评论</span>
                <span class="text-xs text-gray-400 ml-auto">{{ formatDate(c.createdAt) }}</span>
              </div>
              <p class="mt-2 text-sm text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-800 rounded-lg p-3">{{ c.content }}</p>
              <div class="mt-3 flex gap-3">
                <button class="btn-primary text-sm flex items-center gap-1" @click="approveComment(c)"><AppIcon name="check" class="w-4 h-4" /> 通过</button>
                <button class="btn-ghost border border-red-200 text-red-500 text-sm hover:bg-red-50 flex items-center gap-1" @click="rejectComment(c)"><AppIcon name="x" class="w-4 h-4" /> 拒绝</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue';
import { adminApi } from '@/api';
import { messagePrompt } from '@/composables/useMessage';
import AppIcon from '@/components/AppIcon.vue';

const tab = ref('articles');
const articles = ref([]);
const comments = ref([]);
const articleTotal = ref(0);
const commentTotal = ref(0);

function formatDate(d) {
  if (!d) return '';
  return new Date(d).toLocaleString('zh-CN');
}

async function loadArticles() {
  const res = await adminApi.pendingArticles({ pageSize: 50 });
  articles.value = res.list || [];
  articleTotal.value = res.total || 0;
}

async function loadComments() {
  const res = await adminApi.pendingComments({ pageSize: 50 });
  comments.value = res.list || [];
  commentTotal.value = res.total || 0;
}

async function approveArticle(a) {
  await adminApi.moderateArticle(a.id, { action: 'approve' });
  loadArticles();
}

async function rejectArticle(a) {
  const reason = await messagePrompt('请输入退回原因（可选）：');
  if (reason === null) return;
  await adminApi.moderateArticle(a.id, { action: 'reject', reason });
  loadArticles();
}

async function approveComment(c) {
  await adminApi.moderateComment(c.id, 'approve');
  loadComments();
}

async function rejectComment(c) {
  await adminApi.moderateComment(c.id, 'reject');
  loadComments();
}

watch(tab, (t) => {
  if (t === 'articles') loadArticles();
  else loadComments();
});

onMounted(() => {
  loadArticles();
  loadComments();
});
</script>
