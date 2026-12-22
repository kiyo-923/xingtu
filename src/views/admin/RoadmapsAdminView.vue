<template>
  <div>
    <h2 class="font-bold mb-4">学习路线管理</h2>
    <BatchBar v-if="selected.length" :count="selected.length" @clear="clear" @confirm="removeSelected" />
    <div class="grid sm:grid-cols-2 gap-4">
      <div v-for="r in list" :key="r.id" class="card p-5 relative">
        <label class="absolute top-2 right-2 z-10 flex items-center justify-center w-6 h-6 rounded-full bg-white/85 dark:bg-gray-800/85 shadow-sm ring-1 ring-gray-200 dark:ring-gray-600">
          <input type="checkbox" :checked="isSelected(r)" @change="toggle(r)"
            class="accent-primary-600 w-4 h-4 cursor-pointer" />
        </label>
        <h3 class="font-bold">{{ r.title }}</h3>
        <p class="text-sm text-gray-500 mt-1 line-clamp-2">{{ r.description }}</p>
        <p class="mt-2 text-xs text-gray-400">{{ r.nodes?.length || 0 }} 个节点</p>
        <button class="mt-3 text-sm text-red-500 hover:underline" @click="remove(r.id)">删除</button>
      </div>
    </div>
    <div v-if="!list.length" class="text-center py-10 text-gray-400">暂无路线</div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { roadmapApi } from '@/api';
import { messageAlert, messageConfirm } from '@/composables/useMessage';
import { useSelection } from '@/composables/useSelection';
import BatchBar from '@/components/BatchBar.vue';

const list = ref([]);
const { selected, isSelected, toggle, toggleAll, clear, allSelected } = useSelection();
async function load() {
  list.value = await roadmapApi.list();
  clear();
}
async function remove(id) {
  if (!(await messageConfirm('确定删除？'))) return;
  await roadmapApi.remove(id);
  await load();
}

async function removeSelected() {
  const ids = [...selected.value];
  if (!ids.length) return;
  if (!(await messageConfirm(`确定删除选中的 ${ids.length} 项？删除后不可恢复。`))) return;
  let ok = 0, fail = 0;
  for (const id of ids) {
    try { await roadmapApi.remove(id); ok++; } catch { fail++; }
  }
  clear();
  await load();
  if (fail) await messageAlert(`已删除 ${ok} 项，${fail} 项失败`, { type: 'warning' });
}
onMounted(load);
</script>