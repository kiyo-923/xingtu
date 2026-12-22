<template>
  <transition name="msg-fade">
    <div v-if="visible" class="msg-overlay" @click.self="onOverlayClick">
      <transition name="msg-pop" appear>
        <div v-if="visible" class="msg-card" :class="`msg-card--${type}`" role="dialog" aria-modal="true">
          <div class="msg-icon" :class="`msg-icon--${type}`" v-html="iconSvg"></div>
          <div class="msg-body">
            <h3 v-if="title" class="msg-title">{{ title }}</h3>
            <p v-if="message && message !== title" class="msg-message">{{ message }}</p>
            <input
              v-if="mode === 'prompt'"
              ref="inputRef"
              v-model="inputValue"
              class="msg-input"
              :type="inputType"
              :placeholder="placeholder"
              @keydown.enter="onConfirm"
              @keydown.esc="onCancel"
            />
          </div>
          <div class="msg-actions">
            <button v-if="mode !== 'alert'" class="msg-btn msg-btn--cancel" @click="onCancel">
              {{ cancelText }}
            </button>
            <button class="msg-btn msg-btn--confirm" :class="`msg-btn--${type}`" @click="onConfirm">
              {{ confirmText }}
            </button>
          </div>
        </div>
      </transition>
    </div>
  </transition>
</template>

<script setup>
import { ref, nextTick, onMounted, onBeforeUnmount } from 'vue';

const visible = ref(false);
const mode = ref('alert');          // alert | confirm | prompt
const type = ref('info');            // info | success | warning | error
const title = ref('');
const message = ref('');
const placeholder = ref('');
const inputValue = ref('');
const inputType = ref('text');
const confirmText = ref('确定');
const cancelText = ref('取消');
const allowOverlayClose = ref(true);

const inputRef = ref(null);
let resolver = null;

const ICONS = {
  info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
  success: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
  warning: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
  error: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
};

const iconSvg = ref(ICONS.info);

function open(options) {
  mode.value = options.mode || 'alert';
  type.value = options.type || 'info';
  title.value = options.title || '';
  message.value = options.message || '';
  placeholder.value = options.placeholder || '';
  inputValue.value = options.defaultValue || '';
  inputType.value = options.inputType || 'text';
  confirmText.value = options.confirmText || '确定';
  cancelText.value = options.cancelText || '取消';
  allowOverlayClose.value = options.allowOverlayClose !== false;
  iconSvg.value = ICONS[type.value] || ICONS.info;
  visible.value = true;
  resolver = options._resolver;

  if (mode.value === 'prompt') {
    nextTick(() => {
      inputRef.value?.focus();
      inputRef.value?.select?.();
    });
  }
}

function close(result) {
  visible.value = false;
  if (resolver) {
    resolver(result);
    resolver = null;
  }
}

function onConfirm() {
  if (mode.value === 'alert') close(undefined);
  else if (mode.value === 'confirm') close(true);
  else close(inputValue.value);
}

function onCancel() {
  if (mode.value === 'prompt') close(null);
  else close(false);
}

function onOverlayClick() {
  if (allowOverlayClose.value) onCancel();
}

function onKeydown(e) {
  if (!visible.value) return;
  if (e.key === 'Escape') onCancel();
  else if (e.key === 'Enter' && mode.value !== 'prompt') onConfirm();
}

onMounted(() => window.addEventListener('keydown', onKeydown));
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown));

defineExpose({ open });
</script>

<style scoped>
.msg-overlay {
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1.5rem;
  background: rgba(30, 27, 75, 0.45);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
}

