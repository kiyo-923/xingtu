<template>
  <div class="relative">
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
          <button v-if="unread > 0" class="text-xs text-primary-600 hover:underline" @click="markAllRead">全部已读</button>
        </div>

        <div v-if="loading" class="py-8 text-center text-gray-400 text-sm">加载中...</div>
        <div v-else-if="!list.length" class="py-8 text-center text-gray-400 text-sm">
          <div class="text-3xl mb-1">🔔</div>
          暂无通知
        </div>
        <div v-else class="divide-y divide-gray-100 dark:divide-gray-700">
          <div v-for="n in list" :key="n.id"
            class="px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer"
            :class="{ 'bg-primary-50/50 dark:bg-primary-900/10': !n.isRead }"
            @click="handleClick(n)">
            <div class="flex items-start gap-2">
              <span class="text-lg shrink-0">{{ iconFor(n.type) }}</span>
              <div class="min-w-0 flex-1">
                <p class="text-sm font-medium truncate">{{ n.title }}</p>
                <p class="text-xs text-gray-500 mt-0.5 line-clamp-2">{{ n.content }}</p>
                <p class="text-[10px] text-gray-400 mt-1">{{ fromNow(n.createdAt) }}</p>
              </div>
              <button v-if="!n.isRead" class="w-2 h-2 rounded-full bg-primary-500 shrink-0 mt-1" @click.stop="markRead(n)"></button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import { notificationApi } from '@/api';
import { fromNow } from '@/utils/format';
import { useUserStore } from '@/stores/user';

const router = useRouter();
const userStore = useUserStore();
const open = ref(false);
const list = ref([]);
const total = ref(0);
const unread = ref(0);
const loading = ref(true);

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

async function markRead(n) {
  try {
    await notificationApi.markRead(n.id);
    n.isRead = true;
    unread.value = Math.max(0, unread.value - 1);
  } catch (e) {}
}

async function markAllRead() {
  try {
    await notificationApi.markAllRead();
    list.value.forEach(n => n.isRead = true);
    unread.value = 0;
  } catch (e) {}
}

function handleClick(n) {
  if (!n.isRead) markRead(n);
  if (n.link) router.push(n.link);
  open.value = false;
}

function iconFor(type) {
  const map = { comment: '💬', like: '❤', follow: '👥', system: '🔔' };
  return map[type] || '🔔';
}

function closeOnOutside(e) {
  if (open.value && !e.target.closest('.relative')) open.value = false;
}

onMounted(() => {
  load();
  document.addEventListener('click', closeOnOutside);
});
onUnmounted(() => document.removeEventListener('click', closeOnOutside));
</script>
