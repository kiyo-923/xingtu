<template>
  <div class="container-page py-10 max-w-5xl">
    <!-- 用户信息头部 -->
    <div class="card p-6 relative overflow-hidden">
      <div class="absolute -top-10 -right-10 w-40 h-40 bg-gradient-to-br from-pink-300/30 to-purple-300/30 rounded-full blur-2xl"></div>
      <div class="relative flex flex-col sm:flex-row items-center sm:items-start gap-5">
        <div class="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-gradient-to-br from-primary-400 to-purple-500 grid place-items-center overflow-hidden shrink-0 shadow-lg">
          <img v-if="user?.avatar" :src="avatarSrc(user.avatar)" class="w-full h-full object-cover" />
          <span class="text-2xl sm:text-3xl font-bold text-white">{{ user?.nickname?.[0] || 'U' }}</span>
        </div>
        <div class="flex-1 text-center sm:text-left">
          <div class="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <h1 class="text-2xl font-bold">{{ user?.nickname || user?.username }}</h1>
            <span class="px-2 py-0.5 text-xs font-bold rounded-full"
              :class="roleBadgeClass">{{ roleLabel }}</span>
          </div>
          <p class="text-sm text-gray-500 mt-1">@{{ user?.username }} · {{ user?.email }}</p>
          <p v-if="user?.bio" class="mt-2 text-sm text-gray-600 dark:text-gray-300">{{ user.bio }}</p>
          <div class="mt-3 flex flex-wrap justify-center sm:justify-start gap-2 text-xs">
            <span class="px-2.5 py-1 rounded-full bg-gray-100 dark:bg-gray-800">📝 文章 {{ stats.articles }}</span>
            <span class="px-2.5 py-1 rounded-full bg-pink-100 dark:bg-pink-900/30 text-pink-600 dark:text-pink-300">❤ 点赞 {{ stats.likes }}</span>
            <span class="px-2.5 py-1 rounded-full bg-yellow-100 dark:bg-yellow-900/30 text-yellow-600 dark:text-yellow-300">⭐ 收藏 {{ stats.collections }}</span>
            <span class="px-2.5 py-1 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-300">💬 评论 {{ stats.comments }}</span>
            <router-link to="/users?tab=following" class="px-2.5 py-1 rounded-full bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-300 hover:opacity-80">👥 关注 {{ stats.following }}</router-link>
            <router-link to="/users?tab=followers" class="px-2.5 py-1 rounded-full bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-300 hover:opacity-80">❤ 粉丝 {{ stats.followers }}</router-link>
          </div>
        </div>
        <div class="flex flex-col gap-2 shrink-0">
          <router-link to="/checkin" class="btn-primary text-sm">✅ 学习打卡</router-link>
          <router-link v-if="userStore.isAuthor" to="/admin" class="btn-ghost text-sm">📝 创作后台</router-link>
        </div>
      </div>
    </div>

    <!-- Tab 切换 -->
    <div class="mt-6 flex gap-1 border-b border-gray-200 dark:border-gray-700 overflow-x-auto">
      <button v-for="t in tabs" :key="t.key" @click="active = t.key"
        class="px-4 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 transition-colors"
        :class="active === t.key
          ? '!border-primary-500 !text-primary-600'
          : 'border-transparent text-gray-500 hover:text-gray-700'">
        {{ t.label }}
      </button>
    </div>

    <!-- Tab 内容 -->
    <div class="mt-6">
      <!-- 我的作品 -->
      <div v-if="active === 'works'">
        <div v-if="loading" class="grid md:grid-cols-2 gap-4">
          <div v-for="i in 4" :key="i" class="card animate-pulse h-40"></div>
        </div>
        <div v-else-if="works.length" class="grid md:grid-cols-2 gap-4">
          <ArticleCard v-for="a in works" :key="a.id" :article="a" />
        </div>
        <EmptyState v-else icon="📝" text="还没有发布过作品，开始你的创作之旅吧">
          <router-link v-if="userStore.isAuthor" to="/admin/article/new" class="btn-primary text-sm mt-4 inline-block">去写作</router-link>
        </EmptyState>
      </div>

      <!-- 收藏 -->
      <div v-if="active === 'collections'">
        <div v-if="loading" class="grid md:grid-cols-2 gap-4">
          <div v-for="i in 4" :key="i" class="card animate-pulse h-40"></div>
        </div>
        <div v-else-if="collections.length" class="grid md:grid-cols-2 gap-4">
          <ArticleCard v-for="a in collections" :key="a.id" :article="a" />
        </div>
        <EmptyState v-else icon="⭐" text="还没有收藏的文章，去发现感兴趣的内容吧">
          <router-link to="/articles" class="btn-primary text-sm mt-4 inline-block">去逛逛</router-link>
        </EmptyState>
      </div>

      <!-- 点赞 -->
      <div v-else-if="active === 'likes'">
        <div v-if="loading" class="grid md:grid-cols-2 gap-4">
          <div v-for="i in 4" :key="i" class="card animate-pulse h-40"></div>
        </div>
        <div v-else-if="likes.length" class="grid md:grid-cols-2 gap-4">
          <ArticleCard v-for="a in likes" :key="a.id" :article="a" />
        </div>
        <EmptyState v-else icon="❤" text="还没有点赞的文章" />
      </div>

      <!-- 我的评论 -->
      <div v-else-if="active === 'comments'">
        <div v-if="loading" class="space-y-3">
          <div v-for="i in 4" :key="i" class="card animate-pulse h-24"></div>
        </div>
        <div v-else-if="comments.length" class="space-y-3">
          <div v-for="c in comments" :key="c.id" class="card p-4">
            <div class="flex items-center justify-between mb-2">
              <router-link v-if="c.Article" :to="`/article/${c.Article.slug}`"
                class="text-sm font-medium text-primary-600 hover:underline">
                📄 {{ c.Article.title }}
              </router-link>
              <span class="text-xs text-gray-400">{{ fromNow(c.createdAt) }}</span>
            </div>
            <p class="text-sm text-gray-600 dark:text-gray-300">{{ c.content }}</p>
          </div>
        </div>
        <EmptyState v-else icon="💬" text="还没有发表过评论" />
      </div>

      <!-- 设置 -->
      <div v-else-if="active === 'settings'">
        <div class="grid lg:grid-cols-2 gap-6">
          <!-- 左侧：个人资料 -->
          <div class="card p-6">
            <h3 class="font-bold mb-4 flex items-center gap-2">⚙️ 个人资料</h3>
            <div class="space-y-4">
              <div>
                <label class="block text-sm text-gray-500 mb-2">选择头像</label>
                <p class="text-xs text-gray-400 mb-3">从下方挑选默认头像，或上传你喜欢的图片 🎨</p>
                <div class="grid grid-cols-4 gap-2.5 sm:gap-3 max-w-xs">
                  <!-- 上传入口 -->
                  <button class="relative aspect-square rounded-xl overflow-hidden border-2 border-dashed border-gray-300
                                 dark:border-gray-600 hover:border-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/20
                                 transition-all grid place-items-center group"
                    :disabled="uploading" @click="triggerPick">
                    <div v-if="uploading" class="text-xs text-gray-400">上传中</div>
                    <template v-else>
                      <svg class="w-5 h-5 text-gray-400 group-hover:text-primary-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M12 12V4m0 0L8 8m4-4l4 4"/>
                      </svg>
                      <span class="text-[9px] text-gray-400 mt-0.5">上传</span>
                    </template>
                  </button>
                  <!-- 默认头像 -->
                  <button v-for="a in defaultAvatars" :key="a.path"
                    class="relative aspect-square rounded-xl overflow-hidden ring-2 ring-transparent transition-all
                           hover:scale-105"
                    :class="{ '!ring-primary-500 shadow-lg shadow-primary-500/30': currentAvatar === a.path }"
                    :disabled="changingAvatar === a.path"
                    @click="pickAvatar(a.path)">
                    <img :src="a.path" :alt="a.name" class="w-full h-full object-cover" />
                    <span v-if="currentAvatar === a.path"
                      class="absolute bottom-0 right-0 w-4 h-4 bg-primary-500 text-white text-[9px] grid place-items-center rounded-tl-lg">✓</span>
                    <span v-if="changingAvatar === a.path"
                      class="absolute inset-0 bg-black/40 text-white text-[9px] grid place-items-center">…</span>
                  </button>
                </div>
                <input ref="fileInput" type="file" accept="image/*" class="hidden" @change="onFileChange" />
              </div>
              <div>
                <label class="block text-sm text-gray-500 mb-1">昵称</label>
                <input v-model="form.nickname" class="input" placeholder="设置昵称" />
              </div>
              <div>
                <label class="block text-sm text-gray-500 mb-1">个人简介</label>
                <textarea v-model="form.bio" rows="3" class="input resize-none" placeholder="介绍一下自己吧"></textarea>
              </div>
              <button class="btn-primary" :disabled="saving" @click="saveProfile">
                {{ saving ? '保存中...' : '保存修改' }}
              </button>
            </div>
          </div>

          <!-- 右侧：创作者中心 -->
          <div class="card p-6 bg-gradient-to-br from-purple-50 via-pink-50 to-indigo-50 dark:from-gray-800 dark:via-gray-800 dark:to-gray-900 relative overflow-hidden">
            <div class="absolute -top-8 -right-8 w-32 h-32 bg-gradient-to-br from-pink-300/30 to-purple-300/30 rounded-full blur-2xl"></div>
            <div class="absolute -bottom-10 -left-10 w-32 h-32 bg-gradient-to-tr from-cyan-300/20 to-blue-300/20 rounded-full blur-2xl"></div>
            <div class="relative">
              <div class="flex items-center justify-between mb-4">
                <h3 class="font-bold flex items-center gap-2">🎨 创作者中心</h3>
                <span v-if="creator.level" class="text-xs px-2 py-1 rounded-full font-bold"
                  :class="levelBadgeClass">
                  {{ creator.level.icon }} {{ creator.level.name }}
                </span>
              </div>

              <!-- 等级进度 -->
              <div v-if="creator.level" class="mb-4 rounded-2xl bg-white/80 dark:bg-gray-900/80 backdrop-blur p-3 border border-white/60 dark:border-gray-700">
                <div class="flex items-center justify-between text-xs mb-1.5">
                  <span class="text-gray-600 dark:text-gray-300">升级进度</span>
                  <span class="font-bold text-primary-600 dark:text-primary-300">
                    {{ creator.level.progress }}{{ creator.level.next ? `/${creator.level.next}` : ' MAX' }}
                  </span>
                </div>
                <div class="h-2 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
                  <div class="h-full rounded-full bg-gradient-to-r from-pink-500 via-purple-500 to-indigo-500 transition-all duration-500"
                    :style="{ width: levelProgressPercent + '%' }"></div>
                </div>
                <div v-if="creator.level.next" class="mt-1.5 text-[10px] text-gray-500">
                  再发布 <span class="font-bold text-primary-600">{{ Math.max(0, creator.level.next - creator.level.progress) }}</span> 篇即可升级
                </div>
                <div v-else class="mt-1.5 text-[10px] text-yellow-600 dark:text-yellow-400">🏆 已达最高等级</div>
              </div>

              <!-- 核心数据 -->
              <div class="grid grid-cols-2 gap-2 mb-4">
                <div class="rounded-xl bg-white/70 dark:bg-gray-900/70 p-2.5 text-center">
                  <div class="text-xl font-bold bg-gradient-to-r from-cyan-500 to-blue-500 bg-clip-text text-transparent">{{ formatK(creator.views) }}</div>
                  <div class="text-[10px] text-gray-500">👀 总浏览</div>
                  <div class="text-[9px] text-gray-400">均 {{ creator.avgViews }}/篇</div>
                </div>
                <div class="rounded-xl bg-white/70 dark:bg-gray-900/70 p-2.5 text-center">
                  <div class="text-xl font-bold bg-gradient-to-r from-pink-500 to-rose-500 bg-clip-text text-transparent">{{ formatK(creator.likes) }}</div>
                  <div class="text-[10px] text-gray-500">❤ 总点赞</div>
                  <div class="text-[9px] text-gray-400">均 {{ creator.avgLikes }}/篇</div>
                </div>
                <div class="rounded-xl bg-white/70 dark:bg-gray-900/70 p-2.5 text-center">
                  <div class="text-xl font-bold bg-gradient-to-r from-yellow-500 to-amber-500 bg-clip-text text-transparent">{{ formatK(creator.collects) }}</div>
                  <div class="text-[10px] text-gray-500">⭐ 总收藏</div>
                </div>
                <div class="rounded-xl bg-white/70 dark:bg-gray-900/70 p-2.5 text-center">
                  <div class="text-xl font-bold bg-gradient-to-r from-indigo-500 to-purple-500 bg-clip-text text-transparent">{{ formatK(creator.comments) }}</div>
                  <div class="text-[10px] text-gray-500">💬 总评论</div>
                </div>
              </div>

              <!-- 发布趋势 -->
              <div class="mb-4 rounded-2xl bg-white/70 dark:bg-gray-900/70 p-3 border border-white/60 dark:border-gray-700">
                <div class="flex items-center justify-between mb-2">
                  <div class="text-xs font-bold text-gray-700 dark:text-gray-200">📈 近14天发布趋势</div>
                  <div class="text-[10px] text-gray-500">共 {{ totalRecentPosts }} 篇</div>
                </div>
                <div class="flex items-end justify-between gap-1 h-16">
                  <div v-for="(d, i) in creator.trend" :key="i" class="flex-1 flex flex-col items-center justify-end h-full group relative">
                    <div class="w-full rounded-t transition-all duration-300"
                      :class="d.posts > 0 ? 'bg-gradient-to-t from-pink-500 to-purple-400' : 'bg-gray-200 dark:bg-gray-700'"
                      :style="{ height: trendBarHeight(d.posts) + '%' }"></div>
                    <div class="absolute -top-5 hidden group-hover:block text-[9px] bg-gray-800 text-white rounded px-1 py-0.5 z-10 whitespace-nowrap">
                      {{ d.date }} {{ d.posts }}篇
                    </div>
                  </div>
                </div>
                <div class="flex justify-between mt-1 text-[8px] text-gray-400">
                  <span>{{ creator.trend[0]?.date }}</span>
                  <span>{{ creator.trend[6]?.date }}</span>
                  <span class="font-bold text-primary-500">今 {{ creator.trend[13]?.date }}</span>
                </div>
              </div>

              <!-- 热门作品 -->
              <div v-if="creator.topArticles?.length" class="mb-4">
                <div class="text-xs font-bold text-gray-700 dark:text-gray-200 mb-2">🔥 热门作品 Top {{ creator.topArticles.length }}</div>
                <div class="space-y-1.5">
                  <router-link v-for="(a, i) in creator.topArticles" :key="a.id" :to="`/article/${a.slug}`"
                    class="block rounded-lg bg-white/70 dark:bg-gray-900/70 p-2 hover:bg-primary-50 dark:hover:bg-primary-900/30 transition-colors">
                    <div class="flex items-center gap-2">
                      <span class="shrink-0 w-5 h-5 grid place-items-center rounded text-[10px] font-bold"
                        :class="i === 0 ? 'bg-yellow-400 text-white' : i === 1 ? 'bg-gray-400 text-white' : i === 2 ? 'bg-orange-400 text-white' : 'bg-gray-200 text-gray-500'">
                        {{ i + 1 }}
                      </span>
                      <div class="flex-1 min-w-0">
                        <div class="text-xs font-medium truncate">{{ a.title }}</div>
                        <div class="text-[9px] text-gray-500 flex gap-2 mt-0.5">
                          <span>👀 {{ a.viewCount }}</span>
                          <span>❤ {{ a.likeCount }}</span>
                          <span>💬 {{ a.commentCount }}</span>
                        </div>
                      </div>
                    </div>
                  </router-link>
                </div>
              </div>

              <!-- 成就墙 -->
              <div class="rounded-2xl bg-white/70 dark:bg-gray-900/70 p-3 border border-white/60 dark:border-gray-700">
                <div class="text-xs font-bold text-gray-700 dark:text-gray-200 mb-2">🏆 创作成就</div>
                <div class="grid grid-cols-4 gap-2">
                  <div v-for="ach in creator.achievements" :key="ach.key"
                    class="flex flex-col items-center text-center p-1.5 rounded-lg transition-all"
                    :class="ach.unlocked
                      ? 'bg-gradient-to-br from-yellow-100 to-pink-100 dark:from-yellow-900/30 dark:to-pink-900/30'
                      : 'bg-gray-100 dark:bg-gray-800 opacity-50 grayscale'">
                    <div class="text-lg">{{ ach.icon }}</div>
                    <div class="text-[9px] text-gray-600 dark:text-gray-300 mt-0.5 leading-tight">{{ ach.name }}</div>
                  </div>
                </div>
                <div class="mt-2 text-[10px] text-center text-gray-500">
                  已解锁 <span class="font-bold text-primary-600">{{ unlockedCount }}</span> / {{ creator.achievements?.length || 0 }} 项
                </div>
              </div>

              <!-- 快捷入口 -->
              <div class="mt-4 grid grid-cols-2 gap-2">
                <router-link to="/admin" class="px-3 py-2 rounded-lg text-xs text-center bg-white/70 dark:bg-gray-900/70 hover:bg-primary-50 dark:hover:bg-primary-900/30 hover:text-primary-600 transition-colors">
                  ✍️ 去写作
                </router-link>
                <router-link to="/checkin" class="px-3 py-2 rounded-lg text-xs text-center bg-white/70 dark:bg-gray-900/70 hover:bg-primary-50 dark:hover:bg-primary-900/30 hover:text-primary-600 transition-colors">
                  ✅ 学习打卡
                </router-link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, watch } from 'vue';
