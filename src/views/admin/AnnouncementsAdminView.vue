<template>
  <div>
    <div class="flex items-center justify-between mb-4">
      <div>
        <h2 class="font-bold text-lg flex items-center gap-2"><AppIcon name="megaphone" class="w-5 h-5 text-primary-600" />站点公告</h2>
        <p class="text-xs text-gray-400 mt-1">公告记录 · 共 {{ total }} 条（发布后自动出现在此列表）</p>
      </div>
      <button class="btn-primary text-sm" @click="openForm()">+ 发布公告</button>
    </div>

    <!-- 新建 / 编辑表单 -->
    <div v-if="formOpen" class="card p-5 mb-5">
      <div class="flex items-center justify-between mb-4">
        <h3 class="font-semibold text-sm">{{ editingId ? '编辑公告' : '发布新公告' }}</h3>
        <button class="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300" @click="formOpen = false">
          <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
        </button>
      </div>
      <form @submit.prevent="submit" class="space-y-4 max-w-5xl">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div class="sm:col-span-2">
            <label class="block text-xs font-medium text-gray-500 mb-1">标题 *</label>
            <input v-model="form.title" maxlength="200" required
              class="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800" />
          </div>
          <div class="sm:col-span-2">
            <label class="block text-xs font-medium text-gray-500 mb-1">内容 *（支持纯文本或简短 HTML）</label>
            <textarea v-model="form.content" rows="8" required
              class="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2.5 text-sm leading-relaxed bg-white dark:bg-gray-800 resize-y min-h-[200px]"
              placeholder="例如：星途 v2.0 已上线，新增社区打卡功能" />
          </div>
          <div>
            <label class="block text-xs font-medium text-gray-500 mb-1">类型（颜色）</label>
            <select v-model="form.type"
              class="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800">
              <option value="info">信息（蓝）</option>
              <option value="warning">警告（橙）</option>
              <option value="success">成功（绿）</option>
              <option value="error">错误（红）</option>
              <option value="maintenance">系统维护（紫 - 停机/维护期间自动拦截写操作）</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-medium text-gray-500 mb-1">优先级（越大越靠前）</label>
            <input v-model.number="form.priority" type="number"
              class="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800" />
          </div>
          <div>
            <label class="block text-xs font-medium text-gray-500 mb-1">跳转链接（可选）</label>
            <input v-model="form.link" placeholder="https://… 或 /internal/path"
              class="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800" />
          </div>
          <div>
            <label class="block text-xs font-medium text-gray-500 mb-1">链接文案</label>
            <input v-model="form.linkText" placeholder="查看详情"
              class="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800" />
          </div>
          <div>
            <label class="block text-xs font-medium text-gray-500 mb-1">开始时间（留空立即生效）</label>
            <input v-model="form.startAt" type="datetime-local"
              class="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800" />
          </div>
          <div>
            <label class="block text-xs font-medium text-gray-500 mb-1">结束时间（留空永不过期）</label>
            <input v-model="form.endAt" type="datetime-local"
              class="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800" />
          </div>
          <div class="sm:col-span-2 flex flex-wrap gap-4 pt-2">
            <label class="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" v-model="form.isActive" class="accent-primary-600 w-4 h-4" />
              <span>立即启用</span>
            </label>
            <label class="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" v-model="form.dismissible" class="accent-primary-600 w-4 h-4" />
              <span>允许用户关闭（点 × 不再出现）</span>
            </label>
            <label class="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" v-model="form.loginOnly" class="accent-primary-600 w-4 h-4" />
              <span>仅登录用户可见</span>
            </label>
            <label class="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" v-model="form.forceRead" class="accent-primary-600 w-4 h-4" />
              <span class="text-red-600">强制阅读（登录用户必须确认后才能关闭横幅，登录/刷新时不可跳过）</span>
            </label>
          </div>
        </div>
        <div class="flex items-center gap-3 pt-2">
          <button type="submit" class="btn-primary text-sm" :disabled="submitting">
            {{ submitting ? '提交中…' : (editingId ? '保存修改' : '发布') }}
          </button>
          <button type="button" class="btn-ghost text-sm" @click="formOpen = false">取消</button>
        </div>
      </form>
    </div>

    <!-- 筛选 -->
    <div class="card p-3 mb-3 flex flex-wrap gap-2 items-center">
      <select v-model="filterType" class="border border-gray-200 dark:border-gray-700 rounded-lg px-2 py-1 text-sm bg-white dark:bg-gray-800">
        <option value="">全部类型</option>
        <option value="info">信息</option>
        <option value="warning">警告</option>
        <option value="success">成功</option>
        <option value="error">错误</option>
        <option value="maintenance">系统维护</option>
      </select>
      <input v-model="keyword" placeholder="搜索标题"
        class="border border-gray-200 dark:border-gray-700 rounded-lg px-2 py-1 text-sm bg-white dark:bg-gray-800 min-w-[160px]" />
      <button class="btn-ghost text-sm" @click="load">查询</button>
    </div>

    <!-- 列表 -->
    <BatchBar v-if="selected.length" :count="selected.length" @clear="clear" @confirm="removeSelected" />

    <div class="card overflow-hidden">
      <table class="w-full text-sm">
        <thead class="bg-gray-50 dark:bg-gray-800/60 text-gray-500">
          <tr>
            <th class="px-3 py-2.5 w-10">
              <input type="checkbox" :checked="allSelected(list)" @change="toggleAll(list)"
                class="accent-primary-600 w-4 h-4 cursor-pointer" />
            </th>
            <th class="text-left px-4 py-2.5 font-medium">状态</th>
            <th class="text-left px-4 py-2.5 font-medium">类型</th>
            <th class="text-left px-4 py-2.5 font-medium">标题</th>
            <th class="text-left px-4 py-2.5 font-medium">有效期</th>
            <th class="text-left px-4 py-2.5 font-medium">优先级</th>
            <th class="text-left px-4 py-2.5 font-medium">发布时间</th>
            <th class="text-right px-4 py-2.5 font-medium">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="a in list" :key="a.id" class="border-t border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/40">
            <td class="px-3 py-2.5">
              <input type="checkbox" :checked="isSelected(a)" @change="toggle(a)"
                class="accent-primary-600 w-4 h-4 cursor-pointer" />
            </td>
            <td class="px-4 py-2.5">
              <span class="text-xs px-2 py-0.5 rounded-full" :class="statusClass(statusOf(a))">{{ statusLabel(statusOf(a)) }}</span>
            </td>
            <td class="px-4 py-2.5">
              <span class="text-xs px-2 py-0.5 rounded-full" :class="typeClass(a.type)">{{ typeLabel(a.type) }}</span>
            </td>
            <td class="px-4 py-2.5">
              <div class="font-medium max-w-[260px] truncate" :title="a.title">{{ a.title }}</div>
            </td>
            <td class="px-4 py-2.5 text-xs text-gray-500 whitespace-nowrap">
              {{ a.startAt ? fmt(a.startAt) : '—' }} ~ {{ a.endAt ? fmt(a.endAt) : '∞' }}
            </td>
            <td class="px-4 py-2.5 text-xs">{{ a.priority }}</td>
            <td class="px-4 py-2.5 text-xs text-gray-500 whitespace-nowrap">{{ fmt(a.createdAt) }}</td>
            <td class="px-4 py-2.5 text-right whitespace-nowrap">
              <button class="text-xs mr-3" :class="a.isActive ? 'text-gray-400 hover:text-orange-500' : 'text-green-600 hover:text-green-700'"
                @click="toggleActive(a)">{{ a.isActive ? '停用' : '启用' }}</button>
              <button class="text-primary-600 hover:underline mr-3" @click="openForm(a)">编辑</button>
              <button class="text-red-500 hover:underline" @click="removeItem(a)">删除</button>
            </td>
          </tr>
          <tr v-if="!list.length">
            <td colspan="8" class="px-4 py-8 text-center text-gray-400 text-sm">
              {{ loading ? '加载中…' : '暂无记录，点击右上角「发布公告」创建第一条公告' }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 分页 -->
    <div v-if="totalPages > 1" class="flex items-center justify-center gap-2 mt-4 text-sm">
      <button class="btn-ghost text-xs" :disabled="page <= 1" @click="page--; load()">上一页</button>
      <span class="text-gray-500">{{ page }} / {{ totalPages }}</span>
      <button class="btn-ghost text-xs" :disabled="page >= totalPages" @click="page++; load()">下一页</button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { announcementApi } from '@/api';
import { messageAlert, messageConfirm } from '@/composables/useMessage';
import { useSelection } from '@/composables/useSelection';
import BatchBar from '@/components/BatchBar.vue';
import AppIcon from '@/components/AppIcon.vue';

const list = ref([]);
const total = ref(0);
const loading = ref(false);
const page = ref(1);
const pageSize = 20;
const filterType = ref('');
const keyword = ref('');

const formOpen = ref(false);
const editingId = ref(null);
const submitting = ref(false);

const defaultForm = () => ({
  title: '', content: '', type: 'info', link: '', linkText: '查看详情',
  startAt: '', endAt: '', isActive: true, priority: 0,
  dismissible: true, loginOnly: false, forceRead: false,
});
const form = ref(defaultForm());
const { selected, isSelected, toggle, toggleAll, clear, allSelected } = useSelection();

const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pageSize)));

