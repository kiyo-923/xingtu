import { onBeforeUnmount, onMounted, unref } from 'vue';

/**
 * 点击浮层外部空白区域时触发回调（Click Outside to Close）
 * 采用 click 捕获阶段监听：在浮层关闭后不会再被新出现的元素（如悬浮球）接住，
 * 且 capture 阶段先于组件内部的 @click.stop 触发。
 *
 * @param {import('vue').Ref<HTMLElement>|import('vue').Ref<HTMLElement>[]} target
 *   浮层根节点（通常同时包住触发按钮），支持传入多个根节点
 * @param {(e: Event) => void} handler 点击外部时执行的回调
 */
export function useClickOutside(target, handler) {
  const targets = Array.isArray(target) ? target : [target];

  function isInside(e) {
    const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
    return targets.some((t) => {
      const el = unref(t);
      if (!el) return false;
      return path.length ? path.includes(el) : el.contains(e.target);
    });
  }

  function listener(e) {
    if (!isInside(e)) handler(e);
  }

  onMounted(() => document.addEventListener('click', listener, true));
  onBeforeUnmount(() => document.removeEventListener('click', listener, true));
}
