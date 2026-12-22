<template>
  <div class="rich-editor" :class="{ 'rich-editor--busy': uploading }">
    <!-- Word 风格工具栏 -->
    <div id="rich-text-toolbar" ref="toolbarRef" class="rich-editor__toolbar">
      <select class="ql-header" title="段落样式">
        <option value="1">标题 1</option>
        <option value="2">标题 2</option>
        <option value="3">标题 3</option>
        <option selected value="false">正文</option>
      </select>
      <select class="ql-font" title="字体">
        <option selected></option>
        <option value="songti">宋体</option>
        <option value="heiti">黑体</option>
        <option value="yahei">微软雅黑</option>
        <option value="kaiti">楷体</option>
      </select>
      <select class="ql-size" title="字号">
        <option value="12px">12</option>
        <option value="14px">14</option>
        <option selected value="16px">16</option>
        <option value="18px">18</option>
        <option value="20px">20</option>
        <option value="24px">24</option>
        <option value="30px">30</option>
        <option value="36px">36</option>
      </select>

      <span class="ql-formats">
        <button type="button" class="rt-action" data-action="undo" title="撤销">↶</button>
        <button type="button" class="rt-action" data-action="redo" title="重做">↷</button>
      </span>
      <span class="ql-formats">
        <button type="button" class="ql-bold" title="加粗"></button>
        <button type="button" class="ql-italic" title="斜体"></button>
        <button type="button" class="ql-underline" title="下划线"></button>
        <button type="button" class="ql-strike" title="删除线"></button>
      </span>

      <select class="ql-color" title="文字颜色">
        <option selected></option>
        <option value="#1f2937"></option>
        <option value="#ef4444"></option>
        <option value="#f97316"></option>
        <option value="#eab308"></option>
        <option value="#22c55e"></option>
        <option value="#06b6d4"></option>
        <option value="#3b82f6"></option>
        <option value="#8b5cf6"></option>
        <option value="#ec4899"></option>
        <option value="#6b7280"></option>
        <option value="#ffffff"></option>
      </select>
      <select class="ql-background" title="背景高亮">
        <option selected></option>
        <option value="#fef08a"></option>
        <option value="#bbf7d0"></option>
        <option value="#bfdbfe"></option>
        <option value="#fbcfe8"></option>
        <option value="#ddd6fe"></option>
        <option value="#fed7aa"></option>
        <option value="#e5e7eb"></option>
      </select>

      <span class="ql-formats">
        <button type="button" class="ql-list" value="ordered" title="有序列表"></button>
        <button type="button" class="ql-list" value="bullet" title="无序列表"></button>
        <button type="button" class="ql-indent" value="-1" title="减少缩进"></button>
        <button type="button" class="ql-indent" value="+1" title="增加缩进"></button>
      </span>
      <span class="ql-formats">
        <button type="button" class="ql-align" value="" title="左对齐"></button>
        <button type="button" class="ql-align" value="center" title="居中"></button>
        <button type="button" class="ql-align" value="right" title="右对齐"></button>
        <button type="button" class="ql-align" value="justify" title="两端对齐"></button>
      </span>
      <span class="ql-formats">
        <button type="button" class="ql-blockquote" title="引用"></button>
        <button type="button" class="ql-code-block" title="代码块"></button>
      </span>

      <span class="ql-formats">
        <button type="button" class="rt-action" data-action="link" title="插入链接"><AppIcon name="link" class="w-4 h-4 pointer-events-none" /></button>
        <button type="button" class="rt-action" data-action="image" title="上传图片"><AppIcon name="image" class="w-4 h-4 pointer-events-none" /></button>
        <button type="button" class="rt-action" data-action="localVideo" title="上传本地视频"><AppIcon name="video" class="w-4 h-4 pointer-events-none" /></button>
        <button type="button" class="rt-action" data-action="bili" title="插入 B 站视频"><AppIcon name="monitor" class="w-4 h-4 pointer-events-none" /></button>
        <button type="button" class="rt-action" data-action="youtube" title="插入 YouTube 视频"><AppIcon name="play" class="w-4 h-4 pointer-events-none" /></button>
        <button type="button" class="rt-action" data-action="mp4" title="插入视频直链"><AppIcon name="camera" class="w-4 h-4 pointer-events-none" /></button>
      </span>
      <button type="button" class="ql-clean" title="清除格式"></button>
    </div>

    <QuillEditor
      ref="editorRef"
      v-model:content="contentProxy"
      content-type="html"
      theme="snow"
      :options="editorOptions"
      :placeholder="placeholder"
      @ready="onReady"
    />

    <input ref="imageInputRef" type="file" accept="image/png,image/jpeg,image/gif,image/webp" class="hidden" @change="onImagePicked" />
    <input ref="videoInputRef" type="file" accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
      class="hidden" @change="onVideoPicked" />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
