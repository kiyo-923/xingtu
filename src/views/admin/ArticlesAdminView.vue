<template>
  <div>
    <!-- 顶部统计卡片 -->
    <div class="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
      <div class="card p-4">
        <AppIcon name="file-text" class="w-8 h-8 mb-1 text-gray-400" />
        <div class="text-2xl font-bold text-primary-600">{{ stats.total }}</div>
        <div class="text-xs text-gray-400">总文章数</div>
      </div>
      <div class="card p-4">
        <AppIcon name="check-circle" class="w-8 h-8 mb-1 text-gray-400" />
        <div class="text-2xl font-bold text-green-600">{{ stats.published }}</div>
        <div class="text-xs text-gray-400">已发布</div>
      </div>
      <div class="card p-4">
        <AppIcon name="clock" class="w-8 h-8 mb-1 text-gray-400" />
        <div class="text-2xl font-bold text-orange-600">{{ stats.pending || 0 }}</div>
        <div class="text-xs text-gray-400">待审核</div>
      </div>
      <div class="card p-4">
        <AppIcon name="pen" class="w-8 h-8 mb-1 text-gray-400" />
        <div class="text-2xl font-bold text-amber-600">{{ stats.draft }}</div>
        <div class="text-xs text-gray-400">草稿</div>
      </div>
      <div class="card p-4">
        <AppIcon name="eye" class="w-8 h-8 mb-1 text-gray-400" />
        <div class="text-2xl font-bold text-blue-600">{{ stats.views }}</div>
        <div class="text-xs text-gray-400">总浏览</div>
      </div>
    </div>

    <div class="flex justify-between items-center mb-4 gap-3 flex-wrap">
      <h2 class="text-xl font-bold flex items-center gap-2"><AppIcon name="book" class="w-5 h-5" /> 我的文章</h2>
      <div class="flex items-center gap-2">
        <!-- 状态筛选器 -->
        <div class="flex items-center gap-1 text-xs">
          <button v-for="f in filters" :key="f.value" @click="activeFilter = f.value; clear()"
            class="px-2.5 py-1 rounded-full transition-colors"
            :class="activeFilter === f.value
              ? 'bg-primary-600 text-white'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'">
            {{ f.label }}
          </button>
        </div>
        <router-link to="/admin/article/new" class="btn-primary text-sm flex items-center gap-1">
          <AppIcon name="pen" class="w-4 h-4" /> 新建文章
        </router-link>
      </div>
    </div>

    <BatchBar v-if="selected.length" :count="selected.length" @clear="clear" @confirm="removeSelected" />

    <!-- 文章列表 -->
    <div v-if="loading" class="space-y-3">
      <div v-for="i in 3" :key="i" class="card p-4 animate-pulse h-24"></div>
    </div>

    <div v-else-if="filteredList.length" class="space-y-3">
      <div v-for="a in filteredList" :key="a.id"
        class="card p-4 hover:shadow-md transition-shadow relative">
        <label class="absolute top-2 left-2 z-10 flex items-center justify-center w-6 h-6 rounded-full bg-white/85 dark:bg-gray-800/85 shadow-sm ring-1 ring-gray-200 dark:ring-gray-600">
          <input type="checkbox" :checked="isSelected(a)" @change="toggle(a)"
            class="accent-primary-600 w-4 h-4 cursor-pointer" />
        </label>
        <div class="flex items-start gap-4">
          <!-- 封面 -->
          <div class="w-20 h-20 rounded-lg bg-gray-100 dark:bg-gray-800 overflow-hidden shrink-0">
            <img v-if="a.cover" :src="a.cover" class="w-full h-full object-cover" />
            <div v-else class="w-full h-full grid place-items-center text-gray-300"><AppIcon name="file-text" class="w-8 h-8" /></div>
          </div>

          <!-- 信息 -->
          <div class="flex-1 min-w-0">
            <div class="flex items-center gap-2 mb-1">
              <router-link :to="`/article/${a.slug}`"
                class="font-bold hover:text-primary-600 truncate">{{ a.title }}</router-link>
              <span class="tag-pill text-xs shrink-0" :class="statusClass(a.status)">{{ statusLabel(a.status) }}</span>
            </div>
            <div class="flex items-center gap-4 text-xs text-gray-400 mb-2 flex-wrap">
              <span class="flex items-center gap-1"><AppIcon name="eye" class="w-3.5 h-3.5" /> {{ a.viewCount || 0 }} 浏览</span>
              <span class="flex items-center gap-1"><AppIcon name="heart" class="w-3.5 h-3.5" /> {{ a.likeCount || 0 }} 点赞</span>
              <span class="flex items-center gap-1"><AppIcon name="star" class="w-3.5 h-3.5" /> {{ a.collectCount || 0 }} 收藏</span>
              <span class="flex items-center gap-1"><AppIcon name="chat" class="w-3.5 h-3.5" /> {{ a.commentCount || 0 }} 评论</span>
            </div>
            <!-- 操作 -->
            <div class="flex items-center gap-3">
              <router-link :to="`/admin/article/${a.id}/edit`"
                class="text-xs text-primary-600 hover:underline flex items-center gap-1"><AppIcon name="edit" class="w-3.5 h-3.5" /> 编辑</router-link>
              <!-- 待审核状态：管理员可直接进审核中心，普通用户提示"等待中" -->
              <template v-if="a.status === 'pending'">
                <router-link v-if="isAdmin" to="/admin/review"
                  class="text-xs text-orange-500 hover:underline flex items-center gap-1"><AppIcon name="clock" class="w-3.5 h-3.5" /> 去审核</router-link>
                <span v-else class="text-xs text-orange-500 flex items-center gap-1" title="文章已提交，等待管理员审核通过后会自动发布"><AppIcon name="clock" class="w-3.5 h-3.5" /> 等待审核中</span>
              </template>
              <button class="text-xs text-red-500 hover:underline flex items-center gap-1" @click="remove(a.id)"><AppIcon name="trash" class="w-3.5 h-3.5" /> 删除</button>
              <button class="text-xs text-gray-500 hover:underline flex items-center gap-1" @click="toggleComments(a)">
                <AppIcon name="chat" class="w-3.5 h-3.5" /> {{ expandedComments[a.id] ? '收起评论' : `查看评论 (${a.commentCount || 0})` }}
              </button>
              <button class="text-xs text-blue-500 hover:underline flex items-center gap-1" @click="toggleDetail(a)">
                <AppIcon name="clipboard" class="w-3.5 h-3.5" /> {{ expandedDetail[a.id] ? '收起详情' : '查看详情' }}
              </button>
            </div>
          </div>
        </div>

        <!-- 详情展开区 -->
        <div v-if="expandedDetail[a.id]" class="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700 space-y-3">
          <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div class="p-2 rounded-lg bg-gray-50 dark:bg-gray-800/50">
              <p class="text-xs text-gray-400 flex items-center gap-1"><AppIcon name="folder" class="w-3.5 h-3.5" /> 分类</p>
              <p class="text-sm font-medium">{{ a.category?.name || '未分类' }}</p>
            </div>
            <div class="p-2 rounded-lg bg-gray-50 dark:bg-gray-800/50">
              <p class="text-xs text-gray-400 flex items-center gap-1"><AppIcon name="clock" class="w-3.5 h-3.5" /> 发布时间</p>
              <p class="text-sm font-medium">{{ a.publishedAt ? formatDate(a.publishedAt) : '未发布' }}</p>
            </div>
            <div class="p-2 rounded-lg bg-gray-50 dark:bg-gray-800/50">
              <p class="text-xs text-gray-400 flex items-center gap-1"><AppIcon name="heart" class="w-3.5 h-3.5" /> 点赞</p>
              <p class="text-sm font-medium">{{ a.likeCount || 0 }}</p>
            </div>
            <div class="p-2 rounded-lg bg-gray-50 dark:bg-gray-800/50">
              <p class="text-xs text-gray-400 flex items-center gap-1"><AppIcon name="star" class="w-3.5 h-3.5" /> 收藏</p>
              <p class="text-sm font-medium">{{ a.collectCount || 0 }}</p>
            </div>
          </div>
          <div v-if="a.tags?.length">
            <p class="text-xs text-gray-400 mb-1 flex items-center gap-1"><AppIcon name="tag" class="w-3.5 h-3.5" /> 标签</p>
            <div class="flex flex-wrap gap-1.5">
              <span v-for="t in a.tags" :key="t.id" class="tag-pill">{{ t.name }}</span>
            </div>
          </div>
          <div>
            <p class="text-xs text-gray-400 mb-1 flex items-center gap-1"><AppIcon name="file-text" class="w-3.5 h-3.5" /> 内容预览</p>
            <div class="p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50 text-sm text-gray-600 dark:text-gray-300 max-h-60 overflow-y-auto whitespace-pre-wrap break-words leading-relaxed">{{ contentPreview(a.content) }}</div>
          </div>
        </div>

        <!-- 评论展开区 -->
        <div v-if="expandedComments[a.id]" class="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700">
          <div v-if="a._commentsLoading" class="text-sm text-gray-400 text-center py-4">加载评论中...</div>
          <div v-else-if="a._comments?.length" class="space-y-3">
            <div v-for="c in a._comments" :key="c.id"
              class="flex items-start gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50">
              <div class="w-8 h-8 rounded-full bg-primary-100 dark:bg-primary-900 grid place-items-center overflow-hidden shrink-0">
                <img v-if="c.user?.avatar" :src="c.user.avatar" class="w-full h-full object-cover" />
                <span v-else class="text-primary-600 text-xs font-bold">{{ c.user?.nickname?.[0] || 'U' }}</span>
              </div>
              <div class="flex-1 min-w-0">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-sm font-medium">{{ c.user?.nickname || c.user?.username }}</span>
                  <div class="flex items-center gap-2">
                    <span class="text-xs text-gray-400">{{ fromNow(c.createdAt) }}</span>
                    <button class="text-xs text-red-500 hover:underline" @click="deleteComment(a, c)">删除</button>
                  </div>
                </div>
                <p class="text-sm text-gray-600 dark:text-gray-300 mt-1 break-words">{{ c.content }}</p>
              </div>
            </div>
          </div>
          <div v-else class="text-sm text-gray-400 text-center py-4">暂无评论</div>
        </div>
      </div>
    </div>

    <div v-else class="card p-12 text-center">
      <AppIcon name="pen" class="w-16 h-16 mx-auto mb-4 text-gray-300" />
      <p class="text-gray-400 mb-4">还没有发布过文章</p>
      <router-link to="/admin/article/new" class="btn-primary inline-flex items-center gap-1"><AppIcon name="pen" class="w-4 h-4" /> 开始创作</router-link>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { articleApi, commentApi } from '@/api';
