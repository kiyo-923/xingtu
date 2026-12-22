import { useAnnouncementStore } from '@/stores/announcement';
import { useUserStore } from '@/stores/user';
import { messageAlert } from '@/composables/useMessage';

// 功能 key -> 中文名（与后端 backend/src/config/features.js 保持一致）
export const FEATURE_LABELS = {
  comment: '发布评论',
  article: '发表文章',
  moment: '发布动态',
  ai: 'AI 助手提问',
  upload: '上传文件',
};

/**
 * 功能拦截守卫：
 * - 系统维护期（维护公告生效）→ 拦截所有写操作
 * - admin 在站点设置里暂停了某个功能 → 拦截对应操作（管理员本人不受影响）
 *
 * 用法：
 *   const { guardWrite } = useOperationGuard();
 *   if (!(await guardWrite())) return;          // 通用写操作
 *   if (!(await guardWrite('comment'))) return; // 指定功能（发布评论）
 */
export function useOperationGuard() {
  const store = useAnnouncementStore();
  const userStore = useUserStore();

  async function guardWrite(featureKey) {
    // 状态可能已被 admin 改动：超过 60 秒就重新拉取一次
    if (!store.lastFetched || Date.now() - store.lastFetched > 60 * 1000) {
      try { await store.fetchAll(); } catch {}
    }

    if (store.maintenance) {
      await messageAlert('系统维护中，部分功能暂不可用，请稍后再试。', {
        type: 'warning',
        title: '功能暂停',
        confirmText: '知道了',
      });
      return false;
    }

    if (featureKey && store.isFeatureDisabled(featureKey) && userStore.user?.role !== 'admin') {
      const label = FEATURE_LABELS[featureKey] || featureKey;
      await messageAlert(`「${label}」功能已被管理员暂停，请稍后再试。`, {
        type: 'warning',
        title: '功能暂停',
        confirmText: '知道了',
      });
      return false;
    }
    return true;
  }

  return { guardWrite };
}
