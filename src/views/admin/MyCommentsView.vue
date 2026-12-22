<template>
  <div>
    <!-- 头部 -->
    <div class="flex flex-wrap items-center gap-3 mb-1">
      <h2 class="font-bold text-lg flex items-center gap-2">
        <AppIcon name="chat" class="w-5 h-5" /> 文章评论
      </h2>
      <span class="text-xs text-gray-400">管理你名下文章收到的评论</span>
      <div class="flex-1"></div>
      <label class="flex items-center gap-2 text-xs text-gray-500 cursor-pointer select-none" title="开启后，你作品下的评论无需审核，直接发布">
        <input type="checkbox" :checked="autoApprove" @change="toggleAutoApprove"
          class="accent-primary-600 w-4 h-4 cursor-pointer" />
        自动通过评论
      </label>
      <select v-model="status" @change="load(1)"
        class="border border-gray-200 dark:border-gray-700 rounded-lg px-2 py-1.5 text-sm bg-white dark:bg-gray-800">
        <option value="">全部状态</option>
        <option value="approved">已通过</option>
        <option value="pending">待审核</option>
        <option value="rejected">已拒绝</option>
        <option value="flagged">已标记恶意</option>
      </select>
      <input v-model="keyword" @keyup.enter="load(1)"
        class="border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-1.5 text-sm bg-white dark:bg-gray-800 w-48"
        placeholder="搜索评论内容" />
      <button class="btn-primary text-sm flex items-center gap-1" @click="load(1)">
        <AppIcon name="search" class="w-4 h-4" /> 查询
      </button>
    </div>

    <!-- 统计条 -->
    <p class="text-xs text-gray-400 mb-4">
      共 {{ total }} 条评论
      <span v-if="status"> · 当前筛选：{{ statusLabel(status) }}</span>
    </p>

    <BatchBar v-if="selected.length" :count="selected.length" @clear="clear" @confirm="removeSelected" />

    <!-- 列表 -->
    <div class="card overflow-hidden">
      <table class="w-full text-sm">
        <thead class="bg-gray-50 dark:bg-gray-800/50 text-gray-500">
          <tr>
            <th class="px-3 py-3 w-10">
              <input type="checkbox" :checked="allSelected(list)" @change="toggleAll(list)"
                class="accent-primary-600 w-4 h-4 cursor-pointer" />
            </th>
            <th class="text-left px-4 py-3 font-medium">评论者</th>
            <th class="text-left px-4 py-3 font-medium">评论内容</th>
            <th class="text-left px-4 py-3 font-medium">所属文章</th>
            <th class="text-left px-4 py-3 font-medium">状态</th>
            <th class="text-left px-4 py-3 font-medium">时间</th>
            <th class="text-left px-4 py-3 font-medium">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="c in list" :key="c.id"
            class="border-t border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800/30">
            <td class="px-3 py-3">
              <input type="checkbox" :checked="isSelected(c)" @change="toggle(c)"
                class="accent-primary-600 w-4 h-4 cursor-pointer" />
            </td>
            <td class="px-4 py-3">
              <div class="flex items-center gap-2.5">
                <img :src="c.user?.avatar || defaultAvatar" class="w-9 h-9 rounded-full object-cover" />
                <span class="font-medium truncate">{{ c.user?.nickname || c.user?.username || '已注销用户' }}</span>
              </div>
            </td>
            <td class="px-4 py-3 max-w-xs">
              <p class="text-gray-700 dark:text-gray-300 line-clamp-2">
                <span v-if="c.parent?.user" class="text-primary-500">回复 @{{ c.parent.user.nickname || c.parent.user.username }}：</span>
                {{ c.content }}
              </p>
              <span v-if="c.isPinned"
                class="inline-block mt-1 px-1.5 py-px rounded text-[10px] font-bold bg-primary-100 text-primary-600 dark:bg-primary-900/30 dark:text-primary-300">
                已置顶
              </span>
              <p v-if="c.isMalicious" class="mt-1 text-[11px] text-red-500">恶意标记：{{ c.maliciousReason }}</p>
            </td>
            <td class="px-4 py-3 max-w-[12rem]">
              <router-link v-if="c.Article" :to="`/article/${c.Article.slug}`"
                class="text-primary-600 hover:underline truncate block">
                {{ c.Article.title }}
              </router-link>
              <span v-else class="text-gray-400">文章已删除</span>
            </td>
            <td class="px-4 py-3">
              <span class="px-2 py-0.5 text-xs rounded-full" :class="statusClass(c.status)">{{ statusLabel(c.status) }}</span>
            </td>
            <td class="px-4 py-3 text-gray-400 whitespace-nowrap">{{ formatDate(c.createdAt) }}</td>
            <td class="px-4 py-3">
              <div class="flex items-center gap-1.5 whitespace-nowrap">
                <template v-if="c.status === 'pending'">
                  <button class="text-xs px-2 py-1 rounded bg-green-100 text-green-600 hover:bg-green-200"
                    @click="moderate(c, 'approve')">通过</button>
                  <button class="text-xs px-2 py-1 rounded bg-orange-100 text-orange-500 hover:bg-orange-200"
                    @click="moderate(c, 'reject')">拒绝</button>
                </template>
                <button v-if="!c.parentId"
                  class="text-xs px-2 py-1 rounded bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600"
                  @click="togglePin(c)">
                  {{ c.isPinned ? '取消置顶' : '置顶' }}
                </button>
                <router-link v-if="c.Article" :to="`/article/${c.Article.slug}#comment-${c.id}`"
                  class="text-xs px-2 py-1 rounded bg-primary-50 text-primary-600 hover:bg-primary-100 dark:bg-primary-900/30 dark:text-primary-300">
                  查看/回复
                </router-link>
                <button class="text-xs px-2 py-1 rounded bg-red-100 text-red-500 hover:bg-red-200"
                  @click="remove(c)">删除</button>
              </div>
            </td>
          </tr>
          <tr v-if="!list.length">
            <td colspan="7" class="px-4 py-10 text-center text-gray-400 text-sm">
              {{ loading ? '加载中…' : '还没有收到评论，先去写点东西吧' }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 分页 -->
    <div v-if="totalPages > 1" class="flex justify-center gap-2 mt-4">
      <button v-for="p in totalPages" :key="p" class="px-3 py-1 rounded text-sm border"
        :class="page === p ? 'bg-primary-600 text-white border-primary-600' : 'border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'"
        @click="load(p)">{{ p }}</button>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { commentApi } from '@/api';
import { messageAlert, messageConfirm } from '@/composables/useMessage';
import { useSelection } from '@/composables/useSelection';
import BatchBar from '@/components/BatchBar.vue';
import AppIcon from '@/components/AppIcon.vue';

const defaultAvatar = 'https://api.dicebear.com/7.x/notionists/svg?seed=default';

const list = ref([]);
const page = ref(1);
const pageSize = ref(15);
const total = ref(0);
const totalPages = ref(0);
const status = ref('');
const keyword = ref('');
const loading = ref(false);
const autoApprove = ref(false);
const { selected, isSelected, toggle, toggleAll, clear, allSelected } = useSelection();

function formatDate(d) {
  if (!d) return '';
  return new Date(d).toLocaleString('zh-CN');
}
function statusLabel(s) {
  return { approved: '已通过', pending: '待审核', rejected: '已拒绝', flagged: '已标记恶意' }[s] || s || '未知';
}
function statusClass(s) {
  return {
    approved: 'bg-green-100 text-green-600',
    pending: 'bg-orange-100 text-orange-500',
    rejected: 'bg-red-100 text-red-500',
    flagged: 'bg-red-100 text-red-600',
  }[s] || 'bg-gray-100 text-gray-500';
}

// 作者审核（仅对本人作品生效，后端二次校验）
async function moderate(c, action) {
  const tip = action === 'approve' ? '通过后评论将对所有人可见，确定通过？' : '确定拒绝这条评论？';
  if (!(await messageConfirm(tip))) return;
  try {
    await commentApi.moderate(c.id, action);
    c.status = action === 'approve' ? 'approved' : 'rejected';
    await messageAlert(action === 'approve' ? '评论已通过' : '评论已拒绝');
  } catch (e) {
    await messageAlert(e?.message || '操作失败', { type: 'error' });
  }
}

async function toggleAutoApprove(e) {
  const enabled = e.target.checked;
  try {
    await commentApi.updateSettings({ autoApprove: enabled });
    autoApprove.value = enabled;
    await messageAlert(enabled ? '已开启自动通过，作品下的新评论将直接发布' : '已关闭自动通过，新评论需你审核');
  } catch (err) {
    e.target.checked = !enabled;
    await messageAlert(err?.message || '设置失败', { type: 'error' });
  }
}

async function loadSettings() {
  try {
    const res = await commentApi.getSettings();
    autoApprove.value = !!res?.autoApprove;
  } catch { /* 忽略 */ }
}

async function load(p = 1) {
  loading.value = true;
  page.value = p;
  try {
    const res = await commentApi.onMyArticles({
      page: p,
      pageSize: pageSize.value,
      status: status.value || undefined,
      keyword: keyword.value || undefined,
    });
    list.value = res.list || [];
    total.value = res.total || 0;
    totalPages.value = res.totalPages || 0;
  } catch (e) {
    list.value = [];
    await messageAlert(e?.message || '加载失败', { type: 'error' });
  } finally {
    loading.value = false;
  }
  clear();
}

async function togglePin(c) {
  try {
    const res = await commentApi.pin(c.id);
    c.isPinned = res?.isPinned ?? !c.isPinned;
  } catch (e) {
    await messageAlert(e?.message || '操作失败', { type: 'error' });
  }
}

async function remove(c) {
  if (!(await messageConfirm('确定删除这条评论？删除后不可恢复'))) return;
  try {
    await commentApi.remove(c.id);
    list.value = list.value.filter((x) => x.id !== c.id);
    total.value = Math.max(0, total.value - 1);
  } catch (e) {
    await messageAlert(e?.message || '删除失败', { type: 'error' });
  }
}

async function removeSelected() {
  const ids = [...selected.value];
  if (!ids.length) return;
  if (!(await messageConfirm(`确定删除选中的 ${ids.length} 项？删除后不可恢复。`))) return;
  let ok = 0, fail = 0;
  for (const id of ids) {
    try { await commentApi.remove(id); ok++; } catch { fail++; }
  }
  clear();
  await load();
  if (fail) await messageAlert(`已删除 ${ok} 项，${fail} 项失败`, { type: 'warning' });
}

onMounted(() => { loadSettings(); load(1); });
</script>
