<template>
  <div class="container-page py-10 max-w-3xl">
    <!-- 顶部面包屑/返回 -->
    <div class="flex items-center gap-2 mb-5">
      <button class="btn-ghost text-sm" @click="$router.push('/')">← 返回首页</button>
      <h1 class="text-2xl font-bold flex items-center gap-2">
        📜 计划历史记录
      </h1>
      <span v-if="history.length" class="text-sm text-gray-400">共 {{ history.length }} 项完成记录</span>
    </div>

    <!-- 统计概览 -->
    <div v-if="history.length" class="grid grid-cols-3 gap-3 mb-6">
      <div class="card p-4 text-center">
        <div class="text-2xl font-bold text-amber-500">{{ goalCount }}</div>
        <div class="text-xs text-gray-400 mt-1">🎯 完成目标</div>
      </div>
      <div class="card p-4 text-center">
        <div class="text-2xl font-bold text-indigo-500">{{ todoCount }}</div>
        <div class="text-xs text-gray-400 mt-1">✅ 完成待办</div>
      </div>
      <div class="card p-4 text-center">
        <div class="text-2xl font-bold text-purple-500">{{ activeDays }}</div>
        <div class="text-xs text-gray-400 mt-1">📅 坚持天数</div>
      </div>
    </div>

    <!-- 空状态 -->
    <div v-if="!history.length" class="card py-20 text-center">
      <div class="text-5xl mb-3 opacity-60">🌱</div>
      <p class="text-gray-500">还没有完成记录</p>
      <p class="text-xs text-gray-400 mt-1">回到首页完成一项今日计划，记录就会出现在这里</p>
      <router-link to="/" class="btn-primary text-sm mt-5 inline-block">返回首页</router-link>
    </div>

    <!-- 按日期分组展示 -->
    <div v-for="g in historyGroups" :key="g.key" class="mb-4">
      <div class="flex items-center gap-2 mb-2">
        <span class="text-sm font-bold text-gray-600 dark:text-gray-300">{{ g.label }}</span>
        <span class="text-xs text-gray-400">{{ g.items.length }} 项</span>
        <span class="flex-1 border-b border-dashed border-gray-200 dark:border-gray-700"></span>
      </div>
      <div class="card divide-y divide-gray-100 dark:divide-gray-800">
        <div v-for="h in g.items" :key="h.id"
          class="group flex items-center gap-3 py-3 px-4">
          <span class="text-sm shrink-0">{{ h.type === 'goal' ? '🎯' : '✅' }}</span>
          <span class="flex-1 text-sm text-gray-500 dark:text-gray-400 truncate line-through decoration-gray-300 dark:decoration-gray-600">
            {{ h.text }}
          </span>
          <span class="text-xs text-gray-400 shrink-0">{{ h.timeLabel }}</span>
          <button class="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-indigo-500 text-sm leading-none"
            title="撤销，恢复为今日待办" @click="undoItem(h)">↩</button>
          <button class="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500 text-sm leading-none"
            title="彻底删除" @click="delItem(h)">✕</button>
        </div>
      </div>
    </div>

    <!-- 清空 -->
    <div v-if="history.length" class="mt-6 text-center">
      <button class="text-xs text-gray-400 hover:text-red-500" @click="clearAll">🗑 清空全部历史记录</button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useDailyPlan } from '@/composables/useDailyPlan';

const {
  history, historyGroups,
  undo, removeHistory, clearHistory,
} = useDailyPlan();

const goalCount = computed(() => history.value.filter((h) => h.type === 'goal').length);
const todoCount = computed(() => history.value.filter((h) => h.type === 'todo').length);
const activeDays = computed(() => new Set(historyGroups.value.map((g) => g.key)).size);

function undoItem(h) {
  undo(h);
}

function delItem(h) {
  removeHistory(h);
}

function clearAll() {
  if (!confirm('确定清空全部历史记录吗？此操作不可恢复。')) return;
  clearHistory();
}
</script>
