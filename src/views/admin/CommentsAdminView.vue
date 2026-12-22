<template>
  <div>
    <div class="flex flex-wrap items-center gap-3 mb-4">
      <h2 class="font-bold text-lg flex items-center gap-2"><AppIcon name="chat" class="w-5 h-5" /> 评论管理</h2>
      <div class="flex-1"></div>
      <button class="text-sm px-3 py-1.5 rounded-lg border border-red-200 text-red-500 hover:bg-red-50 dark:border-red-900/50 dark:hover:bg-red-900/20"
        @click="detectAllComments">批量检测待审核</button>
      <select v-model="status" @change="load(1)" class="border border-gray-200 dark:border-gray-700 rounded-lg px-2 py-1.5 text-sm bg-white dark:bg-gray-800">
        <option value="">全部状态</option>
        <option value="approved">已通过</option>
        <option value="pending">待审核</option>
        <option value="rejected">已拒绝</option>
        <option value="flagged">已标记恶意</option>
      </select>
      <input v-model="keyword" @keyup.enter="load(1)"
        class="border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-1.5 text-sm bg-white dark:bg-gray-800 w-48"
        placeholder="搜索评论内容" />
      <button class="btn-primary text-sm flex items-center gap-1" @click="load(1)"><AppIcon name="search" class="w-4 h-4" /> 查询</button>
    </div>

    <BatchBar v-if="selected.length" :count="selected.length" @clear="clear" @confirm="removeSelected" />

    <div class="card overflow-hidden">
      <table class="w-full text-sm">
        <thead class="bg-gray-50 dark:bg-gray-800/50 text-gray-500">
          <tr>
            <th class="px-3 py-3 w-10">
              <input type="checkbox" :checked="allSelected(comments)" @change="toggleAll(comments)"
                class="accent-primary-600 w-4 h-4 cursor-pointer" />
            </th>
            <th class="text-left px-4 py-3 font-medium">用户</th>
            <th class="text-left px-4 py-3 font-medium">评论内容</th>
            <th class="text-left px-4 py-3 font-medium">所属文章</th>
            <th class="text-left px-4 py-3 font-medium">状态</th>
            <th class="text-left px-4 py-3 font-medium">时间</th>
            <th class="text-left px-4 py-3 font-medium">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="c in comments" :key="c.id" class="border-t border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800/30">
            <td class="px-3 py-3">
              <input type="checkbox" :checked="isSelected(c)" @change="toggle(c)"
                class="accent-primary-600 w-4 h-4 cursor-pointer" />
            </td>
            <td class="px-4 py-3">
              <div class="flex items-center gap-2.5">
                <img :src="c.user?.avatar" class="w-9 h-9 rounded-full object-cover" />
                <span class="font-medium truncate">{{ c.user?.nickname || c.user?.username }}</span>
              </div>
            </td>
            <td class="px-4 py-3 max-w-xs">
              <p class="line-clamp-2 text-gray-700 dark:text-gray-300">{{ c.content }}</p>
              <p v-if="c.isMalicious" class="mt-1 text-[11px] text-red-500">恶意：{{ c.maliciousReason }}</p>
            </td>
            <td class="px-4 py-3 max-w-[12rem]">
              <span class="truncate block">{{ c.Article?.title || '未知文章' }}</span>
            </td>
            <td class="px-4 py-3">
              <span class="px-2 py-0.5 text-xs rounded-full" :class="statusClass(c.status)">{{ statusLabel(c.status) }}</span>
            </td>
            <td class="px-4 py-3 text-gray-400">{{ formatDate(c.createdAt) }}</td>
            <td class="px-4 py-3">
              <div class="flex items-center gap-1.5 whitespace-nowrap">
                <button v-if="!c.isMalicious" @click="flagOne(c)"
                  class="text-xs px-2 py-1 rounded bg-orange-100 text-orange-600 hover:bg-orange-200">检测恶意</button>
                <span v-else class="text-xs px-2 py-1 rounded bg-red-100 text-red-600">已标记</span>
                <button class="text-xs px-2 py-1 rounded bg-red-100 text-red-500 hover:bg-red-200" @click="remove(c)">删除</button>
              </div>
            </td>
          </tr>
          <tr v-if="!comments.length">
            <td colspan="7" class="px-4 py-8 text-center text-gray-400 text-sm">暂无评论</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="totalPages > 1" class="flex justify-center gap-2 mt-4">
      <button v-for="p in totalPages" :key="p" class="px-3 py-1 rounded text-sm border"
        :class="page === p ? 'bg-primary-600 text-white border-primary-600' : 'border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'"
        @click="load(p)">{{ p }}</button>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { adminApi, commentApi } from '@/api';
import { messageAlert, messageConfirm } from '@/composables/useMessage';
import { useSelection } from '@/composables/useSelection';
import BatchBar from '@/components/BatchBar.vue';
import AppIcon from '@/components/AppIcon.vue';

const comments = ref([]);
const page = ref(1);
const pageSize = ref(15);
const totalPages = ref(0);
const status = ref('');
const keyword = ref('');
const { selected, isSelected, toggle, toggleAll, clear, allSelected } = useSelection();

function formatDate(d) {
  if (!d) return '';
  return new Date(d).toLocaleString('zh-CN');
}
function statusLabel(s) {
  return { approved: '已通过', pending: '待审核', rejected: '已拒绝', flagged: '已标记恶意' }[s] || s;
}
function statusClass(s) {
  return {
    approved: 'bg-green-100 text-green-600',
    pending: 'bg-orange-100 text-orange-500',
    rejected: 'bg-red-100 text-red-500',
    flagged: 'bg-red-100 text-red-600',
  }[s] || 'bg-gray-100 text-gray-500';
}

// 管理员检测恶意评论：标记 + 提醒发布者（不改变作者审核权）
async function flagOne(c) {
  if (!(await messageConfirm('检测并标记这条评论为恶意内容？将向发布者发送提醒，且待审核评论会被阻止发布。'))) return;
  try {
    const res = await commentApi.flag(c.id);
    c.isMalicious = true;
    c.maliciousReason = res?.reason || '';
    c.status = res?.status || c.status;
    await messageAlert('已标记恶意评论并提醒发布者');
  } catch (e) {
    await messageAlert(e?.message || '操作失败', { type: 'error' });
  }
}

async function detectAllComments() {
  if (!(await messageConfirm('扫描所有待审核评论，自动标记命中恶意规则的评论？'))) return;
  try {
    const res = await commentApi.detectMalicious();
    await messageAlert(`扫描 ${res?.scanned ?? 0} 条，标记 ${res?.flagged ?? 0} 条恶意评论`);
    await load(page.value);
  } catch (e) {
    await messageAlert(e?.message || '检测失败', { type: 'error' });
  }
}

async function load(p = 1) {
  page.value = p;
  const res = await adminApi.comments({
    page: p,
    pageSize: pageSize.value,
    status: status.value || undefined,
    keyword: keyword.value || undefined,
  });
  comments.value = res.list || [];
  totalPages.value = res.totalPages || 0;
  clear();
}

async function remove(c) {
  if (!(await messageConfirm('确定删除该评论？'))) return;
  await commentApi.remove(c.id);
  load(page.value);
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
  await load(page.value);
  if (fail) await messageAlert(`已删除 ${ok} 项，${fail} 项失败`, { type: 'warning' });
}

onMounted(() => load(1));
</script>
