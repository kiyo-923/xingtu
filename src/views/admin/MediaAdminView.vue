<template>
  <div>
    <div class="flex flex-wrap items-center gap-3 mb-4">
      <h2 class="font-bold text-lg flex items-center gap-2"><AppIcon name="image" class="w-5 h-5" /> 媒体管理</h2>
      <div class="flex-1"></div>
      <input ref="fileInput" type="file" class="hidden" @change="onFileChange" />
      <button class="btn-primary text-sm flex items-center gap-1" :disabled="uploading" @click="fileInput.click()">
        <AppIcon v-if="!uploading" name="send" class="w-4 h-4" /> {{ uploading ? '上传中…' : '上传文件' }}
      </button>
    </div>

    <BatchBar v-if="selected.length" :count="selected.length" @clear="clear" @confirm="removeSelected" />

    <div v-if="!list.length" class="card p-8 text-center text-gray-400 text-sm">暂无媒体文件</div>
    <div v-else class="grid sm:grid-cols-3 lg:grid-cols-4 gap-4">
      <div v-for="item in list" :key="item.id" class="card overflow-hidden relative">
        <label class="absolute top-2 left-2 z-10 flex items-center justify-center w-6 h-6 rounded-full bg-white/85 dark:bg-gray-800/85 shadow-sm ring-1 ring-gray-200 dark:ring-gray-600">
          <input type="checkbox" :checked="isSelected(item)" @change="toggle(item)"
            class="accent-primary-600 w-4 h-4 cursor-pointer" />
        </label>
        <img :src="itemUrl(item)" class="w-full h-36 object-cover bg-gray-100 dark:bg-gray-800" />
        <div class="p-3">
          <p class="text-sm font-medium truncate" :title="item.originalName || item.name">{{ item.originalName || item.name }}</p>
          <p class="text-xs text-gray-400 mt-1">{{ formatSize(item.size) }} · {{ formatDate(item.createdAt) }}</p>
          <div class="flex items-center gap-2 mt-2">
            <button class="text-xs px-2 py-1 rounded bg-primary-50 text-primary-600 hover:bg-primary-100" @click="copyLink(item)">复制链接</button>
            <button class="text-xs px-2 py-1 rounded bg-red-100 text-red-500 hover:bg-red-200" @click="remove(item)">删除</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { mediaApi } from '@/api';
import { messageAlert, messageConfirm, messagePrompt } from '@/composables/useMessage';
import { useSelection } from '@/composables/useSelection';
import BatchBar from '@/components/BatchBar.vue';
import AppIcon from '@/components/AppIcon.vue';

const list = ref([]);
const fileInput = ref(null);
const uploading = ref(false);
const { selected, isSelected, toggle, toggleAll, clear, allSelected } = useSelection();

function itemUrl(item) {
  return item.url || item.path || '';
}
function formatSize(size) {
  if (!size && size !== 0) return '';
  if (size < 1024 * 1024) return (size / 1024).toFixed(1) + ' KB';
  return (size / 1024 / 1024).toFixed(2) + ' MB';
}
function formatDate(d) {
  if (!d) return '';
  return new Date(d).toLocaleDateString('zh-CN');
}

async function load() {
  const res = await mediaApi.list();
  list.value = Array.isArray(res) ? res : (res.list || []);
  clear();
}

async function onFileChange(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  const formData = new FormData();
  formData.append('file', file);
  uploading.value = true;
  try {
    await mediaApi.upload(formData);
    await load();
  } finally {
    uploading.value = false;
    e.target.value = '';
  }
}

async function copyLink(item) {
  let url = itemUrl(item);
  if (url.startsWith('/')) url = location.origin + url;
  try {
    await navigator.clipboard.writeText(url);
    await messageAlert('链接已复制', { type: 'success' });
  } catch {
    await messagePrompt('复制以下链接：', { defaultValue: url });
  }
}

async function remove(item) {
  if (!(await messageConfirm(`确定删除「${item.originalName || item.name}」？`))) return;
  await mediaApi.remove(item.id);
  load();
}

async function removeSelected() {
  const ids = [...selected.value];
  if (!ids.length) return;
  if (!(await messageConfirm(`确定删除选中的 ${ids.length} 项？删除后不可恢复。`))) return;
  let ok = 0, fail = 0;
  for (const id of ids) {
    try { await mediaApi.remove(id); ok++; } catch { fail++; }
  }
  clear();
  await load();
  if (fail) await messageAlert(`已删除 ${ok} 项，${fail} 项失败`, { type: 'warning' });
}

onMounted(load);
</script>