// 当前时间（每 30 秒刷新），让"待生效 → 生效中 / 已过期"自动变化，无需手动刷新
const now = ref(Date.now());
let nowTimer = null;
onMounted(() => {
  load();
  nowTimer = setInterval(() => { now.value = Date.now(); }, 30 * 1000);
});
onUnmounted(() => clearInterval(nowTimer));

// 状态推导与后端 computeStatus 保持一致
function statusOf(a) {
  if (!a.isActive) return 'draft';
  const t = now.value;
  if (a.startAt && new Date(a.startAt).getTime() > t) return 'pending';
  if (a.endAt && new Date(a.endAt).getTime() < t) return 'expired';
  return 'active';
}
const statusLabel = (s) => ({ draft: '草稿', pending: '待生效', active: '生效中', expired: '已过期' }[s] || s);
const statusClass = (s) => ({
  draft: 'bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-300',
  pending: 'bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-300',
  active: 'bg-green-100 text-green-600 dark:bg-green-900/40 dark:text-green-300',
  expired: 'bg-orange-100 text-orange-600 dark:bg-orange-900/40 dark:text-orange-300',
}[s] || 'bg-gray-100 text-gray-500');

async function load() {
  loading.value = true;
  try {
    const res = await announcementApi.list({
      page: page.value,
      pageSize,
      type: filterType.value || undefined,
      keyword: keyword.value || undefined,
    });
    list.value = res?.list || [];
    total.value = res?.total || 0;
  } catch (e) {
    list.value = [];
    total.value = 0;
    await messageAlert(e?.message || '公告记录加载失败', { type: 'error' });
  } finally {
    loading.value = false;
  }
  clear();
}

