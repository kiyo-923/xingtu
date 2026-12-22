<template>
  <div class="py-10">
    <header class="text-center mb-6">
      <h1 class="text-3xl font-bold flex items-center justify-center gap-2"><AppIcon name="calendar" class="w-7 h-7" /> 文章归档</h1>
      <p class="mt-2 text-gray-500">共 {{ totalCount }} 篇文章 · 以知识图谱串联分类与标签</p>
    </header>

    <!-- 视图切换 -->
    <div class="flex justify-center mb-8">
      <div class="inline-flex p-1 rounded-full bg-gray-100 dark:bg-gray-800">
        <button v-for="tab in tabs" :key="tab.value" @click="view = tab.value"
          class="px-4 py-1.5 rounded-full text-sm font-medium transition-colors"
          :class="view === tab.value
            ? 'bg-white dark:bg-gray-700 text-primary-600 shadow-sm'
            : 'text-gray-500 hover:text-primary-600'">
          {{ tab.label }}
        </button>
      </div>
    </div>

    <!-- 知识图谱 -->
    <div v-show="view === 'graph'">
      <div ref="graphWrap" class="card relative overflow-hidden">
        <div v-if="loading" class="h-[420px] grid place-items-center text-gray-400">加载中...</div>
        <div v-else-if="!nodes.length" class="h-[420px] grid place-items-center text-gray-400">暂无文章</div>
        <template v-else>
          <!-- 分类显示控制 -->
          <div class="px-4 pt-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-center gap-2">
                <button @click="showCategories = !showCategories; catPanelOpen = false; hoveredId = ''"
                  class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors"
                  :class="showCategories
                    ? 'border-emerald-300 dark:border-emerald-700 text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20'
                    : 'border-gray-200 dark:border-gray-700 text-gray-500'">
                  <AppIcon :name="showCategories ? 'eye-off' : 'eye'" class="w-3.5 h-3.5" />
                  {{ showCategories ? '隐藏分类' : '显示分类' }}
                </button>
                <button @click="catPanelOpen = !catPanelOpen"
                  class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border border-gray-200 dark:border-gray-700
                    text-gray-600 dark:text-gray-300 hover:border-primary-300 hover:text-primary-600">
                  分类筛选
                  <span class="text-gray-400">{{ selectedCats.size }}/{{ categories.length }}</span>
                  <span class="text-[10px]">{{ catPanelOpen ? '▲' : '▼' }}</span>
                </button>
              </div>
              <span class="text-xs text-gray-400">当前显示 {{ shownNodes.length }} 个节点</span>
            </div>

            <div v-if="catPanelOpen" class="mt-3 p-3 rounded-xl bg-gray-50 dark:bg-gray-800/60">
              <div class="flex flex-wrap gap-2">
                <button v-for="c in categories" :key="c.id" @click="toggleCategory(c.slug)"
                  class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs border transition-colors"
                  :class="selectedCats.has(c.slug)
                    ? 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 border-emerald-300 dark:border-emerald-700'
                    : 'bg-white dark:bg-gray-900 text-gray-400 border-gray-200 dark:border-gray-700 line-through'">
                  <span class="w-1.5 h-1.5 rounded-full bg-emerald-500" :class="selectedCats.has(c.slug) ? '' : 'opacity-30'"></span>
                  {{ c.name }}
                  <span class="opacity-70">{{ c.count }}</span>
                </button>
              </div>
              <div class="mt-2 flex flex-wrap items-center gap-3 text-xs">
                <button class="text-primary-600 hover:underline" @click="selectAllCats">全选</button>
                <button class="text-gray-400 hover:text-gray-600" @click="clearCats">清空</button>
                <span class="text-gray-400">仅保留所选分类及其文章、标签分支</span>
              </div>
            </div>
          </div>

          <div class="relative">
          <!-- 图例 -->
          <div class="absolute right-3 top-3 z-10 flex flex-col gap-1.5 rounded-xl border border-gray-200/70
            dark:border-gray-700 bg-white/90 dark:bg-gray-800/90 backdrop-blur px-3 py-2 text-xs">
            <span class="flex items-center gap-1.5 text-gray-600 dark:text-gray-300">
              <span class="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> 分类 {{ categoryCount }}
            </span>
            <span class="flex items-center gap-1.5 text-gray-600 dark:text-gray-300">
              <span class="w-2.5 h-2.5 rounded-full bg-sky-500"></span> 标签 {{ tagCount }}
            </span>
            <span class="flex items-center gap-1.5 text-gray-600 dark:text-gray-300">
              <span class="w-2.5 h-2.5 rounded-full bg-primary-500"></span> 文章 {{ totalCount }}
            </span>
          </div>

          <!-- 悬停信息 -->
          <div v-if="hoveredNode" class="pointer-events-none absolute left-3 top-3 z-10 max-w-[70%]
            rounded-xl border border-gray-200/70 dark:border-gray-700 bg-white/95 dark:bg-gray-800/95
            backdrop-blur px-3 py-2 shadow-sm">
            <div class="text-[11px] text-gray-400">{{ typeLabel(hoveredNode.type) }}</div>
            <div class="text-sm font-bold truncate">{{ hoveredNode.name }}</div>
            <div class="text-[11px] text-primary-500">点击查看详情</div>
          </div>

          <svg :viewBox="`0 0 ${width} ${height}`" class="w-full block select-none" role="img" aria-label="文章知识图谱">
            <!-- 连线 -->
            <line v-for="(l, i) in linkLines" :key="i"
              :x1="l.s.x" :y1="l.s.y" :x2="l.t.x" :y2="l.t.y"
              stroke="currentColor" :stroke-opacity="linkOpacity(l)" stroke-width="1"
              class="text-primary-400 transition-all duration-300" />
            <!-- 节点 -->
            <g v-for="node in shownNodes" :key="node.id"
              class="cursor-pointer transition-opacity duration-300"
              :style="{ opacity: nodeOpacity(node) }"
              :transform="`translate(${node.x},${node.y})`"
              @mouseenter="hoveredId = node.id"
              @mouseleave="hoveredId = ''"
              @click="go(node)">
              <circle :r="node.r" :fill="colorOf(node.type)" :fill-opacity="node.type === 'article' ? 0.9 : 1"
                :stroke="hoveredId === node.id ? '#fff' : 'transparent'" stroke-width="2"
                class="transition-all duration-200" />
              <text v-if="showLabel(node)" :y="node.r + 14" text-anchor="middle"
                class="graph-label pointer-events-none">{{ shortName(node.name) }}</text>
            </g>
          </svg>
          </div>

          <p class="pb-3 text-center text-xs text-gray-400">悬停查看关联 · 点击节点进入详情</p>
        </template>
      </div>
    </div>

    <!-- 时间线归档 -->
    <div v-show="view === 'timeline'">
      <div v-if="loading" class="text-center py-20 text-gray-400">加载中...</div>
      <div v-else-if="!groups.length" class="text-center py-20 text-gray-400">暂无文章</div>
      <div v-else class="space-y-8">
        <section v-for="g in groups" :key="g.year + '-' + g.month" class="archive-group">
          <h2 class="text-xl font-bold flex items-center gap-2 mb-4 pb-2 border-b border-gray-200 dark:border-gray-700">
            <span class="inline-block w-2 h-2 rounded-full"
              style="background: linear-gradient(135deg, #6366f1, #ec4899);"></span>
            {{ g.year }} 年 {{ g.month }} 月
            <span class="text-sm font-normal text-gray-400">· {{ g.count }} 篇</span>
          </h2>
          <ul class="space-y-3 pl-6 border-l-2 border-primary-200 dark:border-primary-900/50">
            <li v-for="item in g.items" :key="item.id" class="relative">
              <span class="absolute -left-[1.65rem] top-1.5 w-2.5 h-2.5 rounded-full bg-primary-400 border-2 border-white dark:border-gray-800"></span>
              <router-link :to="`/article/${item.slug}`"
                class="block card p-3 hover:border-primary-300 group">
                <div class="flex items-center justify-between gap-3">
                  <h3 class="font-medium group-hover:text-primary-600 line-clamp-1">{{ item.title }}</h3>
                  <span class="text-xs text-gray-400 shrink-0">{{ formatDate(item.date) }}</span>
                </div>
                <div v-if="item.tags?.length" class="mt-2 flex flex-wrap gap-1.5">
                  <span v-for="t in item.tags" :key="t.id"
                    class="px-2 py-0.5 rounded-full text-[11px] bg-sky-50 dark:bg-sky-900/30 text-sky-600 dark:text-sky-400">
                    #{{ t.name }}
                  </span>
                </div>
              </router-link>
            </li>
          </ul>
        </section>
      </div>
    </div>
  </div>
