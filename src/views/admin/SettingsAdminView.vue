<template>
  <div>
    <h2 class="font-bold text-lg mb-4 flex items-center gap-2"><AppIcon name="settings" class="w-5 h-5" /> 站点设置</h2>

    <div class="card p-5 space-y-6 max-w-2xl">
      <div class="flex items-center gap-4">
        <div class="flex-1">
          <p class="font-medium text-sm">评论审核模式</p>
          <p class="text-xs text-gray-400 mt-1">自动通过：评论发布后立即可见；需审核：评论需管理员审核后可见</p>
        </div>
        <select v-model="settings.commentModeration" class="border border-gray-200 dark:border-gray-700 rounded-lg px-2 py-1.5 text-sm bg-white dark:bg-gray-800">
          <option value="auto">自动通过</option>
          <option value="manual">需审核</option>
        </select>
        <button class="btn-primary text-sm shrink-0" @click="save('commentModeration')">保存</button>
      </div>

      <div class="flex items-center gap-4">
        <div class="flex-1">
          <p class="font-medium text-sm">文章审核</p>
          <p class="text-xs text-gray-400 mt-1">开启后普通用户发布文章需管理员审核</p>
        </div>
        <label class="flex items-center gap-2 text-sm cursor-pointer">
          <input type="checkbox" v-model="articleReviewOn" class="accent-primary-600 w-4 h-4" />
          <span>{{ articleReviewOn ? '已开启' : '已关闭' }}</span>
        </label>
        <button class="btn-primary text-sm shrink-0" @click="save('articleReview')">保存</button>
      </div>
    </div>

    <!-- 停服 / 功能开关 -->
    <div class="card p-5 space-y-4 max-w-2xl mt-5">
      <div>
        <p class="font-medium text-sm">停服 / 功能开关</p>
        <p class="text-xs text-gray-400 mt-1">
          勾选的功能将对普通用户暂停使用，未勾选的功能保持正常；管理员账号不受限制。
        </p>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <label v-for="f in features" :key="f.key"
          class="flex items-start gap-2 p-2.5 rounded-lg border cursor-pointer select-none"
          :class="f.disabled
            ? 'border-orange-200 bg-orange-50 dark:border-orange-900/50 dark:bg-orange-900/20'
            : 'border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800/50'">
          <input type="checkbox" v-model="f.disabled" class="accent-primary-600 w-4 h-4 mt-0.5 cursor-pointer" />
          <span class="min-w-0">
            <span class="block text-sm font-medium">{{ f.name }}</span>
            <span class="block text-[11px] text-gray-400 leading-snug">{{ f.description }}</span>
          </span>
        </label>
      </div>

      <div class="flex flex-wrap items-center gap-3">
        <button class="btn-primary text-sm" :disabled="savingFeatures" @click="saveFeatures">
          {{ savingFeatures ? '保存中…' : '保存功能开关' }}
        </button>
        <span v-if="disabledKeys.length" class="text-xs text-orange-500">
          当前已暂停：{{ disabledKeys.map(featureNameOf).join('、') }}
        </span>
        <span v-else class="text-xs text-green-600">全部功能正常可用</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { settingApi, featureApi } from '@/api';
import { messageAlert } from '@/composables/useMessage';
import AppIcon from '@/components/AppIcon.vue';

const settings = ref({ commentModeration: 'auto', articleReview: '0' });
const features = ref([]);
const savingFeatures = ref(false);
const disabledKeys = computed(() => features.value.filter((f) => f.disabled).map((f) => f.key));
const featureNameOf = (key) => features.value.find((f) => f.key === key)?.name || key;

const articleReviewOn = computed({
  get: () => String(settings.value.articleReview) === '1',
  set: (v) => { settings.value.articleReview = v ? '1' : '0'; },
});

async function load() {
  const res = await settingApi.getAll();
  const map = {};
  if (Array.isArray(res)) {
    res.forEach((item) => {
      const key = item.key ?? item.name;
      if (key) map[key] = item.value;
    });
  } else if (res && typeof res === 'object') {
    Object.assign(map, res);
  }
  settings.value = { ...settings.value, ...map };
}

async function save(key) {
  await settingApi.update(key, settings.value[key]);
  await messageAlert('保存成功', { type: 'success' });
}

async function loadFeatures() {
  try {
    const res = await featureApi.list();
    features.value = (res?.features || []).map((f) => ({ ...f }));
  } catch {}
}

async function saveFeatures() {
  savingFeatures.value = true;
  try {
    const res = await featureApi.update(disabledKeys.value);
    await messageAlert(res?.message || '保存成功', { type: 'success' });
    await loadFeatures();
  } catch (e) {
    await messageAlert(e?.message || '保存失败', { type: 'error' });
  } finally {
    savingFeatures.value = false;
  }
}

onMounted(() => {
  load();
  loadFeatures();
});
</script>
