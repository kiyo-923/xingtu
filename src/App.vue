<template>
  <div class="min-h-screen flex flex-col">
    <SiteHeader v-if="!isAdminRoute" />
    <AnnouncementBanner v-if="!isAdminRoute" />
    <main class="flex-1" :class="isAdminRoute ? '' : 'w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8'">
      <router-view v-slot="{ Component }">
        <transition name="fade" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </main>
    <SiteFooter v-if="!isAdminRoute" />
    <BackToTop v-if="!isAdminRoute" />
    <AiChatWidget v-if="!isAdminRoute" />
    <MessageDialog ref="messageDialogRef" />
    <!-- 全局强制阅读弹窗（App 级常驻，只有存在 forceRead 且未确认的公告时才渲染内容） -->
    <AnnouncementForceReader v-if="!isAdminRoute" />
  </div>
</template>

<script setup>
import { computed, ref, watch, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import SiteHeader from '@/components/SiteHeader.vue';
import SiteFooter from '@/components/SiteFooter.vue';
import BackToTop from '@/components/BackToTop.vue';
import AiChatWidget from '@/components/AiChatWidget.vue';
import AnnouncementBanner from '@/components/AnnouncementBanner.vue';
import AnnouncementForceReader from '@/components/AnnouncementForceReader.vue';
import MessageDialog from '@/components/MessageDialog.vue';
import { useAnnouncementStore } from '@/stores/announcement';
import { messageState } from '@/composables/useMessage';

const route = useRoute();
const isAdminRoute = computed(() => route.path.startsWith('/admin'));

const store = useAnnouncementStore();

const messageDialogRef = ref(null);
watch(messageState, (state) => {
  if (state && messageDialogRef.value) {
    messageDialogRef.value.open(state);
    messageState.value = null;
  }
});

// 应用启动时立即拉取一次公告（维护状态 + 强制阅读队列），不阻塞渲染
onMounted(() => {
  store.fetchAll();
});
</script>

<style>
.fade-enter-active, .fade-leave-active { transition: opacity 0.2s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }

.slide-enter-active, .slide-leave-active { transition: transform 0.25s ease, opacity 0.25s ease; }
.slide-enter-from, .slide-leave-to { transform: translateX(100%); opacity: 0; }
</style>