import { fromNow, formatDate } from '@/utils/format';
import { messageAlert, messageConfirm } from '@/composables/useMessage';
import { useSelection } from '@/composables/useSelection';
import BatchBar from '@/components/BatchBar.vue';
import { useUserStore } from '@/stores/user';
import AppIcon from '@/components/AppIcon.vue';

const userStore = useUserStore();
const isAdmin = computed(() => userStore.user?.role === 'admin');

const list = ref([]);
const loading = ref(false);
const stats = ref({ total: 0, published: 0, draft: 0, pending: 0, views: 0 });
const expandedComments = ref({});
const expandedDetail = ref({});
const { selected, isSelected, toggle, toggleAll, clear, allSelected } = useSelection();

// 状态筛选器
const filters = [
  { label: '全部', value: 'all' },
  { label: '已发布', value: 'published' },
  { label: '待审核', value: 'pending' },
  { label: '草稿', value: 'draft' },
];
const activeFilter = ref('all');
const filteredList = computed(() => {
  if (activeFilter.value === 'all') return list.value;
  // draft 把 scheduled 也算进去
  if (activeFilter.value === 'draft') {
    return list.value.filter(a => a.status === 'draft' || a.status === 'scheduled');
  }
  return list.value.filter(a => a.status === activeFilter.value);
});

