<template>
  <div :id="`comment-${comment.id}`" class="rounded-xl scroll-mt-24 px-2.5 -mx-2.5 py-1.5 -my-1.5">
    <div class="flex gap-3">
      <!-- 头像 -->
      <div class="w-9 h-9 rounded-full bg-primary-100 dark:bg-primary-900 grid place-items-center overflow-hidden shrink-0">
        <img v-if="comment.user?.avatar" :src="resolveSrc(comment.user.avatar)" class="w-full h-full object-cover" />
        <span v-else class="text-primary-600 text-sm font-bold">
          {{ comment.user?.nickname?.[0] || 'U' }}
        </span>
      </div>
      <div class="flex-1 min-w-0">
        <div class="flex items-center gap-2 text-sm">
          <span class="font-medium">{{ comment.user?.nickname || comment.user?.username }}</span>
          <span v-if="comment.isPinned"
            class="text-[11px] text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-700 rounded px-1.5 py-0.5 inline-flex items-center gap-0.5">
            <AppIcon name="pin" class="w-3 h-3" /> 置顶
          </span>
          <span v-if="comment.replyToUser" class="text-xs text-gray-400">
            回复 @{{ comment.replyToUser.nickname || comment.replyToUser.username }}
          </span>
        </div>
        <p class="mt-1 text-sm whitespace-pre-wrap">{{ comment.content }}</p>
        <div class="mt-1 flex items-center gap-3 text-xs text-gray-400">
          <span>{{ fromNow(comment.createdAt) }}</span>
          <button v-if="userStore.isLoggedIn" class="hover:text-primary-500 transition-colors" @click="toggleReply">
            回复
          </button>
          <button v-if="canPin && depth === 0" class="hover:text-amber-500 transition-colors" @click="togglePin">
            {{ comment.isPinned ? '取消置顶' : '置顶' }}
          </button>
          <button v-if="canDelete" class="hover:text-red-500 transition-colors" @click="$emit('delete', comment)">
            删除
          </button>
        </div>

        <div v-if="replying" class="mt-2">
          <textarea v-model="replyContent" rows="2"
            :placeholder="`回复 @${comment.user?.nickname || comment.user?.username}...`"
            class="input resize-none text-sm"></textarea>
          <div class="mt-1.5 flex justify-end gap-2">
            <button class="btn-ghost text-xs" @click="cancelReply">取消</button>
            <button class="btn-primary text-xs" :disabled="!replyContent.trim() || submitting" @click="submitReply">
              {{ submitting ? '提交中...' : '回复' }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <div v-if="comment.replies?.length" class="mt-2 ml-12 p-3 rounded-xl bg-gray-50 dark:bg-gray-800/60 space-y-3">
      <div v-for="r in comment.replies" :key="r.id">
        <CommentItem :comment="r" :article-id="articleId" :article-author-id="articleAuthorId" :depth="depth + 1"
          @refresh="$emit('refresh')" @delete="$emit('delete', $event)" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';
import { fromNow } from '@/utils/format';
import { useUserStore } from '@/stores/user';
import { commentApi } from '@/api';
import { messageAlert } from '@/composables/useMessage';
import { useOperationGuard } from '@/composables/useOperationGuard';
import AppIcon from '@/components/AppIcon.vue';

const props = defineProps({
  comment: { type: Object, required: true },
  articleId: { type: Number, required: true },
  articleAuthorId: { type: Number, default: null },
  depth: { type: Number, default: 0 },
});

const emit = defineEmits(['refresh', 'delete']);

const userStore = useUserStore();
const { guardWrite } = useOperationGuard();
const replying = ref(false);
const replyContent = ref('');
const submitting = ref(false);

function toggleReply() {
  replying.value = !replying.value;
  replyContent.value = '';
}
function cancelReply() {
  replying.value = false;
  replyContent.value = '';
}

async function submitReply() {
  if (!(await guardWrite('comment'))) return;
  submitting.value = true;
  try {
    const created = await commentApi.create({
      articleId: props.articleId,
      content: replyContent.value,
      parentId: props.comment.id,
    });
    cancelReply();
    emit('refresh');
    if (created?.status === 'pending') {
      await messageAlert('回复已提交，等待作者审核通过后展示');
    }
  } catch (e) {
    await messageAlert(e?.message || '回复失败', { type: 'error' });
  } finally {
    submitting.value = false;
  }
}

const canDelete = computed(() =>
  userStore.user && (
    props.comment.userId === userStore.user.id ||
    userStore.user.role === 'admin' ||
    (props.articleAuthorId != null && props.articleAuthorId === userStore.user.id)
  )
);

const canPin = computed(() =>
  userStore.user && props.articleAuthorId != null && props.articleAuthorId === userStore.user.id
);

async function togglePin() {
  try {
    await commentApi.pin(props.comment.id);
    emit('refresh');
  } catch (e) {
    await messageAlert(e?.message || '置顶失败', { type: 'error' });
  }
}

function resolveSrc(a) {
  if (!a) return '';
  if (/^(https?:|data:|blob:|\/)/.test(a)) return a;
  return `/${a}`;
}
</script>
