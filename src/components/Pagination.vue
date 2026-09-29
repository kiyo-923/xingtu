<template>
  <div v-if="totalPages > 1" class="mt-8 flex justify-center gap-1">
    <button class="btn-ghost !px-3" :disabled="page === 1" @click="$emit('change', page - 1)">上一页</button>
    <button v-for="p in pages" :key="p" class="btn-ghost !px-3"
      :class="{ '!bg-primary-600 !text-white': p === page }"
      @click="$emit('change', p)">{{ p }}</button>
    <button class="btn-ghost !px-3" :disabled="page === totalPages" @click="$emit('change', page + 1)">下一页</button>
  </div>
</template>

<script setup>
import { computed } from 'vue';
const props = defineProps({ page: Number, totalPages: Number });
defineEmits(['change']);

const pages = computed(() => {
  const arr = [];
  const start = Math.max(1, props.page - 2);
  const end = Math.min(props.totalPages, start + 4);
  for (let i = start; i <= end; i++) arr.push(i);
  return arr;
});
</script>