import { useUserStore } from '@/stores/user';
import { articleApi, commentApi, authApi, followApi } from '@/api';
import { fromNow } from '@/utils/format';
import ArticleCard from '@/components/ArticleCard.vue';
import EmptyState from '@/components/EmptyState.vue';

// 系统提供的默认头像（public/avatars）
const defaultAvatars = [
  { path: '/avatars/cat.svg', name: '小猫' },
  { path: '/avatars/dog.svg', name: '小狗' },
  { path: '/avatars/panda.svg', name: '熊猫' },
  { path: '/avatars/rabbit.svg', name: '兔子' },
  { path: '/avatars/frog.svg', name: '青蛙' },
  { path: '/avatars/penguin.svg', name: '企鹅' },
  { path: '/avatars/bear.svg', name: '小熊' },
];

// 兼容完整链接 / data / blob / 相对路径
function avatarSrc(a) {
  if (!a) return '';
  if (/^(https?:|data:|blob:|\/)/.test(a)) return a;
  return `/${a}`;
}

const userStore = useUserStore();
const user = computed(() => userStore.user);

const tabs = computed(() => [
  { key: 'works', label: '📝 我的作品' },
  { key: 'collections', label: '⭐ 我的收藏' },
  { key: 'likes', label: '❤ 我的点赞' },
  { key: 'comments', label: '💬 我的评论' },
  { key: 'settings', label: '⚙️ 账号设置' },
]);

