<template>
  <div>
    <div class="flex flex-wrap items-center gap-3 mb-4">
      <h2 class="font-bold text-lg flex items-center gap-2"><AppIcon name="camera" class="w-5 h-5" /> 多媒体管理</h2>
      <div class="flex-1"></div>
      <select v-model="filterType" @change="load" class="border border-gray-200 dark:border-gray-700 rounded-lg px-2 py-1.5 text-sm bg-white dark:bg-gray-800">
        <option value="">全部类型</option>
        <option value="photo">相册</option>
        <option value="music">音乐</option>
        <option value="video">视频</option>
      </select>
      <button class="btn-primary text-sm flex items-center gap-1" @click="openCreate">
        <AppIcon v-if="!showForm" name="plus" class="w-4 h-4" /> {{ showForm ? '取消' : '新增' }}
      </button>
    </div>

    <!-- 新增/编辑表单 -->
    <div v-if="showForm" class="card p-5 mb-4 space-y-3">
      <h3 class="font-medium text-sm">{{ editing ? '编辑' : '新增' }}多媒体内容</h3>

      <div class="grid sm:grid-cols-2 gap-3">
        <div>
          <label class="text-xs text-gray-500">标题 *</label>
          <input v-model="form.title" class="mt-1 w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800" placeholder="内容标题" />
        </div>
        <div>
          <label class="text-xs text-gray-500">类型 *</label>
          <select v-model="form.type" class="mt-1 w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800">
            <option value="photo">相册（图片）</option>
            <option value="music">音乐（音频）</option>
            <option value="video">视频</option>
          </select>
        </div>
      </div>

      <!-- 主文件上传 -->
      <div>
        <label class="text-xs text-gray-500">{{ typeFileLabel }} *</label>
        <div class="mt-1 flex items-center gap-3">
          <input v-model="form.url" class="flex-1 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800" placeholder="文件 URL，或点击右侧按钮上传" />
          <button class="btn-ghost border border-gray-200 dark:border-gray-700 text-sm shrink-0 flex items-center gap-1" :disabled="uploadingUrl" @click="urlInput.click()">
            <AppIcon v-if="!uploadingUrl" name="send" class="w-4 h-4" /> {{ uploadingUrl ? '上传中…' : '上传文件' }}
          </button>
          <input ref="urlInput" type="file" class="hidden" :accept="acceptFor(form.type)" @change="uploadFile($event, 'url')" />
        </div>
        <img v-if="form.type === 'photo' && form.url" :src="form.url" class="mt-2 h-24 rounded-lg object-cover" />
        <audio v-else-if="form.type === 'music' && form.url" :src="form.url" controls class="mt-2 w-full h-9"></audio>
        <video v-else-if="form.type === 'video' && form.url" :src="form.url" controls class="mt-2 h-32 rounded-lg"></video>
      </div>

      <!-- 封面上传（音乐/视频必填体验更好） -->
      <div v-if="form.type !== 'photo'">
        <label class="text-xs text-gray-500">封面图{{ form.type !== 'photo' ? '（建议）' : '' }}</label>
        <div class="mt-1 flex items-center gap-3">
          <input v-model="form.cover" class="flex-1 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800" placeholder="封面 URL，或点击右侧按钮上传" />
          <button class="btn-ghost border border-gray-200 dark:border-gray-700 text-sm shrink-0 flex items-center gap-1" :disabled="uploadingCover" @click="coverInput.click()">
            <AppIcon v-if="!uploadingCover" name="image" class="w-4 h-4" /> {{ uploadingCover ? '上传中…' : '上传封面' }}
          </button>
          <input ref="coverInput" type="file" class="hidden" accept="image/png,image/jpeg,image/gif,image/webp" @change="uploadFile($event, 'cover')" />
        </div>
        <img v-if="form.cover" :src="form.cover" class="mt-2 h-20 rounded-lg object-cover" />
      </div>

      <div class="grid sm:grid-cols-3 gap-3">
        <div class="sm:col-span-2">
          <label class="text-xs text-gray-500">描述</label>
          <input v-model="form.description" class="mt-1 w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800" placeholder="一句话描述" />
        </div>
        <div>
          <label class="text-xs text-gray-500">时长（秒，音乐/视频）</label>
          <input v-model.number="form.duration" type="number" min="0" class="mt-1 w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800" placeholder="如 215" />
        </div>
      </div>

      <div class="grid sm:grid-cols-3 gap-3 items-end">
        <div>
          <label class="text-xs text-gray-500">排序（越小越靠前）</label>
          <input v-model.number="form.sortOrder" type="number" class="mt-1 w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800" placeholder="0" />
        </div>
        <button class="btn-primary text-sm flex items-center justify-center gap-1" :disabled="saving" @click="save"><AppIcon v-if="!saving" name="check" class="w-4 h-4" /> {{ saving ? '保存中…' : '保存' }}</button>
      </div>
    </div>

    <!-- 列表 -->
    <BatchBar v-if="selected.length" :count="selected.length" @clear="clear" @confirm="removeSelected" />

    <div v-if="!list.length" class="card p-8 text-center text-gray-400 text-sm">暂无内容</div>
    <div v-else class="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
      <div v-for="g in list" :key="g.id" class="card overflow-hidden relative">
        <label class="absolute top-2 right-2 z-10 flex items-center justify-center w-6 h-6 rounded-full bg-white/85 dark:bg-gray-800/85 shadow-sm ring-1 ring-gray-200 dark:ring-gray-600">
          <input type="checkbox" :checked="isSelected(g)" @change="toggle(g)"
            class="accent-primary-600 w-4 h-4 cursor-pointer" />
        </label>
        <div class="relative h-36 bg-gray-100 dark:bg-gray-800">
          <img :src="g.type === 'photo' ? g.url : g.cover" class="w-full h-full object-cover" @error="(e) => e.target.src = '/logo.svg'" />
          <span class="absolute top-2 left-2 px-2 py-0.5 text-xs font-bold rounded-full bg-black/60 text-white">{{ typeLabel(g.type) }}</span>
        </div>
        <div class="p-4">
          <h3 class="font-bold truncate">{{ g.title }}</h3>
          <p class="mt-1 text-sm text-gray-500 line-clamp-1">{{ g.description || '暂无描述' }}</p>
          <p class="mt-1 text-xs text-gray-400 truncate">{{ g.url }}</p>
          <div class="mt-3 flex items-center gap-2">
            <button class="text-xs px-2 py-1 rounded bg-primary-50 text-primary-600 hover:bg-primary-100" @click="edit(g)">编辑</button>
            <button class="text-xs px-2 py-1 rounded bg-red-100 text-red-500 hover:bg-red-200" @click="remove(g)">删除</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { galleryApi, mediaApi } from '@/api';
