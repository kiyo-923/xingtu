<template>
  <section class="mt-12">
    <h2 class="text-xl font-bold mb-4">评论 ({{ totalCount }})</h2>

    <div v-if="userStore.isLoggedIn" class="mb-6">
      <textarea v-model="content" rows="3" placeholder="写下你的想法..."
        class="input resize-none"></textarea>
      <div class="mt-2 flex justify-end">
        <button class="btn-primary text-sm" :disabled="!content.trim() || submitting" @click="submit">
          {{ submitting ? '提交中...' : '发表评论' }}
        </button>
      </div>
    </div>
    <div v-else class="mb-6 p-4 rounded-lg bg-gray-50 dark:bg-gray-800 text-center text-sm text-gray-500">
      <router-link to="/login" class="text-primary-600 hover:underline">登录</router-link> 后参与评论
    </div>

    <div v-if="loading" class="text-center py-8 text-gray-400">加载中...</div>
    <div v-else-if="!comments.length" class="text-center py-8 text-gray-400">暂无评论，来抢沙发~</div>
    <div v-else class="space-y-4">
      <div v-for="c in comments" :key="c.id" class="border-b border-gray-100 dark:border-gray-800 pb-4">
        <CommentItem :comment="c" :article-id="articleId" :article-author-id="authorId" :depth="0" @refresh="load" @delete="del" />
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick, watch } from 'vue';
import { useRoute } from 'vue-router';
import { commentApi } from '@/api';
import { useUserStore } from '@/stores/user';
import CommentItem from './CommentItem.vue';
import { messageAlert, messageConfirm } from '@/composables/useMessage';
import { useOperationGuard } from '@/composables/useOperationGuard';

const props = defineProps({
  articleId: { type: Number, required: true },
  authorId: { type: Number, default: null },
});
const userStore = useUserStore();
const route = useRoute();
const { guardWrite } = useOperationGuard();
const comments = ref([]);
const content = ref('');
const loading = ref(true);
const submitting = ref(false);

const totalCount = computed(() => {
  let n = 0;
  const walk = (list) => { for (const c of list) { n += 1; if (c.replies?.length) walk(c.replies); } };
  walk(comments.value);
  return n;
});

async function load() {
  loading.value = true;
  try {
    comments.value = await commentApi.listByArticle(props.articleId);
  } finally {
    // 注意：列表位于 v-else 分支，必须先把 loading 置为 false，DOM 才会渲染
    loading.value = false;
  }
  await nextTick();
  scheduleScrollToHash();
}

let highlightTimer = null;
let scrollTimer = null;

function highlightComment(el) {
  // 先移除并强制重排，保证同一评论被再次定位时动画可以重新播放
  el.classList.remove('comment-highlight');
  void el.offsetWidth;
  el.classList.add('comment-highlight');
  if (highlightTimer) clearTimeout(highlightTimer);
  highlightTimer = setTimeout(() => el.classList.remove('comment-highlight'), 2500);
}

function scrollToHash() {
  const id = route.hash?.replace('#', '');
  if (!id || !id.startsWith('comment-')) return;
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  highlightComment(el);
}

// 评论抽屉有 0.25s 进入动画，等动画结束、DOM 稳定后再滚动定位；
// 连续点击多条通知时以最后一次为准
function scheduleScrollToHash(delay = 300) {
  if (scrollTimer) clearTimeout(scrollTimer);
  scrollTimer = setTimeout(scrollToHash, delay);
}

// 已在文章页内时，点击另一条评论通知仅 hash 变化，也需要重新定位并闪烁
watch(() => route.hash, () => nextTick(() => {
  // 抽屉可能刚通过 v-if 打开，多等一帧确保内部列表已渲染
  requestAnimationFrame(() => scheduleScrollToHash());
}));

onUnmounted(() => {
  if (highlightTimer) clearTimeout(highlightTimer);
  if (scrollTimer) clearTimeout(scrollTimer);
});

async function submit() {
  if (!(await guardWrite('comment'))) return;
  submitting.value = true;
  try {
    const created = await commentApi.create({ articleId: props.articleId, content: content.value });
    content.value = '';
    await load();
    if (created?.status === 'pending') {
      await messageAlert('评论已提交，等待作者审核通过后展示');
    }
  } finally {
    submitting.value = false;
  }
}

async function del(comment) {
  if (!(await messageConfirm('确定删除这条评论吗？'))) return;
  try {
    await commentApi.remove(comment.id);
    await load();
  } catch (e) {
    await messageAlert(e?.message || '删除失败', { type: 'error' });
  }
}

onMounted(load);
</script>
