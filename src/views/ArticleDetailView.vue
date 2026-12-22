<template>
  <div v-if="loading" class="py-20 text-center text-gray-400">加载中...</div>
  <div v-else-if="article" class="py-10">
    <div class="fixed top-16 left-0 right-0 h-0.5 bg-gray-100 dark:bg-gray-800 z-30">
      <div class="h-full bg-primary-600 transition-all" :style="{ width: progress + '%' }"></div>
    </div>

    <div class="flex gap-8">
      <article class="flex-1 min-w-0 max-w-3xl">
        <!-- 主内容卡：标题 + 封面 + 正文 + 操作区，整体在白色卡片内与页面背景分离 -->
        <div class="card p-6 sm:p-8">
          <header class="mb-8">
            <div class="flex items-center gap-2 mb-3 text-sm">
              <router-link v-if="article.category" :to="`/category/${article.category.slug}`"
                class="tag-pill">{{ article.category.name }}</router-link>
            </div>
            <h1 class="text-3xl sm:text-4xl font-bold leading-tight">{{ article.title }}</h1>
            <div class="mt-4 flex flex-wrap items-center gap-3 text-sm text-gray-500">
              <router-link :to="`/author/${article.author?.username || article.author?.id}`" class="flex items-center gap-2 hover:text-primary-600">
                <div class="w-8 h-8 rounded-full bg-primary-100 dark:bg-primary-900 grid place-items-center overflow-hidden">
                  <img v-if="article.author?.avatar" :src="article.author.avatar" class="w-full h-full object-cover" />
                  <span v-else class="text-primary-600 text-xs font-bold">
                    {{ article.author?.nickname?.[0] || 'U' }}
                  </span>
                </div>
                <span>{{ article.author?.nickname || article.author?.username }}</span>
              </router-link>
              <span>·</span>
              <span>{{ formatDate(article.publishedAt || article.createdAt) }}</span>
              <span>·</span>
              <span>{{ article.readingTime }} 分钟阅读</span>
              <span>·</span>
              <span class="inline-flex items-center gap-1"><AppIcon name="eye" class="w-3.5 h-3.5" /> {{ article.viewCount }}</span>
            </div>
            <div v-if="article.tags?.length" class="mt-3 flex flex-wrap gap-1.5">
              <router-link v-for="t in article.tags" :key="t.id" :to="`/tags/${t.slug}`"
                class="tag-pill">{{ t.name }}</router-link>
            </div>

            <!-- 所属专栏入口 -->
            <router-link v-if="article.series" :to="`/series/${article.series.slug}`"
              class="mt-4 flex items-center gap-3 rounded-xl border border-primary-100 dark:border-primary-900 bg-primary-50/60 dark:bg-primary-900/20 p-3 hover:border-primary-300 transition-colors">
              <AppIcon name="book" class="w-5 h-5 text-primary-600 shrink-0" />
              <div class="min-w-0">
                <p class="text-xs text-gray-400">所属专栏</p>
                <p class="text-sm font-medium truncate">{{ article.series.title }}</p>
              </div>
              <span class="ml-auto text-xs text-gray-400 shrink-0">查看全部 →</span>
            </router-link>
          </header>

          <div v-if="article.cover" class="mb-8 rounded-2xl overflow-hidden shadow-lg flex justify-center bg-gray-50 dark:bg-gray-800">
            <img :src="resolveCover(article.cover)" :alt="article.title" class="max-h-[500px] w-auto object-contain" />
          </div>

          <!-- 正文：优先使用富文本 extraContent，旧文章降级用 content(Markdown) -->
          <!-- 密码文章未解锁：不渲染正文，展示解锁卡片 -->
          <div v-if="article.locked" class="my-10">
            <div class="max-w-md mx-auto card p-6 text-center">
              <AppIcon name="lock" class="w-10 h-10 mx-auto text-gray-400" />
              <h2 class="mt-3 text-lg font-bold">这是一篇受保护的文章</h2>
              <p class="mt-1 text-sm text-gray-500">请输入访问密码后查看正文</p>
              <input v-model="unlockPassword" type="password" class="input mt-4" placeholder="请输入访问密码"
                @keyup.enter="unlock" />
              <p v-if="unlockError" class="mt-2 text-sm text-red-500">{{ unlockError }}</p>
              <button class="btn-primary w-full mt-3" :disabled="unlocking" @click="unlock">
                {{ unlocking ? '验证中…' : '解锁阅读' }}
              </button>
            </div>
          </div>
          <template v-else>
            <!-- 移动端 / 平板端目录 -->
            <div class="xl:hidden mb-6">
              <TableOfContents :html="contentHtml" collapsible content-id="article-content" />
            </div>
            <div id="article-content" class="prose-content" :style="{ fontSize: themeStore.fontSize + 'px' }"
              v-html="contentHtml"></div>
          </template>

          <div class="mt-10 pt-6 border-t border-gray-100 dark:border-gray-800 flex flex-wrap gap-3 justify-center">
            <button class="btn-ghost border transition-all"
              :class="liked
                ? '!text-red-500 !border-red-400 !bg-red-50 dark:!bg-red-900/20 scale-105'
                : 'border-gray-200 dark:border-gray-700 hover:!text-red-500 hover:!border-red-300'"
              @click="toggleLike"><AppIcon name="heart" class="w-4 h-4" :class="liked ? 'fill-red-500' : ''" /> {{ article.likeCount }}</button>
            <button class="btn-ghost border transition-all"
              :class="collected
                ? '!text-yellow-500 !border-yellow-400 !bg-yellow-50 dark:!bg-yellow-900/20 scale-105'
                : 'border-gray-200 dark:border-gray-700 hover:!text-yellow-500 hover:!border-yellow-300'"
              @click="toggleCollect"><AppIcon name="star" class="w-4 h-4" :class="collected ? 'fill-yellow-500' : ''" /> 收藏</button>
            <a :href="shareLinks.weibo" target="_blank" class="btn-ghost border border-gray-200 dark:border-gray-700 hover:!text-red-500 hover:!border-red-300 inline-flex items-center gap-1" title="分享到微博"><AppIcon name="megaphone" class="w-4 h-4" /> 微博</a>
            <a :href="shareLinks.qq" target="_blank" class="btn-ghost border border-gray-200 dark:border-gray-700 hover:!text-sky-500 hover:!border-sky-300 inline-flex items-center gap-1" title="分享到QQ"><AppIcon name="chat" class="w-4 h-4" /> QQ</a>
            <button class="btn-ghost border border-gray-200 dark:border-gray-700 hover:!text-primary-500 hover:!border-primary-300 inline-flex items-center gap-1" @click="showComments = true"><AppIcon name="chat" class="w-4 h-4" /> 评论 {{ article.commentCount || 0 }}</button>
            <button class="btn-ghost border transition-all inline-flex items-center gap-1"
              :class="notes.length
                ? '!text-primary-600 !border-primary-400 !bg-primary-50 dark:!bg-primary-900/20'
                : 'border-gray-200 dark:border-gray-700 hover:!text-primary-500 hover:!border-primary-300'"
              @click="openNotes"><AppIcon name="pen" class="w-4 h-4" /> 笔记 <span v-if="notes.length">{{ notes.length }}</span></button>
            <button class="btn-ghost border border-gray-200 dark:border-gray-700 inline-flex items-center gap-1" @click="copyLink"><AppIcon name="link" class="w-4 h-4" /> 复制链接</button>
          </div>
        </div>

        <nav v-if="prev || next" class="mt-8 grid sm:grid-cols-2 gap-4">
          <router-link v-if="prev" :to="`/article/${prev.slug}`"
            class="card p-4 hover:border-primary-300 group flex items-center gap-3">
            <span class="text-2xl shrink-0">←</span>
            <div class="min-w-0">
              <p class="text-xs text-gray-400">上一篇</p>
              <p class="text-sm font-medium group-hover:text-primary-600 truncate">{{ prev.title }}</p>
            </div>
          </router-link>
          <div v-else></div>
          <router-link v-if="next" :to="`/article/${next.slug}`"
            class="card p-4 hover:border-primary-300 group flex items-center gap-3 text-right sm:flex-row-reverse">
            <span class="text-2xl shrink-0">→</span>
            <div class="min-w-0">
              <p class="text-xs text-gray-400">下一篇</p>
              <p class="text-sm font-medium group-hover:text-primary-600 truncate">{{ next.title }}</p>
            </div>
          </router-link>
        </nav>

        <section v-if="related.length" class="mt-10">
          <h2 class="text-xl font-bold mb-4 flex items-center gap-2">
            <AppIcon name="book" class="w-5 h-5" /> 相关文章
          </h2>
          <div class="grid sm:grid-cols-2 gap-4">
            <router-link v-for="r in related" :key="r.id" :to="`/article/${r.slug}`"
              class="card p-4 flex gap-3 hover:border-primary-300 group">
              <div class="w-20 h-20 rounded-lg overflow-hidden shrink-0 bg-gray-100 dark:bg-gray-700">
                <img v-if="firstCover(r)" :src="firstCover(r)" :alt="r.title" class="w-full h-full object-contain" />
                <span v-else class="w-full h-full grid place-items-center text-gray-300"><AppIcon name="file-text" class="w-7 h-7" /></span>
              </div>
              <div class="min-w-0">
                <h3 class="font-medium text-sm group-hover:text-primary-600 line-clamp-2">{{ r.title }}</h3>
                <p v-if="r.summary" class="mt-1 text-xs text-gray-500 line-clamp-2">{{ r.summary }}</p>
                <p class="mt-1 text-xs text-gray-400 flex items-center gap-1"><AppIcon name="eye" class="w-3.5 h-3.5" /> {{ r.viewCount }}</p>
              </div>
            </router-link>
          </div>
        </section>
      </article>

      <aside class="hidden xl:block w-56 shrink-0">
        <TableOfContents :html="contentHtml" content-id="article-content" />
      </aside>
    </div>

    <div v-if="showComments" class="fixed inset-0 z-50">
      <div class="absolute inset-0 bg-black/40" @click="showComments = false"></div>
      <div class="comment-drawer absolute right-0 top-0 h-full w-full max-w-md bg-white dark:bg-gray-900 shadow-2xl flex flex-col">
        <div class="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-gray-800 shrink-0">
          <h3 class="font-bold flex items-center gap-2"><AppIcon name="chat" class="w-4 h-4" /> 评论区</h3>
          <button class="text-2xl leading-none text-gray-400 hover:text-gray-600" @click="showComments = false">×</button>
        </div>
        <div class="flex-1 overflow-y-auto px-4 pb-6">
          <CommentSection :article-id="article.id" :author-id="article.userId" />
        </div>
      </div>
    </div>

    <!-- 阅读笔记抽屉 -->
    <div v-if="showNotes" class="fixed inset-0 z-50">
      <div class="absolute inset-0 bg-black/40" @click="showNotes = false"></div>
      <div class="comment-drawer absolute right-0 top-0 h-full w-full max-w-md bg-white dark:bg-gray-900 shadow-2xl flex flex-col">
        <div class="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-gray-800 shrink-0">
          <h3 class="font-bold flex items-center gap-2"><AppIcon name="pen" class="w-4 h-4" /> 阅读笔记</h3>
          <button class="text-2xl leading-none text-gray-400 hover:text-gray-600" @click="showNotes = false">×</button>
        </div>
        <div class="flex-1 overflow-y-auto px-4 py-4 space-y-4">
          <div class="card p-3">
            <textarea v-model="noteDraft" rows="4" class="input resize-none"
              placeholder="记录此刻的想法、重点或疑问…（保存后可在个人中心查看）"></textarea>
            <div class="mt-2 flex items-center justify-between">
              <span class="text-xs text-gray-400">{{ noteDraft.length }}/5000</span>
              <button class="btn-primary text-sm" :disabled="noteSaving || !noteDraft.trim()" @click="saveNote">
                {{ noteSaving ? '保存中…' : '保存笔记' }}
              </button>
            </div>
          </div>

          <div v-if="notesLoading" class="space-y-2">
            <div v-for="i in 3" :key="i" class="card h-20 animate-pulse"></div>
          </div>
          <div v-else-if="!notes.length" class="text-center text-sm text-gray-400 py-8">
            还没有笔记，读到这里记一笔吧
          </div>
          <div v-else class="space-y-3">
            <div v-for="n in notes" :key="n.id" class="card p-3">
              <template v-if="editingId === n.id">
                <textarea v-model="editingContent" rows="3" class="input resize-none"></textarea>
                <div class="mt-2 flex justify-end gap-2">
                  <button class="btn-ghost text-xs border border-gray-200 dark:border-gray-700" @click="cancelEdit">取消</button>
                  <button class="btn-primary text-xs" :disabled="noteSavingEdit" @click="saveEdit(n)">
                    {{ noteSavingEdit ? '保存中…' : '保存' }}
                  </button>
                </div>
              </template>
              <template v-else>
                <p class="text-sm whitespace-pre-wrap text-gray-700 dark:text-gray-300">{{ n.content }}</p>
                <div class="mt-2 flex items-center justify-between text-xs text-gray-400">
                  <span>{{ fromNow(n.updatedAt || n.createdAt) }}</span>
                  <div class="flex gap-2">
                    <button class="hover:text-primary-500" @click="startEdit(n)">编辑</button>
                    <button class="hover:text-red-500 disabled:opacity-50" :disabled="noteDeletingId === n.id" @click="removeNote(n)">
                      {{ noteDeletingId === n.id ? '删除中…' : '删除' }}
                    </button>
                  </div>
                </div>
              </template>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { articleApi, noteApi } from '@/api';
