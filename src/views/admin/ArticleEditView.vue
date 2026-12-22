<template>
  <div class="max-w-6xl relative">
    <!-- 标题栏 -->
    <div class="flex items-center justify-between mb-6">
      <div>
        <h2 class="text-2xl font-bold flex items-center gap-2">
          <AppIcon :name="isEdit ? 'edit' : 'pen'" class="w-6 h-6" />
          <span>{{ isEdit ? '编辑笔记' : '写下笔记' }}</span>
        </h2>
        <p class="text-sm text-gray-400 mt-1">{{ isEdit ? '修改你的作品内容' : '开始你的创作之旅' }}</p>
      </div>
      <div class="flex items-center gap-3">
        <button class="btn-ghost text-sm" @click="router.back()">← 返回</button>
      </div>
    </div>

    <!-- 标题 + 标签（并排） -->
    <div class="grid md:grid-cols-[1fr_280px] gap-4 mb-4">
      <div class="card p-6">
        <input v-model="form.title" placeholder="请输入文章标题..."
          class="w-full text-2xl font-bold border-0 !ring-0 !px-0 bg-transparent placeholder:text-gray-300" />
      </div>
      <div class="card p-4">
        <label class="flex items-center gap-1.5 text-sm font-medium mb-2"><AppIcon name="tag" class="w-4 h-4" /> 标签</label>
        <input v-model="tagsInput" placeholder="多个标签用逗号分隔" class="input" />
      </div>
    </div>

    <!-- 主体：设置面板 + 编辑器 -->
    <div class="grid lg:grid-cols-[1fr_280px] gap-4">
      <!-- 左：编辑器 -->
      <div class="space-y-4">
        <!-- 封面图 + 摘要（并排） -->
        <div class="grid md:grid-cols-2 gap-4">
          <div class="card p-4">
            <label class="flex items-center gap-1.5 text-sm font-medium mb-2"><AppIcon name="camera" class="w-4 h-4" /> 封面图</label>
            <div v-if="form.cover" class="relative inline-block">
              <img :src="resolveImg(form.cover)"
                class="max-h-40 rounded-lg border border-gray-200 dark:border-gray-700 object-contain bg-gray-50 dark:bg-gray-800" />
              <button type="button" @click="form.cover = ''"
                class="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-red-500 text-white hover:bg-red-600 shadow-lg grid place-items-center"><AppIcon name="x" class="w-3.5 h-3.5" /></button>
            </div>
            <label v-else class="block cursor-pointer">
              <input type="file" accept="image/png,image/jpeg,image/gif,image/webp" class="hidden" @change="onCoverUpload" />
              <div class="w-full h-32 rounded-xl border-2 border-dashed border-gray-300 dark:border-gray-600 grid place-items-center hover:border-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/20 transition-all">
                <div class="text-center text-gray-400">
                  <AppIcon name="image" class="w-8 h-8 mx-auto mb-1" />
                  <div class="text-xs">{{ uploading ? '上传中...' : '点击上传封面图' }}</div>
                </div>
              </div>
            </label>
          </div>

          <div class="card p-4">
            <label class="flex items-center gap-1.5 text-sm font-medium mb-2"><AppIcon name="file-text" class="w-4 h-4" /> 摘要</label>
            <textarea v-model="form.summary" rows="5" placeholder="简短描述文章内容（可选）" class="input resize-none h-full"></textarea>
          </div>
        </div>

        <!-- 正文（Word 式富文本 + 预览切换） -->
        <div class="card p-4">
          <div class="flex items-center justify-between mb-3">
            <label class="text-sm font-medium flex items-center gap-2"><AppIcon name="file-text" class="w-4 h-4" /> 正文内容</label>
            <div class="flex items-center gap-3">
              <span class="text-xs text-gray-400">可像 Word 一样设置字体、字号、颜色、对齐，并插入图片 / 视频 / 链接</span>
              <button class="btn-ghost text-xs !py-1 !px-3 border border-gray-200 dark:border-gray-700 hover:border-primary-300 hover:text-primary-600 flex items-center gap-1"
                @click="showRichPreview = !showRichPreview">
                <AppIcon :name="showRichPreview ? 'edit' : 'eye'" class="w-3.5 h-3.5" />
                {{ showRichPreview ? '返回编辑' : '预览' }}
              </button>
            </div>
          </div>
          <RichTextEditor v-if="!showRichPreview" v-model="form.extraContent" />
          <div v-else class="min-h-[600px] overflow-auto max-h-[800px] bg-gray-50 dark:bg-gray-800/50 rounded-lg p-6">
            <div class="prose-content" v-html="richPreview"></div>
          </div>
        </div>
      </div>

      <!-- 右：设置面板 -->
      <div class="space-y-4">
        <div class="card p-4 sticky top-4">
          <h3 class="font-bold mb-4 flex items-center gap-2"><AppIcon name="settings" class="w-5 h-5" /> 发布设置</h3>

          <!-- 分类 -->
          <div class="mb-4">
            <label class="block text-xs text-gray-400 mb-1">分类</label>
            <select v-model="form.categoryId" class="input text-sm">
              <option :value="undefined">未分类</option>
              <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
            </select>
          </div>

          <!-- 专栏 -->
          <div class="mb-4">
            <label class="block text-xs text-gray-400 mb-1">所属专栏</label>
            <select v-model="form.seriesId" class="input text-sm">
              <option :value="null">不归属专栏</option>
              <option v-for="s in seriesList" :key="s.id" :value="s.id">{{ s.title }}</option>
            </select>
            <input v-if="form.seriesId" v-model.number="form.seriesOrder" type="number" min="0"
              placeholder="专栏内排序（数字越小越靠前）" class="input text-sm mt-2" />
          </div>

          <!-- 类型 -->
          <div class="mb-4">
            <label class="block text-xs text-gray-400 mb-1">类型</label>
            <select v-model="form.type" class="input text-sm">
              <option value="note">学习笔记</option>
              <option value="method">方法论</option>
              <option value="resource">资源推荐</option>
              <option value="review">学习复盘</option>
              <option value="qa">问答</option>
            </select>
          </div>

          <!-- 状态 -->
          <div class="mb-4">
            <label class="block text-xs text-gray-400 mb-1">发布状态</label>
            <div class="space-y-2">
              <label v-for="opt in statusOptions" :key="opt.value"
                class="flex items-center gap-2 p-2 rounded-lg cursor-pointer border transition-colors"
                :class="form.status === opt.value ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20' : 'border-gray-200 dark:border-gray-700'">
                <input type="radio" v-model="form.status" :value="opt.value" class="accent-primary-500" />
                <span class="text-sm">{{ opt.label }}</span>
              </label>
            </div>
            <input v-if="form.status === 'scheduled'" v-model="form.scheduledAt" type="datetime-local"
              class="input text-sm mt-2" />
          </div>

          <!-- 选项 -->
          <div class="mb-4 space-y-2">
            <label class="flex items-center gap-2 text-sm cursor-pointer">
              <input v-model="form.isTop" type="checkbox" class="accent-primary-500" />
              <span class="flex items-center gap-1"><AppIcon name="pin" class="w-4 h-4" /> 置顶</span>
            </label>
            <label class="flex items-center gap-2 text-sm cursor-pointer">
              <input v-model="form.isFeatured" type="checkbox" class="accent-primary-500" />
              <span class="flex items-center gap-1"><AppIcon name="star" class="w-4 h-4" /> 精选</span>
            </label>
          </div>

          <!-- 密码保护 -->
          <div class="mb-4">
            <label class="flex items-center gap-2 text-sm cursor-pointer">
              <input v-model="passwordEnabled" type="checkbox" class="accent-primary-500" />
              <span class="flex items-center gap-1"><AppIcon name="lock" class="w-4 h-4" /> 密码保护</span>
            </label>
            <input v-if="passwordEnabled" v-model="form.password" type="text" class="input text-sm mt-2"
              :placeholder="hasPassword ? '留空则保持原密码' : '设置访问密码'" />
            <p v-if="hasPassword && !passwordEnabled" class="text-xs text-gray-400 mt-1">保存后将取消密码保护</p>
          </div>

          <!-- 保存按钮 -->
          <div class="space-y-2">
            <button class="btn-primary w-full flex items-center justify-center gap-1.5" :disabled="saving" @click="save()">
              <AppIcon :name="saving ? 'clock' : (form.status === 'published' ? 'rocket' : 'check')" class="w-4 h-4" />
              {{ saving ? '保存中...' : (form.status === 'published' ? '立即发布' : '保存') }}
            </button>
            <button v-if="form.status !== 'draft'" class="btn-ghost w-full text-sm" :disabled="saving" @click="saveAsDraft">
              存为草稿
            </button>
          </div>

          <!-- 字数统计 -->
          <div class="mt-4 pt-4 border-t border-gray-100 dark:border-gray-700 text-xs text-gray-400 flex justify-between">
            <span>字数：{{ plainTextLen }}</span>
            <span>预计阅读：{{ readingTime }} 分钟</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { articleApi, categoryApi, mediaApi, seriesApi } from '@/api';
