<template>
  <div>
    <div class="flex flex-wrap items-center gap-3 mb-4">
      <h2 class="font-bold text-lg flex items-center gap-2"><AppIcon name="box" class="w-5 h-5" /> 资源管理</h2>
      <div class="flex-1"></div>
      <select v-model="type" @change="load(1)" class="border border-gray-200 dark:border-gray-700 rounded-lg px-2 py-1.5 text-sm bg-white dark:bg-gray-800">
        <option value="">全部类型</option>
        <option value="book">书籍</option>
        <option value="course">课程</option>
        <option value="tool">工具</option>
        <option value="website">网站</option>
        <option value="template">模板</option>
      </select>
      <select v-model="status" @change="load(1)" class="border border-gray-200 dark:border-gray-700 rounded-lg px-2 py-1.5 text-sm bg-white dark:bg-gray-800">
        <option value="">全部状态</option>
        <option value="pending">待审核</option>
        <option value="approved">已通过</option>
        <option value="rejected">已拒绝</option>
      </select>
      <input v-model="keyword" @keyup.enter="load(1)"
        class="border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-1.5 text-sm bg-white dark:bg-gray-800 w-40"
        placeholder="搜索资源" />
      <button class="btn-primary text-sm flex items-center gap-1" @click="load(1)"><AppIcon name="search" class="w-4 h-4" /> 查询</button>
      <button class="btn-ghost text-sm border border-gray-200 dark:border-gray-700 flex items-center gap-1" @click="showForm = !showForm">
        <AppIcon v-if="!showForm" name="plus" class="w-4 h-4" /> {{ showForm ? '取消' : '新增资源' }}
      </button>
    </div>

    <div v-if="showForm" class="card p-4 mb-4 space-y-3">
      <div class="grid sm:grid-cols-2 gap-3">
        <input v-model="form.name" class="border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800" placeholder="资源名称" />
        <select v-model="form.type" class="border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800">
          <option value="book">书籍</option>
          <option value="course">课程</option>
          <option value="tool">工具</option>
          <option value="website">网站</option>
          <option value="template">模板</option>
        </select>
        <input v-model="form.url" class="border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800" placeholder="资源 URL" />
        <input v-model.number="form.rating" type="number" min="0" max="5" step="0.1" class="border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800" placeholder="评分 (0-5)" />
      </div>
      <textarea v-model="form.description" rows="2" class="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800" placeholder="资源描述"></textarea>
      <button class="btn-primary text-sm" @click="create">保存</button>
    </div>

    <BatchBar v-if="selected.length" :count="selected.length" @clear="clear" @confirm="removeSelected" />

    <div class="card overflow-hidden">
      <table class="w-full text-sm">
        <thead class="bg-gray-50 dark:bg-gray-800/50 text-gray-500">
          <tr>
            <th class="px-3 py-3 w-10">
              <input type="checkbox" :checked="allSelected(list)" @change="toggleAll(list)"
                class="accent-primary-600 w-4 h-4 cursor-pointer" />
            </th>
            <th class="text-left px-4 py-3 font-medium">封面</th>
            <th class="text-left px-4 py-3 font-medium">名称</th>
            <th class="text-left px-4 py-3 font-medium">类型</th>
            <th class="text-left px-4 py-3 font-medium">评分</th>
            <th class="text-left px-4 py-3 font-medium">状态</th>
            <th class="text-left px-4 py-3 font-medium">链接</th>
            <th class="text-left px-4 py-3 font-medium">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in list" :key="r.id" class="border-t border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800/30">
            <td class="px-3 py-3">
              <input type="checkbox" :checked="isSelected(r)" @change="toggle(r)"
                class="accent-primary-600 w-4 h-4 cursor-pointer" />
            </td>
            <td class="px-4 py-3">
              <img v-if="r.cover" :src="r.cover" class="w-12 h-9 rounded object-cover" />
              <span v-else class="text-gray-300">—</span>
            </td>
            <td class="px-4 py-3 font-medium max-w-[12rem] truncate">{{ r.name }}</td>
            <td class="px-4 py-3">
              <span class="px-2 py-0.5 text-xs rounded-full bg-blue-100 text-blue-500">{{ typeLabel(r.type) }}</span>
            </td>
            <td class="px-4 py-3">{{ r.rating ?? '—' }}</td>
            <td class="px-4 py-3">
              <span class="px-2 py-0.5 text-xs rounded-full" :class="statusClass(r.status)">{{ statusLabel(r.status) }}</span>
            </td>
            <td class="px-4 py-3">
              <a v-if="r.url" :href="r.url" target="_blank" class="text-primary-600 hover:underline">访问</a>
              <span v-else class="text-gray-300">—</span>
            </td>
            <td class="px-4 py-3">
              <div class="flex items-center gap-2">
                <template v-if="r.status === 'pending'">
                  <button class="text-xs px-2 py-1 rounded bg-green-100 text-green-600 hover:bg-green-200" @click="moderate(r, 'approve')">通过</button>
                  <button class="text-xs px-2 py-1 rounded bg-orange-100 text-orange-500 hover:bg-orange-200" @click="moderate(r, 'reject')">拒绝</button>
                </template>
                <button class="text-xs px-2 py-1 rounded bg-red-100 text-red-500 hover:bg-red-200" @click="remove(r)">删除</button>
              </div>
            </td>
          </tr>
          <tr v-if="!list.length">
            <td colspan="8" class="px-4 py-8 text-center text-gray-400 text-sm">暂无资源</td>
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
import { adminApi } from '@/api';
import { messageAlert, messageConfirm } from '@/composables/useMessage';
import { useSelection } from '@/composables/useSelection';
import BatchBar from '@/components/BatchBar.vue';
import AppIcon from '@/components/AppIcon.vue';

