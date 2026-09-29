import { defineStore } from 'pinia';
import { ref, watch } from 'vue';

export const useThemeStore = defineStore('theme', () => {
  const theme = ref(localStorage.getItem('theme') || 'light');
  const fontSize = ref(Number(localStorage.getItem('fontSize')) || 17);

  watch(theme, (v) => {
    localStorage.setItem('theme', v);
    document.documentElement.classList.toggle('dark', v === 'dark');
  }, { immediate: true });

  watch(fontSize, (v) => localStorage.setItem('fontSize', String(v)));

  function toggle() {
    theme.value = theme.value === 'dark' ? 'light' : 'dark';
  }

  return { theme, fontSize, toggle };
});