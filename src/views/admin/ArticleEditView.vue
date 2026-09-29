<template>
  <div class="max-w-4xl">
    <h2 class="font-bold mb-4">{{ isEdit ? '编辑文章' : '新建文章' }}</h2>

    <div class="space-y-4">
      <input v-model="form.title" placeholder="文章标题" class="input text-lg font-bold" />

      <div class="grid grid-cols-2 gap-4">
        <select v-model="form.categoryId" class="input">
          <option :value="undefined">选择分类</option>
          <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
        </select>
        <select v-model="form.type" class="input">
          <option value="note">学习笔记</option>
          <option value="method">方法论</option>
          <option value="resource">资源推荐</option>
          <option value="review">学习复盘</option>
          <option value="qa">问答</option>
        </select>
      </div>

      <input v-model="tagsInput" placeholder="标签（逗号分隔，如 Vue, TypeScript）" class="input" />
      <input v-model="form.cover" placeholder="封面图 URL（可选）" class="input" />
      <textarea v-model="form.summary" rows="2" placeholder="摘要（可选）" class="input resize-none"></textarea>

      <div class="grid grid-cols-2 gap-4">
        <textarea v-model="form.content" rows="20" placeholder="正文（支持 Markdown）"
          class="input resize-y font-mono text-sm"></textarea>
        <div class="border border-gray-200 dark:border-gray-700 rounded-lg p-4 overflow-auto max-h-[600px]">
          <div class="text-xs text-gray-400 mb-2">预览</div>
          <div class="prose-content" v-html="preview"></div>
        </div>
      </div>

      <div class="flex flex-wrap gap-3 items-center">
        <label class="flex items-center gap-2 text-sm">
          <input v-model="form.isTop" type="checkbox" /> 置顶
        </label>
        <label class="flex items-center gap-2 text-sm">
          <input v-model="form.isFeatured" type="checkbox" /> 精选
        </label>
        <select v-model="form.status" class="input !w-auto text-sm">
          <option value="draft">草稿</option>
          <option value="published">立即发布</option>
          <option value="private">私密</option>
        </select>
        <button class="btn-primary ml-auto" :disabled="saving" @click="save">
          {{ saving ? '保存中...' : '保存' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { articleApi, categoryApi } from '@/api';
import { renderMarkdown } from '@/utils/markdown';

const route = useRoute();
const router = useRouter();
const isEdit = computed(() => !!route.params.id);

const categories = ref([]);
const form = ref({
  title: '', summary: '', content: '', cover: '',
  type: 'note', categoryId: undefined,
  isTop: false, isFeatured: false, status: 'draft',
});
const tagsInput = ref('');
const saving = ref(false);

const preview = computed(() => renderMarkdown(form.value.content || ''));

async function load() {
  categories.value = await categoryApi.list();
  if (isEdit.value) {
    const data = await articleApi.detail(route.params.id);
    const a = data.article;
    form.value = {
      title: a.title, summary: a.summary, content: a.content, cover: a.cover,
      type: a.type, categoryId: a.categoryId, isTop: a.isTop,
      isFeatured: a.isFeatured, status: a.status,
    };
    tagsInput.value = (a.tags || []).map((t) => t.name).join(', ');
  }
}

async function save() {
  if (!form.value.title || !form.value.content) {
    alert('标题和内容不能为空');
    return;
  }
  saving.value = true;
  try {
    const tags = tagsInput.value.split(',').map((s) => s.trim()).filter(Boolean);
    const payload = { ...form.value, tags };
    if (isEdit.value) {
      await articleApi.update(Number(route.params.id), payload);
    } else {
      await articleApi.create(payload);
    }
    router.push('/admin/articles');
  } finally {
    saving.value = false;
  }
}

onMounted(load);
</script>