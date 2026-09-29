<template>
  <nav v-if="headings.length" class="toc">
    <p class="toc-title">📋 目录</p>
    <ul class="toc-list">
      <li v-for="h in headings" :key="h.id"
        :class="['toc-item', `toc-h${h.level}`, { 'toc-active': activeId === h.id }]">
        <a :href="`#${h.id}`" @click.prevent="scrollTo(h.id)">{{ h.text }}</a>
      </li>
    </ul>
  </nav>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue';

const props = defineProps({ html: { type: String, default: '' } });

const headings = ref([]);
const activeId = ref('');

function parseHeadings() {
  if (!props.html) { headings.value = []; return; }
  const matches = [...props.html.matchAll(/<h([23])[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/h\1>/gi)];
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
.toc-h3 a { padding-left: 1.25rem; font-size: 0.75rem; }
.toc-active a {
  color: #6366f1; font-weight: 600; border-left-color: #6366f1;
}
.toc-item a:hover { color: #6366f1; }
:global(.dark) .toc-title { color: #9ca3af; }
:global(.dark) .toc-item a { color: #9ca3af; }
</style>
