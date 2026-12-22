<template>
  <Transition name="banner">
    <div v-if="visibleList.length" class="bg-gray-800/95 backdrop-blur text-sm text-white">
      <div
        v-for="a in visibleList" :key="a.id"
        class="mx-auto max-w-6xl px-4 py-2.5 flex items-start gap-3"
        :class="barClass(a.type)"
      >
        <AppIcon :name="icon(a.type)" class="shrink-0 mt-0.5 w-4 h-4" />

        <!-- 横幅主体：点击查看完整公告（普通弹窗） -->
        <div
          class="flex-1 min-w-0 flex items-start gap-2 cursor-pointer select-none"
          @click="openDetail(a)"
        >
          <span v-if="a.title" class="font-semibold shrink-0">{{ a.title }}</span>
          <div
            class="flex-1 min-w-0 opacity-90 break-words line-clamp-1"
            v-html="a.content"
          ></div>
          <a v-if="a.link" :href="a.link"
            class="shrink-0 underline underline-offset-2 hover:opacity-80"
            @click.stop.prevent="onLinkClick($event, a.link)">
            {{ a.linkText || '查看详情' }} →
          </a>
        </div>

        <!-- 关闭按钮：所有公告都可关闭，关闭即记为本机已读，不再重复出现 -->
        <button
          v-if="a.dismissible"
          class="shrink-0 -mt-0.5 -mr-1 p-1 rounded opacity-70 hover:opacity-100 hover:bg-white/15 transition"
          title="关闭此公告（不再显示）"
          aria-label="关闭此公告"
          @click.stop="dismiss(a)"
        >
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  </Transition>

  <!-- 公告详情弹窗（点击横幅触发：普通查看模式，可点空白 / X / ESC 关闭） -->
  <AnnouncementDetailModal
    :open="detailOpen"
    :announcement="detailAnnouncement"
    :force="false"
    @close="detailOpen = false"
  />
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import { useUserStore } from '@/stores/user';
import { useAnnouncementStore } from '@/stores/announcement';
import { announcementApi } from '@/api';
import AppIcon from '@/components/AppIcon.vue';
import AnnouncementDetailModal from '@/components/AnnouncementDetailModal.vue';

const router = useRouter();
const userStore = useUserStore();
const store = useAnnouncementStore();

// 统一数据源：Banner 与 ForceReader 共用同一个 Pinia store
const detailOpen = ref(false);
const detailAnnouncement = ref(null);

// 过滤：手动关闭过的不显示（公告被编辑后重新展示）+ loginOnly 的只对登录用户显示
const visibleList = computed(() =>
  store.items.filter((a) => {
    if (store.isDismissed(a)) return false;
    if (a.loginOnly && !userStore.isLoggedIn) return false;
    return true;
  }),
);

/**
 * 手动关闭横幅：
 * - 记为当前用户已读（强制阅读公告关闭后也不再弹强制遮罩）
 * - 永久不再展示，直到管理员修改这条公告
 */
async function dismiss(a) {
  store.dismiss(a);
  if (!userStore.isLoggedIn) return;
  try {
    await announcementApi.read(a.id);
  } catch (e) {
    // 接口失败也保留本地关闭记录，避免横幅反复出现
  }
  store.markReadLocal(a.id);
}

function openDetail(a) {
  detailAnnouncement.value = a;
  detailOpen.value = true;
}

function onLinkClick(e, href) {
  if (!href) return;
  if (/^https?:\/\//i.test(href)) return;
  e.preventDefault();
  router.push(href);
}

const barClass = (t) => ({
  info: 'bg-blue-600/95 dark:bg-blue-700/95',
  warning: 'bg-orange-500/95 dark:bg-orange-600/95',
  success: 'bg-emerald-600/95 dark:bg-emerald-700/95',
  error: 'bg-red-600/95 dark:bg-red-700/95',
  maintenance: 'bg-purple-600/95 dark:bg-purple-700/95',
})[t] || 'bg-gray-700/95';

const icon = (t) => ({
  info: 'info', warning: 'alert', success: 'check-circle',
  error: 'x-circle', maintenance: 'megaphone',
})[t] || 'megaphone';

// 切换账号后要读对应账号的关闭记录
watch(() => userStore.isLoggedIn, () => store.loadDismissed());

let timer = null;
onMounted(() => {
  store.loadDismissed();
  store.fetchAll();
  timer = setInterval(() => store.fetchAll(), 60 * 1000);
});
onUnmounted(() => {
  if (timer) clearInterval(timer);
});
</script>

<style scoped>
.banner-enter-active, .banner-leave-active { transition: all 0.25s ease; }
.banner-enter-from, .banner-leave-to { opacity: 0; transform: translateY(-8px); }
.fade-enter-active, .fade-leave-active { transition: opacity 0.2s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
</style>
