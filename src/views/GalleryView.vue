<template>
  <div class="container-page py-10">
    <header class="text-center mb-8">
      <h1 class="text-3xl font-bold">🎨 多媒体</h1>
      <p class="mt-2 text-gray-500">相册 · 音乐 · 视频，记录学习生活的精彩瞬间</p>
    </header>

    <!-- Tab 切换 -->
    <div class="flex justify-center gap-3 mb-8">
      <button v-for="tab in tabs" :key="tab.value"
        @click="activeTab = tab.value; fetchData()"
        class="btn !py-2 !px-5 text-sm font-medium transition-all"
        :class="activeTab === tab.value ? 'btn-primary' : 'btn-ghost'">
        {{ tab.icon }} {{ tab.label }}
      </button>
    </div>

    <!-- 加载中 -->
    <div v-if="loading" class="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
      <div v-for="i in 6" :key="i" class="card p-5 animate-pulse h-48"></div>
    </div>

    <!-- 空状态 -->
    <div v-else-if="!items.length" class="text-center py-20 text-gray-400">
      <div class="text-5xl mb-4">{{ activeTab === 'photo' ? '📷' : activeTab === 'music' ? '🎵' : '🎬' }}</div>
      <p>暂无{{ tabLabel }}内容</p>
    </div>

    <!-- 相册：瀑布流 -->
    <div v-else-if="activeTab === 'photo'" class="columns-2 md:columns-3 lg:columns-4 gap-4">
      <div v-for="item in items" :key="item.id"
        class="break-inside-avoid mb-4 group cursor-pointer"
        @click="openLightbox(item)">
        <div class="card overflow-hidden !p-0">
          <img :src="item.url" :alt="item.title"
            class="w-full group-hover:scale-105 transition-transform duration-500" />
          <div class="p-3">
            <h3 class="font-medium text-sm line-clamp-1">{{ item.title }}</h3>
            <p v-if="item.description" class="text-xs text-gray-500 mt-1 line-clamp-2">{{ item.description }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- 音乐：列表 -->
    <div v-else-if="activeTab === 'music'" class="space-y-3">
      <div v-for="(item, i) in items" :key="item.id"
        class="card flex items-center gap-4 p-4 group hover:border-primary-300 cursor-pointer"
        @click="playMusic(item, i)">
        <img :src="item.cover" :alt="item.title" class="w-14 h-14 rounded-xl object-cover flex-shrink-0" />
        <div class="flex-1 min-w-0">
          <h3 class="font-medium line-clamp-1 group-hover:text-primary-600">{{ item.title }}</h3>
          <p v-if="item.description" class="text-xs text-gray-500 line-clamp-1">{{ item.description }}</p>
        </div>
        <span v-if="item.duration" class="text-xs text-gray-400 flex-shrink-0">{{ formatDuration(item.duration) }}</span>
        <button class="w-10 h-10 rounded-full grid place-items-center flex-shrink-0 transition-all"
          :class="currentPlaying === item.id ? 'bg-primary-500 text-white' : 'bg-gray-100 dark:bg-gray-800 text-gray-500 hover:bg-primary-100 hover:text-primary-600'">
          {{ currentPlaying === item.id ? '⏸' : '▶' }}
        </button>
      </div>
    </div>

    <!-- 视频：网格 -->
    <div v-else class="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
      <div v-for="item in items" :key="item.id"
        class="card overflow-hidden group cursor-pointer hover:border-primary-300"
        @click="openVideo(item)">
        <div class="relative h-40 overflow-hidden">
          <img :src="item.cover" :alt="item.title"
            class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
          <div class="absolute inset-0 bg-black/20 group-hover:bg-black/40 transition-colors grid place-items-center">
            <div class="w-14 h-14 rounded-full bg-white/90 grid place-items-center text-2xl shadow-lg group-hover:scale-110 transition-transform">▶</div>
          </div>
          <span v-if="item.duration" class="absolute bottom-2 right-2 px-1.5 py-0.5 text-xs text-white bg-black/60 rounded">
            {{ formatDuration(item.duration) }}
          </span>
        </div>
        <div class="p-4">
          <h3 class="font-medium line-clamp-1 group-hover:text-primary-600">{{ item.title }}</h3>
          <p v-if="item.description" class="text-xs text-gray-500 mt-1 line-clamp-2">{{ item.description }}</p>
        </div>
      </div>
    </div>

    <!-- 图片灯箱 -->
    <Teleport to="body">
      <div v-if="lightboxItem" class="fixed inset-0 z-[100] bg-black/80 flex items-center justify-center p-4" @click="lightboxItem = null">
        <img :src="lightboxItem.url" :alt="lightboxItem.title" class="max-w-full max-h-[85vh] rounded-lg shadow-2xl" />
        <div class="absolute bottom-6 left-1/2 -translate-x-1/2 text-white text-center">
          <h3 class="font-bold">{{ lightboxItem.title }}</h3>
          <p v-if="lightboxItem.description" class="text-sm text-gray-300 mt-1">{{ lightboxItem.description }}</p>
        </div>
        <button class="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/20 text-white grid place-items-center hover:bg-white/30" @click.stop="lightboxItem = null">✕</button>
      </div>
    </Teleport>

    <!-- 视频播放弹窗 -->
    <Teleport to="body">
      <div v-if="videoItem" class="fixed inset-0 z-[100] bg-black/80 flex items-center justify-center p-4" @click="videoItem = null">
        <div class="w-full max-w-3xl" @click.stop>
          <div class="rounded-xl overflow-hidden bg-black shadow-2xl">
            <video v-if="videoItem.url" :src="videoItem.url" controls autoplay class="w-full aspect-video"></video>
            <div v-else class="w-full aspect-video grid place-items-center text-gray-500">
              <div class="text-center">
                <div class="text-4xl mb-2">🎬</div>
                <p>视频文件暂未上传</p>
              </div>
            </div>
          </div>
          <div class="mt-4 text-white text-center">
            <h3 class="font-bold">{{ videoItem.title }}</h3>
            <p v-if="videoItem.description" class="text-sm text-gray-300 mt-1">{{ videoItem.description }}</p>
          </div>
        </div>
        <button class="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/20 text-white grid place-items-center hover:bg-white/30" @click.stop="videoItem = null">✕</button>
      </div>
    </Teleport>

    <!-- 音乐播放器（底部迷你条） -->
    <Teleport to="body">
      <div v-if="currentMusic" class="fixed bottom-0 left-0 right-0 z-[90] bg-white/95 dark:bg-gray-900/95 backdrop-blur border-t dark:border-gray-700 shadow-lg">
        <div class="container-page flex items-center gap-3 py-3 px-4">
          <img :src="currentMusic.cover" :alt="currentMusic.title" class="w-10 h-10 rounded-lg object-cover" />
          <div class="flex-1 min-w-0">
            <p class="text-sm font-medium truncate">{{ currentMusic.title }}</p>
            <p v-if="currentMusic.description" class="text-xs text-gray-500 truncate">{{ currentMusic.description }}</p>
          </div>
          <span v-if="currentMusic.duration" class="text-xs text-gray-400">{{ formatDuration(currentMusic.duration) }}</span>
          <button class="w-8 h-8 rounded-full bg-gray-100 dark:bg-gray-800 grid place-items-center hover:bg-gray-200" @click="stopMusic">✕</button>
        </div>
        <audio v-if="currentMusic.url" ref="audioRef" :src="currentMusic.url" autoplay class="hidden"
          @ended="stopMusic" />
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { galleryApi } from '@/api';

const activeTab = ref('photo');
const items = ref([]);
const loading = ref(true);

const lightboxItem = ref(null);
const videoItem = ref(null);
const currentMusic = ref(null);
const currentPlaying = ref(null);
const audioRef = ref(null);

const tabs = [
  { value: 'photo', icon: '📷', label: '相册' },
  { value: 'music', icon: '🎵', label: '音乐' },
  { value: 'video', icon: '🎬', label: '视频' },
];

const tabLabel = computed(() => tabs.find((t) => t.value === activeTab.value)?.label || '');

function formatDuration(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function openLightbox(item) {
  lightboxItem.value = item;
}

function openVideo(item) {
  videoItem.value = item;
}

function playMusic(item, index) {
  if (currentPlaying.value === item.id) {
    stopMusic();
  } else {
    currentMusic.value = item;
    currentPlaying.value = item.id;
  }
}

function stopMusic() {
  currentMusic.value = null;
  currentPlaying.value = null;
}

async function fetchData() {
  loading.value = true;
  try {
    const data = await galleryApi.list({ type: activeTab.value, pageSize: 50 });
    items.value = data.list;
  } finally {
    loading.value = false;
  }
}

onMounted(fetchData);
</script>
