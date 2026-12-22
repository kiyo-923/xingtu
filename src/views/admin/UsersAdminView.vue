<template>
  <div>
    <div class="flex flex-wrap items-center gap-3 mb-4">
      <h2 class="font-bold text-lg flex items-center gap-2"><AppIcon name="users" class="w-5 h-5" /> 用户管理</h2>
      <div class="flex-1"></div>
      <input v-model="keyword" @keyup.enter="load(1)"
        class="border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-1.5 text-sm bg-white dark:bg-gray-800 w-48"
        placeholder="搜索用户名/昵称/邮箱" />
      <select v-model="filterRole" @change="load(1)" class="border border-gray-200 dark:border-gray-700 rounded-lg px-2 py-1.5 text-sm bg-white dark:bg-gray-800">
        <option value="">全部角色</option>
        <option value="admin">管理员</option>
        <option value="author">作者</option>
        <option value="user">用户</option>
      </select>
      <select v-model="filterStatus" @change="load(1)" class="border border-gray-200 dark:border-gray-700 rounded-lg px-2 py-1.5 text-sm bg-white dark:bg-gray-800">
        <option value="">全部状态</option>
        <option value="active">正常</option>
        <option value="banned">已封禁</option>
      </select>
      <button class="btn-primary text-sm flex items-center gap-1" @click="load(1)"><AppIcon name="search" class="w-4 h-4" /> 查询</button>
    </div>

    <div class="card overflow-hidden">
      <table class="w-full text-sm">
        <thead class="bg-gray-50 dark:bg-gray-800/50 text-gray-500">
          <tr>
            <th class="text-left px-4 py-3 font-medium">用户</th>
            <th class="text-left px-4 py-3 font-medium">角色</th>
            <th class="text-left px-4 py-3 font-medium">状态</th>
            <th class="text-left px-4 py-3 font-medium">作品</th>
            <th class="text-left px-4 py-3 font-medium">评论</th>
            <th class="text-left px-4 py-3 font-medium">注册时间</th>
            <th class="text-left px-4 py-3 font-medium">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="u in users" :key="u.id" class="border-t border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800/30">
            <td class="px-4 py-3">
              <div class="flex items-center gap-2.5">
                <img :src="u.avatar" class="w-9 h-9 rounded-full object-cover" />
                <div class="min-w-0">
                  <p class="font-medium truncate">{{ u.nickname || u.username }}</p>
                  <p class="text-xs text-gray-400 truncate">@{{ u.username }} · {{ u.email }}</p>
                </div>
              </div>
            </td>
            <td class="px-4 py-3">
              <span class="px-2 py-0.5 text-xs rounded-full" :class="roleClass(u.role)">{{ roleLabel(u.role) }}</span>
            </td>
            <td class="px-4 py-3">
              <span class="px-2 py-0.5 text-xs rounded-full" :class="u.status === 'banned' ? 'bg-red-100 text-red-500' : 'bg-green-100 text-green-600'">{{ u.status === 'banned' ? '已封禁' : '正常' }}</span>
            </td>
            <td class="px-4 py-3">{{ u.articleCount }}</td>
            <td class="px-4 py-3">{{ u.commentCount }}</td>
            <td class="px-4 py-3 text-gray-400">{{ formatDate(u.createdAt) }}</td>
            <td class="px-4 py-3">
              <div class="flex items-center gap-2">
                <select v-model="u._role" @change="onRoleChange(u)"
                  class="border border-gray-200 dark:border-gray-700 rounded px-2 py-1 text-xs bg-white dark:bg-gray-800">
                  <option value="admin">管理员</option>
                  <option value="author">作者</option>
                  <option value="user">用户</option>
                  <option value="visitor">访客</option>
                </select>
                <button v-if="u.status === 'active'" class="text-xs px-2 py-1 rounded bg-red-100 text-red-500 hover:bg-red-200" @click="ban(u)">封禁</button>
                <button v-else class="text-xs px-2 py-1 rounded bg-green-100 text-green-600 hover:bg-green-200" @click="unban(u)">解封</button>
              </div>
            </td>
          </tr>
          <tr v-if="!users.length">
            <td colspan="7" class="px-4 py-8 text-center text-gray-400 text-sm">暂无用户</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="totalPages > 1" class="flex justify-center gap-2 mt-4">
      <button v-for="p in totalPages" :key="p" class="px-3 py-1 rounded text-sm border"
        :class="page === p ? 'bg-primary-600 text-white border-primary-600' : 'border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'"
        @click="load(p)">{{ p }}</button>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { adminApi } from '@/api';
import { messageAlert, messageConfirm } from '@/composables/useMessage';
import AppIcon from '@/components/AppIcon.vue';

const users = ref([]);
const page = ref(1);
const pageSize = ref(12);
const totalPages = ref(0);
const keyword = ref('');
const filterRole = ref('');
const filterStatus = ref('');

function formatDate(d) {
  if (!d) return '';
  return new Date(d).toLocaleDateString('zh-CN');
}
function roleLabel(r) {
  return { admin: '管理员', author: '作者', user: '用户', visitor: '访客' }[r] || r;
}
function roleClass(r) {
  return {
    admin: 'bg-red-100 text-red-500',
    author: 'bg-purple-100 text-purple-500',
    user: 'bg-blue-100 text-blue-500',
    visitor: 'bg-gray-100 text-gray-500',
  }[r] || 'bg-gray-100 text-gray-500';
}

async function load(p = 1) {
  page.value = p;
  const res = await adminApi.users({
    page, pageSize: pageSize.value,
    keyword: keyword.value || undefined,
    role: filterRole.value || undefined,
    status: filterStatus.value || undefined,
  });
  users.value = (res.list || []).map((u) => ({ ...u, _role: u.role }));
  totalPages.value = res.totalPages || 0;
}

async function onRoleChange(u) {
  if (u._role === u.role) return;
  if (!(await messageConfirm(`确定将「${u.nickname || u.username}」的角色设为「${roleLabel(u._role)}」？`))) {
    u._role = u.role;
    return;
  }
  try {
    await adminApi.updateUserRole(u.id, u._role);
    u.role = u._role;
    await messageAlert('角色已更新', { type: 'success' });
  } catch {
    u._role = u.role;
  }
}

async function ban(u) {
  if (!(await messageConfirm(`确定封禁「${u.nickname || u.username}」？`, { type: 'error' }))) return;
  await adminApi.updateUserStatus(u.id, 'banned');
  u.status = 'banned';
}

async function unban(u) {
  if (!(await messageConfirm(`确定解封「${u.nickname || u.username}」？`, { type: 'success' }))) return;
  await adminApi.updateUserStatus(u.id, 'active');
  u.status = 'active';
}

onMounted(() => load(1));
</script>
