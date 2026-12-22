<template>
  <div class="card py-16 text-center">
    <AppIcon :name="icon" class="w-12 h-12 mx-auto mb-3 text-gray-300 dark:text-gray-600" />
    <p class="text-gray-500 dark:text-gray-400">{{ text }}</p>
    <div v-if="$slots.default" class="mt-4">
      <slot />
    </div>
  </div>
</template>

<script setup>
import AppIcon from './AppIcon.vue';

defineProps({
  icon: { type: String, default: 'archive' },
  text: { type: String, default: '暂无数据' },
});
</script>
