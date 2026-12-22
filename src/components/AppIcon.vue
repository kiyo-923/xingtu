<template>
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" v-html="body"></svg>
</template>

<script setup>
import { computed } from 'vue';
import { icons } from '@/utils/icons';

const props = defineProps({
  name: { type: String, required: true },
});

const body = computed(() => icons[props.name] || '');
</script>
