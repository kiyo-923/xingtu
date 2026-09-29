<template>
  <div v-if="roadmap" class="container-page py-10 max-w-3xl">
    <h1 class="text-3xl font-bold">{{ roadmap.title }}</h1>
    <p class="mt-3 text-gray-500">{{ roadmap.description }}</p>

    <div class="mt-8 space-y-4">
      <div v-for="(node, i) in nodes" :key="i"
        class="card p-5 flex gap-4 items-start"
        :class="{ 'opacity-60': isCompleted(i) }">
        <button class="w-8 h-8 rounded-full grid place-items-center text-sm font-bold shrink-0"
          :class="isCompleted(i)
            ? 'bg-green-500 text-white'
            : 'bg-primary-100 dark:bg-primary-900 text-primary-600'"
          @click="toggle(i)">
          {{ isCompleted(i) ? '✓' : i + 1 }}
        </button>
        <div class="flex-1">
          <h3 class="font-bold">{{ node.title }}</h3>
          <p class="mt-1 text-sm text-gray-500">{{ node.description }}</p>
          <div v-if="node.articles?.length" class="mt-3 space-y-1">
            <router-link v-for="a in node.articles" :key="a.id" :to="`/article/${a.slug}`"
              class="block text-sm text-primary-600 hover:underline">
              📄 {{ a.title }}
            </router-link>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { roadmapApi } from '@/api';
import { useUserStore } from '@/stores/user';

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();

const roadmap = ref(null);
const nodes = ref([]);
const completed = ref([]);

async function load() {
  const data = await roadmapApi.detail(Number(route.params.id));
  roadmap.value = data.roadmap;
  nodes.value = data.nodes;
  completed.value = data.progress?.completedNodes || [];
}

function isCompleted(i) {
  return completed.value.includes(i);
}

async function toggle(i) {
  if (!userStore.isLoggedIn) {
    router.push('/login');
    return;
  }
  const willComplete = !isCompleted(i);
  await roadmapApi.toggleProgress(roadmap.value.id, {
    nodeIndex: i,
    completed: willComplete,
  });
  if (willComplete) completed.value = [...completed.value, i];
  else completed.value = completed.value.filter((x) => x !== i);
}

watch(() => route.params.id, load, { immediate: true });
</script>