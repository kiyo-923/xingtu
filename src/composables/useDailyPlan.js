import { ref, computed, watch } from 'vue';

export const STORAGE_KEY = 'xingtu_daily_plan_v2';
const LEGACY_KEY = 'xingtu_daily_plan_v1';

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export function dayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const defaultTodos = [
  { id: uid(), text: '读完一篇技术文章并做笔记', type: 'goal', priority: 'high' },
  { id: uid(), text: '用自己的话复述今天学到的知识点', type: 'goal', priority: 'mid' },
  { id: uid(), text: '背 20 个英语单词', type: 'todo', priority: 'high' },
  { id: uid(), text: '复习昨天的学习笔记', type: 'todo', priority: 'mid' },
  { id: uid(), text: '整理一个代码片段到资源库', type: 'todo', priority: 'low' },
];

/**
 * 加载数据，兼容 v1：
 * v1 { date, todos:[{...,done}] } → done 项转入 history
 * v2 { todos, history:[{...,completedAt}] }
 */
function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (!raw) {
      const v1 = JSON.parse(localStorage.getItem(LEGACY_KEY) || 'null');
      if (v1?.todos) {
        const open = [];
        const done = [];
        for (const t of v1.todos) {
          if (t.done) {
            done.push({
              id: t.id, text: t.text, type: t.type || 'todo',
              priority: t.priority || 'mid',
              completedAt: new Date().toISOString(),
            });
          } else {
            open.push({
              id: t.id, text: t.text, type: t.type || 'todo',
              priority: t.priority || 'mid',
            });
          }
        }
        return { todos: open, history: done };
      }
      return { todos: defaultTodos, history: [] };
    }
    return { todos: raw.todos || [], history: raw.history || [] };
  } catch {
    return { todos: defaultTodos, history: [] };
  }
}

const initial = load();
const todos = ref(initial.todos);
const history = ref(initial.history);

watch([todos, history], () => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({
    todos: todos.value, history: history.value,
  }));
}, { deep: true });

export function useDailyPlan() {
  const goals = computed(() => todos.value.filter((t) => t.type === 'goal'));
  const todoItems = computed(() => todos.value.filter((t) => t.type === 'todo'));

  const isToday = (iso) => dayKey(new Date(iso)) === dayKey();
  const todayDoneCount = computed(() =>
    history.value.filter((h) => isToday(h.completedAt)).length
  );

  const totalTodayPlanned = computed(() => todos.value.length + todayDoneCount.value);
  const percent = computed(() =>
    totalTodayPlanned.value
      ? Math.round((todayDoneCount.value / totalTodayPlanned.value) * 100)
      : 0
  );

  // 历史按日期分组
  const historyGroups = computed(() => {
    const groups = {};
    for (const h of history.value) {
      const d = new Date(h.completedAt);
      const key = dayKey(d);
      if (!groups[key]) groups[key] = [];
      groups[key].push({
        ...h,
        timeLabel: `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`,
      });
    }
    const todayK = dayKey();
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayK = dayKey(yesterday);

    return Object.entries(groups)
      .sort((a, b) => (a[0] < b[0] ? 1 : -1))
      .map(([key, items]) => {
        let label = key;
        if (key === todayK) label = '今天';
        else if (key === yesterdayK) label = '昨天';
        else {
          const [, m, dd] = key.split('-');
          label = `${parseInt(m)}月${parseInt(dd)}日`;
        }
        return { key, label, items };
      });
  });

  function add(text, type = 'todo', priority = 'mid') {
    const t = text.trim();
    if (!t) return false;
    if (type === 'goal' && goals.value.length >= 3) return false;
    todos.value.push({ id: uid(), text: t, type, priority });
    return true;
  }

  // 完成：从待办列表消失，进入历史记录
  function complete(t) {
    todos.value = todos.value.filter((x) => x.id !== t.id);
    history.value.unshift({
      id: t.id, text: t.text, type: t.type,
      priority: t.priority, completedAt: new Date().toISOString(),
    });
  }

  function remove(t) {
    todos.value = todos.value.filter((x) => x.id !== t.id);
  }

  // 撤销：从历史恢复为待办
  function undo(h) {
    history.value = history.value.filter((x) => x.id !== h.id);
    todos.value.push({
      id: h.id, text: h.text, type: h.type, priority: h.priority,
    });
  }

  function removeHistory(h) {
    history.value = history.value.filter((x) => x.id !== h.id);
  }

  function clearHistory() {
    history.value = [];
  }

  return {
    todos, history,
    goals, todoItems,
    todayDoneCount, percent,
    historyGroups,
    add, complete, remove, undo, removeHistory, clearHistory,
  };
}
