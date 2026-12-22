<template>
  <div class="py-10">
    <header class="text-center mb-8">
      <h1 class="text-3xl font-bold flex items-center justify-center gap-2"><AppIcon name="palette" class="w-7 h-7" /> 朋友圈</h1>
      <p class="mt-2 text-gray-500">关注你的人都能看到你的动态 · 这里只展示你关注的人和自己</p>
    </header>

    <!-- 未登录：朋友圈需登录查看 -->
    <div v-if="!userStore.isLoggedIn" class="card p-10 text-center">
      <AppIcon name="users" class="w-12 h-12 mx-auto text-gray-300" />
      <p class="mt-4 text-gray-600 dark:text-gray-300">登录后即可查看你关注的人的动态</p>
      <div class="mt-5 flex items-center justify-center gap-3">
        <router-link to="/login" class="btn-primary text-sm">去登录</router-link>
        <router-link to="/register" class="btn-ghost text-sm border border-gray-200 dark:border-gray-700">注册账号</router-link>
      </div>
    </div>

    <!-- 发布框（登录可见） -->
    <div v-if="userStore.isLoggedIn" class="card p-5 mb-8">
      <div class="flex gap-3">
        <img :src="userStore.user?.avatar || '/logo.svg'" class="w-10 h-10 rounded-full object-cover shrink-0" />
        <textarea v-model="composer.content" rows="2" placeholder="分享此刻的生活…"
          class="flex-1 resize-none border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 text-sm bg-gray-50 dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-primary-300"></textarea>
      </div>

      <!-- 已选图片预览（九宫格） -->
      <div v-if="composer.images.length" class="grid grid-cols-3 gap-2 mt-3">
        <div v-for="(img, i) in composer.images" :key="i" class="relative group aspect-square">
          <img :src="img" class="w-full h-full object-cover rounded-lg" />
          <button class="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/60 text-white grid place-items-center opacity-0 group-hover:opacity-100"
            @click="composer.images.splice(i, 1)"><AppIcon name="x" class="w-3 h-3" /></button>
        </div>
      </div>

      <!-- 已选视频预览 -->
      <div v-if="composer.video" class="relative mt-3 group">
        <video :src="composer.video" controls class="w-full max-h-64 rounded-lg bg-black"></video>
        <button class="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/60 text-white grid place-items-center" @click="composer.video = ''"><AppIcon name="x" class="w-3.5 h-3.5" /></button>
      </div>

      <!-- 工具条 -->
      <div class="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t border-gray-100 dark:border-gray-800">
        <button class="tool-btn inline-flex items-center gap-1" :disabled="uploadingImg || composer.images.length >= 9" @click="imgInput.click()">
          <AppIcon name="camera" class="w-4 h-4" /> {{ uploadingImg ? '上传中…' : `图片 ${composer.images.length}/9` }}
        </button>
        <input ref="imgInput" type="file" accept="image/png,image/jpeg,image/gif,image/webp" multiple class="hidden" @change="pickImages" />
        <button class="tool-btn inline-flex items-center gap-1" :disabled="uploadingVideo" @click="videoInput.click()">
          <AppIcon name="video" class="w-4 h-4" /> {{ uploadingVideo ? '上传中…' : composer.video ? '换视频' : '视频' }}
        </button>
        <input ref="videoInput" type="file" accept="video/*" class="hidden" @change="pickVideo" />
        <div class="relative" ref="moodRoot">
          <button class="tool-btn" @click="showMoodPicker = !showMoodPicker">{{ composer.mood || '心情' }}</button>
          <div v-if="showMoodPicker" class="absolute bottom-full mb-2 left-0 card p-2 grid grid-cols-5 gap-1 shadow-lg z-10 whitespace-nowrap">
            <button v-for="m in moods" :key="m" class="w-9 h-9 text-lg hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg" @click="composer.mood = m; showMoodPicker = false">{{ m }}</button>
          </div>
        </div>
        <input v-model="composer.location" placeholder="添加位置" class="tool-btn !py-1.5 text-left w-32" />
        <div class="flex-1"></div>
        <button class="btn-primary !py-1.5 !px-5 text-sm inline-flex items-center gap-1" :disabled="publishing" @click="publish">
          {{ publishing ? '发布中…' : '发布' }}<AppIcon v-if="!publishing" name="send" class="w-4 h-4" />
        </button>
      </div>
    </div>

    <!-- 加载骨架 -->
    <div v-if="userStore.isLoggedIn && loading && !moments.length" class="space-y-4">
      <div v-for="i in 3" :key="i" class="card p-5 animate-pulse">
        <div class="flex gap-3"><div class="w-10 h-10 rounded-full bg-gray-200 dark:bg-gray-700"></div><div class="flex-1 space-y-2"><div class="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/3"></div><div class="h-3 bg-gray-200 dark:bg-gray-700 rounded w-full"></div></div></div>
      </div>
    </div>

    <!-- 空状态 -->
    <div v-else-if="userStore.isLoggedIn && !moments.length" class="text-center py-20 text-gray-400">
      <div class="mb-4 flex justify-center"><AppIcon name="sparkles" class="w-12 h-12 text-gray-300" /></div>
      <p>你关注的人还没有发布动态，去关注更多朋友吧！</p>
      <router-link to="/users" class="inline-block mt-3 text-sm text-primary-600 hover:underline">去发现用户</router-link>
    </div>

    <!-- 动态时间线 -->
    <div v-else-if="userStore.isLoggedIn" class="space-y-5">
      <article v-for="m in moments" :key="m.id" class="card p-5">
        <!-- 作者行 -->
        <div class="flex items-center gap-3">
          <img :src="m.author?.avatar || '/logo.svg'" class="w-11 h-11 rounded-full object-cover" />
          <div class="flex-1 min-w-0">
            <div class="flex items-center gap-2">
              <span class="font-bold text-sm">{{ m.author?.nickname || m.author?.username }}</span>
              <span v-if="m.author?.role === 'admin'" class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-600">管理员</span>
            </div>
            <p class="text-xs text-gray-400">{{ relativeTime(m.createdAt) }}</p>
          </div>
          <button v-if="canDelete(m)" class="text-gray-300 hover:text-red-500" title="删除" @click="removeMoment(m)"><AppIcon name="trash" class="w-4 h-4" /></button>
        </div>

        <!-- 正文 -->
        <p v-if="m.content" class="mt-3 text-sm leading-relaxed whitespace-pre-wrap">{{ m.content }}</p>

        <!-- 图片网格 -->
        <div v-if="m.images?.length" class="mt-3 grid gap-2"
          :class="m.images.length === 1 ? 'grid-cols-1' : (m.images.length === 2 || m.images.length === 4) ? 'grid-cols-2' : 'grid-cols-3'">
          <img v-for="(img, i) in m.images" :key="i" :src="img" loading="lazy"
            class="rounded-lg object-cover cursor-pointer hover:opacity-90 transition-opacity"
            :class="m.images.length === 1 ? 'w-full max-h-96' : 'w-full aspect-square'"
            @click="openLightbox(m.images, i)" @error="(e) => e.target.src = '/logo.svg'" />
        </div>

        <!-- 视频 -->
        <video v-if="m.video" :src="m.video" controls class="mt-3 w-full max-h-80 rounded-lg bg-black"></video>

        <!-- 音频 -->
        <audio v-if="m.audio" :src="m.audio" controls class="mt-3 w-full h-9"></audio>

        <!-- 心情/位置 -->
        <div v-if="m.mood || m.location" class="mt-3 flex flex-wrap gap-2 text-xs text-gray-400">
          <span v-if="m.mood">心情：{{ m.mood }}</span>
          <span v-if="m.location" class="inline-flex items-center gap-1"><AppIcon name="pin" class="w-3.5 h-3.5" /> {{ m.location }}</span>
        </div>

        <!-- 操作行 -->
        <div class="mt-3 pt-3 border-t border-gray-100 dark:border-gray-800 flex items-center gap-4">
          <button class="flex items-center gap-1.5 text-sm transition-colors"
            :class="m._liked ? 'text-red-500' : 'text-gray-400 hover:text-red-400'"
            @click="toggleLike(m)">
            <AppIcon name="heart" class="w-4 h-4" :class="[{ 'animate-ping-once': m._liked }, m._liked ? 'text-red-500 fill-red-500' : '']" />
            {{ m.likes || '' }}
          </button>
          <span class="text-xs text-gray-300 dark:text-gray-600 inline-flex items-center gap-1"><template v-if="m.images?.length"><AppIcon name="camera" class="w-3.5 h-3.5" /> {{ m.images.length }} 张照片</template></span>
        </div>
      </article>
    </div>

    <!-- 加载更多 -->
    <div v-if="userStore.isLoggedIn && moments.length && moments.length < total" class="text-center mt-8">
      <button class="btn-ghost border border-gray-200 dark:border-gray-700" :disabled="loading" @click="loadMore">
        {{ loading ? '加载中…' : `加载更多（${moments.length}/${total}）` }}
      </button>
    </div>

    <!-- 图片灯箱 -->
    <Teleport to="body">
      <div v-if="lightbox.imgs.length" class="fixed inset-0 z-[100] bg-black/85 flex items-center justify-center p-4" @click="lightbox.imgs = []">
        <img :src="lightbox.imgs[lightbox.idx]" class="max-w-full max-h-[85vh] rounded-lg shadow-2xl" @click.stop />
        <p class="absolute bottom-6 left-1/2 -translate-x-1/2 text-white text-xs">{{ lightbox.idx + 1 }} / {{ lightbox.imgs.length }}</p>
        <button v-if="lightbox.idx > 0" class="absolute left-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/20 text-white grid place-items-center text-lg hover:bg-white/30" @click.stop="lightbox.idx--">‹</button>
        <button v-if="lightbox.idx < lightbox.imgs.length - 1" class="absolute right-4 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white/20 text-white grid place-items-center text-lg hover:bg-white/30" @click.stop="lightbox.idx++">›</button>
        <button class="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/20 text-white grid place-items-center hover:bg-white/30" @click.stop="lightbox.imgs = []"><AppIcon name="x" class="w-5 h-5" /></button>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue';
