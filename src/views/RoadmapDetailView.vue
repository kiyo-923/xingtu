<template>
  <div v-if="roadmap" class="py-10">
    <!-- 顶部封面横幅 -->
    <div class="relative rounded-2xl overflow-hidden mb-8">
      <img :src="roadmap.cover" :alt="roadmap.title" class="w-full h-44 sm:h-56 object-cover" />
      <div class="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent"></div>
      <div class="absolute bottom-0 left-0 right-0 p-5 sm:p-6">
        <div class="flex items-center gap-2 mb-2">
          <span class="px-2.5 py-0.5 text-xs font-bold rounded-full backdrop-blur"
            :class="difficultyClass(roadmap.difficulty)">{{ difficultyLabel(roadmap.difficulty) }}</span>
          <span class="text-xs text-white/70 inline-flex items-center gap-1"><AppIcon name="flag" class="w-3.5 h-3.5" /> {{ nodes.length }} 个节点 · <AppIcon name="file-text" class="w-3.5 h-3.5" /> {{ articleTotal }} 篇配套文章</span>
        </div>
        <h1 class="text-2xl sm:text-3xl font-bold text-white">{{ roadmap.title }}</h1>
      </div>
    </div>
    <p class="text-gray-500 -mt-4 mb-6">{{ roadmap.description }}</p>

    <!-- 学习进度 -->
    <div class="card p-4 mb-8 flex items-center gap-4">
      <div class="text-sm text-gray-500 shrink-0">学习进度</div>
      <div class="flex-1 h-2.5 rounded-full bg-gray-100 dark:bg-gray-700 overflow-hidden">
        <div class="h-full rounded-full bg-gradient-to-r from-primary-400 to-primary-600 transition-all duration-500"
          :style="{ width: progressPercent + '%' }"></div>
      </div>
      <div class="text-sm font-bold text-primary-600 shrink-0">
        {{ completed.length }} / {{ nodes.length }} · {{ progressPercent }}%
      </div>
      <div v-if="progressPercent === 100" title="恭喜完成全部节点！"><AppIcon name="check-circle" class="w-6 h-6 text-green-500" /></div>
    </div>

    <!-- 节点时间轴 -->
    <div class="relative">
      <div class="absolute left-4 top-4 bottom-4 w-0.5 bg-gray-200 dark:bg-gray-700"></div>
      <div class="space-y-4">
        <div v-for="(node, i) in nodes" :key="i" class="relative flex gap-4 items-start">
          <button class="relative z-10 w-8 h-8 rounded-full grid place-items-center text-sm font-bold shrink-0 border-2 transition-colors disabled:opacity-60"
            :class="isCompleted(i)
              ? 'bg-green-500 border-green-500 text-white'
              : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-600 text-primary-600 hover:border-primary-400'"
            :disabled="pending[i]"
            :title="isCompleted(i) ? '点击取消打卡' : '点击打卡'"
            @click="toggle(i)">
            <AppIcon v-if="isCompleted(i)" name="check" class="w-4 h-4" />
            <template v-else>{{ i + 1 }}</template>
          </button>
          <div class="flex-1 card p-5 transition-colors"
            :class="isCompleted(i) ? 'border-green-200 dark:border-green-800' : ''">
            <div class="flex items-start justify-between gap-3">
              <h3 class="font-bold">{{ node.title }}</h3>
              <span v-if="node.duration" class="px-2 py-0.5 text-xs font-medium rounded-full bg-primary-50 dark:bg-primary-900/40 text-primary-600 shrink-0 inline-flex items-center gap-1">
                <AppIcon name="clock" class="w-3 h-3" /> {{ node.duration }}
              </span>
            </div>
            <p class="mt-1 text-sm text-gray-500">{{ node.description }}</p>
            <div v-if="node.articles?.length" class="mt-3 space-y-1">
              <router-link v-for="a in node.articles" :key="a.id" :to="`/article/${a.slug}`"
                class="flex items-center gap-1.5 text-sm text-primary-600 hover:underline">
                <AppIcon name="file-text" class="w-4 h-4 shrink-0" /> <span class="truncate">{{ a.title }}</span>
              </router-link>
            </div>
            <!-- 章节打卡 -->
            <div class="mt-4 pt-3 border-t border-gray-100 dark:border-gray-700/60 flex items-center justify-between gap-3">
              <span class="text-xs" :class="isCompleted(i) ? 'text-green-600 dark:text-green-400' : 'text-gray-400'">
                {{ isCompleted(i) ? '本章已打卡完成' : '学完本章后记得打卡' }}
              </span>
              <button type="button" :disabled="pending[i]" @click="toggle(i)"
                class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors disabled:opacity-60"
                :class="isCompleted(i)
                  ? 'bg-green-50 text-green-600 border border-green-200 hover:bg-green-100 dark:bg-green-900/30 dark:border-green-800 dark:text-green-400'
                  : 'bg-primary-600 text-white hover:bg-primary-700'">
                <AppIcon :name="isCompleted(i) ? 'check-circle' : 'check'" class="w-3.5 h-3.5" />
                {{ pending[i] ? '处理中…' : isCompleted(i) ? '已完成' : '打卡' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { roadmapApi } from '@/api';
import { messageAlert } from '@/composables/useMessage';
import { useUserStore } from '@/stores/user';
import AppIcon from '@/components/AppIcon.vue';

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();

const roadmap = ref(null);
const nodes = ref([]);
const completed = ref([]);
const pending = ref({});

const articleTotal = computed(() =>
  nodes.value.reduce((sum, n) => sum + (n.articles?.length || 0), 0));
const progressPercent = computed(() =>
  nodes.value.length ? Math.round((completed.value.length / nodes.value.length) * 100) : 0);

function difficultyLabel(d) {
  return { beginner: '入门', intermediate: '进阶', advanced: '高级' }[d] || d;
}

function difficultyClass(d) {
  return {
    beginner: 'bg-green-500/90 text-white',
    intermediate: 'bg-amber-500/90 text-white',
    advanced: 'bg-purple-500/90 text-white',
  }[d] || 'bg-gray-500/90 text-white';
}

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
  if (pending.value[i]) return;
  const willComplete = !isCompleted(i);
  pending.value = { ...pending.value, [i]: true };
  try {
    const progress = await roadmapApi.toggleProgress(roadmap.value.id, {
      nodeIndex: i,
      completed: willComplete,
    });
    completed.value = progress?.completedNodes
      ?? (willComplete ? [...completed.value, i] : completed.value.filter((x) => x !== i));
  } catch (e) {
    messageAlert(e?.message || '进度更新失败，请稍后重试', { type: 'error' });
  } finally {
    pending.value = { ...pending.value, [i]: false };
  }
}

watch(() => route.params.id, load, { immediate: true });
</script>
