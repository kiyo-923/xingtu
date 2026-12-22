<template>
  <Teleport to="body">
    <transition name="ann-fade">
      <div
        v-if="open && announcement"
        class="fixed inset-0 flex items-center justify-center p-4"
        :class="force
          ? 'z-[9999] bg-black/60 backdrop-blur-md'
          : 'z-[9998] bg-black/45 backdrop-blur-sm'"
        @click.self="onMaskClick"
      >
        <div
          class="w-full max-w-xl bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 overflow-hidden"
        >
          <!-- 头部 -->
          <div
            class="px-5 py-3 border-b border-gray-100 dark:border-gray-800 flex items-center gap-2"
            :class="typeBar"
          >
            <AppIcon :name="iconName" class="w-4 h-4 shrink-0" />
            <span class="font-semibold text-sm flex-1 min-w-0 truncate">
              {{ announcement.title || '公告详情' }}
            </span>
            <!-- 强制阅读：显示剩余待读数，且不提供关闭按钮 -->
            <span
              v-if="force"
              class="shrink-0 text-[11px] font-bold px-2 py-0.5 rounded-full bg-black/10 dark:bg-white/10"
            >
              {{ queueCount }} 条待读
            </span>
            <button
              v-else
              class="shrink-0 opacity-60 hover:opacity-100"
              title="关闭"
              @click="close"
            >
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <!-- 正文：完整富文本 -->
          <div
            ref="contentRef"
            class="px-5 py-4 text-sm leading-relaxed text-gray-700 dark:text-gray-200 prose-content overflow-y-auto"
            :class="force ? 'max-h-[50vh]' : 'max-h-[60vh]'"
            v-html="announcement.content"
          ></div>

          <!-- 链接 -->
          <div v-if="announcement.link" class="px-5 pb-3 text-sm">
            <a
              :href="announcement.link"
              class="inline-flex items-center gap-1 text-primary-600 dark:text-primary-400 hover:underline"
              @click.prevent="onLinkClick($event, announcement.link)"
            >{{ announcement.linkText || '前往查看' }} →</a>
          </div>

          <!-- 底部：强制阅读只能点「我已阅读」，普通查看可直接关闭 -->
          <div
            class="px-5 py-3 border-t border-gray-100 dark:border-gray-800 flex items-center justify-end gap-2"
          >
            <template v-if="force">
              <button class="btn-primary text-sm" :disabled="submitting" @click="emit('acknowledge')">
                {{ submitting ? '提交中…' : '我已阅读' }}
              </button>
            </template>
            <template v-else>
              <button class="btn-ghost text-sm" @click="close">关闭</button>
            </template>
          </div>
        </div>
      </div>
    </transition>
  </Teleport>
</template>

<script setup>
import { computed, ref, watch, onMounted, onUnmounted, nextTick } from 'vue';
import { useRouter } from 'vue-router';
import AppIcon from '@/components/AppIcon.vue';

/**
 * 公告详情弹窗（共用组件）
 * - force=true  ：强制阅读模式。全屏遮罩、无关闭按钮、点空白 / ESC 均不关闭，必须点「我已阅读」
 * - force=false ：普通查看模式。右上角 X、点空白、ESC 均可关闭，关闭后不影响页面其他操作
 */
const props = defineProps({
  open: { type: Boolean, default: false },
  announcement: { type: Object, default: null },
  force: { type: Boolean, default: false },
  queueCount: { type: Number, default: 1 },
  submitting: { type: Boolean, default: false },
});
const emit = defineEmits(['close', 'acknowledge']);

const router = useRouter();
const contentRef = ref(null);

const iconName = computed(() => ({
  info: 'info',
  warning: 'alert',
  success: 'check-circle',
  error: 'x-circle',
  maintenance: 'megaphone',
})[props.announcement?.type] || 'megaphone');

const typeBar = computed(() => ({
  info: 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300',
  warning: 'bg-orange-50 dark:bg-orange-900/20 text-orange-700 dark:text-orange-300',
  success: 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300',
  error: 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300',
  maintenance: 'bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300',
})[props.announcement?.type] || 'bg-gray-50 dark:bg-gray-800');

function close() {
  if (props.force) return; // 强制阅读不允许关闭
  emit('close');
}

function onMaskClick() {
  close();
}

function onLinkClick(e, href) {
  if (!href) return;
  if (!/^https?:\/\//i.test(href)) {
    e.preventDefault();
    router.push(href);
  }
}

function onKeydown(e) {
  if (e.key !== 'Escape') return;
  // 强制阅读模式吞掉 ESC，避免绕过拦截
  if (props.force) {
    e.stopPropagation();
    return;
  }
  if (props.open) close();
}

// 切换公告时滚回顶部
watch(() => props.announcement?.id, () => {
  nextTick(() => { if (contentRef.value) contentRef.value.scrollTop = 0; });
});

onMounted(() => window.addEventListener('keydown', onKeydown));
onUnmounted(() => window.removeEventListener('keydown', onKeydown));
</script>

<style scoped>
.ann-fade-enter-active, .ann-fade-leave-active { transition: opacity 0.22s ease; }
.ann-fade-enter-from, .ann-fade-leave-to { opacity: 0; }
</style>
