<template>
  <nav v-if="items.length" class="toc" :class="{ 'toc-collapsible': collapsible }">
    <button v-if="collapsible" type="button" class="toc-title toc-toggle" @click="open = !open">
      <span class="flex items-center gap-1.5"><AppIcon name="clipboard" class="w-4 h-4" /> 目录</span>
      <span class="text-xs text-gray-400">{{ open ? '收起' : '展开' }}</span>
    </button>
    <p v-else class="toc-title flex items-center gap-1.5"><AppIcon name="clipboard" class="w-4 h-4" /> 目录</p>
    <ul v-show="!collapsible || open" class="toc-list">
      <li v-for="h in items" :key="h.id"
        :class="['toc-item', `toc-h${h.level}`, { 'toc-active': activeId === h.id }]">
        <a :href="`#${h.id}`" @click.prevent="scrollTo(h.id)">{{ h.text }}</a>
      </li>
    </ul>
  </nav>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue';
import AppIcon from '@/components/AppIcon.vue';

const props = defineProps({
  html: { type: String, default: '' },
  // 移动端使用：可折叠面板
  collapsible: { type: Boolean, default: false },
  // 文章没有标题时，目录兜底指向正文容器
  contentId: { type: String, default: 'article-content' },
});

const headings = ref([]);
const activeId = ref('');
const open = ref(true);

// 没有标题的文章也保留目录：兜底展示「正文」入口
const items = computed(() => {
  if (headings.value.length) return headings.value;
  if (!props.html) return [];
  return [{ id: props.contentId, text: '正文', level: 2 }];
});

function parseHeadings() {
  if (!props.html) { headings.value = []; return; }
  const matches = [...props.html.matchAll(/<h([1-4])[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/h\1>/gi)];
  headings.value = matches.map((m) => ({
    level: parseInt(m[1]),
    id: m[2],
    text: m[3].replace(/<[^>]+>/g, '').trim(),
  }));
}

function scrollTo(id) {
  const el = document.getElementById(id);
  if (el) {
    const y = el.getBoundingClientRect().top + window.scrollY - 80;
    window.scrollTo({ top: y, behavior: 'smooth' });
  }
}

function onScroll() {
  let current = '';
  for (const h of headings.value) {
    const el = document.getElementById(h.id);
    if (el && el.getBoundingClientRect().top < 120) current = h.id;
  }
  if (current) activeId.value = current;
}

onMounted(() => {
  parseHeadings();
  window.addEventListener('scroll', onScroll, { passive: true });
});
onUnmounted(() => window.removeEventListener('scroll', onScroll));
watch(() => props.html, () => {
  parseHeadings();
  activeId.value = '';
});
</script>

<style scoped>
.toc { position: sticky; top: 80px; }
.toc-title { font-weight: 700; font-size: 0.875rem; margin-bottom: 0.75rem; color: #6b7280; }
.toc-list { display: flex; flex-direction: column; gap: 0.125rem; }
.toc-item a {
  display: block; font-size: 0.8125rem; line-height: 1.5;
  color: #6b7280; padding: 0.125rem 0 0.125rem 0.5rem;
  border-left: 2px solid transparent; transition: all 0.15s;
  text-decoration: none;
}
.toc-h1 a { font-weight: 600; font-size: 0.875rem; }
.toc-h3 a, .toc-h4 a { padding-left: 1.25rem; font-size: 0.75rem; }
.toc-h4 a { padding-left: 2rem; }
.toc-active a {
  color: #6366f1; font-weight: 600; border-left-color: #6366f1;
}
.toc-item a:hover { color: #6366f1; }

.toc-collapsible {
  position: static;
  border: 1px solid #e5e7eb;
  border-radius: 0.75rem;
  padding: 0.75rem 1rem;
  background: #f9fafb;
}
.toc-toggle {
  width: 100%; display: flex; align-items: center; justify-content: space-between;
  border: 0; background: transparent; padding: 0; margin-bottom: 0;
  cursor: pointer; font: inherit; font-weight: 700; font-size: 0.875rem;
}
.toc-collapsible .toc-list { margin-top: 0.75rem; }

:global(.dark) .toc-title { color: #9ca3af; }
:global(.dark) .toc-item a { color: #9ca3af; }
:global(.dark) .toc-collapsible { border-color: #374151; background: #1f2937; }
</style>