import { renderMarkdown } from '@/utils/markdown';
import { renderExtraContent, ensureHeadingIds } from '@/utils/richText';
import { formatDate, fromNow } from '@/utils/format';
import { useUserStore } from '@/stores/user';
import { useThemeStore } from '@/stores/theme';
import CommentSection from '@/components/CommentSection.vue';
import TableOfContents from '@/components/TableOfContents.vue';
import AppIcon from '@/components/AppIcon.vue';
import { messageAlert, messageConfirm } from '@/composables/useMessage';

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();
const themeStore = useThemeStore();

const article = ref(null);
const related = ref([]);
const prev = ref(null);
const next = ref(null);
const loading = ref(true);
const html = ref('');
const extraHtml = ref('');
const liked = ref(false);
const collected = ref(false);
const progress = ref(0);
const showComments = ref(false);

// 密码文章解锁
const unlockPassword = ref('');
const unlocking = ref(false);
const unlockError = ref('');

// 统一渲染正文：富文本优先，旧文章降级 Markdown
async function applyArticle(a) {
  article.value = a;
  html.value = await renderMarkdown(a.content || '');
  extraHtml.value = await renderExtraContent(a.extraContent || '');
}

// 阅读笔记
const showNotes = ref(false);
const notes = ref([]);
const notesLoading = ref(false);
const noteDraft = ref('');
const noteSaving = ref(false);
const editingId = ref(null);
const editingContent = ref('');
const noteSavingEdit = ref(false);
const noteDeletingId = ref(null);

