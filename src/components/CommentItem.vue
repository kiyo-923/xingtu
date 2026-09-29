<template>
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
        <span v-if="replyTo" class="text-xs text-gray-400">
          回复 @{{ replyTo.nickname || replyTo.username }}
        </span>
      </div>
      <p class="mt-1 text-sm whitespace-pre-wrap">{{ comment.content }}</p>
      <div class="mt-1 flex items-center gap-3 text-xs text-gray-400">
        <span>{{ fromNow(comment.createdAt) }}</span>
        <button v-if="userStore.isLoggedIn" class="hover:text-primary-500 transition-colors" @click="$emit('reply', comment)">
          回复
        </button>
        <button v-if="canDelete" class="hover:text-red-500 transition-colors" @click="$emit('delete', comment)">
          删除
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { fromNow } from '@/utils/format';
import { useUserStore } from '@/stores/user';

const props = defineProps({
  comment: { type: Object, required: true },
  replyTo: { type: Object, default: null },
});

defineEmits(['reply', 'delete']);

const userStore = useUserStore();

const canDelete = computed(() =>
  userStore.user && (props.comment.userId === userStore.user.id || userStore.user.role === 'admin')
);

function resolveSrc(a) {
  if (!a) return '';
  if (/^(https?:|data:|blob:|\/)/.test(a)) return a;
  return `/${a}`;
}
</script>
