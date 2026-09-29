<template>
  <div>
    <div class="flex justify-between items-center mb-4">
      <h2 class="font-bold">文章列表</h2>
      <router-link to="/admin/article/new" class="btn-primary text-sm">+ 新建文章</router-link>
    </div>

    <div class="card overflow-hidden">
      <table class="w-full text-sm">
        <thead class="bg-gray-50 dark:bg-gray-800 text-left">
          <tr>
            <th class="px-4 py-3">标题</th>
            <th class="px-4 py-3">状态</th>
            <th class="px-4 py-3">浏览</th>
            <th class="px-4 py-3">点赞</th>
            <th class="px-4 py-3">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="a in list" :key="a.id" class="border-t border-gray-100 dark:border-gray-700">
            <td class="px-4 py-3">
              <router-link :to="`/article/${a.slug}`" class="hover:text-primary-600">{{ a.title }}</router-link>
            </td>
            <td class="px-4 py-3">
              <span class="tag-pill">{{ statusLabel(a.status) }}</span>
            </td>
            <td class="px-4 py-3">{{ a.viewCount }}</td>
            <td class="px-4 py-3">{{ a.likeCount }}</td>
            <td class="px-4 py-3 space-x-2">
              <router-link :to="`/admin/article/${a.id}/edit`" class="text-primary-600 hover:underline">编辑</router-link>
              <button class="text-red-500 hover:underline" @click="remove(a.id)">删除</button>
            </td>
          </tr>
        </tbody>
      </table>
      <div v-if="!list.length" class="p-10 text-center text-gray-400">暂无文章</div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { articleApi } from '@/api';

const list = ref([]);

async function load() {
  const data = await articleApi.list({ pageSize: 50 });
  list.value = data.list;
}

function statusLabel(s) {
  return { draft: '草稿', published: '已发布', private: '私密' }[s] || s;
}

async function remove(id) {
  if (!confirm('确定删除？')) return;
  await articleApi.remove(id);
  await load();
}

onMounted(load);
</script>