import { renderExtraContentSync } from '@/utils/richText';
import { messageAlert } from '@/composables/useMessage';
import { useOperationGuard } from '@/composables/useOperationGuard';
import { useUserStore } from '@/stores/user';
import RichTextEditor from '@/components/RichTextEditor.vue';
import AppIcon from '@/components/AppIcon.vue';

const statusOptions = [
  { value: 'draft', label: '草稿' },
  { value: 'published', label: '立即发布' },
  { value: 'scheduled', label: '定时发布' },
  { value: 'private', label: '私密' },
];

function resolveImg(u) {
  if (!u) return '';
  if (/^(https?:|data:|blob:|\/)/.test(u)) return u;
  return `/${u}`;
}

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();
const { guardWrite } = useOperationGuard();
const isEdit = computed(() => !!route.params.id);

const categories = ref([]);
const seriesList = ref([]);
const form = ref({
  title: '', summary: '', content: '', cover: '', extraContent: '',
  type: 'note', categoryId: undefined,
  isTop: false, isFeatured: false, status: 'draft',
  password: '', scheduledAt: '', seriesId: null, seriesOrder: 0,
});
const tagsInput = ref('');
const saving = ref(false);
const uploading = ref(false);
// 是否开启密码保护；hasPassword 表示原文章已设有密码（留空则保持原密码）
const passwordEnabled = ref(false);
const hasPassword = ref(false);