</template>

<script setup>
import AppIcon from '@/components/AppIcon.vue';
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
import { useRouter } from 'vue-router';
import { articleApi } from '@/api';
import { messageAlert } from '@/composables/useMessage';
import { formatDate } from '@/utils/format';

const router = useRouter();

const tabs = [
  { value: 'graph', label: '知识图谱' },
  { value: 'timeline', label: '时间线归档' },
];
const view = ref('graph');

const groups = ref([]);
const loading = ref(true);
const totalCount = computed(() => groups.value.reduce((s, g) => s + g.count, 0));

const graphWrap = ref(null);
const width = ref(900);
const height = ref(540);
const nodes = ref([]);
const links = ref([]);
const hoveredId = ref('');

// 分类显示控制
const showCategories = ref(true);
const catPanelOpen = ref(false);
const selectedCats = ref(new Set());

const categories = computed(() => {
  const cats = nodes.value.filter((n) => n.type === 'category');
  return cats.map((c) => ({
    ...c,
    count: links.value.filter((l) => l.source === c.id || l.target === c.id).length,
  }));
});

// 选中分类下的文章（无分类文章始终保留）
const visibleArticleIds = computed(() => {
  const ids = new Set();
  for (const n of nodes.value) {
    if (n.type !== 'article') continue;
    if (!n.categorySlug || selectedCats.value.has(n.categorySlug)) ids.add(n.id);
  }
  return ids;
});

