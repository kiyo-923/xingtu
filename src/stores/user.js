import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { authApi } from '@/api';

export const useUserStore = defineStore('user', () => {
  const token = ref(localStorage.getItem('token') || '');
  const user = ref(JSON.parse(localStorage.getItem('user') || 'null'));

  const isLoggedIn = computed(() => !!token.value);
  const isAdmin = computed(() => user.value?.role === 'admin');
  const isAuthor = computed(() => ['author', 'admin'].includes(user.value?.role));

  function setAuth(t, u) {
    token.value = t;
    user.value = u;
    localStorage.setItem('token', t);
    localStorage.setItem('user', JSON.stringify(u));
  }

  function logout() {
    token.value = '';
    user.value = null;
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }

  async function fetchMe() {
    if (!token.value) return;
    try {
      user.value = await authApi.me();
      localStorage.setItem('user', JSON.stringify(user.value));
    } catch {
      logout();
    }
  }

  return { token, user, isLoggedIn, isAdmin, isAuthor, setAuth, logout, fetchMe };
});