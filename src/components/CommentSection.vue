<template>
  <section class="mt-12">
    <h2 class="text-xl font-bold mb-4">评论 ({{ comments.length }})</h2>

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
        <!-- 主评论 -->
        <CommentItem :comment="c" @reply="startReply" @delete="del" />

        <!-- 回复列表（盖楼） -->
        <div v-if="c.replies?.length" class="mt-3 ml-8 pl-4 border-l-2 border-gray-100 dark:border-gray-800 space-y-3">
          <div v-for="r in c.replies" :key="r.id">
            <CommentItem :comment="r" :reply-to="c.user" @reply="startReply" @delete="del" />
          </div>
        </div>

        <!-- 内联回复框 -->
        <div v-if="replyTarget === c" class="mt-3 ml-8">
          <textarea v-model="replyContent" rows="2"
            :placeholder="`回复 @${c.user?.nickname || c.user?.username}...`"
            class="input resize-none text-sm"></textarea>
          <div class="mt-1.5 flex justify-end gap-2">
            <button class="btn-ghost text-xs" @click="cancelReply">取消</button>
            <button class="btn-primary text-xs" :disabled="!replyContent.trim()" @click="submitReply(c)">回复</button>
          </div>
        </div>

        <!-- 回复的回复：内联框 -->
        <div v-for="r in (c.replies || [])" :key="'reply-box-' + r.id">
          <div v-if="replyTarget?.id === r.id" class="mt-2 ml-8 pl-4">
            <textarea v-model="replyContent" rows="2"
              :placeholder="`回复 @${r.user?.nickname || r.user?.username}...`"
              class="input resize-none text-sm"></textarea>
            <div class="mt-1.5 flex justify-end gap-2">
              <button class="btn-ghost text-xs" @click="cancelReply">取消</button>
              <button class="btn-primary text-xs" :disabled="!replyContent.trim()" @click="submitReply(r, c.id)">回复</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { commentApi } from '@/api';
import { fromNow } from '@/utils/format';
import { useUserStore } from '@/stores/user';
import CommentItem from './CommentItem.vue';

const props = defineProps({ articleId: { type: Number, required: true } });
const userStore = useUserStore();
const comments = ref([]);
const content = ref('');
const loading = ref(true);
const submitting = ref(false);
const replyTarget = ref(null);
const replyContent = ref('');

async function load() {
  loading.value = true;
  try {
    comments.value = await commentApi.listByArticle(props.articleId);
  } finally {
    loading.value = false;
  }
}

async function submit() {
  submitting.value = true;
  try {
    await commentApi.create({ articleId: props.articleId, content: content.value });
    content.value = '';
    await load();
  } finally {
    submitting.value = false;
  }
}

function startReply(comment) {
  replyTarget.value = comment;
  replyContent.value = '';
}

function cancelReply() {
  replyTarget.value = null;
  replyContent.value = '';
}

// parentId 为根评论 ID（盖楼归属）
async function submitReply(target, rootId) {
  const parentId = rootId || target.id;
  try {
    await commentApi.create({
      articleId: props.articleId,
      content: replyContent.value,
      parentId,
    });
    cancelReply();
    await load();
  } catch (e) {
    alert(e?.message || '回复失败');
  }
}

async function del(comment) {
  if (!confirm('确定删除这条评论吗？')) return;
  try {
    await commentApi.remove(comment.id);
    await load();
  } catch (e) {
    alert(e?.message || '删除失败');
  }
}

onMounted(load);
</script>
