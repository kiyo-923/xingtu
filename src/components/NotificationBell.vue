<template>
  <div class="relative" ref="rootRef">
    <button class="btn-ghost !px-2 relative" @click="open = !open" title="通知">
      <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
          d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
      </svg>
      <span v-if="unread > 0"
        class="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold grid place-items-center">
        {{ unread > 99 ? '99+' : unread }}
      </span>
    </button>

    <Transition name="fade">
      <div v-if="open" class="absolute right-0 mt-2 w-80 max-h-96 overflow-y-auto bg-white dark:bg-gray-800 rounded-xl shadow-xl border border-gray-100 dark:border-gray-700 z-50">
        <div class="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-gray-700">
          <span class="font-bold text-sm">通知 ({{ total }})</span>
          <div class="flex items-center gap-3">
            <button v-if="unread > 0" class="text-xs text-primary-600 hover:underline" @click="markAllRead">全部已读</button>
            <button v-if="total > 0" class="text-xs text-gray-400 hover:text-red-500 hover:underline" @click="handleClearAll">清空全部</button>
          </div>
        </div>

        <div v-if="loading" class="py-8 text-center text-gray-400 text-sm">加载中...</div>
        <div v-else-if="!list.length" class="py-8 text-center text-gray-400 text-sm">
          <AppIcon name="bell" class="w-8 h-8 mx-auto mb-1 opacity-60" />
          暂无通知
        </div>
        <div v-else class="divide-y divide-gray-100 dark:divide-gray-700">
          <div v-for="n in list" :key="n.id"
            class="px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer"
            :class="{ 'bg-primary-50/50 dark:bg-primary-900/10': !n.isRead }"
            @click="handleClick(n)">
            <div class="flex items-start gap-2">
              <AppIcon :name="iconFor(n.type)" class="w-4 h-4 shrink-0 mt-0.5 text-gray-500 dark:text-gray-400" />
              <div class="min-w-0 flex-1">
                <p class="text-sm font-medium truncate">
                  <span v-if="n.type === 'notice'"
                    class="inline-block mr-1 px-1.5 py-px rounded text-[10px] font-bold align-middle bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
                    公告
                  </span>
                  {{ displayTitle(n) }}
                </p>
                <p class="text-xs text-gray-500 mt-0.5 line-clamp-2">{{ n.content }}</p>
                <p class="text-[10px] text-gray-400 mt-1">{{ fromNow(n.createdAt) }}</p>
              </div>
              <button v-if="!n.isRead" class="w-2 h-2 rounded-full bg-primary-500 shrink-0 mt-1" @click.stop="markReadItem(n)"></button>
            </div>
          </div>
        </div>
      </div>
    </Transition>

    <!-- 公告详情：从铃铛点开的是普通查看弹窗，可点空白 / X / ESC 关闭，不触发强制阅读拦截 -->
    <AnnouncementDetailModal
      :open="detailOpen"
      :announcement="detailItem"
      :force="false"
      @close="detailOpen = false"
    />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { notificationApi, announcementApi } from '@/api';
import { fromNow } from '@/utils/format';
import { useUserStore } from '@/stores/user';
import { useAnnouncementStore } from '@/stores/announcement';
import { messageAlert, messageConfirm } from '@/composables/useMessage';
import { useClickOutside } from '@/composables/useClickOutside';
import AppIcon from '@/components/AppIcon.vue';
import AnnouncementDetailModal from '@/components/AnnouncementDetailModal.vue';

const router = useRouter();
const userStore = useUserStore();
const annStore = useAnnouncementStore();
const open = ref(false);
const rootRef = ref(null);
const list = ref([]);
const total = ref(0);
const unread = ref(0);
const loading = ref(true);

// 从铃铛点开的公告详情（普通弹窗，非强制阅读）
const detailOpen = ref(false);
const detailItem = ref(null);

// 统一交互：点击面板外部空白区域关闭
useClickOutside(rootRef, () => { open.value = false; });

async function load() {
  if (!userStore.isLoggedIn) return;
  loading.value = true;
  try {
    const d = await notificationApi.list();
    list.value = d.list || [];
    total.value = d.total || 0;
    unread.value = d.unread || 0;
  } finally { loading.value = false; }
}

/** 去掉后端加在标题前的 [公告] 标记，界面上用 chip 展示 */
function displayTitle(n) {
  return n.type === 'notice' ? String(n.title || '').replace(/^\[公告\]\s*/, '') : n.title;
}

/** 标记单条已读：公告走公告已读接口，普通通知走通知接口 */
async function markReadItem(n) {
  if (n.isRead) return;
  try {
    if (n.announcementId) await announcementApi.read(n.announcementId);
    else await notificationApi.markRead(n.id);
  } catch (e) {}
  n.isRead = true;
  unread.value = Math.max(0, unread.value - 1);
  // 同步公告 store：已看过的公告不该再走强制阅读弹窗
  if (n.announcementId) annStore.markReadLocal(n.announcementId);
}

async function markAllRead() {
  try {
    await notificationApi.markAllRead();
    list.value.forEach(n => n.isRead = true);
    unread.value = 0;
    open.value = false;
    // 公告已读记录由后端一并写入，刷新 store 让强制阅读队列同步清空
    await annStore.fetchAll();
  } catch (e) {}
}

async function handleClearAll() {
  if (!(await messageConfirm(`确定清空全部 ${total.value} 条通知？此操作不可恢复`, '清空通知'))) return;
  try {
    await notificationApi.clearAll();
    // 站点公告属于公共内容，清空个人通知后仍会展示，这里重新拉一次
    await load();
    open.value = false;
  } catch (e) {
    await messageAlert(e?.message || '清空失败', { type: 'error' });
  }
}

async function handleClick(n) {
  // 公告消息：打开普通详情弹窗（不触发强制阅读拦截）
  if (n.announcementId) {
    await openAnnouncement(n);
    return;
  }
  await markReadItem(n);
  if (n.link) router.push(n.link);
  open.value = false;
}

async function openAnnouncement(n) {
  open.value = false;
  try {
    // 详情接口返回完整富文本内容
    const d = await announcementApi.getById(n.announcementId);
    detailItem.value = d?.data || d;
  } catch (e) {
    // 兜底：用列表里的预览内容展示
    detailItem.value = { id: n.announcementId, title: n.title, content: n.content };
  }
  detailOpen.value = true;
  markReadItem(n);
}

function iconFor(type) {
  const map = { comment: 'chat', like: 'heart', follow: 'users', system: 'bell', announcement: 'megaphone', notice: 'megaphone' };
  return map[type] || 'bell';
}

onMounted(load);
</script>
