<template>
  <div ref="rootRef">
    <!-- 悬浮球 -->
    <transition name="zoom">
      <button v-show="!open" @click="open = true"
        class="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-primary-600 text-white
               shadow-lg shadow-primary-600/25 grid place-items-center hover:scale-110 transition-transform"
        title="知途 · AI 助手">
        <svg class="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round"
            d="M22 10 12 5 2 10l10 5 10-5zM22 10v5M6 12.5V17c0 1.5 2.7 2.7 6 2.7s6-1.2 6-2.7v-4.5" />
        </svg>
      </button>
    </transition>

    <!-- 聊天面板 -->
    <transition name="panel">
      <div v-show="open"
        class="fixed z-50 flex flex-col bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-2xl overflow-hidden"
        :class="expanded
          ? 'inset-4 sm:inset-8 md:inset-auto md:top-1/2 md:left-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:w-[min(56rem,92vw)] md:h-[min(52rem,92vh)]'
          : 'bottom-6 right-4 sm:right-6 w-[min(24rem,calc(100vw-2rem))] h-[min(34rem,calc(100vh-6rem))]'">
        <!-- 头部 -->
        <div class="flex items-center gap-3 px-4 py-3 border-b border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50 shrink-0">
          <div class="w-9 h-9 rounded-xl bg-primary-600 text-white grid place-items-center shrink-0">
            <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round"
                d="M22 10 12 5 2 10l10 5 10-5zM22 10v5M6 12.5V17c0 1.5 2.7 2.7 6 2.7s6-1.2 6-2.7v-4.5" />
            </svg>
          </div>
          <div class="flex-1 min-w-0">
            <p class="text-sm font-semibold text-gray-900 dark:text-gray-100">知途</p>
            <p class="text-xs text-gray-500 dark:text-gray-400">{{ expanded ? '已放大 — 专注阅读' : '星途专属 AI 助手' }}</p>
          </div>
          <button @click="reset" class="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors" title="清空对话">
            <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h5M20 20v-5h-5M20 9A8 8 0 0 0 5.6 5.6L4 9m0 6a8 8 0 0 0 14.4 3.4L20 15" />
            </svg>
          </button>
          <!-- 放大 / 还原按钮 -->
          <button @click="expanded = !expanded" class="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors" :title="expanded ? '还原' : '放大'">
            <svg v-if="!expanded" class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M4 8V4h4M20 8V4h-4M4 16v4h4M20 16v4h-4" />
            </svg>
            <svg v-else class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9 4v4H5M9 20v-4H5M20 9h-4V5M20 15h-4v4" />
            </svg>
          </button>
          <button @click="open = false" class="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors" title="收起">
            <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <!-- 消息列表 -->
        <div ref="listRef" class="flex-1 overflow-y-auto px-4 py-4 space-y-4" :class="expanded ? 'px-6 py-5' : ''">
          <div v-for="(msg, i) in messages" :key="i" :data-msg-index="i" :class="['flex gap-2', msg.role === 'user' ? 'justify-end' : 'justify-start']">
            <div v-if="msg.role === 'assistant'" class="w-7 h-7 rounded-lg bg-primary-600 text-white grid place-items-center shrink-0 mt-0.5" :class="expanded ? 'w-9 h-9' : ''">
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round"
                  d="M22 10 12 5 2 10l10 5 10-5zM22 10v5M6 12.5V17c0 1.5 2.7 2.7 6 2.7s6-1.2 6-2.7v-4.5" />
              </svg>
            </div>
            <div class="max-w-[80%] space-y-2" :class="expanded ? 'max-w-[75%]' : ''" @click="onLinkClick">
              <!-- 用户提问：纯文本 -->
              <div v-if="msg.role === 'user'"
                class="px-3.5 py-2.5 rounded-2xl leading-relaxed whitespace-pre-wrap break-words
                       bg-primary-600 text-white rounded-br-md"
                :class="expanded ? 'px-4 py-3 text-base' : 'text-sm'">
                {{ msg.content }}
              </div>
              <!-- 知途回复：Markdown 渲染 -->
              <div v-else
                class="rounded-2xl break-words text-gray-800 dark:text-gray-200
                       bg-gray-100 dark:bg-gray-800 rounded-bl-md prose-content ai-md"
                :class="expanded ? 'px-4 py-3 text-base' : 'px-3.5 py-2.5 text-sm'"
                v-html="msg.html || ''"></div>
              <!-- 相关文章 -->
              <div v-if="msg.articles && msg.articles.length" class="space-y-1.5">
                <a v-for="a in msg.articles" :key="a.id" :href="`/article/${a.slug}`"
                  class="flex items-center gap-1.5 text-xs text-primary-600 dark:text-primary-400 hover:underline">
                  <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M19 11H5m14 0a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2m14 0V9a2 2 0 0 0-2-2M5 11V9a2 2 0 0 1 2-2m0 0V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v2M7 7h10" />
                  </svg>
                  <span class="truncate">{{ a.title }}</span>
                </a>
              </div>
            </div>
          </div>

          <!-- 加载态 -->
          <div v-if="loading" class="flex gap-2 justify-start">
            <div class="w-7 h-7 rounded-lg bg-primary-600 text-white grid place-items-center shrink-0 mt-0.5">
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round"
                  d="M22 10 12 5 2 10l10 5 10-5zM22 10v5M6 12.5V17c0 1.5 2.7 2.7 6 2.7s6-1.2 6-2.7v-4.5" />
              </svg>
            </div>
            <div class="px-3.5 py-2.5 rounded-2xl rounded-bl-md bg-gray-100 dark:bg-gray-800 flex items-center gap-1">
              <span class="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce" style="animation-delay: 0ms"></span>
              <span class="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce" style="animation-delay: 150ms"></span>
              <span class="w-1.5 h-1.5 rounded-full bg-gray-400 animate-bounce" style="animation-delay: 300ms"></span>
            </div>
          </div>
        </div>

        <!-- 输入区 -->
        <div class="border-t border-gray-100 dark:border-gray-800 p-3 shrink-0" :class="expanded ? 'p-4' : ''">
          <form @submit.prevent="send" class="flex items-end gap-2">
            <input v-model="input" ref="inputRef" type="text" maxlength="2000"
              placeholder="问知途点什么…" :disabled="loading"
              class="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700
                     bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100
                     placeholder-gray-400 dark:placeholder-gray-500
                     focus:outline-none focus:ring-2 focus:ring-primary-500/40 focus:border-primary-500 transition"
              :class="expanded ? 'text-base py-3' : 'text-sm'" />
            <button type="submit" :disabled="loading || !input.trim()"
              class="shrink-0 px-4 py-2.5 rounded-xl bg-primary-600 text-white font-medium
                     hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed
                     transition-colors grid place-items-center"
              :class="expanded ? 'px-5 py-3 text-base' : 'text-sm'">
              <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M6 12L3.3 3.8a.5.5 0 0 1 .7-.6l16.5 8a.9.9 0 0 1 0 1.6l-16.5 8a.5.5 0 0 1-.7-.6L6 12zm0 0h7" />
              </svg>
            </button>
          </form>
          <p class="mt-2 text-[11px] text-gray-400 dark:text-gray-500 text-center">内容由 AI 生成，仅供参考</p>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup>