// 实际渲染的正文 HTML（富文本优先），统一补齐标题锚点供目录使用
const contentHtml = computed(() => ensureHeadingIds(extraHtml.value || html.value));

/* ---------- 封面处理 ---------- */
function resolveCover(c) {
  if (!c) return '';
  if (Array.isArray(c)) return c[0] || '';
  if (/^(https?:|data:|blob:|\/)/.test(c)) return c;
  return `/${c}`;
}
function firstCover(r) {
  let c = r?.cover;
  if (!c) return '';
  if (Array.isArray(c)) c = c[0];
  if (!c) return '';
  if (/^(https?:|data:|blob:|\/)/.test(c)) return c;
  return `/${c}`;
}

/* ---------- 社交分享 ---------- */
const shareLinks = computed(() => {
  const url = encodeURIComponent(window.location.href);
  const title = encodeURIComponent(article.value?.title || '星途');
  return {
    weibo: `https://service.weibo.com/share/share.php?url=${url}&title=${title}`,
    qq: `https://connect.qq.com/widget/shareqq/index.html?url=${url}&title=${title}`,
    twitter: `https://twitter.com/intent/tweet?url=${url}&text=${title}`,
  };
});

/* ---------- 数据获取 ---------- */
const fetchData = async () => {
  loading.value = true;
  try {
    const data = await articleApi.detail(route.params.idOrSlug);
    await applyArticle(data.article);
    liked.value = !!data.article.liked;
    collected.value = !!data.article.collected;
    related.value = data.related || [];
    prev.value = data.prev || null;
    next.value = data.next || null;
    unlockPassword.value = '';
    unlockError.value = '';

    notes.value = [];
    if (userStore.isLoggedIn) loadNotes();

    // 内容加载完成后强制滚到顶部——路由切换时浏览器可能停留在上一页的滚动位置
    window.scrollTo({ top: 0, behavior: 'auto' });

    // SEO meta 标签
    const a = data.article;
    document.title = `${a.title} - 星途`;
    setMeta('description', a.summary || a.content?.slice(0, 150));
    setMeta('keywords', a.tags?.map(t => t.name).join(',') || a.title);
    setMeta('og:title', a.title, 'property');
    setMeta('og:description', a.summary || '', 'property');
    setMeta('og:type', 'article', 'property');
  } catch (e) {
    // 文章不存在或无权访问（如待审核/草稿）时，跳转回首页
    router.replace('/');
  } finally {
    loading.value = false;
  }
};