const active = ref('works');
const loading = ref(false);
const saving = ref(false);
const changingAvatar = ref('');
const uploading = ref(false);
const fileInput = ref(null);

const collections = ref([]);
const likes = ref([]);
const comments = ref([]);
const works = ref([]);

const stats = reactive({ articles: 0, likes: 0, collections: 0, comments: 0, following: 0, followers: 0 });

// 创作者中心数据
const creator = reactive({
  total: 0, published: 0, draft: 0,
  views: 0, likes: 0, collects: 0, comments: 0,
  avgViews: 0, avgLikes: 0,
  topArticles: [], trend: [], achievements: [], level: null,
});

const form = reactive({
  nickname: '', bio: '',
});

const currentAvatar = computed(() => avatarSrc(user.value?.avatar));

const roleLabel = computed(() => {
  const map = { admin: '管理员', author: '作者', user: '用户', visitor: '访客' };
  return map[user.value?.role] || '用户';
});
const roleBadgeClass = computed(() => ({
  'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-300': user.value?.role === 'admin',
  'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-300': user.value?.role === 'author',
  'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300': !['admin', 'author'].includes(user.value?.role),
}));

// 创作者等级徽章样式
const levelBadgeClass = computed(() => {
  const color = creator.level?.color;
  const map = {
    green: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300',
    pink: 'bg-pink-100 text-pink-700 dark:bg-pink-900/40 dark:text-pink-300',
    blue: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
    purple: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300',
    yellow: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300',
  };
  return map[color] || map.green;
});