function toggleDetail(a) {
  if (expandedDetail.value[a.id]) {
    delete expandedDetail.value[a.id];
    return;
  }
  expandedDetail.value[a.id] = true;
}

function contentPreview(c) {
  if (!c) return '（无内容）';
  return c
    .replace(/```[\s\S]*?```/g, '［代码块］')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '［图片］')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#*_>`~]+/g, '')
    .trim();
}

async function load() {
  loading.value = true;
  try {
    const data = await articleApi.myList({ pageSize: 50, mine: 1 });
    list.value = data.list || [];
    // 统计
    stats.value.total = list.value.length;
    stats.value.published = list.value.filter(a => a.status === 'published').length;
    stats.value.draft = list.value.filter(a => a.status === 'draft' || a.status === 'scheduled').length;
    stats.value.pending = list.value.filter(a => a.status === 'pending').length;
    stats.value.views = list.value.reduce((s, a) => s + (a.viewCount || 0), 0);
  } catch {
    list.value = [];
  }
  loading.value = false;
  clear();
}

function statusLabel(s) {
  return { draft: '草稿', published: '已发布', private: '私密', scheduled: '定时', pending: '待审核' }[s] || s;
}

function statusClass(s) {
  return {
    draft: '!bg-gray-100 !text-gray-500',
    published: '!bg-green-100 !text-green-600',
    private: '!bg-amber-100 !text-amber-600',
    scheduled: '!bg-blue-100 !text-blue-600',
    pending: '!bg-orange-100 !text-orange-600',
  }[s] || '';
}

async function remove(id) {
  if (!(await messageConfirm('确定删除这篇文章？'))) return;
  await articleApi.remove(id);
  await load();
}

async function removeSelected() {
  const ids = [...selected.value];
  if (!ids.length) return;
  if (!(await messageConfirm(`确定删除选中的 ${ids.length} 项？删除后不可恢复。`))) return;
  let ok = 0, fail = 0;
  for (const id of ids) {
    try { await articleApi.remove(id); ok++; } catch { fail++; }
  }
  clear();
  await load();
  if (fail) await messageAlert(`已删除 ${ok} 项，${fail} 项失败`, { type: 'warning' });
}

async function toggleComments(a) {
  if (expandedComments.value[a.id]) {
    delete expandedComments.value[a.id];
    return;
  }
  expandedComments.value[a.id] = true;
  a._commentsLoading = true;
  try {
    const comments = await commentApi.listByArticle(a.id);
    // 扁平化：递归展开所有层级评论
    const flat = [];
    const walk = (list) => {
      for (const c of list) {
        flat.push(c);
        if (c.replies?.length) walk(c.replies);
      }
    };
    walk(comments);
    a._comments = flat;
  } catch {
    a._comments = [];
  }
  a._commentsLoading = false;
}

async function deleteComment(a, c) {
  if (!(await messageConfirm('确定删除这条评论？'))) return;
  try {
    await commentApi.remove(c.id);
    a._comments = a._comments.filter(x => x.id !== c.id);
    a.commentCount = Math.max(0, (a.commentCount || 0) - 1);
  } catch (e) {
    await messageAlert(e.message || '删除失败', { type: 'error' });
  }
}

onMounted(load);
</script>
