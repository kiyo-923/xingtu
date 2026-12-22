<template>
  <!-- 强制阅读：复用共享公告弹窗，force=true 时为不可关闭的全屏遮罩 -->
  <AnnouncementDetailModal
    :open="!!activeAnnouncement"
    :announcement="activeAnnouncement"
    :force="true"
    :queue-count="store.forceReadQueue.length"
    :submitting="submitting"
    @acknowledge="acknowledge"
  />
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue';
import { announcementApi } from '@/api';
import { useUserStore } from '@/stores/user';
import { useAnnouncementStore } from '@/stores/announcement';
import AnnouncementDetailModal from '@/components/AnnouncementDetailModal.vue';

const userStore = useUserStore();
const store = useAnnouncementStore();

const submitting = ref(false);

// 当前弹窗展示的强制阅读公告
// 直接读 forceReadQueue[0]（避免组件 computed 套 Pinia computed 导致响应式依赖丢失）
// 并用 isLoggedIn 前置守卫：强制弹窗只对已登录用户生效
const activeAnnouncement = computed(() => {
  if (!userStore.isLoggedIn) return null; // 强制弹窗只对已登录用户生效
  return store.forceReadQueue[0] || null;
});

async function acknowledge() {
  if (!activeAnnouncement.value) return;
  submitting.value = true;
  const id = activeAnnouncement.value.id;
  try {
    await announcementApi.read(id);
  } catch (e) {
    // 接口失败也继续本地确认，避免弹窗卡死
    console.warn('[AnnouncementForceReader] mark read failed:', e?.message || e);
  } finally {
    store.markReadLocal(id);
    submitting.value = false;
  }
}

// 用户登录/登出变化时重新拉队列
watch(
  () => userStore.isLoggedIn,
  (loggedIn) => {
    if (loggedIn) store.fetchAll();
    else store.reset();
  },
);

// 定期刷新（后台新上架的强制阅读公告也能被感知）
let timer = null;
onMounted(async () => {
  if (userStore.isLoggedIn) await store.fetchAll();
  timer = setInterval(() => {
    if (userStore.isLoggedIn) store.fetchAll();
  }, 60 * 1000);
});
</script>