import { messageAlert, messageConfirm } from '@/composables/useMessage';
import { useSelection } from '@/composables/useSelection';
import BatchBar from '@/components/BatchBar.vue';
import AppIcon from '@/components/AppIcon.vue';

const list = ref([]);
const showForm = ref(false);
const editing = ref(null);
const saving = ref(false);
const uploadingUrl = ref(false);
const uploadingCover = ref(false);
const filterType = ref('');
const urlInput = ref(null);
const coverInput = ref(null);
const emptyForm = { title: '', type: 'photo', url: '', cover: '', description: '', duration: null, sortOrder: 0 };
const form = ref({ ...emptyForm });
const { selected, isSelected, toggle, toggleAll, clear, allSelected } = useSelection();

function typeLabel(t) {
  return { photo: '相册', music: '音乐', video: '视频' }[t] || t;
}
function acceptFor(t) {
  return { photo: 'image/*', music: 'audio/*', video: 'video/*' }[t] || '*/*';
}
const typeFileLabel = ref('文件');
import { watch } from 'vue';
watch(() => form.value.type, (t) => {
  typeFileLabel.value = { photo: '图片文件', music: '音频文件', video: '视频文件' }[t] || '文件';
});

async function load() {
  const res = await galleryApi.list({ type: filterType.value || undefined, pageSize: 100 });
  list.value = Array.isArray(res) ? res : (res.list || []);
  clear();
}

function openCreate() {
  editing.value = null;
  form.value = { ...emptyForm };
  showForm.value = !showForm.value;
}

function edit(g) {
  editing.value = g;
  form.value = {
    title: g.title, type: g.type, url: g.url || '', cover: g.cover || '',
    description: g.description || '', duration: g.duration, sortOrder: g.sortOrder || 0,
  };
  showForm.value = true;
}

async function uploadFile(e, field) {
  const file = e.target.files?.[0];
  if (!file) return;
  const fd = new FormData();
  fd.append('file', file);
  if (field === 'url') uploadingUrl.value = true; else uploadingCover.value = true;
  try {
    const media = await mediaApi.upload(fd);
    form.value[field] = media.url;
  } catch {
    await messageAlert('上传失败', { type: 'error' });
  } finally {
    if (field === 'url') uploadingUrl.value = false; else uploadingCover.value = false;
    e.target.value = '';
  }
}

async function save() {
  if (!form.value.title.trim()) { await messageAlert('请输入标题', { type: 'warning' }); return; }
  if (!form.value.url.trim()) { await messageAlert('请上传或填写文件 URL', { type: 'warning' }); return; }
  saving.value = true;
  try {
    const data = {
      title: form.value.title.trim(),
      type: form.value.type,
      url: form.value.url.trim(),
      cover: form.value.cover.trim() || undefined,
      description: form.value.description.trim() || undefined,
      duration: form.value.duration || undefined,
      sortOrder: form.value.sortOrder || 0,
    };
    if (editing.value) await galleryApi.update(editing.value.id, data);
    else await galleryApi.create(data);
    showForm.value = false;
    editing.value = null;
    load();
  } finally {
    saving.value = false;
  }
}

async function remove(g) {
  if (!(await messageConfirm(`确定删除「${g.title}」？`))) return;
  await galleryApi.remove(g.id);
  load();
}

async function removeSelected() {
  const ids = [...selected.value];
  if (!ids.length) return;
  if (!(await messageConfirm(`确定删除选中的 ${ids.length} 项？删除后不可恢复。`))) return;
  let ok = 0, fail = 0;
  for (const id of ids) {
    try { await galleryApi.remove(id); ok++; } catch { fail++; }
  }
  clear();
  await load();
  if (fail) await messageAlert(`已删除 ${ok} 项，${fail} 项失败`, { type: 'warning' });
}

onMounted(load);
</script>