import { ref, nextTick, watch, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import { aiApi } from '@/api';
import { useClickOutside } from '@/composables/useClickOutside';
import { useOperationGuard } from '@/composables/useOperationGuard';

const router = useRouter();
const { guardWrite } = useOperationGuard();

const open = ref(false);
const expanded = ref(false);
const loading = ref(false);
const input = ref('');
const listRef = ref(null);
const inputRef = ref(null);
const rootRef = ref(null);

// 统一交互：点击面板外部空白区域关闭
useClickOutside(rootRef, () => { open.value = false; });

// 是否跟随到底部：用户在底部附近（距底 < 80px）才自动滚动，手动上滑则停止跟随
const FOLLOW_THRESHOLD = 80;
let shouldFollow = true;

// 监听消息列表滚动，实时更新跟随状态
function onListScroll() {
  const el = listRef.value;
  if (!el) return;
  const dist = el.scrollHeight - el.scrollTop - el.clientHeight;
  shouldFollow = dist < FOLLOW_THRESHOLD;
}

// 同源 / 本地地址的绝对链接归一为相对路径，避免跳出前端路由（省去整页刷新）
function toRelativeHref(href) {
  if (!/^https?:\/\//i.test(href)) return href;
  try {
    const url = new URL(href);
    const isLocalHost = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(url.hostname);
    if (url.origin === window.location.origin || isLocalHost) {
      return `${url.pathname}${url.search}${url.hash}`;
    }
  } catch { /* 非法 URL 原样保留 */ }
  return href;
}

// 知途回复按 Markdown 渲染（异步，支持 KaTeX / Mermaid），并保证站内文章链接可点击
// 渲染器随消息按需加载，避免首屏就下载 marked/highlight.js/katex
async function renderReply(text) {
  const withLinks = String(text || '')
    .replace(/(^|[^(\w])(\/article\/[\w-]+)/g, '$1[$2]($2)');
  const { renderExtraContent } = await import('@/utils/richText');
  const html = await renderExtraContent(withLinks);
  return html.replace(/href="([^"]*)"/g, (m, href) => `href="${toRelativeHref(href)}"`);
}

// 异步把每条 assistant 消息的 content 渲染成 html
async function hydrateMessage(msg) {
  if (msg.role !== 'assistant' || msg.html) return;
  try {
    msg.html = await renderReply(msg.content);
  } catch {
    msg.html = String(msg.content || '');
  }
}

// 站内链接走前端路由（无需整页刷新），外链新窗口打开；点击任意链接都收起面板
function onLinkClick(e) {
  const a = e.target.closest?.('a');
  if (!a) return;
  const href = a.getAttribute('href') || '';
  if (!href || href.startsWith('#')) return;
  e.preventDefault();
  open.value = false;
  if (/^(https?:)?\/\//i.test(href)) {
    window.open(href, '_blank', 'noopener');
    return;
  }
  router.push(href);
}

const WELCOME = '你好，我是知途，星途的专属 AI 助手\n可以问我博客里有哪些文章，也可以问我任何问题～';
const messages = ref([{ role: 'assistant', content: WELCOME }]);

// 用 Set 缓存已渲染的消息，避免 deep watch 每次都触发（Markdown 渲染完 html 属性变化会再次进入）
const hydrated = new WeakSet();

// 监听消息列表变化：异步渲染新助手消息的 Markdown
watch(messages, (list) => {
  const tasks = [];
  let lastAssistantIndex = -1;
  list.forEach((m, i) => {
    if (m.role === 'assistant' && !hydrated.has(m)) {
      hydrated.add(m);
      tasks.push(hydrateMessage(m));
      lastAssistantIndex = i;
    }
  });
  // 没有新消息时（如仅 html 属性变化）不再触发滚动，避免渲染过程中的二次滚动把用户拉走
  if (!tasks.length) return;
  // 等 Markdown/代码块/图表全部渲染完、页面高度稳定后，再决定最终滚动位置
  Promise.all(tasks).then(() => {
    if (!shouldFollow) return;
    nextTick(() => scrollAfterReply(lastAssistantIndex));
  });
}, { deep: true });

// 初始欢迎语也要渲染
hydrateMessage(messages.value[0]);

// 生成结束后决定滚动位置，兼顾"回到顶部阅读"与原有对话体验：
// 回复（文章）完整高度超过可视区域时，平滑滚动到生成内容顶部，让用户从头阅读；
// 能一屏放下的回复仍跟随到底部，保持原有聊天阅读节奏。
function scrollAfterReply(index) {
  const el = listRef.value;
  const node = el?.querySelector(`[data-msg-index="${index}"]`);
  if (!el || !node) {
    scrollToBottom();
    return;
  }
  // 留 16px 余量，避免"刚好一屏"的回复被误判需要滚动
  const overflows = node.getBoundingClientRect().height > el.clientHeight - 16;
  if (overflows) {
    const offset = node.getBoundingClientRect().top - el.getBoundingClientRect().top;
    const top = Math.max(0, el.scrollTop + offset - 12);
    el.scrollTo({ top, behavior: 'smooth' });
    // 定位到开头后暂停自动跟随，避免后续高度变化把阅读位置拉回底部
    shouldFollow = false;
    return;
  }
  scrollToBottom();
}

function scrollToBottom() {
  // 同步标记：调用方主动跟随到底部，用户离开底部只能靠滚动事件来重置
  shouldFollow = true;
  nextTick(() => {
    if (listRef.value) {
      listRef.value.scrollTop = listRef.value.scrollHeight;
      // 程序滚动后触发一次 scroll 事件，onListScroll 会再次校验 shouldFollow
    }
  });
}

watch(open, (val) => {
  if (val) {
    // 面板打开时重设为跟随状态，自动滚到底部看最新消息
    shouldFollow = true;
    // 绑定滚动事件（panel DOM 存在时）
    nextTick(() => {
      listRef.value?.addEventListener('scroll', onListScroll, { passive: true });
      scrollToBottom();
      inputRef.value?.focus();
    });
  } else {
    // 关闭时重置 expanded，下次打开是小窗
    expanded.value = false;
    listRef.value?.removeEventListener('scroll', onListScroll);
  }
});

// 放大/还原切换时，消息区高度变了——重新滚到底部避免位置错乱
watch(expanded, () => {
  nextTick(() => {
    if (shouldFollow) scrollToBottom();
  });
});

function reset() {
  messages.value = [{ role: 'assistant', content: WELCOME }];
}

async function send() {
  const text = input.value.trim();
  if (!text || loading.value) return;
  if (!(await guardWrite('ai'))) return;
  input.value = '';
  messages.value.push({ role: 'user', content: text });
  // 用户刚提问，强制跟随到最新提问处
  scrollToBottom();

  loading.value = true;
  try {
    const history = messages.value.slice(1, -1).slice(-6)
      .map((m) => ({ role: m.role, content: m.content }));

    const data = await aiApi.chat({ message: text, history });
    messages.value.push({ role: 'assistant', content: data.reply, articles: data.articles || [] });
    // AI 回复到达 → 等 Markdown 渲染完成后由 scrollAfterReply 决定停在开头还是底部
  } catch (err) {
    messages.value.push({
      role: 'assistant',
      content: err?.message || '知途开小差了，请稍后再试～',
    });
  } finally {
    loading.value = false;
  }
}

onUnmounted(() => {
  listRef.value?.removeEventListener('scroll', onListScroll);
});
</script>

<style scoped>
.zoom-enter-active, .zoom-leave-active { transition: all 0.2s ease; }
.zoom-enter-from, .zoom-leave-to { opacity: 0; transform: scale(0.6); }

.panel-enter-active, .panel-leave-active { transition: all 0.22s ease; }
.panel-enter-from, .panel-leave-to { opacity: 0; transform: translateY(16px) scale(0.97); }

/* 知途回复的 Markdown 排版：复用全局 .prose-content，仅微调间距以适配聊天气泡 */
.ai-md :deep(p) { margin: 0.35rem 0; }
.ai-md :deep(h1), .ai-md :deep(h2), .ai-md :deep(h3), .ai-md :deep(h4) {
  margin: 0.8rem 0 0.35rem;
  padding-bottom: 0;
  border-bottom: 0;
  font-size: 1rem;
}
.ai-md :deep(ul), .ai-md :deep(ol) { margin: 0.35rem 0; padding-left: 1.25rem; }
.ai-md :deep(li) { margin: 0.15rem 0; }
.ai-md :deep(pre) { margin: 0.5rem 0; padding: 0.75rem; font-size: 0.75rem; }
.ai-md :deep(blockquote) { margin: 0.5rem 0; padding-left: 0.75rem; }
.ai-md :deep(table) { font-size: 0.78rem; }
/* 链接统一带下划线，明确可点击 */
.ai-md :deep(a) {
  color: #2563eb;
  text-decoration: underline;
  text-underline-offset: 2px;
  word-break: break-all;
  cursor: pointer;
}
.dark .ai-md :deep(a) { color: #60a5fa; }
</style>
