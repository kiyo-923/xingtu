<template>
  <div>
    <div class="flex flex-wrap items-center gap-3 mb-4">
      <h2 class="font-bold text-lg flex items-center gap-2"><AppIcon name="book" class="w-5 h-5" /> 专栏管理</h2>
      <div class="flex-1"></div>
      <button class="btn-primary text-sm flex items-center gap-1" @click="showForm = !showForm">
        <AppIcon v-if="!showForm" name="plus" class="w-4 h-4" /> {{ showForm ? '取消' : '新增专栏' }}
      </button>
    </div>

    <div v-if="showForm" class="card p-4 mb-4 space-y-3">
      <input v-model="form.title" class="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800" placeholder="专栏标题" />
      <textarea v-model="form.description" rows="2" class="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800" placeholder="专栏描述"></textarea>
      <input v-model="form.cover" class="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800" placeholder="封面 URL" />
      <button class="btn-primary text-sm" @click="create">保存</button>
    </div>

    <BatchBar v-if="selected.length" :count="selected.length" @clear="clear" @confirm="removeSelected" />

    <div v-if="!list.length" class="card p-8 text-center text-gray-400 text-sm">暂无专栏</div>
    <div v-else class="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
      <div v-for="s in list" :key="s.id" class="card overflow-hidden relative">
        <label class="absolute top-2 right-2 z-10 flex items-center justify-center w-6 h-6 rounded-full bg-white/85 dark:bg-gray-800/85 shadow-sm ring-1 ring-gray-200 dark:ring-gray-600">
          <input type="checkbox" :checked="isSelected(s)" @change="toggle(s)"
            class="accent-primary-600 w-4 h-4 cursor-pointer" />
        </label>
        <img v-if="s.cover" :src="s.cover" class="w-full h-32 object-cover bg-gray-100 dark:bg-gray-800" />
        <div class="p-4">
          <div class="flex items-center gap-2">
            <h3 class="font-bold truncate">{{ s.title }}</h3>
            <span v-if="s.articleCount != null" class="text-xs text-gray-400 shrink-0">{{ s.articleCount }} 篇</span>
          </div>
          <p class="mt-1 text-sm text-gray-500 line-clamp-2">{{ s.description || '暂无描述' }}</p>
          <p class="mt-2 text-xs text-gray-400">{{ formatDate(s.createdAt) }}</p>
          <div class="mt-3 flex items-center gap-2">
            <button class="text-xs px-2 py-1 rounded bg-primary-50 text-primary-600 hover:bg-primary-100" @click="edit(s)">编辑</button>
            <button class="text-xs px-2 py-1 rounded bg-red-100 text-red-500 hover:bg-red-200" @click="remove(s)">删除</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { seriesApi } from '@/api';
import { messageAlert, messageConfirm, messagePrompt } from '@/composables/useMessage';
import { useSelection } from '@/composables/useSelection';
import BatchBar from '@/components/BatchBar.vue';
import AppIcon from '@/components/AppIcon.vue';

const list = ref([]);
const showForm = ref(false);
const form = ref({ title: '', description: '', cover: '' });
const { selected, isSelected, toggle, toggleAll, clear, allSelected } = useSelection();

function formatDate(d) {
  if (!d) return '';
  return new Date(d).toLocaleDateString('zh-CN');
}

async function load() {
  const res = await seriesApi.list();
  list.value = Array.isArray(res) ? res : (res.list || []);
  clear();
}

async function create() {
  if (!form.value.title.trim()) { await messageAlert('请输入专栏标题', { type: 'warning' }); return; }
  await seriesApi.create({
    title: form.value.title.trim(),
    description: form.value.description.trim() || undefined,
    cover: form.value.cover.trim() || undefined,
  });
  form.value = { title: '', description: '', cover: '' };
  showForm.value = false;
  load();
}

async function edit(s) {
  const title = await messagePrompt('专栏标题：', { defaultValue: s.title });
  if (title === null) return;
  const description = await messagePrompt('专栏描述：', { defaultValue: s.description || '' });
  if (description === null) return;
  const cover = await messagePrompt('封面 URL：', { defaultValue: s.cover || '' });
  if (cover === null) return;
  await seriesApi.update(s.id, {
    title: title.trim() || s.title,
    description: description.trim(),
    cover: cover.trim(),
  });
  load();
}

async function remove(s) {
  if (!(await messageConfirm(`确定删除专栏「${s.title}」？`))) return;
  await seriesApi.remove(s.id);
  load();
}

async function removeSelected() {
  const ids = [...selected.value];
  if (!ids.length) return;
  if (!(await messageConfirm(`确定删除选中的 ${ids.length} 项？删除后不可恢复。`))) return;
  let ok = 0, fail = 0;
  for (const id of ids) {
    try { await seriesApi.remove(id); ok++; } catch { fail++; }
  }
  clear();
  await load();
  if (fail) await messageAlert(`已删除 ${ok} 项，${fail} 项失败`, { type: 'warning' });
}

onMounted(load);
</script>