// 等级进度百分比
const levelProgressPercent = computed(() => {
  const lv = creator.level;
  if (!lv) return 0;
  if (!lv.next) return 100;
  return Math.min(100, Math.round((lv.progress / lv.next) * 100));
});

// 近14天发布总数
const totalRecentPosts = computed(() =>
  (creator.trend || []).reduce((s, d) => s + (d.posts || 0), 0)
);

// 已解锁成就数
const unlockedCount = computed(() =>
  (creator.achievements || []).filter(a => a.unlocked).length
);

// 数值格式化：1000+ → 1k
function formatK(n) {
  n = n || 0;
  if (n >= 10000) return (n / 10000).toFixed(1) + 'w';
  if (n >= 1000) return (n / 1000).toFixed(1) + 'k';
  return String(n);
}

// 趋势条形图高度百分比
function trendBarHeight(posts) {
  const max = Math.max(1, ...(creator.trend || []).map(d => d.posts));
  return posts === 0 ? 8 : Math.max(15, Math.round((posts / max) * 100));
}

// 邮箱脱敏显示：前2位 + **** + @域名
const maskedEmail = computed(() => {
  const e = user.value?.email || '';
  if (!e) return '未绑定';
  const [name, domain] = e.split('@');
  if (!domain) return e;
  const visible = name.slice(0, 2);
  return `${visible}${'•'.repeat(Math.max(2, name.length - 2))}@${domain}`;
});