// 与可见文章相连的标签
const visibleTagIds = computed(() => {
  const typeById = Object.fromEntries(nodes.value.map((n) => [n.id, n.type]));
  const ids = new Set();
  for (const l of links.value) {
    const articleId = typeById[l.source] === 'article' ? l.source
      : typeById[l.target] === 'article' ? l.target : null;
    const tagId = typeById[l.source] === 'tag' ? l.source
      : typeById[l.target] === 'tag' ? l.target : null;
    if (articleId && tagId && visibleArticleIds.value.has(articleId)) ids.add(tagId);
  }
  return ids;
});

const shownNodes = computed(() => nodes.value.filter((n) => {
  if (n.type === 'article') return visibleArticleIds.value.has(n.id);
  if (n.type === 'tag') return visibleTagIds.value.has(n.id);
  return showCategories.value && selectedCats.value.has(n.slug);
}));

const shownIds = computed(() => new Set(shownNodes.value.map((n) => n.id)));

const categoryCount = computed(() => nodes.value.filter((n) => n.type === 'category').length);
const tagCount = computed(() => nodes.value.filter((n) => n.type === 'tag').length);
const hoveredNode = computed(() => nodes.value.find((n) => n.id === hoveredId.value) || null);

const nodeMap = computed(() => Object.fromEntries(nodes.value.map((n) => [n.id, n])));
const linkLines = computed(() =>
  links.value
    .filter((l) => shownIds.value.has(l.source) && shownIds.value.has(l.target))
    .map((l) => ({ ...l, s: nodeMap.value[l.source], t: nodeMap.value[l.target] }))
    .filter((l) => l.s && l.t));