.msg-card {
  width: 100%;
  max-width: 26rem;
  padding: 1.75rem 1.5rem 1.25rem;
  border-radius: 1.25rem;
  background: rgba(255, 255, 255, 0.92);
  border: 1px solid rgba(255, 255, 255, 0.7);
  box-shadow: 0 24px 60px -12px rgba(76, 29, 149, 0.45),
              0 8px 24px -8px rgba(0, 0, 0, 0.18);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  position: relative;
  overflow: hidden;
}
.msg-card::before {
  content: '';
  position: absolute;
  top: 0; left: 0; right: 0;
  height: 4px;
  background: linear-gradient(90deg, #6366f1 0%, #8b5cf6 50%, #ec4899 100%);
}
.msg-card--success::before { background: linear-gradient(90deg, #10b981 0%, #34d399 50%, #a7f3d0 100%); }
.msg-card--warning::before { background: linear-gradient(90deg, #f59e0b 0%, #fbbf24 50%, #fde68a 100%); }
.msg-card--error::before   { background: linear-gradient(90deg, #ef4444 0%, #f87171 50%, #fca5a5 100%); }

:global(.dark) .msg-card {
  background: rgba(31, 30, 63, 0.92);
  border-color: rgba(129, 140, 248, 0.25);
  box-shadow: 0 24px 60px -12px rgba(0, 0, 0, 0.7),
              0 8px 24px -8px rgba(99, 102, 241, 0.25);
}

.msg-icon {
  width: 3.5rem;
  height: 3.5rem;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 1rem;
  color: #fff;
}
.msg-icon svg { width: 2rem; height: 2rem; }

.msg-icon--info    { background: linear-gradient(135deg, #6366f1, #818cf8); box-shadow: 0 8px 20px -6px rgba(99, 102, 241, 0.55); }
.msg-icon--success { background: linear-gradient(135deg, #10b981, #34d399); box-shadow: 0 8px 20px -6px rgba(16, 185, 129, 0.55); }
.msg-icon--warning { background: linear-gradient(135deg, #f59e0b, #fbbf24); box-shadow: 0 8px 20px -6px rgba(245, 158, 11, 0.55); }
.msg-icon--error   { background: linear-gradient(135deg, #ef4444, #f87171); box-shadow: 0 8px 20px -6px rgba(239, 68, 68, 0.55); }

.msg-body { text-align: center; }
.msg-title {
  margin: 0 0 0.5rem;
  font-size: 1.125rem;
  font-weight: 700;
  color: #1f2937;
}
:global(.dark) .msg-title { color: #f3f4f6; }

.msg-message {
  margin: 0 0 1rem;
  font-size: 0.95rem;
  line-height: 1.6;
  color: #4b5563;
  white-space: pre-wrap;
  word-break: break-word;
}
:global(.dark) .msg-message { color: #d1d5db; }

.msg-input {
  width: 100%;
  margin: 0.5rem 0 0.25rem;
  padding: 0.625rem 0.875rem;
  border-radius: 0.625rem;
  border: 1px solid rgba(196, 181, 253, 0.5);
  background: rgba(255, 255, 255, 0.85);
  color: #1f2937;
  font-size: 0.95rem;
  outline: none;
  transition: border-color 0.2s, box-shadow 0.2s;
}
.msg-input:focus {
  border-color: transparent;
  box-shadow: 0 0 0 3px rgba(168, 85, 247, 0.35);
}
:global(.dark) .msg-input {
  background: rgba(31, 30, 63, 0.85);
  border-color: rgba(129, 140, 248, 0.4);
  color: #f3f4f6;
}

.msg-actions {
  display: flex;
  gap: 0.625rem;
  justify-content: center;
  margin-top: 1.25rem;
}
.msg-btn {
  min-width: 5.5rem;
  padding: 0.5rem 1.1rem;
  border-radius: 0.625rem;
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
  border: 1px solid transparent;
  transition: transform 0.15s, box-shadow 0.2s, background 0.2s, color 0.2s;
}
.msg-btn:hover { transform: translateY(-1px); }
.msg-btn:active { transform: translateY(0); }

.msg-btn--cancel {
  background: rgba(243, 244, 246, 0.9);
  color: #4b5563;
  border-color: rgba(209, 213, 219, 0.6);
}
.msg-btn--cancel:hover { background: rgba(229, 231, 235, 0.95); }
:global(.dark) .msg-btn--cancel {
  background: rgba(55, 65, 81, 0.6);
  color: #d1d5db;
  border-color: rgba(75, 85, 99, 0.6);
}
:global(.dark) .msg-btn--cancel:hover { background: rgba(75, 85, 99, 0.7); }

.msg-btn--confirm {
  color: #fff;
  background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #ec4899 100%);
  box-shadow: 0 8px 18px -6px rgba(139, 92, 246, 0.55);
}
.msg-btn--confirm:hover { box-shadow: 0 10px 22px -6px rgba(139, 92, 246, 0.7); }
.msg-btn--success { background: linear-gradient(135deg, #10b981, #34d399); box-shadow: 0 8px 18px -6px rgba(16, 185, 129, 0.55); }
.msg-btn--warning { background: linear-gradient(135deg, #f59e0b, #fbbf24); box-shadow: 0 8px 18px -6px rgba(245, 158, 11, 0.55); }
.msg-btn--error   { background: linear-gradient(135deg, #ef4444, #f87171); box-shadow: 0 8px 18px -6px rgba(239, 68, 68, 0.55); }

.msg-fade-enter-active, .msg-fade-leave-active { transition: opacity 0.25s ease; }
.msg-fade-enter-from, .msg-fade-leave-to { opacity: 0; }

.msg-pop-enter-active { transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.3s ease; }
.msg-pop-leave-active { transition: transform 0.2s ease, opacity 0.2s ease; }
.msg-pop-enter-from { transform: scale(0.85) translateY(8px); opacity: 0; }
.msg-pop-leave-to { transform: scale(0.95) translateY(4px); opacity: 0; }
</style>
