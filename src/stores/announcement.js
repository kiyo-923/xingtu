import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { announcementApi } from '@/api';
import { useUserStore } from '@/stores/user';

/**
 * 公告全局状态：
 * - maintenance: 是否处于维护期（active 列表中存在 type='maintenance' 的公告）
 * - forceReadQueue: 强制阅读队列（首次登录自动弹出的那一批公告）
 * - items: 当前活跃公告原始数据（Banner / 铃铛等组件共用）
 * - lastFetched: 上次拉取时间戳，便于 App 级组件按需轮询
 *
 * 强制弹窗只弹一次：localStorage 按用户记录已确认过的公告 id，
 * 即使后端已读记录请求失败也不会反复弹出。
 */
const FORCE_READ_KEY = 'announcement_force_read';
// 横幅手动关闭记录：{ [公告id]: updatedAt }，公告被编辑（updatedAt 变化）后重新展示
const DISMISS_KEY = 'announcement_dismissed';

export const useAnnouncementStore = defineStore('announcement', () => {
  const items = ref([]);
  const maintenance = ref(false);
  // 被 admin 暂停的功能 key 列表（发布评论 / 发表文章 / …）
  const disabledFeatures = ref([]);
  const forceReadQueue = ref([]);
  const forceReadCount = ref(0);
  const lastFetched = ref(0);
  const loading = ref(false);
  const dismissed = ref({});

  const currentForceRead = computed(() => forceReadQueue.value[0] || null);

  /** localStorage 按用户隔离，避免同一设备切换账号后误判已读 */
  function storageKey() {
    const userStore = useUserStore();
    return `${FORCE_READ_KEY}_${userStore.user?.id || 'guest'}`;
  }

  function dismissStorageKey() {
    const userStore = useUserStore();
    return `${DISMISS_KEY}_${userStore.user?.id || 'guest'}`;
  }

  function loadAcked() {
    try {
      const v = JSON.parse(localStorage.getItem(storageKey()) || '[]');
      return Array.isArray(v) ? v : [];
    } catch {
      return [];
    }
  }

  function addAcked(id) {
    try {
      const acked = loadAcked();
      if (!acked.includes(id)) {
        acked.push(id);
        localStorage.setItem(storageKey(), JSON.stringify(acked));
      }
    } catch {}
  }

  async function fetchAll() {
    loading.value = true;
    try {
      const res = await announcementApi.active();
      // API 结构：{ list, maintenance, forceReadCount }
      const data = res.data || res;
      items.value = data.list || [];
      maintenance.value = !!data.maintenance;
      disabledFeatures.value = Array.isArray(data.disabledFeatures) ? data.disabledFeatures : [];
      forceReadCount.value = data.forceReadCount || 0;
      // 强制阅读队列：forceRead=true、当前用户未读、且本机没确认过
      const acked = loadAcked();
      forceReadQueue.value = items.value.filter(
        (a) => a.forceRead && !a._isRead && !acked.includes(a.id),
      );
      lastFetched.value = Date.now();
    } catch (e) {
      // 未登录 401 不影响：active 是公开接口
      console.warn('[announcementStore] fetch failed:', e?.message || e);
    } finally {
      loading.value = false;
    }
  }

  /** 标记某个公告为已读：从强制队列移除，并记入 localStorage */
  function markReadLocal(id) {
    items.value = items.value.map((a) =>
      a.id === id ? { ...a, _isRead: true } : a,
    );
    forceReadQueue.value = forceReadQueue.value.filter((a) => a.id !== id);
    forceReadCount.value = Math.max(0, forceReadCount.value - 1);
    addAcked(id);
  }

  /** 登出时清空内存状态（localStorage 已读记录按用户保留） */
  function reset() {
    forceReadQueue.value = [];
    forceReadCount.value = 0;
  }

  /** 读取当前用户的横幅关闭记录 */
  function loadDismissed() {
    try {
      const v = JSON.parse(localStorage.getItem(dismissStorageKey()) || '{}');
      dismissed.value = v && typeof v === 'object' && !Array.isArray(v) ? v : {};
    } catch {
      dismissed.value = {};
    }
  }

  /** 某条公告的横幅是否已被手动关闭（公告被编辑后视为新版本，重新展示） */
  function isDismissed(a) {
    if (!a || a.id == null) return false;
    const saved = dismissed.value[a.id];
    if (saved === undefined) return false;
    return saved === (a.updatedAt || '');
  }

  /** 手动关闭横幅：永久记录（当前用户 + 当前公告版本） */
  function dismiss(a) {
    if (!a || a.id == null) return;
    dismissed.value = { ...dismissed.value, [a.id]: a.updatedAt || '' };
    try {
      localStorage.setItem(dismissStorageKey(), JSON.stringify(dismissed.value));
    } catch {}
  }

  /** 某个功能是否被 admin 暂停 */
  function isFeatureDisabled(key) {
    return !!key && disabledFeatures.value.includes(key);
  }

  return {
    items, maintenance, disabledFeatures, forceReadQueue, forceReadCount, lastFetched, loading, currentForceRead,
    dismissed, fetchAll, markReadLocal, reset, loadDismissed, isDismissed, dismiss, isFeatureDisabled,
  };
});