const showRichPreview = ref(false);

// 富文本纯文本长度估算（去除 HTML 标签）
const plainTextLen = computed(() => {
  const html = form.value.extraContent || '';
  const stripped = html.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ');
  return stripped.length;
});
const richPreview = computed(() => renderExtraContentSync(form.value.extraContent || ''));
const readingTime = computed(() => Math.max(1, Math.ceil(plainTextLen.value / 400)));

async function load() {
  const [cats, series] = await Promise.all([
    categoryApi.list(),
    seriesApi.list({ pageSize: 100 }),
  ]);
  categories.value = cats;
  // 专栏：管理员可见全部，普通用户只看到自己创建的专栏
  seriesList.value = (series.list || []).filter(
    (s) => userStore.user?.role === 'admin' || s.userId === userStore.user?.id,
  );
  if (isEdit.value) {
    const data = await articleApi.detail(route.params.id);
    const a = data.article;
    hasPassword.value = !!a.hasPassword;
    passwordEnabled.value = !!a.hasPassword;
    form.value = {
      title: a.title, summary: a.summary, content: a.content,
      cover: Array.isArray(a.cover) ? (a.cover[0] || '') : (a.cover || ''),
      extraContent: a.extraContent || '',
      type: a.type, categoryId: a.categoryId, isTop: a.isTop,
      isFeatured: a.isFeatured, status: a.status,
      password: '', scheduledAt: toLocalInput(a.scheduledAt),
      seriesId: a.seriesId || null, seriesOrder: a.seriesOrder || 0,
    };
    tagsInput.value = (a.tags || []).map((t) => t.name).join(', ');
  }
}

// 后端 ISO 时间 → datetime-local 需要的本地时间字符串
function toLocalInput(v) {
  if (!v) return '';
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

async function save(status) {
  if (!form.value.title || !form.value.extraContent) {
    await messageAlert('标题和正文不能为空', { type: 'warning' });
    return;
  }
  if (status) form.value.status = status;
  if (form.value.status === 'scheduled' && !form.value.scheduledAt) {
    await messageAlert('请选择定时发布的时间', { type: 'warning' });
    return;
  }
  if (passwordEnabled.value && !form.value.password && !hasPassword.value) {
    await messageAlert('请输入访问密码，或关闭密码保护', { type: 'warning' });
    return;
  }
  if (!(await guardWrite('article'))) return;
  saving.value = true;
  try {
    const tags = tagsInput.value.split(',').map((s) => s.trim()).filter(Boolean);
    const { password, scheduledAt, ...rest } = form.value;
    const payload = { ...rest, tags };
    // 开启且填写了新密码才下发；关闭时下发空串以清除原密码
    if (passwordEnabled.value) {
      if (password) payload.password = password;
    } else {
      payload.password = '';
    }
    payload.scheduledAt = form.value.status === 'scheduled' && scheduledAt
      ? new Date(scheduledAt).toISOString()
      : null;
    if (!payload.seriesId) payload.seriesId = null;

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

function saveAsDraft() {
  save('draft');
}

async function onCoverUpload(e) {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;
  uploading.value = true;
  try {
    const fd = new FormData();
    fd.append('file', file);
    const r = await mediaApi.upload(fd);
    if (r?.url) form.value.cover = r.url;
  } catch (err) {
    await messageAlert(err?.message || '上传失败', { type: 'error' });
  } finally {
    uploading.value = false;
  }
}

onMounted(load);
</script>