async function loadTab(key) {
  loading.value = true;
  try {
    if (key === 'works') {
      const r = await articleApi.author(user.value.username, { pageSize: 50 });
      works.value = r.articles || [];
      stats.articles = r.articles?.length || 0;
    } else if (key === 'collections') {
      const r = await articleApi.myCollections({ pageSize: 20 });
      collections.value = r.list;
      stats.collections = r.total;
    } else if (key === 'likes') {
      const r = await articleApi.myLikes({ pageSize: 20 });
      likes.value = r.list;
      stats.likes = r.total;
    } else if (key === 'comments') {
      const r = await commentApi.myList();
      comments.value = r;
      stats.comments = r.length;
    }
  } finally {
    loading.value = false;
  }
}

async function loadStats() {
  try {
    const [c, l, cm, f, w] = await Promise.allSettled([
      articleApi.myCollections({ pageSize: 1 }),
      articleApi.myLikes({ pageSize: 1 }),
      commentApi.myList(),
      followApi.stats(),
      articleApi.author(user.value.username, { pageSize: 1 }),
    ]);
    if (c.status === 'fulfilled') stats.collections = c.value.total;
    if (l.status === 'fulfilled') stats.likes = l.value.total;
    if (cm.status === 'fulfilled') stats.comments = cm.value.length;
    if (f.status === 'fulfilled') {
      stats.following = f.value.followingCount;
      stats.followers = f.value.followersCount;
    }
    if (w.status === 'fulfilled') stats.articles = w.value.articles?.length || 0;
  } catch { /* noop */ }
}