const list = ref([]);
const page = ref(1);
const pageSize = ref(12);
const totalPages = ref(0);
const type = ref('');
const status = ref('');
const keyword = ref('');
const showForm = ref(false);
const form = ref({ name: '', type: 'book', url: '', description: '', rating: 5 });
const { selected, isSelected, toggle, toggleAll, clear, allSelected } = useSelection();

function typeLabel(t) {
  return { book: '书籍', course: '课程', tool: '工具', website: '网站', template: '模板' }[t] || t;
}
function statusLabel(s) {
  return { approved: '已通过', pending: '待审核', rejected: '已拒绝' }[s] || s;
}
function statusClass(s) {
  return {
    approved: 'bg-green-100 text-green-600',
    pending: 'bg-orange-100 text-orange-500',
    rejected: 'bg-red-100 text-red-500',
  }[s] || 'bg-gray-100 text-gray-500';
}

async function load(p = 1) {
  page.value = p;
  const res = await adminApi.resources({
    page: p,
    pageSize: pageSize.value,
    type: type.value || undefined,
    status: status.value || undefined,
    keyword: keyword.value || undefined,
  });
  list.value = res.list || [];
  totalPages.value = res.totalPages || 0;
  clear();
}

async function create() {
  if (!form.value.name.trim()) { await messageAlert('请输入资源名称', { type: 'warning' }); return; }
  await adminApi.createResource({
    name: form.value.name.trim(),
    type: form.value.type,
    url: form.value.url.trim() || undefined,
    description: form.value.description.trim() || undefined,
    rating: form.value.rating,
  });
  form.value = { name: '', type: 'book', url: '', description: '', rating: 5 };
  showForm.value = false;
  load(1);
}

async function moderate(r, action) {
  await adminApi.moderateResource(r.id, action);
  load(page.value);
}

async function remove(r) {
  if (!(await messageConfirm(`确定删除资源「${r.name}」？`))) return;
  await adminApi.removeResource(r.id);
  load(page.value);
}

async function removeSelected() {
  const ids = [...selected.value];
  if (!ids.length) return;
  if (!(await messageConfirm(`确定删除选中的 ${ids.length} 项？删除后不可恢复。`))) return;
  let ok = 0, fail = 0;
  for (const id of ids) {
    try { await adminApi.removeResource(id); ok++; } catch { fail++; }
  }
  clear();
  await load(page.value);
  if (fail) await messageAlert(`已删除 ${ok} 项，${fail} 项失败`, { type: 'warning' });
}

onMounted(() => load(1));
</script>