function setMeta(name, content, attr = 'name') {
  let el = document.querySelector(`meta[${attr}="${name}"]`);
  if (!el) { el = document.createElement('meta'); el.setAttribute(attr, name); document.head.appendChild(el); }
  el.setAttribute('content', content || '');
}

/* ---------- 阅读笔记 ---------- */
async function loadNotes() {
  if (!article.value || !userStore.isLoggedIn) return;
  notesLoading.value = true;
  try {
    notes.value = await noteApi.listByArticle(article.value.id);
  } catch { /* 静默失败，不打断阅读 */ }
  finally { notesLoading.value = false; }
}

async function openNotes() {
  if (!userStore.isLoggedIn) {
    await messageAlert('登录后即可记录阅读笔记', { type: 'warning' });
    router.push('/login');
    return;
  }
  showNotes.value = true;
  if (!notes.value.length) await loadNotes();
}

async function saveNote() {
  const content = noteDraft.value.trim();
  if (!content || noteSaving.value) return;
  noteSaving.value = true;
  try {
    const note = await noteApi.create(article.value.id, content);
    notes.value = [note, ...notes.value];
    noteDraft.value = '';
  } catch (e) {
    await messageAlert(e?.message || '保存失败，请稍后重试', { type: 'error' });
  } finally {
    noteSaving.value = false;
  }
}

