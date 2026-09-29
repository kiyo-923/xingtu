<template>
  <transition name="slide-up">
    <button v-show="visible" @click="toTop"
      class="fixed bottom-6 right-6 z-40 w-12 h-12 rounded-full shadow-lg grid place-items-center
             text-white hover:scale-110 transition-transform"
      style="background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #ec4899 100%);"
      title="返回顶部">
      <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 15l7-7 7 7" />
      </svg>
    </button>
  </transition>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue';

const visible = ref(false);

function onScroll() {
  visible.value = window.scrollY > 400;
}
function toTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
onMounted(() => window.addEventListener('scroll', onScroll, { passive: true }));
onUnmounted(() => window.removeEventListener('scroll', onScroll));
</script>

<style scoped>
.slide-up-enter-active, .slide-up-leave-active { transition: all 0.25s ease; }
.slide-up-enter-from, .slide-up-leave-to { opacity: 0; transform: translateY(20px); }
</style>
