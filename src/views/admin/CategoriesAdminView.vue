<template>
  <div>
    <div class="flex justify-between items-center mb-4">
      <h2 class="font-bold">分类管理</h2>
      <button class="btn-primary text-sm" @click="openDialog()">+ 新建分类</button>
    </div>

    <BatchBar v-if="selected.length" :count="selected.length" @clear="clear" @confirm="removeSelected" />

    <div class="card overflow-hidden">
      <table class="w-full text-sm">
        <thead class="bg-gray-50 dark:bg-gray-800 text-left">
          <tr>
            <th class="px-3 py-3 w-10">
              <input type="checkbox" :checked="allSelected(list)" @change="toggleAll(list)"
                class="accent-primary-600 w-4 h-4 cursor-pointer" />
            </th>
            <th class="px-4 py-3">名称</th>
            <th class="px-4 py-3">Slug</th>
            <th class="px-4 py-3">文章数</th>
            <th class="px-4 py-3">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="c in list" :key="c.id" class="border-t border-gray-100 dark:border-gray-700">
            <td class="px-3 py-3">
              <input type="checkbox" :checked="isSelected(c)" @change="toggle(c)"
                class="accent-primary-600 w-4 h-4 cursor-pointer" />
            </td>
            <td class="px-4 py-3">{{ c.name }}</td>
            <td class="px-4 py-3 text-gray-400">{{ c.slug }}</td>
            <td class="px-4 py-3">{{ c.articleCount }}</td>
            <td class="px-4 py-3 space-x-2">
              <button class="text-primary-600 hover:underline" @click="openDialog(c)">编辑</button>
              <button class="text-red-500 hover:underline" @click="remove(c.id)">删除</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="dialog" class="fixed inset-0 z-50 bg-black/50 grid place-items-center p-4" @click.self="dialog = false">
      <div class="card p-6 w-full max-w-md">
        <h3 class="font-bold mb-4">{{ editing ? '编辑' : '新建' }}分类</h3>
        <div class="space-y-3">
          <input v-model="form.name" placeholder="名称" class="input" />
          <input v-model="form.slug" placeholder="Slug" class="input" />
          <textarea v-model="form.description" rows="2" placeholder="描述" class="input resize-none"></textarea>
          <input v-model.number="form.sort" type="number" placeholder="排序" class="input" />
        </div>
        <div class="mt-4 flex justify-end gap-2">
          <button class="btn-ghost" @click="dialog = false">取消</button>
          <button class="btn-primary" @click="save">保存</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { categoryApi } from '@/api';
import { messageAlert, messageConfirm } from '@/composables/useMessage';
import { useSelection } from '@/composables/useSelection';
import BatchBar from '@/components/BatchBar.vue';

const list = ref([]);
const dialog = ref(false);
const editing = ref(null);
const form = ref({ name: '', slug: '', description: '', sort: 0 });
const { selected, isSelected, toggle, toggleAll, clear, allSelected } = useSelection();

async function load() {
  list.value = await categoryApi.list();
  clear();
}

function openDialog(c) {
  editing.value = c || null;
  form.value = c
    ? { name: c.name, slug: c.slug, description: c.description, sort: 0 }
    : { name: '', slug: '', description: '', sort: 0 };
  dialog.value = true;
}

async function save() {
  if (editing.value) {
    await categoryApi.update(editing.value.id, form.value);
  } else {
    await categoryApi.create(form.value);
  }
  dialog.value = false;
  await load();
}

async function remove(id) {
  if (!(await messageConfirm('确定删除？'))) return;
  try {
    await categoryApi.remove(id);
    await load();
  } catch (e) {
    await messageAlert(e.message, { type: 'error' });
  }
}

async function removeSelected() {
  const ids = [...selected.value];
  if (!ids.length) return;
  if (!(await messageConfirm(`确定删除选中的 ${ids.length} 项？删除后不可恢复。`))) return;
  let ok = 0, fail = 0;
  for (const id of ids) {
    try { await categoryApi.remove(id); ok++; } catch { fail++; }
  }
  clear();
  await load();
  if (fail) await messageAlert(`已删除 ${ok} 项，${fail} 项失败`, { type: 'warning' });
}

onMounted(load);
</script>