// 悬停节点及其直接邻居
const neighbors = computed(() => {
  if (!hoveredId.value) return null;
  const set = new Set([hoveredId.value]);
  for (const l of linkLines.value) {
    if (l.source === hoveredId.value) set.add(l.target);
    if (l.target === hoveredId.value) set.add(l.source);
  }
  return set;
});

function nodeOpacity(node) {
  return !neighbors.value || neighbors.value.has(node.id) ? 1 : 0.15;
}

function linkOpacity(l) {
  if (!hoveredId.value) return 0.16;
  return l.source === hoveredId.value || l.target === hoveredId.value ? 0.65 : 0.05;
}

const COLORS = { category: '#10b981', tag: '#0ea5e9', article: '#6366f1' };
function colorOf(type) { return COLORS[type] || '#94a3b8'; }

function typeLabel(type) {
  return { category: '分类', tag: '标签', article: '文章' }[type] || '';
}

function shortName(name) {
  return name.length > 12 ? `${name.slice(0, 11)}…` : name;
}

function showLabel(node) {
  if (node.type === 'article') return hoveredId.value === node.id;
  return true;
}

function go(node) {
  if (node.type === 'article') router.push(`/article/${node.slug}`);
  else if (node.type === 'tag') router.push(`/tags/${node.slug}`);
  else router.push(`/category/${node.slug}`);
}

function buildGraph(articles) {
  const tagFreq = new Map();
  articles.forEach((a) => (a.tags || []).forEach((t) => {
    tagFreq.set(t.id, (tagFreq.get(t.id) || 0) + 1);
  }));

  const map = new Map();
  const list = [];
  const linkList = [];
  const push = (node) => {
    if (!map.has(node.id)) { map.set(node.id, node); list.push(node); }
    return map.get(node.id);
  };
  const rel = (from, to) => linkList.push({ source: from.id, target: to.id });

  articles.forEach((a) => {
    const article = push({
      id: `a-${a.id}`, type: 'article', name: a.title, slug: a.slug, r: 7,
      categorySlug: a.category?.slug || null,
    });
    if (a.category?.slug) {
      const cat = push({ id: `c-${a.category.slug}`, type: 'category', name: a.category.name, slug: a.category.slug, r: 14 });
      rel(article, cat);
    }
    (a.tags || []).forEach((t) => {
      if (!t?.slug) return;
      const freq = tagFreq.get(t.id) || 1;
      const tag = push({ id: `t-${t.slug}`, type: 'tag', name: t.name, slug: t.slug, r: 8 + Math.min(6, Math.sqrt(freq) * 2) });
      rel(article, tag);
    });
  });

  nodes.value = list;
  links.value = linkList;
  selectedCats.value = new Set(list.filter((n) => n.type === 'category').map((n) => n.slug));
  catPanelOpen.value = false;
  layout();
}

function toggleCategory(slug) {
  const next = new Set(selectedCats.value);
  if (next.has(slug)) next.delete(slug);
  else next.add(slug);
  selectedCats.value = next;
  const cat = nodes.value.find((n) => n.type === 'category' && n.slug === slug);
  if (cat && cat.id === hoveredId.value) hoveredId.value = '';
}

function selectAllCats() {
  selectedCats.value = new Set(categories.value.map((c) => c.slug));
  hoveredId.value = '';
}

function clearCats() {
  selectedCats.value = new Set();
  hoveredId.value = '';
}