import { QuillEditor, Quill } from '@vueup/vue-quill';
import '@vueup/vue-quill/dist/vue-quill.snow.css';
import { mediaApi } from '@/api';
import { renderMarkdownSync } from '@/utils/markdown';
import { messageAlert, messagePrompt } from '@/composables/useMessage';
import AppIcon from '@/components/AppIcon.vue';

const props = defineProps({
  modelValue: { type: String, default: '' },
  placeholder: { type: String, default: '在这里编辑副内容，可像 Word 一样设置样式、插入图片和视频…' },
});
const emit = defineEmits(['update:modelValue']);

const contentProxy = computed({
  get: () => props.modelValue || '',
  set: (v) => emit('update:modelValue', v),
});

/* ===== 注册自定义格式：中文字体 / px 字号 / 视频嵌入块 ===== */
const FontAttributor = Quill.import('formats/font');
FontAttributor.whitelist = ['songti', 'heiti', 'yahei', 'kaiti'];
Quill.register(FontAttributor, true);

const SizeStyle = Quill.import('attributors/style/size');
SizeStyle.whitelist = ['12px', '14px', '16px', '18px', '20px', '24px', '30px', '36px'];
Quill.register(SizeStyle, true);

const BlockEmbed = Quill.import('blots/block/embed');

function parseBilibiliId(url) {
  const m = String(url).match(/BV[0-9A-Za-z]{10}/);
  if (m) return m[0];
  const av = String(url).match(/av(\d+)/i);
  if (av) return av[0];
  return /^https?:\/\//.test(url) ? url : url;
}

function parseYouTubeId(url) {
  const m = String(url).match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([A-Za-z0-9_-]{6,})/);
  if (m) return m[1];
  if (/^[A-Za-z0-9_-]{6,}$/.test(url)) return url;
  return url;
}

