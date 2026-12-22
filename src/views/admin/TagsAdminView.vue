<template>
  <div>
    <div class="flex flex-wrap items-center gap-3 mb-4">
      <h2 class="font-bold text-lg flex items-center gap-2"><AppIcon name="tag" class="w-5 h-5" /> 标签管理</h2>
      <div class="flex-1"></div>
      <input v-model="newName" @keyup.enter="create"
        class="border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-1.5 text-sm bg-white dark:bg-gray-800 w-48"
        placeholder="新标签名称" />
      <button class="btn-primary text-sm flex items-center gap-1" @click="create"><AppIcon name="plus" class="w-4 h-4" /> 新增标签</button>
    </div>

    <BatchBar v-if="selected.length" :count="selected.length" @clear="clear" @confirm="removeSelected" />

    <div class="card overflow-hidden">
      <table class="w-full text-sm">
        <thead class="bg-gray-50 dark:bg-gray-800/50 text-gray-500">
          <tr>
            <th class="px-3 py-3 w-10">
              <input type="checkbox" :checked="allSelected(tags)" @change="toggleAll(tags)"
                class="accent-primary-600 w-4 h-4 cursor-pointer" />
            </th>
            <th class="text-left px-4 py-3 font-medium">名称</th>
            <th class="text-left px-4 py-3 font-medium">Slug</th>
            <th class="text-left px-4 py-3 font-medium">文章数</th>
            <th class="text-left px-4 py-3 font-medium">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="t in tags" :key="t.id" class="border-t border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800/30">
            <td class="px-3 py-3">
              <input type="checkbox" :checked="isSelected(t)" @change="toggle(t)"
                class="accent-primary-600 w-4 h-4 cursor-pointer" />
            </td>
            <td class="px-4 py-3 font-medium">{{ t.name }}</td>
            <td class="px-4 py-3 text-gray-400">{{ t.slug }}</td>
            <td class="px-4 py-3">{{ t.articleCount ?? 0 }}</td>
            <td class="px-4 py-3">
              <div class="flex items-center gap-2">
                <button class="text-xs px-2 py-1 rounded bg-primary-50 text-primary-600 hover:bg-primary-100" @click="rename(t)">重命名</button>
                <button class="text-xs px-2 py-1 rounded bg-red-100 text-red-500 hover:bg-red-200" @click="remove(t)">删除</button>
              </div>
            </td>
          </tr>
          <tr v-if="!tags.length">
            <td colspan="5" class="px-4 py-8 text-center text-gray-400 text-sm">暂无标签</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { adminApi, tagApi } from '@/api';
import { messageAlert, messageConfirm, messagePrompt } from '@/composables/useMessage';
import { useSelection } from '@/composables/useSelection';
import BatchBar from '@/components/BatchBar.vue';
import AppIcon from '@/components/AppIcon.vue';

const tags = ref([]);
const newName = ref('');
const { selected, isSelected, toggle, toggleAll, clear, allSelected } = useSelection();

async function load() {
  const res = await tagApi.list();
  tags.value = Array.isArray(res) ? res : (res.list || []);
  clear();
}

async function create() {
  const name = newName.value.trim();
  if (!name) { await messageAlert('请输入标签名称', { type: 'warning' }); return; }
  await adminApi.createTag({ name });
  newName.value = '';
  load();
}

async function rename(t) {
  const name = await messagePrompt('请输入新的标签名称：', { defaultValue: t.name });
  if (name === null || !name.trim() || name.trim() === t.name) return;
  await adminApi.updateTag(t.id, { name: name.trim() });
  load();
}

async function remove(t) {
  if (!(await messageConfirm(`确定删除标签「${t.name}」？`))) return;
  await adminApi.removeTag(t.id);
  load();
}

async function removeSelected() {
  const ids = [...selected.value];
  if (!ids.length) return;
  if (!(await messageConfirm(`确定删除选中的 ${ids.length} 项？删除后不可恢复。`))) return;
  let ok = 0, fail = 0;
  for (const id of ids) {
    try { await adminApi.removeTag(id); ok++; } catch { fail++; }
  }
  clear();
  await load();
  if (fail) await messageAlert(`已删除 ${ok} 项，${fail} 项失败`, { type: 'warning' });
}

onMounted(load);
</script>
