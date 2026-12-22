import { ref, computed, watch } from 'vue';

export const STORAGE_KEY = 'xingtu_daily_plan_v2';
const LEGACY_KEY = 'xingtu_daily_plan_v1';

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export function dayKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// 历史记录分组方式：按天 / 按周 / 按月
export const GROUP_MODES = [
  { value: 'day', label: '按天' },
  { value: 'week', label: '按周' },
  { value: 'month', label: '按月' },
];
const MODE_KEY = 'xingtu_plan_group_mode';

// 以周一为一周的起始，返回该周周一的 dayKey
export function weekKey(d = new Date()) {
  const date = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const day = date.getDay(); // 0=周日
  const diff = day === 0 ? -6 : 1 - day; // 回退到本周一
  date.setDate(date.getDate() + diff);
  return dayKey(date);
}

export function monthKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

// 某日是当月第几周（周一起始）
function weekOfMonth(d) {
  const first = new Date(d.getFullYear(), d.getMonth(), 1);
  const firstWeekday = first.getDay() === 0 ? 6 : first.getDay() - 1;
  return Math.ceil((d.getDate() + firstWeekday) / 7);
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

const savedMode = (() => {
  try { return localStorage.getItem(MODE_KEY); } catch { return null; }
})();
const groupMode = ref(GROUP_MODES.some((m) => m.value === savedMode) ? savedMode : 'day');
watch(groupMode, (v) => {
  try { localStorage.setItem(MODE_KEY, v); } catch { /* ignore */ }
});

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

  // 有记录的天数（与分组模式无关，始终按天去重）
  const activeDays = computed(() =>
    new Set(history.value.map((h) => dayKey(new Date(h.completedAt)))).size
  );

  // 历史按 天 / 周 / 月 分组，每组附带小结
  const historyGroups = computed(() => {
    const mode = groupMode.value;
    const now = new Date();
    const todayK = dayKey(now);
    const yesterday = new Date(now); yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayK = dayKey(yesterday);
    const thisWeekK = weekKey(now);
    const lastWeek = new Date(now); lastWeek.setDate(lastWeek.getDate() - 7);
    const lastWeekK = weekKey(lastWeek);
    const thisMonthK = monthKey(now);
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthK = monthKey(lastMonth);

    const groups = {};
    for (const h of history.value) {
      const d = new Date(h.completedAt);
      const key = mode === 'week' ? weekKey(d) : mode === 'month' ? monthKey(d) : dayKey(d);
      if (!groups[key]) groups[key] = [];
      const timeLabel = mode === 'day'
        ? `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
        : `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
      groups[key].push({ ...h, timeLabel });
    }

    return Object.entries(groups)
      .sort((a, b) => (a[0] < b[0] ? 1 : -1))
      .map(([key, items]) => {
        let label = key;
        if (mode === 'day') {
          if (key === todayK) label = '今天';
          else if (key === yesterdayK) label = '昨天';
          else { const [, m, dd] = key.split('-'); label = `${parseInt(m)}月${parseInt(dd)}日`; }
        } else if (mode === 'week') {
          const [y, m, dd] = key.split('-');
          const monday = new Date(parseInt(y), parseInt(m) - 1, parseInt(dd));
          const sunday = new Date(monday); sunday.setDate(sunday.getDate() + 6);
          const range = `${monday.getMonth() + 1}/${monday.getDate()} - ${sunday.getMonth() + 1}/${sunday.getDate()}`;
          if (key === thisWeekK) label = `本周 · ${range}`;
          else if (key === lastWeekK) label = `上周 · ${range}`;
          else label = `${monday.getFullYear()}年${monday.getMonth() + 1}月第${weekOfMonth(monday)}周 · ${range}`;
        } else {
          const [y, m] = key.split('-');
          if (key === thisMonthK) label = '本月';
          else if (key === lastMonthK) label = '上月';
          else label = `${parseInt(y)}年${parseInt(m)}月`;
        }
        // 该组小结：目标数 / 待办数 / 坚持天数
        const goal = items.filter((i) => i.type === 'goal').length;
        const todo = items.filter((i) => i.type === 'todo').length;
        const days = mode === 'day' ? 1 : new Set(items.map((i) => dayKey(new Date(i.completedAt)))).size;
        return { key, label, items, summary: { goal, todo, days } };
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
    todayDoneCount, percent, activeDays,
    groupMode, historyGroups,
    add, complete, remove, undo, removeHistory, clearHistory,
  };
}
