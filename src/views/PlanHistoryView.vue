<template>
  <div class="py-10">
    <!-- 顶部面包屑/返回 + 分组方式切换 -->
    <div class="flex items-center gap-2 mb-5 flex-wrap">
      <button class="btn-ghost text-sm" @click="goBack">← 返回首页</button>
      <h1 class="text-2xl font-bold flex items-center gap-2">
        <AppIcon name="clipboard" class="w-6 h-6" /> 计划历史记录
      </h1>
      <span v-if="history.length" class="text-sm text-gray-400">共 {{ history.length }} 项完成记录</span>
      <div class="ml-auto inline-flex rounded-lg bg-gray-100 dark:bg-gray-800 p-0.5">
        <button v-for="m in GROUP_MODES" :key="m.value"
          class="px-3 py-1 text-xs rounded-md transition-colors"
          :class="groupMode === m.value
            ? 'bg-white dark:bg-gray-700 text-primary-600 dark:text-primary-300 shadow-sm font-medium'
            : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'"
          @click="groupMode = m.value">{{ m.label }}</button>
      </div>
    </div>

    <!-- 统计概览 -->
    <div v-if="history.length" class="grid grid-cols-3 gap-3 mb-6">
      <div class="card p-4 text-center">
        <div class="text-2xl font-bold text-amber-500">{{ goalCount }}</div>
        <div class="text-xs text-gray-400 mt-1 flex items-center justify-center gap-1"><AppIcon name="target" class="w-3.5 h-3.5" /> 完成目标</div>
      </div>
      <div class="card p-4 text-center">
        <div class="text-2xl font-bold text-indigo-500">{{ todoCount }}</div>
        <div class="text-xs text-gray-400 mt-1 flex items-center justify-center gap-1"><AppIcon name="check-circle" class="w-3.5 h-3.5" /> 完成待办</div>
      </div>
      <div class="card p-4 text-center">
        <div class="text-2xl font-bold text-purple-500">{{ activeDays }}</div>
        <div class="text-xs text-gray-400 mt-1 flex items-center justify-center gap-1"><AppIcon name="calendar" class="w-3.5 h-3.5" /> 坚持天数</div>
      </div>
    </div>

    <!-- 空状态 -->
    <div v-if="!history.length" class="card py-20 text-center">
      <AppIcon name="sparkles" class="w-12 h-12 mx-auto mb-3 text-gray-300 dark:text-gray-600" />
      <p class="text-gray-500">还没有完成记录</p>
      <p class="text-xs text-gray-400 mt-1">回到首页完成一项今日计划，记录就会出现在这里</p>
      <router-link :to="{ path: '/', hash: '#daily-plan' }" class="btn-primary text-sm mt-5 inline-block">返回首页</router-link>
    </div>

    <!-- 按日期分组展示 -->
    <div v-for="g in historyGroups" :key="g.key" class="mb-4">
      <div class="flex items-center gap-2 mb-2 flex-wrap">
        <span class="text-sm font-bold text-gray-600 dark:text-gray-300">{{ g.label }}</span>
        <span class="text-xs text-gray-400">{{ g.items.length }} 项</span>
        <span v-if="groupMode !== 'day'" class="text-[11px] text-gray-400">
          目标 {{ g.summary.goal }} · 待办 {{ g.summary.todo }} · {{ g.summary.days }} 天
        </span>
        <span class="flex-1 border-b border-dashed border-gray-200 dark:border-gray-700 min-w-[40px]"></span>
      </div>
      <div class="card divide-y divide-gray-100 dark:divide-gray-800">
        <div v-for="h in g.items" :key="h.id"
          class="group flex items-center gap-3 py-3 px-4">
          <AppIcon :name="h.type === 'goal' ? 'target' : 'check-circle'" class="w-4 h-4 shrink-0" :class="h.type === 'goal' ? 'text-amber-500' : 'text-indigo-500'" />
          <span class="flex-1 text-sm text-gray-500 dark:text-gray-400 truncate line-through decoration-gray-300 dark:decoration-gray-600">
            {{ h.text }}
          </span>
          <span class="text-xs text-gray-400 shrink-0">{{ h.timeLabel }}</span>
          <button class="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-indigo-500 text-sm leading-none"
            title="撤销，恢复为今日待办" @click="undoItem(h)">↩</button>
          <button class="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500 leading-none grid place-items-center"
            title="彻底删除" @click="delItem(h)"><AppIcon name="x" class="w-3.5 h-3.5" /></button>
        </div>
      </div>
    </div>

    <!-- 清空 -->
    <div v-if="history.length" class="mt-6 text-center">
      <button class="text-xs text-gray-400 hover:text-red-500 inline-flex items-center gap-1" @click="clearAll"><AppIcon name="trash" class="w-3.5 h-3.5" /> 清空全部历史记录</button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useDailyPlan, GROUP_MODES } from '@/composables/useDailyPlan';
import { messageConfirm } from '@/composables/useMessage';
import AppIcon from '@/components/AppIcon.vue';

const router = useRouter();

const {
  history, historyGroups, groupMode, activeDays,
  undo, removeHistory, clearHistory,
} = useDailyPlan();

const goalCount = computed(() => history.value.filter((h) => h.type === 'goal').length);
const todoCount = computed(() => history.value.filter((h) => h.type === 'todo').length);

function goBack() {
  router.push({ path: '/', hash: '#daily-plan' });
}

function undoItem(h) {
  undo(h);
}

function delItem(h) {
  removeHistory(h);
}

async function clearAll() {
  if (!(await messageConfirm('确定清空全部历史记录吗？此操作不可恢复。', { type: 'error' }))) return;
  clearHistory();
}
</script>