function startEdit(note) {
  editingId.value = note.id;
  editingContent.value = note.content;
}

function cancelEdit() {
  editingId.value = null;
  editingContent.value = '';
}

async function saveEdit(note) {
  const content = editingContent.value.trim();
  if (!content || noteSavingEdit.value) return;
  noteSavingEdit.value = true;
  try {
    const updated = await noteApi.update(note.id, content);
    notes.value = notes.value.map((n) => (n.id === note.id ? updated : n));
    cancelEdit();
  } catch (e) {
    await messageAlert(e?.message || '保存失败，请稍后重试', { type: 'error' });
  } finally {
    noteSavingEdit.value = false;
  }
}

async function removeNote(note) {
  if (!(await messageConfirm('确定删除这条笔记吗？'))) return;
  noteDeletingId.value = note.id;
  try {
    await noteApi.remove(note.id);
    notes.value = notes.value.filter((n) => n.id !== note.id);
  } catch (e) {
    await messageAlert(e?.message || '删除失败，请稍后重试', { type: 'error' });
  } finally {
    noteDeletingId.value = null;
  }
}

/* ---------- 密码文章解锁 ---------- */
async function unlock() {
  if (!unlockPassword.value) {
    unlockError.value = '请输入访问密码';
    return;
  }
  unlocking.value = true;
  unlockError.value = '';
  try {
    const res = await articleApi.verifyPassword(route.params.idOrSlug, unlockPassword.value);
    if (res?.article) {
      await applyArticle({ ...article.value, ...res.article });
      liked.value = !!res.article.liked;
      collected.value = !!res.article.collected;
      unlockPassword.value = '';
    }
  } catch (e) {
    unlockError.value = e?.message || '密码错误，请重试';
  } finally {
    unlocking.value = false;
  }
}

/* ---------- 点赞 / 收藏 ---------- */
async function toggleLike() {
  if (!userStore.isLoggedIn) { await messageAlert('请先登录', { type: 'warning' }); return; }
  const res = await articleApi.like(article.value.id);
  liked.value = res.liked;
  article.value.likeCount = res.likeCount;
}

async function toggleCollect() {
  if (!userStore.isLoggedIn) { await messageAlert('请先登录', { type: 'warning' }); return; }
  const res = await articleApi.collect(article.value.id);
  collected.value = res.collected;
}

/* ---------- 复制链接 ---------- */
async function copyLink() {
  try {
    await navigator.clipboard.writeText(window.location.href);
    await messageAlert('链接已复制，去分享给朋友吧！', { type: 'success' });
  } catch {
    await messageAlert('复制失败，请手动复制地址栏链接', { type: 'error' });
  }
}

/* ---------- 滚动进度 ---------- */
function onScroll() {
  const h = document.documentElement;
  const p = (h.scrollTop / (h.scrollHeight - h.clientHeight)) * 100;
  progress.value = Math.min(100, Math.max(0, p));
}

/* ---------- 生命周期 ---------- */
function openDrawerIfHash() {
  if (route.hash?.startsWith('#comment-')) showComments.value = true;
}

onMounted(() => {
  fetchData();
  openDrawerIfHash();
  window.addEventListener('scroll', onScroll, { passive: true });
});

onUnmounted(() => {
  window.removeEventListener('scroll', onScroll);
});

watch(() => route.params.idOrSlug, () => {
  // 路由变化时重置状态
  liked.value = false;
  collected.value = false;
  fetchData();
  openDrawerIfHash();
  });

// 已在文章页时点击评论通知（仅 hash 变化），自动打开评论抽屉
watch(() => route.hash, (h) => {
  if (h?.startsWith('#comment-')) showComments.value = true;
});
</script>

<style scoped>
.comment-drawer {
  animation: drawerIn 0.25s ease-out;
}
@keyframes drawerIn {
  from { transform: translateX(100%); }
  to { transform: translateX(0); }
}
</style>