// 根据平台构建 iframe/video 节点
function buildVideoNode(value) {
  const { platform, src } = value;
  if (platform === 'bilibili') {
    const id = parseBilibiliId(src);
    const iframe = document.createElement('iframe');
    iframe.src = /^https?:\/\//.test(id)
      ? id
      : `https://player.bilibili.com/player.html?bvid=${id}&high_quality=1&autoplay=0`;
    iframe.setAttribute('allowfullscreen', 'true');
    iframe.setAttribute('frameborder', '0');
    iframe.setAttribute('loading', 'lazy');
    return iframe;
  }
  if (platform === 'youtube') {
    const id = parseYouTubeId(src);
    const iframe = document.createElement('iframe');
    iframe.src = /^https?:\/\//.test(id) ? id : `https://www.youtube.com/embed/${id}`;
    iframe.setAttribute('allow', 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture');
    iframe.setAttribute('allowfullscreen', 'true');
    iframe.setAttribute('frameborder', '0');
    iframe.setAttribute('loading', 'lazy');
    return iframe;
  }
  // 本地 / 直链视频
  const video = document.createElement('video');
  video.src = src;
  video.controls = true;
  video.setAttribute('preload', 'metadata');
  return video;
}

class VideoEmbedBlot extends BlockEmbed {
  static create(value) {
    const node = super.create(value);
    node.setAttribute('contenteditable', 'false');
    node.setAttribute('data-platform', value.platform || 'file');
    node.setAttribute('data-src', value.src || '');
    node.appendChild(buildVideoNode(value));
    return node;
  }

  static value(node) {
    return {
      platform: node.getAttribute('data-platform') || 'file',
      src: node.getAttribute('data-src') || '',
    };
  }
}
VideoEmbedBlot.blotName = 'videoEmbed';
VideoEmbedBlot.tagName = 'div';
VideoEmbedBlot.className = 'video-embed';
Quill.register(VideoEmbedBlot, true);

/* ===== 编辑器实例与工具栏行为 ===== */
const editorRef = ref(null);
const toolbarRef = ref(null);
const imageInputRef = ref(null);
const videoInputRef = ref(null);
const uploading = ref('');
let quill = null;
let migrated = false;

const editorOptions = {
  modules: {
    toolbar: '#rich-text-toolbar',
    history: { delay: 800, maxStack: 100, userOnly: true },
  },
};

// 旧的 Markdown 副内容（含 @[bilibili] / ![]() 等语法）自动升级为 HTML
function looksLikeMarkdown(text) {
  if (!text) return false;
  if (/<[a-z][\s\S]*>/i.test(text)) return false;
  return /(@\[(bilibili|youtube|video)\]|!\[[^\]]*\]\(|\]\(https?:\/\/|^\s*#{1,6}\s|^\s*[-*]\s+)/m.test(text);
}

function onReady(q) {
  quill = q;

  // 旧数据一次性迁移
  if (!migrated && looksLikeMarkdown(props.modelValue)) {
    migrated = true;
    q.clipboard.dangerouslyPasteHTML(renderMarkdownSync(props.modelValue));
  } else {
    migrated = true;
  }
}

/* 自定义按钮（非 Quill 内置格式，需自行绑定事件，否则 Quill 会忽略它们） */
const actionHandlers = {
  undo: () => quill?.history.undo(),
  redo: () => quill?.history.redo(),
  link: insertLink,
  image: pickImage,
  localVideo: pickLocalVideo,
  bili: insertBilibili,
  youtube: insertYouTube,
  mp4: insertMp4Link,
};

function onToolbarMouseDown(e) {
  const btn = e.target.closest?.('button.rt-action');
  if (!btn || !toolbarRef.value?.contains(btn)) return;
  e.preventDefault(); // 阻止按钮抢焦点，保留编辑器选区
  quill?.focus();
  actionHandlers[btn.dataset.action]?.();
}

onMounted(() => {
  toolbarRef.value?.addEventListener('mousedown', onToolbarMouseDown);
});

function currentIndex() {
  const range = quill.getSelection(true);
  return range ? range.index : quill.getLength();
}

function insertVideoEmbed(platform, src) {
  const index = currentIndex();
  quill.insertEmbed(index, 'videoEmbed', { platform, src }, 'user');
  quill.insertText(index + 1, '\n', 'user');
  quill.setSelection(index + 2, 0);
}

function pickImage() {
  imageInputRef.value?.click();
}

function pickLocalVideo() {
  videoInputRef.value?.click();
}

async function onImagePicked(e) {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;
  uploading.value = 'image';
  try {
    const fd = new FormData();
    fd.append('file', file);
    const r = await mediaApi.upload(fd);
    if (r?.url) {
      const index = currentIndex();
      quill.insertEmbed(index, 'image', r.url, 'user');
      quill.insertText(index + 1, '\n', 'user');
      quill.setSelection(index + 2, 0);
    }
  } catch (err) {
    await messageAlert(err?.message || '图片上传失败', { type: 'error' });
  } finally {
    uploading.value = '';
  }
}

async function onVideoPicked(e) {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;
  if (file.size > 50 * 1024 * 1024) {
    await messageAlert('当前视频上传限制 50MB', { type: 'warning' });
    return;
  }
  uploading.value = 'video';
  try {
    const fd = new FormData();
    fd.append('file', file);
    const r = await mediaApi.upload(fd);
    if (r?.url) insertVideoEmbed('file', r.url);
  } catch (err) {
    await messageAlert(err?.message || '视频上传失败', { type: 'error' });
  } finally {
    uploading.value = '';
  }
}

async function insertBilibili() {
  const url = await messagePrompt('请输入 B 站视频链接或 BV 号：\n例如 https://www.bilibili.com/video/BV1xx411x7xx 或 BV1xx411x7xx');
  if (url && url.trim()) insertVideoEmbed('bilibili', url.trim());
}

async function insertYouTube() {
  const url = await messagePrompt('请输入 YouTube 视频链接或视频 ID：\n例如 https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  if (url && url.trim()) insertVideoEmbed('youtube', url.trim());
}

async function insertMp4Link() {
  const url = await messagePrompt('请输入视频直链（mp4 / webm 等）：');
  if (url && url.trim()) insertVideoEmbed('file', url.trim());
}

async function insertLink() {
  const url = await messagePrompt('请输入链接地址（https://...）：');
  if (!url || !url.trim()) return;
  const range = quill.getSelection(true);
  const index = range ? range.index : quill.getLength();
  if (range && range.length > 0) {
    quill.format('link', url.trim());
  } else {
    const text = (await messagePrompt('链接显示文字（可留空）：')) || url.trim();
    quill.insertText(index, text, 'link', url.trim(), 'user');
    quill.setSelection(index + text.length, 0);
  }
}

onBeforeUnmount(() => {
  toolbarRef.value?.removeEventListener('mousedown', onToolbarMouseDown);
  quill = null;
});
</script>

<style>
/* 作用域统一收敛在 .rich-editor 下，避免污染其他页面 */
.rich-editor__toolbar.ql-toolbar {
  border: 1px solid rgba(196, 181, 253, 0.5);
  border-bottom: none;
  border-radius: 0.85rem 0.85rem 0 0;
  background: linear-gradient(135deg, rgba(237, 233, 254, 0.65), rgba(252, 231, 243, 0.55));
  padding: 8px 10px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px;
}
:global(.dark) .rich-editor__toolbar.ql-toolbar {
  background: rgba(49, 46, 80, 0.7);
  border-color: rgba(129, 140, 248, 0.3);
}

.rich-editor .ql-container.ql-snow {
  border: 1px solid rgba(196, 181, 253, 0.5);
  border-radius: 0 0 0.85rem 0.85rem;
  background: rgba(255, 255, 255, 0.75);
  font-size: 16px;
}
:global(.dark) .rich-editor .ql-container.ql-snow {
  background: rgba(31, 30, 63, 0.55);
  border-color: rgba(129, 140, 248, 0.3);
  color: #e5e7eb;
}

.rich-editor .ql-editor {
  min-height: 340px;
  max-height: 720px;
  overflow-y: auto;
  line-height: 1.8;
}
.rich-editor .ql-editor.ql-blank::before {
  color: #9ca3af;
  font-style: normal;
}

/* 工具栏按钮 / 下拉 */
.rich-editor .ql-snow .ql-picker {
  color: #4b5563;
  font-size: 13px;
}
:global(.dark) .rich-editor .ql-snow .ql-picker { color: #d1d5db; }
.rich-editor .ql-snow .ql-picker-options {
  background: rgba(255, 255, 255, 0.97);
  border-color: rgba(196, 181, 253, 0.6);
  border-radius: 0.6rem;
  padding: 6px;
  box-shadow: 0 10px 30px -10px rgba(76, 29, 149, 0.35);
  z-index: 10;
}
:global(.dark) .rich-editor .ql-snow .ql-picker-options {
  background: #312e50;
  border-color: rgba(129, 140, 248, 0.35);
}
.rich-editor .ql-snow .ql-picker-label { padding: 2px 8px; border-radius: 6px; }
.rich-editor .ql-snow.ql-toolbar button:hover .ql-stroke,
.rich-editor .ql-snow .ql-picker-label:hover .ql-stroke { stroke: #8b5cf6; }
.rich-editor .ql-snow.ql-toolbar button:hover .ql-fill,
.rich-editor .ql-snow .ql-picker-label:hover .ql-fill { fill: #8b5cf6; }
.rich-editor .ql-snow.ql-toolbar button:hover,
.rich-editor .ql-snow .ql-picker-label:hover { color: #8b5cf6; }
.rich-editor .ql-snow.ql-toolbar button.rt-action {
  font-size: 15px;
  line-height: 1;
  width: auto;
  min-width: 30px;
  padding: 0 5px;
}
.rich-editor .ql-snow.ql-toolbar button.rt-action[data-action="undo"],
.rich-editor .ql-snow.ql-toolbar button.rt-action[data-action="redo"] { font-size: 16px; }

/* 上传中整体提示 */
.rich-editor--busy .ql-editor { opacity: 0.65; }

/* 编辑区内媒体排版 */
.rich-editor .ql-editor img {
  max-width: 100%;
  border-radius: 10px;
  margin: 8px 0;
  cursor: default;
}
.rich-editor .ql-editor .video-embed {
  margin: 12px 0;
  border-radius: 14px;
  overflow: hidden;
  border: 1px solid #e5e7eb;
  background: #0f172a;
}
:global(.dark) .rich-editor .ql-editor .video-embed {
  border-color: #4b5563;
}
.rich-editor .ql-editor .video-embed iframe,
.rich-editor .ql-editor .video-embed video {
  width: 100%;
  aspect-ratio: 16 / 9;
  display: block;
  border: 0;
}
.rich-editor .ql-editor pre.ql-syntax {
  background: #1e293b;
  color: #e2e8f0;
  border-radius: 10px;
  padding: 14px 16px;
  overflow-x: auto;
}
.rich-editor .ql-editor blockquote {
  border-left: 4px solid #8b5cf6;
  padding-left: 14px;
  margin: 10px 0;
  color: #6b7280;
}
:global(.dark) .rich-editor .ql-editor blockquote { color: #9ca3af; }
.rich-editor .ql-editor a { color: #7c3aed; text-decoration: underline; }
</style>
