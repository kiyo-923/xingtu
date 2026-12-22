<template>
  <div>
    <!-- 管理员看板 -->
    <template v-if="isAdmin">
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="card p-5">
          <div class="text-sm text-gray-500 flex items-center gap-1.5"><AppIcon name="users" class="w-4 h-4" /> 注册用户</div>
          <div class="mt-2 text-3xl font-bold text-primary-600">{{ board.users.total }}</div>
          <div class="mt-1 text-xs text-gray-400">近7天 +{{ board.users.weekNew }} · 封禁 {{ board.users.banned }}</div>
        </div>
        <div class="card p-5">
          <div class="text-sm text-gray-500 flex items-center gap-1.5"><AppIcon name="file-text" class="w-4 h-4" /> 文章总数</div>
          <div class="mt-2 text-3xl font-bold text-green-600">{{ board.articles.total }}</div>
          <div class="mt-1 text-xs text-gray-400">已发布 {{ board.articles.published }} · 待审 {{ board.articles.pending }}</div>
        </div>
        <div class="card p-5">
          <div class="text-sm text-gray-500 flex items-center gap-1.5"><AppIcon name="chat" class="w-4 h-4" /> 评论总数</div>
          <div class="mt-2 text-3xl font-bold text-amber-600">{{ board.comments.total }}</div>
          <div class="mt-1 text-xs text-gray-400">待审核 {{ board.comments.pending }}</div>
        </div>
        <div class="card p-5">
          <div class="text-sm text-gray-500 flex items-center gap-1.5"><AppIcon name="flame" class="w-4 h-4" /> 互动数据</div>
          <div class="mt-2 text-3xl font-bold text-red-500">{{ board.engagement.views }}</div>
          <div class="mt-1 text-xs text-gray-400">浏览 · {{ board.engagement.likes }} 赞 · {{ board.engagement.collects }} 收藏</div>
        </div>
      </div>

      <div class="mt-6 card p-6">
        <h2 class="font-bold mb-4">快捷操作</h2>
        <div class="flex flex-wrap gap-3">
          <router-link to="/admin/review" class="btn-primary inline-flex items-center gap-1.5"><AppIcon name="shield-check" class="w-4 h-4" /> 审核中心（待审 {{ board.articles.pending + board.comments.pending }}）</router-link>
          <router-link to="/admin/users" class="btn-ghost border border-gray-200 dark:border-gray-700 inline-flex items-center gap-1.5"><AppIcon name="users" class="w-4 h-4" /> 用户管理</router-link>
          <router-link to="/admin/article/new" class="btn-ghost border border-gray-200 dark:border-gray-700 inline-flex items-center gap-1.5"><AppIcon name="pen" class="w-4 h-4" /> 写下笔记</router-link>
          <router-link to="/admin/articles" class="btn-ghost border border-gray-200 dark:border-gray-700 inline-flex items-center gap-1.5"><AppIcon name="file-text" class="w-4 h-4" /> 文章管理</router-link>
          <router-link to="/admin/comments" class="btn-ghost border border-gray-200 dark:border-gray-700 inline-flex items-center gap-1.5"><AppIcon name="chat" class="w-4 h-4" /> 评论管理</router-link>
        </div>
      </div>

      <div class="mt-6 grid lg:grid-cols-2 gap-6">
        <!-- 最新注册用户 -->
        <div class="card p-6">
          <div class="flex items-center justify-between mb-4">
            <h2 class="font-bold">最新注册用户</h2>
            <router-link to="/admin/users" class="text-sm text-primary-600 hover:underline">全部用户 →</router-link>
          </div>
          <div class="space-y-3">
            <div v-for="u in board.latestUsers" :key="u.id" class="flex items-center gap-3">
              <img :src="u.avatar" class="w-9 h-9 rounded-full object-cover" />
              <div class="flex-1 min-w-0">
                <p class="text-sm font-medium truncate">{{ u.nickname || u.username }}</p>
                <p class="text-xs text-gray-400">@{{ u.username }} · {{ formatDate(u.createdAt) }}</p>
              </div>
              <span class="px-2 py-0.5 text-xs rounded-full" :class="roleClass(u.role)">{{ roleLabel(u.role) }}</span>
              <span v-if="u.status === 'banned'" class="px-2 py-0.5 text-xs rounded-full bg-red-100 text-red-500">已封禁</span>
            </div>
            <p v-if="!board.latestUsers.length" class="text-sm text-gray-400 text-center py-4">暂无数据</p>
          </div>
        </div>

        <!-- 最新文章 -->
        <div class="card p-6">
          <div class="flex items-center justify-between mb-4">
            <h2 class="font-bold">最新文章</h2>
            <router-link to="/admin/articles" class="text-sm text-primary-600 hover:underline">文章管理 →</router-link>
          </div>
          <div class="space-y-3">
            <div v-for="a in board.latestArticles" :key="a.id" class="flex items-center gap-3">
              <div class="flex-1 min-w-0">
                <p class="text-sm font-medium truncate">{{ a.title }}</p>
                <p class="text-xs text-gray-400 inline-flex items-center gap-1">{{ a.author?.nickname || a.author?.username }} · <AppIcon name="eye" class="w-3.5 h-3.5" /> {{ a.viewCount }} · <AppIcon name="heart" class="w-3.5 h-3.5" /> {{ a.likeCount }}</p>
              </div>
              <span class="px-2 py-0.5 text-xs rounded-full shrink-0" :class="statusClass(a.status)">{{ statusLabel(a.status) }}</span>
            </div>
            <p v-if="!board.latestArticles.length" class="text-sm text-gray-400 text-center py-4">暂无数据</p>
          </div>
        </div>
      </div>
    </template>

    <!-- 普通用户看板（原有统计 + 待审核提醒） -->
    <template v-else>
      <!-- 待审核文章提醒条 -->
      <div v-if="myPending > 0" class="card p-4 mb-4 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800">
        <div class="flex items-center gap-3">
          <div class="text-orange-400"><AppIcon name="clock" class="w-6 h-6" /></div>
          <div class="flex-1">
            <p class="font-bold text-orange-700 dark:text-orange-300">你有 {{ myPending }} 篇文章正在等待管理员审核</p>
            <p class="text-xs text-orange-600 dark:text-orange-400 mt-0.5">通过后会自动发布，也可以编辑修改内容后重新提交</p>
          </div>
          <router-link to="/admin/articles?filter=pending" class="text-sm text-orange-700 dark:text-orange-300 hover:underline shrink-0">去查看 →</router-link>
        </div>
      </div>

      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div v-for="s in stats" :key="s.label" class="card p-5">
          <div class="text-sm text-gray-500">{{ s.label }}</div>
          <div class="mt-2 text-3xl font-bold" :class="s.color">{{ s.value }}</div>
          <div v-if="s.extra" class="mt-1 text-xs" :class="s.extraColor">{{ s.extra }}</div>
        </div>
      </div>
      <div class="mt-6 card p-6">
        <h2 class="font-bold mb-4">快捷操作</h2>
        <div class="flex flex-wrap gap-3">
          <router-link to="/admin/article/new" class="btn-primary inline-flex items-center gap-1.5"><AppIcon name="pen" class="w-4 h-4" /> 写下笔记</router-link>
          <router-link to="/admin/articles" class="btn-ghost border border-gray-200 dark:border-gray-700 inline-flex items-center gap-1.5"><AppIcon name="file-text" class="w-4 h-4" /> 文章列表</router-link>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { articleApi, adminApi } from '@/api';