function openForm(item) {
  if (item) {
    editingId.value = item.id;
    // 后端返回的 datetime-local 要转成 input[type=datetime-local] 能识别的格式
    const toLocal = (v) => v ? v.slice(0, 16) : '';
    form.value = {
      ...defaultForm(),
      title: item.title, content: item.content, type: item.type,
      link: item.link || '', linkText: item.linkText || '查看详情',
      startAt: toLocal(item.startAt), endAt: toLocal(item.endAt),
      isActive: item.isActive, priority: item.priority,
      dismissible: item.dismissible, loginOnly: item.loginOnly,
      forceRead: item.forceRead,
    };
  } else {
    editingId.value = null;
    form.value = defaultForm();
  }
  formOpen.value = true;
}

async function submit() {
  if (!form.value.title.trim() || !form.value.content.trim()) return;
  submitting.value = true;
  try {
    const payload = { ...form.value };
    // 空 datetime-local 字符串 → null
    payload.startAt = payload.startAt || null;
    payload.endAt = payload.endAt || null;
    const r = editingId.value
      ? await announcementApi.update(editingId.value, payload)
      : await announcementApi.create(payload);
    await messageAlert(r.message || '成功', { type: 'success' });
    formOpen.value = false;
    await load();
  } catch (e) {
    await messageAlert(e?.message || '操作失败', { type: 'error' });
  } finally {
    submitting.value = false;
  }
}

async function toggleActive(a) {
  try {
    const r = await announcementApi.toggle(a.id);
    a.isActive = !a.isActive;
    a.status = r?.status;
  } catch (e) {
    await messageAlert(e?.message || '操作失败', { type: 'error' });
  }
}

async function removeItem(a) {
  if (!(await messageConfirm(`确定删除公告 "${a.title}"？`, '删除公告'))) return;
  try {
    await announcementApi.remove(a.id);
    await messageAlert('已删除', { type: 'success' });
    await load();
  } catch {}
}

async function removeSelected() {
  const ids = [...selected.value];
  if (!ids.length) return;
  if (!(await messageConfirm(`确定删除选中的 ${ids.length} 项？删除后不可恢复。`))) return;
  let ok = 0, fail = 0;
  for (const id of ids) {
    try { await announcementApi.remove(id); ok++; } catch { fail++; }
  }
  clear();
  await load();
  if (fail) await messageAlert(`已删除 ${ok} 项，${fail} 项失败`, { type: 'warning' });
}

const typeClass = (t) => ({
  info: 'bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300',
  warning: 'bg-orange-100 text-orange-700 dark:bg-orange-900/50 dark:text-orange-300',
  success: 'bg-green-100 text-green-700 dark:bg-green-900/50 dark:text-green-300',
  error: 'bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300',
  maintenance: 'bg-purple-100 text-purple-700 dark:bg-purple-900/50 dark:text-purple-300',
})[t] || 'bg-gray-100 text-gray-700';

const typeLabel = (t) => ({
  info: '信息', warning: '警告', success: '成功', error: '错误',
  maintenance: '系统维护',
})[t] || t;

const fmt = (v) => v ? new Date(v).toLocaleString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—';

onMounted(load);
</script>