function layout() {
  const list = nodes.value;
  if (!list.length) return;
  const w = width.value;
  const h = height.value;
  const cx = w / 2;
  const cy = h / 2;

  const totals = { category: 0, tag: 0, article: 0 };
  list.forEach((n) => totals[n.type]++);
  const seen = { category: 0, tag: 0, article: 0 };
  const ring = { category: 0.34, tag: 0.66, article: 0.95 };
  const offset = { category: 0, tag: 0.4, article: 0.15 };

  list.forEach((n) => {
    const seq = seen[n.type]++;
    const total = Math.max(1, totals[n.type]);
    const angle = (seq / total) * Math.PI * 2 + offset[n.type];
    const radius = Math.min(w, h) * 0.48 * ring[n.type];
    n.x = cx + Math.cos(angle) * radius;
    n.y = cy + Math.sin(angle) * radius;
    n.vx = 0;
    n.vy = 0;
  });

  const byId = Object.fromEntries(list.map((n) => [n.id, n]));
  const edges = links.value.map((l) => ({ s: byId[l.source], t: byId[l.target] })).filter((e) => e.s && e.t);
  const iterations = 300;

  for (let iter = 0; iter < iterations; iter++) {
    const alpha = 1 - iter / iterations;

    // 斥力
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i];
        const b = list[j];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const min = a.r + b.r + 12;
        if (dist < min) dist = min;
        const rep = a.type === 'category' || b.type === 'category' ? 5200 : 3000;
        const f = (rep / (dist * dist)) * alpha;
        const fx = (dx / dist) * f;
        const fy = (dy / dist) * f;
        a.vx -= fx; a.vy -= fy;
        b.vx += fx; b.vy += fy;
      }
    }

    // 连线引力
    for (const { s, t } of edges) {
      const dx = t.x - s.x;
      const dy = t.y - s.y;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;
      const desired = s.type === 'category' || t.type === 'category' ? 150 : 95;
      const f = (dist - desired) * 0.012 * alpha;
      const fx = (dx / dist) * f;
      const fy = (dy / dist) * f;
      s.vx += fx; s.vy += fy;
      t.vx -= fx; t.vy -= fy;
    }

    // 向心力 + 阻尼
    for (const n of list) {
      n.vx += (cx - n.x) * 0.002 * alpha;
      n.vy += (cy - n.y) * 0.002 * alpha;
      n.vx *= 0.82;
      n.vy *= 0.82;
      n.x += n.vx;
      n.y += n.vy;
      n.x = Math.max(n.r + 10, Math.min(w - n.r - 10, n.x));
      n.y = Math.max(n.r + 14, Math.min(h - n.r - 20, n.y));
    }
  }
}

// 文章列表包含分类与标签，分页拉取全部用于构建图谱
async function fetchAllArticles() {
  const pageSize = 50;
  const first = await articleApi.list({ page: 1, pageSize });
  const list = [...(first.list || [])];
  for (let page = 2; page <= (first.totalPages || 1); page++) {
    const res = await articleApi.list({ page, pageSize });
    list.push(...(res.list || []));
  }
  return list;
}

async function load() {
  loading.value = true;
  try {
    const [archiveGroups, articles] = await Promise.all([
      articleApi.archive(),
      fetchAllArticles(),
    ]);
    groups.value = archiveGroups;
    buildGraph(articles);
  } catch (e) {
    messageAlert(e?.message || '归档加载失败，请稍后重试', { type: 'error' });
  } finally {
    loading.value = false;
  }
}

let observer = null;
onMounted(() => {
  if (typeof ResizeObserver !== 'undefined' && graphWrap.value) {
    observer = new ResizeObserver((entries) => {
      const w = Math.round(entries[0].contentRect.width);
      if (!w) return;
      const nextW = Math.max(320, w);
      const nextH = Math.max(420, Math.round(nextW * 0.6));
      if (Math.abs(nextW - width.value) > 24 || Math.abs(nextH - height.value) > 24) {
        width.value = nextW;
        height.value = nextH;
        if (nodes.value.length) layout();
      }
    });
    observer.observe(graphWrap.value);
  }
  load();
});
onBeforeUnmount(() => observer?.disconnect());
</script>

<style scoped>
.graph-label {
  font-size: 11px;
  fill: #4b5563;
  font-weight: 500;
}
:global(.dark) .graph-label {
  fill: #d1d5db;
}
</style>
