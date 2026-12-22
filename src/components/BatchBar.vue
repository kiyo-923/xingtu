<template>
  <div class="flex items-center gap-3 px-4 py-2.5 mb-3 rounded-lg border border-primary-200 bg-primary-50
              dark:border-primary-800 dark:bg-primary-900/20 text-sm">
    <span class="text-primary-700 dark:text-primary-300">
      已选中 <b>{{ count }}</b> 项
    </span>
    <button type="button" class="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300" @click="$emit('clear')">
      取消选择
    </button>
    <div class="flex-1"></div>
    <button type="button"
      class="px-3 py-1.5 rounded-md bg-red-500 text-white hover:bg-red-600 disabled:opacity-60 flex items-center gap-1"
      :disabled="count === 0" @click="$emit('confirm')">
      <AppIcon name="trash" class="w-4 h-4" /> 批量删除
    </button>
  </div>
</template>

<script setup>
import AppIcon from '@/components/AppIcon.vue';

defineProps({
  count: { type: Number, default: 0 },
});
defineEmits(['clear', 'confirm']);
</script>
