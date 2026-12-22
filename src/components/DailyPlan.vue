<template>
  <div id="daily-plan" class="card p-5 lg:flex lg:flex-col lg:flex-1 lg:min-h-0 scroll-mt-24">
    <!-- 头部：标题 + 历史按钮 + 日期 -->
    <div class="flex items-center gap-2 mb-3 shrink-0">
      <h3 class="font-bold flex items-center gap-2"><AppIcon name="clipboard" class="w-4 h-4" /> 今日计划</h3>
      <button class="text-xs px-2 py-1 rounded-full bg-gray-100 dark:bg-gray-800
                   text-gray-500 dark:text-gray-300 hover:bg-orange-100 dark:hover:bg-orange-900/30
                   hover:text-orange-600 transition-colors flex items-center gap-1"
        title="查看历史记录" @click="goHistory">
        <AppIcon name="clock" class="w-3.5 h-3.5" /> 历史记录
        <span v-if="history.length" class="text-[10px] text-orange-500">({{ history.length }})</span>
      </button>
      <span class="ml-auto text-xs text-gray-400">{{ dateLabel }}</span>
    </div>

    <!-- 进度区 -->
    <div class="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 shrink-0">
      <span>今日已完成 {{ todayDoneCount }} 项 · 剩余 {{ todos.length }} 项</span>
      <span>{{ percent }}%</span>
    </div>
    <div class="mt-1.5 h-1.5 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden shrink-0">
      <div class="h-full rounded-full bg-primary-500 transition-all duration-500"
        :style="{ width: percent + '%' }"></div>
    </div>
    <p v-if="!todos.length && todayDoneCount" class="mt-2 text-xs text-center text-primary-500 font-medium flex items-center justify-center gap-1 shrink-0">
      <AppIcon name="check-circle" class="w-3.5 h-3.5" /> 今日计划全部完成，太棒了！
    </p>

    <!-- 今日目标 + 待办事项（最多显示10条，超出滚动） -->
    <div class="mt-2 max-h-[340px] overflow-y-auto pr-1 -mr-1 lg:max-h-none lg:flex-1 lg:min-h-0">
      <!-- 今日目标 -->
      <template v-if="goals.length">
        <div class="mt-2 mb-1 flex items-center gap-1">
          <span class="text-xs font-bold text-amber-500 flex items-center gap-1"><AppIcon name="target" class="w-3.5 h-3.5" /> 今日目标</span>
          <span class="text-[10px] text-gray-400">最多 3 项，专注最重要的事</span>
        </div>
        <transition-group name="pop" tag="ul">
          <li v-for="t in goals" :key="t.id" class="group flex items-center gap-2 py-1.5">
            <button class="shrink-0 w-4 h-4 rounded-full border-2 border-amber-400 grid place-items-center hover:bg-amber-50 dark:hover:bg-amber-900/20 transition-all"
              @click="complete(t)">
              <svg class="w-2.5 h-2.5 text-amber-500 opacity-0 group-hover:opacity-100 transition-opacity" fill="none" stroke="currentColor" stroke-width="3.5" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </button>
            <span class="flex-1 text-sm truncate text-gray-700 dark:text-gray-200" @dblclick="remove(t)">
              {{ t.text }}
            </span>
            <button class="opacity-0 group-hover:opacity-100 text-gray-300 hover:text-red-500 leading-none grid place-items-center" @click="remove(t)"><AppIcon name="x" class="w-3 h-3" /></button>
          </li>
        </transition-group>
      </template>

      <!-- 待办事项 -->
      <template v-if="todoItems.length">
        <div class="mt-2 mb-1 flex items-center gap-1">
          <span class="text-xs font-bold text-indigo-500 flex items-center gap-1"><AppIcon name="check-circle" class="w-3.5 h-3.5" /> 待办事项</span>
        </div>
        <transition-group name="pop" tag="ul">
          <li v-for="t in todoItems" :key="t.id" class="group flex items-center gap-2 py-1.5">
            <span class="w-1.5 h-1.5 rounded-full shrink-0" :class="priorityDot[t.priority]"></span>
            <button class="shrink-0 w-4 h-4 rounded-full border-2 border-gray-300 dark:border-gray-600 grid place-items-center hover:border-indigo-400 transition-all"
              @click="complete(t)">
              <svg class="w-2.5 h-2.5 text-indigo-500 opacity-0 group-hover:opacity-100 transition-opacity" fill="none" stroke="currentColor" stroke-width="3.5" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </button>
            <span class="flex-1 text-sm truncate text-gray-700 dark:text-gray-200">
              {{ t.text }}
            </span>
            <span class="text-[10px] shrink-0" :class="priorityText[t.priority]">{{ priorityLabel[t.priority] }}</span>
            <button class="opacity-0 group-hover:opacity-100 text-gray-300 hover:text-red-500 leading-none grid place-items-center" @click="remove(t)"><AppIcon name="x" class="w-3 h-3" /></button>
          </li>
        </transition-group>
      </template>

      <!-- 空状态 -->
      <div v-if="!todos.length" class="mt-3 text-center py-4 text-xs text-gray-400">
        今天还没有计划，添加一个吧
      </div>
    </div>

    <!-- 快速添加 -->
    <div class="mt-3 pt-3 border-t border-gray-100 dark:border-gray-800 shrink-0">
      <div class="flex items-center gap-1.5 rounded-lg bg-gray-50 dark:bg-gray-800 px-2.5 py-1.5">
        <AppIcon :name="newType === 'goal' ? 'target' : 'check-circle'" class="w-3.5 h-3.5 shrink-0" :class="newType === 'goal' ? 'text-amber-500' : 'text-indigo-500'" />
        <input v-model="newText" @keyup.enter="addCurrent"
          class="flex-1 min-w-0 bg-transparent text-sm outline-none placeholder:text-gray-400"
          :placeholder="newType === 'goal' ? '添加今日目标...' : '添加待办事项...'" />
        <button class="text-xs shrink-0 w-4 h-4 rounded-full grid place-items-center"
          :class="priorityDot[newPriority]" :title="'优先级：' + priorityFullLabel[newPriority]"
          @click="cyclePriority"></button>
        <button class="text-xs shrink-0 text-gray-400 hover:text-amber-500" title="切换类型" @click="toggleNewType">
          ⇄
        </button>
        <button class="text-sm shrink-0 text-primary-500 hover:text-primary-600 font-bold" @click="addCurrent">＋</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useDailyPlan } from '@/composables/useDailyPlan';