import { useUserStore } from '@/stores/user';
import AppIcon from '@/components/AppIcon.vue';

const userStore = useUserStore();
const isAdmin = computed(() => userStore.user?.role === 'admin');

const board = ref({
  users: { total: 0, weekNew: 0, banned: 0 },
  articles: { total: 0, published: 0, pending: 0 },
  comments: { total: 0, pending: 0 },
  engagement: { views: 0, likes: 0, collects: 0 },
  latestUsers: [],
  latestArticles: [],
});

const stats = ref([
  { label: '文章总数', value: 0, color: 'text-primary-600', extra: '', extraColor: '' },
  { label: '总浏览量', value: 0, color: 'text-green-600', extra: '', extraColor: '' },
  { label: '总点赞数', value: 0, color: 'text-red-500', extra: '', extraColor: '' },
  { label: '总评论数', value: 0, color: 'text-yellow-600', extra: '', extraColor: '' },
]);

const myPending = ref(0);

function formatDate(d) {
  if (!d) return '';
  return new Date(d).toLocaleDateString('zh-CN');
}

function roleLabel(r) {
  return { admin: '管理员', author: '作者', user: '用户', visitor: '访客' }[r] || r;
}

function roleClass(r) {
  return {
    admin: 'bg-red-100 text-red-500',
    author: 'bg-purple-100 text-purple-500',
    user: 'bg-blue-100 text-blue-500',
    visitor: 'bg-gray-100 text-gray-500',
  }[r] || 'bg-gray-100 text-gray-500';
}

function statusLabel(s) {
  return { published: '已发布', draft: '草稿', pending: '待审核', private: '私密', scheduled: '定时' }[s] || s;
}

function statusClass(s) {
  return {
    published: 'bg-green-100 text-green-600',
    draft: 'bg-gray-100 text-gray-500',
    pending: 'bg-amber-100 text-amber-600',
    private: 'bg-blue-100 text-blue-500',
    scheduled: 'bg-purple-100 text-purple-500',
  }[s] || 'bg-gray-100 text-gray-500';
}

onMounted(async () => {
  if (isAdmin.value) {
    board.value = await adminApi.stats();
  } else {
    const data = await articleApi.myList({ pageSize: 100 });
    stats.value[0].value = data.total;
    stats.value[1].value = data.list.reduce((s, a) => s + (a.viewCount || 0), 0);
    stats.value[2].value = data.list.reduce((s, a) => s + (a.likeCount || 0), 0);
    stats.value[3].value = data.list.reduce((s, a) => s + (a.commentCount || 0), 0);
    myPending.value = data.list.filter(a => a.status === 'pending').length;
    // 在"文章总数"卡片底部加一行小字：如果有 pending 文章就显示
    if (myPending.value > 0) {
      stats.value[0].extra = `其中 ${myPending.value} 篇待审核`;
      stats.value[0].extraColor = 'text-orange-500';
    }
  }
});
</script>