import { momentApi, mediaApi } from '@/api';
import { useUserStore } from '@/stores/user';
import { messageAlert, messageConfirm } from '@/composables/useMessage';
import { useClickOutside } from '@/composables/useClickOutside';
import { useOperationGuard } from '@/composables/useOperationGuard';
import AppIcon from '@/components/AppIcon.vue';

const userStore = useUserStore();
const { guardWrite } = useOperationGuard();

const moments = ref([]);
const total = ref(0);
const page = ref(1);
const pageSize = 10;
const loading = ref(true);

// 发布器
const composer = ref({ content: '', images: [], video: '', mood: '', location: '' });
const publishing = ref(false);
const uploadingImg = ref(false);
const uploadingVideo = ref(false);
const imgInput = ref(null);
const videoInput = ref(null);
const showMoodPicker = ref(false);
const moods = ['😀', '😄', '🥰', '😎', '🤔', '😴', '🥳', '😭', '😤', '🎉'];
const moodRoot = ref(null);

// 统一交互：点击心情面板外部空白区域关闭
useClickOutside(moodRoot, () => { showMoodPicker.value = false; });

// 灯箱
const lightbox = ref({ imgs: [], idx: 0 });

function relativeTime(iso) {
  const diff = (Date.now() - new Date(iso)) / 1000;
  if (diff < 60) return '刚刚';
  if (diff < 3600) return `${Math.floor(diff / 60)} 分钟前`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} 小时前`;
  if (diff < 7 * 86400) return `${Math.floor(diff / 86400)} 天前`;
  return new Date(iso).toLocaleDateString();
}

function canDelete(m) {
  const u = userStore.user;
  return u && (u.id === m.userId || u.role === 'admin');
}

async function fetchData(reset = true) {
  if (!userStore.isLoggedIn) {
    moments.value = [];
    total.value = 0;
    loading.value = false;
    return;
  }
  loading.value = true;
  try {
    if (reset) page.value = 1;
    const data = await momentApi.list({ page: page.value, pageSize });
    const list = (data.list || []).map((m) => ({ ...m, _liked: !!m._liked }));
    moments.value = reset ? list : [...moments.value, ...list];
    total.value = data.total;
  } finally {
    loading.value = false;
  }
}

async function loadMore() {
  page.value += 1;
  await fetchData(false);
}

async function pickImages(e) {
  const files = Array.from(e.target.files || []).slice(0, 9 - composer.value.images.length);
  if (!files.length) return;
  uploadingImg.value = true;
  try {
    for (const file of files) {
      const fd = new FormData();
      fd.append('file', file);
      const media = await mediaApi.upload(fd);
      composer.value.images.push(media.url);
    }
  } catch {
    await messageAlert('图片上传失败', { type: 'error' });
  } finally {
    uploadingImg.value = false;
    e.target.value = '';
  }
}

async function pickVideo(e) {
  const file = e.target.files?.[0];
  if (!file) return;
  uploadingVideo.value = true;
  try {
    const fd = new FormData();
    fd.append('file', file);
    const media = await mediaApi.upload(fd);
    composer.value.video = media.url;
  } catch {
    await messageAlert('视频上传失败', { type: 'error' });
  } finally {
    uploadingVideo.value = false;
    e.target.value = '';
  }
}

async function publish() {
  const c = composer.value;
  if (!c.content.trim() && !c.images.length && !c.video) { await messageAlert('写点文字或传张图片吧', { type: 'warning' }); return; }
  if (!(await guardWrite('moment'))) return;
  publishing.value = true;
  try {
    await momentApi.create({
      content: c.content.trim() || undefined,
      images: c.images,
      video: c.video || undefined,
      mood: c.mood || undefined,
      location: c.location.trim() || undefined,
    });
    composer.value = { content: '', images: [], video: '', mood: '', location: '' };
    await fetchData();
  } catch {
    await messageAlert('发布失败', { type: 'error' });
  } finally {
    publishing.value = false;
  }
}

async function toggleLike(m) {
  if (!userStore.isLoggedIn) { await messageAlert('请先登录', { type: 'warning' }); return; }
  try {
    const res = await momentApi.toggleLike(m.id);
    m._liked = res.liked;
    m.likes += res.liked ? 1 : -1;
  } catch { /* 忽略 */ }
}

async function removeMoment(m) {
  if (!(await messageConfirm('确定删除这条动态？'))) return;
  await momentApi.remove(m.id);
  moments.value = moments.value.filter((x) => x.id !== m.id);
  total.value -= 1;
}

function openLightbox(imgs, idx) {
  lightbox.value = { imgs, idx };
}

function onKeydown(e) {
  if (!lightbox.value.imgs.length) return;
  if (e.key === 'Escape') lightbox.value.imgs = [];
  if (e.key === 'ArrowLeft' && lightbox.value.idx > 0) lightbox.value.idx--;
  if (e.key === 'ArrowRight' && lightbox.value.idx < lightbox.value.imgs.length - 1) lightbox.value.idx++;
}

onMounted(() => {
  fetchData();
  window.addEventListener('keydown', onKeydown);
});
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown));
</script>

<style scoped>
.tool-btn {
  @apply text-xs px-3 py-1.5 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-primary-600 transition-colors disabled:opacity-40;
}
@keyframes ping-once {
  0% { transform: scale(1); }
  50% { transform: scale(1.4); }
  100% { transform: scale(1); }
}
.animate-ping-once { display: inline-block; animation: ping-once 0.4s ease; }
</style>