import { messageAlert } from '@/composables/useMessage';
import AppIcon from '@/components/AppIcon.vue';

const router = useRouter();

const priorityDot = {
  high: 'bg-red-500',
  mid: 'bg-amber-400',
  low: 'bg-sky-400',
};
const priorityText = {
  high: 'text-red-500',
  mid: 'text-amber-500',
  low: 'text-sky-400',
};
const priorityLabel = { high: '高', mid: '中', low: '低' };
const priorityFullLabel = { high: '高优先级', mid: '中优先级', low: '低优先级' };

const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
const dateLabel = computed(() => {
  const d = new Date();
  return `${d.getMonth() + 1}月${d.getDate()}日 ${weekdays[d.getDay()]}`;
});

const {
  todos, history, goals, todoItems,
  todayDoneCount, percent,
  add, complete, remove,
} = useDailyPlan();

const newText = ref('');
const newType = ref('todo');
const newPriority = ref('mid');
const priorityCycle = ['high', 'mid', 'low'];

async function addCurrent() {
  if (!add(newText.value, newType.value, newPriority.value)) {
    if (newType.value === 'goal') await messageAlert('今日目标最多设置 3 项，专注才是王道', { type: 'warning' });
    return;
  }
  newText.value = '';
}

function goHistory() {
  router.push('/plan/history');
}

function cyclePriority() {
  const i = priorityCycle.indexOf(newPriority.value);
  newPriority.value = priorityCycle[(i + 1) % priorityCycle.length];
}

function toggleNewType() {
  newType.value = newType.value === 'goal' ? 'todo' : 'goal';
}
</script>

<style scoped>
/* 完成后缩小淡出 */
.pop-leave-active { transition: all 0.3s ease; position: absolute; }
.pop-leave-to { opacity: 0; transform: scale(0.85) translateX(20px); }
.pop-move { transition: transform 0.3s ease; }
</style>
