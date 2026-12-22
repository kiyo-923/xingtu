import { ref } from 'vue';

/**
 * 全局消息弹窗单例服务
 * 用法：
 *   import { messageAlert, messageConfirm, messagePrompt } from '@/composables/useMessage';
 *   await messageAlert('保存成功');
 *   if (!(await messageConfirm('确定删除？'))) return;
 *   const url = await messagePrompt('请输入链接：');
 *
 * App.vue 需挂载 <MessageDialog /> 并通过 watch(messageState) 调用其 open()。
 */
export const messageState = ref(null);

function open(options) {
  return new Promise((resolve) => {
    messageState.value = { ...options, _resolver: resolve };
  });
}

/**
 * alert 弹窗（仅确认按钮）
 * @param {string} message
 * @param {object} opts { title, type, confirmText }
 *   type: info | success | warning | error
 */
export function messageAlert(message, opts = {}) {
  return open({
    mode: 'alert',
    type: opts.type || 'info',
    title: opts.title || '',
    message,
    confirmText: opts.confirmText || '知道了',
  });
}

/**
 * confirm 弹窗（取消 + 确认）
 * @returns {Promise<boolean>}
 */
export function messageConfirm(message, opts = {}) {
  return open({
    mode: 'confirm',
    type: opts.type || 'warning',
    title: opts.title || '',
    message,
    confirmText: opts.confirmText || '确定',
    cancelText: opts.cancelText || '取消',
    allowOverlayClose: opts.allowOverlayClose !== false,
  }).then((v) => Boolean(v));
}

/**
 * prompt 弹窗（输入框 + 取消 + 确认）
 * @returns {Promise<string|null>} 用户输入或 null（取消）
 */
export function messagePrompt(message, opts = {}) {
  return open({
    mode: 'prompt',
    type: opts.type || 'info',
    title: opts.title || '',
    message,
    placeholder: opts.placeholder || '',
    defaultValue: opts.defaultValue || '',
    inputType: opts.inputType || 'text',
    confirmText: opts.confirmText || '确定',
    cancelText: opts.cancelText || '取消',
  }).then((v) => (v === undefined ? null : String(v)));
}
