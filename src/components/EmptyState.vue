<template>
  <div class="card py-16 text-center">
    <div class="text-5xl mb-3 opacity-60">{{ icon }}</div>
    <p class="text-gray-500 dark:text-gray-400">{{ text }}</p>
    <div v-if="$slots.default" class="mt-4">
      <slot />
    </div>
  </div>
</template>

<script setup>
defineProps({
  icon: { type: String, default: '📭' },
  text: { type: String, default: '暂无数据' },
});
</script>