// 加载创作者中心数据
async function loadCreator() {
  try {
    const r = await articleApi.creatorCenter();
    Object.assign(creator, r);
  } catch { /* noop */ }
}

async function saveProfile() {
  saving.value = true;
  try {
    const updated = await authApi.updateProfile({ nickname: form.nickname, bio: form.bio });
    userStore.user = { ...userStore.user, ...updated };
    localStorage.setItem('user', JSON.stringify(userStore.user));
    alert('保存成功');
  } catch (e) {
    alert(e?.message || '保存失败');
  } finally {
    saving.value = false;
  }
}

// 选择默认头像：点击即保存，顶栏与头部立即更新
async function pickAvatar(path) {
  if (currentAvatar.value === path || changingAvatar.value) return;
  changingAvatar.value = path;
  try {
    const updated = await authApi.updateProfile({ avatar: path });
    userStore.user = { ...userStore.user, ...updated };
    localStorage.setItem('user', JSON.stringify(userStore.user));
  } catch (e) {
    alert(e?.message || '头像更换失败');
  } finally {
    changingAvatar.value = '';
  }
}

function triggerPick() {
  fileInput.value?.click();
}

// 上传自定义头像
async function onFileChange(e) {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;
  if (!file.type.startsWith('image/')) {
    alert('请选择图片文件');
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    alert('图片大小不能超过 5MB');
    return;
  }

  uploading.value = true;
  try {
    const updated = await authApi.uploadAvatar(file);
    userStore.user = { ...userStore.user, ...updated };
    localStorage.setItem('user', JSON.stringify(userStore.user));
  } catch (err) {
    alert(err?.message || '头像上传失败');
  } finally {
    uploading.value = false;
  }
}

watch(active, (v) => {
  if (v !== 'settings') loadTab(v);
});

onMounted(() => {
  if (user.value) {
    form.nickname = user.value.nickname || '';
    form.bio = user.value.bio || '';
  }
  loadStats();
  loadCreator();
  loadTab('collections');
});
</script>
