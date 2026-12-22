<template>
  <div class="py-10">
    <!-- 用户信息头部 -->
    <div class="card p-6 relative overflow-hidden">
      <div class="relative flex flex-col sm:flex-row items-center sm:items-start gap-5">
        <div class="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-primary-500 grid place-items-center overflow-hidden shrink-0 shadow-sm">
          <img v-if="user?.avatar" :src="avatarSrc(user.avatar)" class="w-full h-full object-cover" />
          <span class="text-2xl sm:text-3xl font-bold text-white">{{ user?.nickname?.[0] || 'U' }}</span>
        </div>
        <div class="flex-1 text-center sm:text-left">
          <div class="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <h1 class="text-2xl font-bold">{{ user?.nickname || user?.username }}</h1>
            <span class="px-2 py-0.5 text-xs font-bold rounded-full"
              :class="roleBadgeClass">{{ roleLabel }}</span>
          </div>
          <p class="text-sm text-gray-500 mt-1">@{{ user?.username }} · {{ user?.email }}</p>
          <p v-if="user?.bio" class="mt-2 text-sm text-gray-600 dark:text-gray-300">{{ user.bio }}</p>
          <div class="mt-3 flex flex-wrap justify-center sm:justify-start gap-2 text-xs">
            <span class="px-2.5 py-1 rounded-full bg-gray-100 dark:bg-gray-800 inline-flex items-center gap-1"><AppIcon name="file-text" class="w-3.5 h-3.5" /> 文章 {{ stats.articles }}</span>
            <span class="px-2.5 py-1 rounded-full bg-gray-100 dark:bg-gray-800 inline-flex items-center gap-1"><AppIcon name="heart" class="w-3.5 h-3.5" /> 点赞 {{ stats.likes }}</span>
            <span class="px-2.5 py-1 rounded-full bg-gray-100 dark:bg-gray-800 inline-flex items-center gap-1"><AppIcon name="star" class="w-3.5 h-3.5" /> 收藏 {{ stats.collections }}</span>
            <span class="px-2.5 py-1 rounded-full bg-gray-100 dark:bg-gray-800 inline-flex items-center gap-1"><AppIcon name="chat" class="w-3.5 h-3.5" /> 评论 {{ stats.comments }}</span>
            <router-link to="/users?tab=following" class="px-2.5 py-1 rounded-full bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 inline-flex items-center gap-1"><AppIcon name="users" class="w-3.5 h-3.5" /> 关注 {{ stats.following }}</router-link>
            <router-link to="/users?tab=followers" class="px-2.5 py-1 rounded-full bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 inline-flex items-center gap-1"><AppIcon name="heart" class="w-3.5 h-3.5" /> 粉丝 {{ stats.followers }}</router-link>
          </div>
        </div>
        <div class="flex flex-col gap-2 shrink-0 items-end">
          <router-link to="/checkin" class="btn-primary text-sm inline-flex items-center justify-center gap-1"><AppIcon name="check-circle" class="w-4 h-4" /> 学习打卡</router-link>
          <router-link v-if="userStore.isAuthor" to="/admin" class="btn-ghost text-sm inline-flex items-center justify-center gap-1"><AppIcon name="pen" class="w-4 h-4" /> 创作后台</router-link>
        </div>
      </div>
    </div>

    <!-- Tab 切换 -->
    <div class="mt-6 flex items-center gap-2 border-b border-gray-200 dark:border-gray-700">
      <div class="flex gap-1 overflow-x-auto flex-1">
        <button v-for="t in tabs" :key="t.key" @click="active = t.key"
          class="px-4 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 transition-colors"
          :class="active === t.key
            ? '!border-primary-500 !text-primary-600'
            : 'border-transparent text-gray-500 hover:text-gray-700'">
          {{ t.label }}
        </button>
      </div>
      <button type="button" title="个人资料与账号安全设置"
        class="shrink-0 w-8 h-8 mb-1 grid place-items-center rounded-full border border-gray-200 dark:border-gray-700
          text-gray-500 hover:text-primary-600 hover:border-primary-300 hover:bg-primary-50
          dark:hover:bg-primary-900/20 transition-colors"
        @click="openSettings('profile')">
        <span class="inline-flex items-center -space-x-1">
          <AppIcon name="settings" class="w-4 h-4" />
          <AppIcon name="wrench" class="w-4 h-4" />
        </span>
      </button>
    </div>

    <!-- Tab 内容 -->
    <div class="mt-6">
      <!-- 我的作品 -->
      <div v-if="active === 'works'">
        <!-- 发帖快速入口 -->
        <div class="card p-4 mb-4 flex items-center justify-between">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-xl bg-primary-500 grid place-items-center text-white shadow-sm"><AppIcon name="pen" class="w-5 h-5" /></div>
            <div>
              <p class="font-bold text-sm">开始你的创作</p>
              <p class="text-xs text-gray-400">记录学习心得，分享知识与思考</p>
            </div>
          </div>
          <button @click="goWrite" class="btn-primary text-sm shrink-0 inline-flex items-center gap-1">
            <AppIcon name="sparkles" class="w-4 h-4" /> 写新文章
          </button>
        </div>

        <div v-if="loading" class="grid grid-cols-2 lg:grid-cols-3 gap-4">
          <div v-for="i in 3" :key="i" class="card animate-pulse h-40"></div>
        </div>
        <div v-else-if="works.length" class="grid grid-cols-2 lg:grid-cols-3 gap-4">
          <ArticleCard v-for="a in works" :key="a.id" :article="a" />
        </div>
        <EmptyState v-else icon="pen" text="还没有发布过作品，开始你的创作之旅吧" />
      </div>

      <!-- 我的收藏 -->
      <div v-else-if="active === 'collections'">
        <div v-if="loading" class="grid grid-cols-2 lg:grid-cols-3 gap-4">
          <div v-for="i in 4" :key="i" class="card animate-pulse h-40"></div>
        </div>
        <div v-else-if="collections.length" class="grid grid-cols-2 lg:grid-cols-3 gap-4">
          <ArticleCard v-for="a in collections" :key="a.id" :article="a" />
        </div>
        <EmptyState v-else icon="star" text="还没有收藏的文章，去发现感兴趣的内容吧">
          <router-link to="/articles" class="btn-primary text-sm mt-4 inline-block">去逛逛</router-link>
        </EmptyState>
      </div>

      <!-- 我的点赞 -->
      <div v-else-if="active === 'likes'">
        <div v-if="loading" class="grid grid-cols-2 lg:grid-cols-3 gap-4">
          <div v-for="i in 4" :key="i" class="card animate-pulse h-40"></div>
        </div>
        <div v-else-if="likes.length" class="grid grid-cols-2 lg:grid-cols-3 gap-4">
          <ArticleCard v-for="a in likes" :key="a.id" :article="a" />
        </div>
        <EmptyState v-else icon="heart" text="还没有点赞的文章" />
      </div>

      <!-- 我的评论 -->
      <div v-else-if="active === 'comments'">
        <div v-if="loading" class="space-y-3">
          <div v-for="i in 4" :key="i" class="card animate-pulse h-24"></div>
        </div>
        <div v-else-if="comments.length" class="space-y-3">
          <div v-for="c in comments" :key="c.id" class="card p-4">
            <div class="flex items-center justify-between mb-2">
              <router-link v-if="c.Article" :to="`/article/${c.Article.slug}`"
                class="text-sm font-medium text-primary-600 hover:underline inline-flex items-center gap-1">
                <AppIcon name="file-text" class="w-3.5 h-3.5" /> {{ c.Article.title }}
              </router-link>
              <div class="flex items-center gap-3">
                <span class="text-xs text-gray-400">{{ fromNow(c.createdAt) }}</span>
                <button @click="removeComment(c)" :disabled="deletingId === c.id"
                  class="text-xs text-gray-400 hover:text-red-500 disabled:opacity-50 transition-colors">
                  {{ deletingId === c.id ? '删除中…' : '删除' }}
                </button>
              </div>
            </div>
            <p class="text-sm text-gray-600 dark:text-gray-300">{{ c.content }}</p>
          </div>
        </div>
        <EmptyState v-else icon="chat" text="还没有发表过评论" />
      </div>

      <!-- 我的笔记 -->
      <div v-else-if="active === 'notes'">
        <div v-if="notesLoading" class="space-y-3">
          <div v-for="i in 3" :key="i" class="card animate-pulse h-28"></div>
        </div>
        <div v-else-if="notes.length" class="space-y-3">
          <div v-for="n in notes" :key="n.id" class="card p-4">
            <div class="flex items-center justify-between gap-3 mb-2">
              <router-link v-if="n.article" :to="`/article/${n.article.slug}`"
                class="text-sm font-medium text-primary-600 hover:underline inline-flex items-center gap-1 min-w-0">
                <AppIcon name="file-text" class="w-3.5 h-3.5 shrink-0" />
                <span class="truncate">{{ n.article.title }}</span>
              </router-link>
              <div class="flex items-center gap-3 shrink-0">
                <span class="text-xs text-gray-400">{{ fromNow(n.updatedAt || n.createdAt) }}</span>
                <template v-if="noteEditingId !== n.id">
                  <button class="text-xs text-gray-400 hover:text-primary-500" @click="startNoteEdit(n)">编辑</button>
                  <button class="text-xs text-gray-400 hover:text-red-500 disabled:opacity-50"
                    :disabled="noteDeletingId === n.id" @click="removeNote(n)">
                    {{ noteDeletingId === n.id ? '删除中…' : '删除' }}
                  </button>
                </template>
              </div>
            </div>
            <template v-if="noteEditingId === n.id">
              <textarea v-model="noteEditContent" rows="3" class="input resize-none"></textarea>
              <div class="mt-2 flex justify-end gap-2">
                <button class="btn-ghost text-xs border border-gray-200 dark:border-gray-700" @click="cancelNoteEdit">取消</button>
                <button class="btn-primary text-xs" :disabled="noteSavingId === n.id" @click="saveNoteEdit(n)">
                  {{ noteSavingId === n.id ? '保存中…' : '保存' }}
                </button>
              </div>
            </template>
            <p v-else class="text-sm text-gray-600 dark:text-gray-300 whitespace-pre-wrap">{{ n.content }}</p>
          </div>
        </div>
        <EmptyState v-else icon="pen" text="还没有阅读笔记，去文章里记录你的思考吧" />
      </div>
    </div>

    <!-- 设置弹窗：个人资料 / 账号安全 -->
    <div v-if="settingsOpen" class="fixed inset-0 z-50">
      <div class="absolute inset-0 bg-black/40" @click="settingsOpen = false"></div>
      <div class="absolute inset-0 flex items-center justify-center p-3 sm:p-6 pointer-events-none">
        <div class="pointer-events-auto w-full max-w-5xl max-h-[90vh] bg-white dark:bg-gray-900 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
          <div class="flex items-center justify-between gap-3 px-5 py-3 border-b border-gray-100 dark:border-gray-800 shrink-0">
            <div class="flex gap-1 p-1 rounded-full bg-gray-100 dark:bg-gray-800">
              <button @click="settingsTab = 'profile'"
                class="px-4 py-1.5 rounded-full text-sm font-medium transition-colors"
                :class="settingsTab === 'profile' ? 'bg-white dark:bg-gray-700 text-primary-600 shadow-sm' : 'text-gray-500 hover:text-primary-600'">
                个人资料
              </button>
              <button @click="settingsTab = 'security'"
                class="px-4 py-1.5 rounded-full text-sm font-medium transition-colors"
                :class="settingsTab === 'security' ? 'bg-white dark:bg-gray-700 text-primary-600 shadow-sm' : 'text-gray-500 hover:text-primary-600'">
                账号安全
              </button>
            </div>
            <button class="text-2xl leading-none text-gray-400 hover:text-gray-600" @click="settingsOpen = false">×</button>
          </div>
          <div class="flex-1 overflow-y-auto p-5">
            <!-- 个人资料 -->
            <div v-if="settingsTab === 'profile'">
              <div class="grid lg:grid-cols-2 gap-6">
          <!-- 左侧：个人资料 -->
          <div class="card p-6">
            <h3 class="font-bold mb-4 flex items-center gap-2"><AppIcon name="settings" class="w-4 h-4" /> 个人资料</h3>
            <div class="space-y-4">
              <div>
                <label class="block text-sm text-gray-500 mb-2">选择头像</label>
                <p class="text-xs text-gray-400 mb-3">从下方挑选默认头像，或上传你喜欢的图片</p>
                <div class="grid grid-cols-4 gap-2.5 sm:gap-3 max-w-xs">
                  <button class="relative aspect-square rounded-xl overflow-hidden border-2 border-dashed border-gray-300
                                 dark:border-gray-600 hover:border-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/20
                                 transition-all grid place-items-center group"
                    :disabled="uploading" @click="triggerPick">
                    <div v-if="uploading" class="text-xs text-gray-400">上传中</div>
                    <template v-else>
                      <svg class="w-5 h-5 text-gray-400 group-hover:text-primary-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M12 12V4m0 0L8 8m4-4l4 4"/>
                      </svg>
                      <span class="text-[9px] text-gray-400 mt-0.5">上传</span>
                    </template>
                  </button>
                  <button v-for="a in defaultAvatars" :key="a.path"
                    class="relative aspect-square rounded-xl overflow-hidden ring-2 ring-transparent transition-all hover:scale-105"
                    :class="{ '!ring-primary-500 shadow-lg shadow-primary-500/30': currentAvatar === a.path }"
                    :disabled="changingAvatar === a.path"
                    @click="pickAvatar(a.path)">
                    <img :src="a.path" :alt="a.name" class="w-full h-full object-cover" />
                    <span v-if="currentAvatar === a.path"
                      class="absolute bottom-0 right-0 w-4 h-4 bg-primary-500 text-white grid place-items-center rounded-tl-lg"><AppIcon name="check" class="w-2.5 h-2.5" /></span>
                    <span v-if="changingAvatar === a.path"
                      class="absolute inset-0 bg-black/40 text-white text-[9px] grid place-items-center">…</span>
                  </button>
                </div>
                <input ref="fileInput" type="file" accept="image/png,image/jpeg,image/gif,image/webp" class="hidden" @change="onFileChange" />
              </div>
              <div>
                <label class="block text-sm text-gray-500 mb-1">昵称</label>
                <input v-model="form.nickname" class="input" placeholder="设置昵称" />
              </div>
              <div>
                <label class="block text-sm text-gray-500 mb-1">个人简介</label>
                <textarea v-model="form.bio" rows="3" class="input resize-none" placeholder="介绍一下自己吧"></textarea>
              </div>
              <button class="btn-primary" :disabled="saving" @click="saveProfile">
                {{ saving ? '保存中...' : '保存修改' }}
              </button>
            </div>
          </div>

          <!-- 修改密码 -->
          <div class="card p-6">
            <h3 class="font-bold mb-4 flex items-center gap-2"><AppIcon name="shield-check" class="w-4 h-4" /> 修改密码</h3>
            <div class="space-y-4">
              <div>
                <label class="block text-sm text-gray-500 mb-1">原密码</label>
                <input v-model="pwdForm.oldPassword" type="password" class="input" placeholder="输入当前密码" />
              </div>
              <div>
                <label class="block text-sm text-gray-500 mb-1">新密码</label>
                <input v-model="pwdForm.newPassword" type="password" class="input" placeholder="至少 6 位" minlength="6" />
              </div>
              <div>
                <label class="block text-sm text-gray-500 mb-1">确认新密码</label>
                <input v-model="pwdForm.confirm" type="password" class="input" placeholder="再次输入新密码" />
              </div>
              <button class="btn-primary" :disabled="pwdSaving" @click="savePassword">
                {{ pwdSaving ? '修改中...' : '修改密码' }}
              </button>
            </div>
          </div>

          <!-- 创作者中心 -->
          <div class="card p-6 relative overflow-hidden lg:col-span-2">
            <div class="relative">
              <div class="flex items-center justify-between mb-4">
                <h3 class="font-bold flex items-center gap-2"><AppIcon name="palette" class="w-4 h-4" /> 创作者中心</h3>
                <span v-if="creator.level" class="text-xs px-2 py-1 rounded-full font-bold" :class="levelBadgeClass">
                  {{ creator.level.icon }} {{ creator.level.name }}
                </span>
              </div>
              <div v-if="creator.level" class="mb-4 rounded-xl bg-gray-50 dark:bg-gray-900/60 p-3 border border-gray-100 dark:border-gray-700">
                <div class="flex items-center justify-between text-xs mb-1.5">
                  <span class="text-gray-600 dark:text-gray-300">升级进度</span>
                  <span class="font-bold text-primary-600 dark:text-primary-300">
                    {{ creator.level.progress }}{{ creator.level.next ? `/${creator.level.next}` : ' MAX' }}
                  </span>
                </div>
                <div class="h-2 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
                  <div class="h-full rounded-full bg-primary-500 transition-all duration-500" :style="{ width: levelProgressPercent + '%' }"></div>
                </div>
              </div>
              <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
                <div class="rounded-xl bg-gray-50 dark:bg-gray-900/60 p-2.5 text-center">
                  <div class="text-xl font-bold text-gray-900 dark:text-gray-50">{{ formatK(creator.views) }}</div>
                  <div class="text-[10px] text-gray-500 flex items-center justify-center gap-0.5"><AppIcon name="eye" class="w-3 h-3" /> 总浏览</div>
                </div>
                <div class="rounded-xl bg-gray-50 dark:bg-gray-900/60 p-2.5 text-center">
                  <div class="text-xl font-bold text-gray-900 dark:text-gray-50">{{ formatK(creator.likes) }}</div>
                  <div class="text-[10px] text-gray-500 flex items-center justify-center gap-0.5"><AppIcon name="heart" class="w-3 h-3" /> 总点赞</div>
                </div>
                <div class="rounded-xl bg-gray-50 dark:bg-gray-900/60 p-2.5 text-center">
                  <div class="text-xl font-bold text-gray-900 dark:text-gray-50">{{ formatK(creator.collects) }}</div>
                  <div class="text-[10px] text-gray-500 flex items-center justify-center gap-0.5"><AppIcon name="star" class="w-3 h-3" /> 总收藏</div>
                </div>
                <div class="rounded-xl bg-gray-50 dark:bg-gray-900/60 p-2.5 text-center">
                  <div class="text-xl font-bold text-gray-900 dark:text-gray-50">{{ formatK(creator.comments) }}</div>
                  <div class="text-[10px] text-gray-500 flex items-center justify-center gap-0.5"><AppIcon name="chat" class="w-3 h-3" /> 总评论</div>
                </div>
              </div>
              <div class="mt-4 flex gap-2">
                <router-link to="/admin" class="px-3 py-2 rounded-lg text-xs bg-gray-50 dark:bg-gray-900/60 hover:bg-primary-50 dark:hover:bg-primary-900/30 hover:text-primary-600 transition-colors inline-flex items-center gap-1"><AppIcon name="pen" class="w-3.5 h-3.5" /> 去写作</router-link>
                <router-link to="/checkin" class="px-3 py-2 rounded-lg text-xs bg-gray-50 dark:bg-gray-900/60 hover:bg-primary-50 dark:hover:bg-primary-900/30 hover:text-primary-600 transition-colors inline-flex items-center gap-1"><AppIcon name="check-circle" class="w-3.5 h-3.5" /> 学习打卡</router-link>
              </div>
            </div>
          </div>
        </div>
      </div>

            <!-- 账号安全（隐私 / 手机号 / 登录记录 / 注销） -->
            <div v-else>
              <div class="grid lg:grid-cols-2 gap-6">
          <!-- 隐私设置 -->
          <div class="card p-6 lg:col-span-2">
            <h3 class="font-bold mb-1 flex items-center gap-2"><AppIcon name="shield-check" class="w-4 h-4" /> 隐私设置</h3>
            <p class="text-xs text-gray-500 mb-4">控制他人可以在你的主页看到哪些内容</p>
            <div class="space-y-2">
              <div v-for="item in privacyItems" :key="item.key"
                class="flex items-center justify-between gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-800 cursor-pointer"
                @click="privacy[item.key] = !privacy[item.key]">
                <div>
                  <p class="text-sm font-medium">{{ item.label }}</p>
                  <p class="text-xs text-gray-400">{{ item.desc }}</p>
                </div>
                <button type="button" role="switch" :aria-checked="privacy[item.key]"
                  class="relative w-11 h-6 rounded-full transition-colors shrink-0"
                  :class="privacy[item.key] ? 'bg-primary-500' : 'bg-gray-300 dark:bg-gray-600'"
                  @click.stop="privacy[item.key] = !privacy[item.key]">
                  <span class="absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform"
                    :class="privacy[item.key] ? 'translate-x-5' : ''"></span>
                </button>
              </div>
            </div>
            <button class="btn-primary mt-4" :disabled="privacySaving" @click="savePrivacy">
              {{ privacySaving ? '保存中…' : '保存隐私设置' }}
            </button>
          </div>

          <!-- 手机号绑定 -->
          <div class="card p-6">
            <h3 class="font-bold mb-4 flex items-center gap-2"><AppIcon name="link" class="w-4 h-4" /> 手机号绑定</h3>
            <div class="space-y-3">
              <div class="flex items-center justify-between p-3 rounded-lg bg-gray-50 dark:bg-gray-800">
                <span class="text-sm text-gray-600 dark:text-gray-300">当前手机号</span>
                <span class="font-medium">{{ user?.phone ? maskPhone(user.phone) : '未绑定' }}</span>
              </div>
              <div class="flex gap-2">
                <input v-model="phoneForm.phone" class="input flex-1" placeholder="11 位手机号" maxlength="11"
                  @input="phoneForm.phone = phoneForm.phone.replace(/\D/g, '')" />
                <button class="btn-ghost shrink-0 border border-purple-200 dark:border-purple-800 whitespace-nowrap"
                  :disabled="sendingCode || countdown > 0" @click="sendPhoneCode">
                  {{ countdown > 0 ? `${countdown}s 后重发` : sendingCode ? '发送中' : '获取验证码' }}
                </button>
              </div>
              <div class="flex gap-2">
                <input v-model="phoneForm.code" class="input flex-1" placeholder="短信验证码" maxlength="6"
                  @input="phoneForm.code = phoneForm.code.replace(/\D/g, '')" />
                <button class="btn-primary shrink-0" :disabled="phoneSaving" @click="savePhone">
                  {{ phoneSaving ? '保存中' : user?.phone ? '换绑' : '绑定' }}
                </button>
                <button v-if="user?.phone" class="btn-ghost shrink-0" :disabled="phoneSaving" @click="unbindPhone">解绑</button>
              </div>
            </div>
          </div>

          <!-- 登录邮箱 -->
          <div class="card p-6">
            <h3 class="font-bold mb-4 flex items-center gap-2"><AppIcon name="mail" class="w-4 h-4" /> 登录邮箱</h3>
            <div class="space-y-3">
              <div class="flex items-center justify-between gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-800">
                <span class="text-sm text-gray-600 dark:text-gray-300 shrink-0">当前邮箱</span>
                <span class="font-medium truncate" :title="user?.email || ''">{{ maskedEmail }}</span>
              </div>
              <input v-model="emailForm.email" type="email" class="input" placeholder="新邮箱地址" />
              <div class="flex gap-2">
                <input v-model="emailForm.code" class="input flex-1" placeholder="邮箱验证码" maxlength="6"
                  @input="emailForm.code = emailForm.code.replace(/\D/g, '')" />
                <button class="btn-ghost shrink-0 border border-purple-200 dark:border-purple-800 whitespace-nowrap"
                  :disabled="emailSending || emailCountdown > 0" @click="sendEmailCode">
                  {{ emailCountdown > 0 ? `${emailCountdown}s 后重发` : emailSending ? '发送中' : '获取验证码' }}
                </button>
              </div>
              <button class="btn-primary" :disabled="emailSaving" @click="saveEmail">
                {{ emailSaving ? '保存中' : '修改邮箱' }}
              </button>
              <p class="text-xs text-gray-400">验证码 5 分钟内有效；修改后可用新邮箱或用户名登录。</p>
            </div>
          </div>

          <!-- 登录记录 -->
          <div class="card p-6">
            <h3 class="font-bold mb-4 flex items-center gap-2"><AppIcon name="clipboard" class="w-4 h-4" /> 登录记录</h3>
            <div v-if="loginLogsLoading" class="space-y-2">
              <div v-for="i in 3" :key="i" class="h-10 bg-gray-100 dark:bg-gray-800 animate-pulse rounded"></div>
            </div>
            <div v-else-if="loginLogs.length" class="space-y-2 max-h-64 overflow-y-auto">
              <div v-for="log in loginLogs" :key="log.id"
                class="flex items-center justify-between p-2.5 rounded-lg"
                :class="log.status === 'success' ? 'bg-green-50 dark:bg-green-900/20' : 'bg-red-50 dark:bg-red-900/20'">
                <div class="flex items-center gap-2 min-w-0">
                  <AppIcon :name="log.status === 'success' ? 'check' : 'x'" class="w-4 h-4 shrink-0" :class="log.status === 'success' ? 'text-green-500' : 'text-red-500'" />
                  <div class="min-w-0">
                    <div class="text-sm truncate">{{ log.message || (log.status === 'success' ? '登录成功' : '登录失败') }}</div>
                    <div class="text-xs text-gray-400 truncate">{{ log.location || '—' }} · {{ log.ip || '—' }}</div>
                  </div>
                </div>
                <span class="text-xs text-gray-400 shrink-0">{{ fromNow(log.createdAt) }}</span>
              </div>
            </div>
            <EmptyState v-else icon="clipboard" text="暂无登录记录" />
          </div>

          <!-- 账号注销 -->
          <div class="card p-6 border border-red-200 dark:border-red-900/40 lg:col-span-2">
            <h3 class="font-bold mb-2 flex items-center gap-2 text-red-600 dark:text-red-400"><AppIcon name="alert" class="w-4 h-4" /> 账号注销</h3>
            <p class="text-xs text-gray-500 mb-4">
              注销后账号将无法登录，个人资料将被匿名化，文章与评论会保留但作者显示为「已注销」。此操作不可恢复。
            </p>
            <div class="space-y-3">
              <div>
                <label class="block text-sm text-gray-500 mb-1">输入 <span class="font-bold text-red-600">DELETE</span> 确认</label>
                <input v-model="deactivateForm.confirm" class="input max-w-xs" placeholder="DELETE" />
              </div>
              <button class="px-4 py-2 rounded-lg bg-red-600 text-white text-sm hover:bg-red-700 disabled:opacity-50"
                :disabled="deactivating" @click="deactivate">
                {{ deactivating ? '处理中...' : '永久注销账号' }}
              </button>
            </div>
          </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onUnmounted, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useUserStore } from '@/stores/user';
import { articleApi, commentApi, authApi, followApi, noteApi } from '@/api';
import { fromNow } from '@/utils/format';
import ArticleCard from '@/components/ArticleCard.vue';
import EmptyState from '@/components/EmptyState.vue';
import AppIcon from '@/components/AppIcon.vue';
import { messageAlert, messageConfirm } from '@/composables/useMessage';

// 系统提供的默认头像（public/avatars）
const defaultAvatars = [
  { path: '/avatars/cat.svg', name: '小猫' },
  { path: '/avatars/dog.svg', name: '小狗' },
  { path: '/avatars/panda.svg', name: '熊猫' },
];

// 兼容完整链接 / data / blob / 相对路径
function avatarSrc(a) {
  if (!a) return '';
  if (/^(https?:|data:|blob:|\/)/.test(a)) return a;
  return `/${a}`;
}

const userStore = useUserStore();
const router = useRouter();
const user = computed(() => userStore.user);

const tabs = computed(() => [
  { key: 'works', label: '我的作品' },
  { key: 'collections', label: '我的收藏' },
  { key: 'likes', label: '我的点赞' },
  { key: 'comments', label: '我的评论' },
  { key: 'notes', label: '我的笔记' },
]);

const active = ref('works');

// 个人资料 / 账号安全设置弹窗
const settingsOpen = ref(false);
const settingsTab = ref('profile');

function openSettings(tab = 'profile') {
  settingsTab.value = tab;
  settingsOpen.value = true;
}
const loading = ref(false);
const saving = ref(false);
const changingAvatar = ref('');
const uploading = ref(false);
const fileInput = ref(null);

// 密码 / 手机 / 登录记录 / 注销
const pwdForm = reactive({ oldPassword: '', newPassword: '', confirm: '' });
const pwdSaving = ref(false);
const phoneForm = reactive({ phone: '', code: '' });
const phoneSaving = ref(false);
const sendingCode = ref(false);
const countdown = ref(0);
let countdownTimer = null;

// 修改邮箱
const emailForm = reactive({ email: '', code: '' });
const emailSaving = ref(false);
const emailSending = ref(false);
const emailCountdown = ref(0);
let emailCountdownTimer = null;

function startEmailCountdown(seconds = 60) {
  emailCountdown.value = seconds;
  if (emailCountdownTimer) clearInterval(emailCountdownTimer);
  emailCountdownTimer = setInterval(() => {
    emailCountdown.value -= 1;
    if (emailCountdown.value <= 0) clearInterval(emailCountdownTimer);
  }, 1000);
}

function startCountdown(seconds = 60) {
  countdown.value = seconds;
  if (countdownTimer) clearInterval(countdownTimer);
  countdownTimer = setInterval(() => {
    countdown.value -= 1;
    if (countdown.value <= 0) clearInterval(countdownTimer);
  }, 1000);
}

onUnmounted(() => {
  if (countdownTimer) clearInterval(countdownTimer);
  if (emailCountdownTimer) clearInterval(emailCountdownTimer);
});
const loginLogs = ref([]);
const loginLogsLoading = ref(false);
const deactivateForm = reactive({ confirm: '' });
const deactivating = ref(false);

// 隐私设置
const privacy = reactive({
  publicProfile: true,
  showCollections: false,
  showLikes: false,
  showNotes: false,
  showFollows: false,
});
const privacySaving = ref(false);
const privacyItems = [
  { key: 'publicProfile', label: '公开个人主页', desc: '关闭后他人将无法查看你的主页信息' },
  { key: 'showCollections', label: '公开我的收藏', desc: '允许他人查看你收藏的文章' },
  { key: 'showLikes', label: '公开我的点赞', desc: '允许他人查看你点赞过的文章' },
  { key: 'showNotes', label: '公开我的笔记', desc: '允许他人查看你在文章下的阅读笔记' },
  { key: 'showFollows', label: '公开关注与粉丝', desc: '允许他人查看你的关注和粉丝列表' },
];

const collections = ref([]);
const likes = ref([]);
const comments = ref([]);
const works = ref([]);
const notes = ref([]);

const stats = reactive({ articles: 0, likes: 0, collections: 0, comments: 0, following: 0, followers: 0 });

// 创作者中心数据
const creator = reactive({
  total: 0, published: 0, draft: 0,
  views: 0, likes: 0, collects: 0, comments: 0,
  avgViews: 0, avgLikes: 0,
  topArticles: [], trend: [], achievements: [], level: null,
});

const form = reactive({
  nickname: '', bio: '',
});

const currentAvatar = computed(() => avatarSrc(user.value?.avatar));

const roleLabel = computed(() => {
  const map = { admin: '管理员', author: '作者', user: '用户', visitor: '访客' };
  return map[user.value?.role] || '用户';
});
const roleBadgeClass = computed(() => ({
  'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-300': user.value?.role === 'admin',
  'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-300': user.value?.role === 'author',
  'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300': !['admin', 'author'].includes(user.value?.role),
}));

// 创作者等级徽章样式
const levelBadgeClass = computed(() => {
  const color = creator.level?.color;
  const map = {
    green: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300',
    pink: 'bg-pink-100 text-pink-700 dark:bg-pink-900/40 dark:text-pink-300',
    blue: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
    purple: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300',
    yellow: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300',
  };
  return map[color] || map.green;
});

// 等级进度百分比
const levelProgressPercent = computed(() => {
  const lv = creator.level;
  if (!lv) return 0;
  if (!lv.next) return 100;
  return Math.min(100, Math.round((lv.progress / lv.next) * 100));
});

// 近14天发布总数
const totalRecentPosts = computed(() =>
  (creator.trend || []).reduce((s, d) => s + (d.posts || 0), 0)
);

// 已解锁成就数
const unlockedCount = computed(() =>
  (creator.achievements || []).filter(a => a.unlocked).length
);

// 数值格式化：1000+ → 1k
function formatK(n) {
  n = n || 0;
  if (n >= 10000) return (n / 10000).toFixed(1) + 'w';
  if (n >= 1000) return (n / 1000).toFixed(1) + 'k';
  return String(n);
}

// 趋势条形图高度百分比
function trendBarHeight(posts) {
  const max = Math.max(1, ...(creator.trend || []).map(d => d.posts));
  return posts === 0 ? 8 : Math.max(15, Math.round((posts / max) * 100));
}

// 邮箱脱敏显示：前2位 + **** + @域名
const maskedEmail = computed(() => {
  const e = user.value?.email || '';
  if (!e) return '未绑定';
  const [name, domain] = e.split('@');
  if (!domain) return e;
  const visible = name.slice(0, 2);
  return `${visible}${'•'.repeat(Math.max(2, name.length - 2))}@${domain}`;
});

function goWrite() {
  router.push('/admin/article/new');
}

async function loadTab(key) {
  loading.value = true;
  try {
    if (key === 'works') {
      const r = await articleApi.myList({ pageSize: 50 });
      works.value = r.list || r.articles || [];
      stats.articles = works.value.filter(a => a.status === 'published').length;
    } else if (key === 'collections') {
      const r = await articleApi.myCollections({ pageSize: 20 });
      collections.value = r.list;
      stats.collections = r.total;
    } else if (key === 'likes') {
      const r = await articleApi.myLikes({ pageSize: 20 });
      likes.value = r.list;
      stats.likes = r.total;
    } else if (key === 'comments') {
      const r = await commentApi.myList();
      comments.value = r;
      stats.comments = r.length;
    } else if (key === 'notes') {
      await loadNotes();
    }
  } finally {
    loading.value = false;
  }
}

// ---------- 我的笔记 ----------
const notesLoading = ref(false);
const noteSavingId = ref(null);
const noteDeletingId = ref(null);
const noteEditingId = ref(null);
const noteEditContent = ref('');

async function loadNotes() {
  notesLoading.value = true;
  try {
    const r = await noteApi.myList();
    notes.value = r || [];
  } catch {
    notes.value = [];
  } finally {
    notesLoading.value = false;
  }
}

function startNoteEdit(note) {
  noteEditingId.value = note.id;
  noteEditContent.value = note.content;
}

function cancelNoteEdit() {
  noteEditingId.value = null;
  noteEditContent.value = '';
}

async function saveNoteEdit(note) {
  const content = noteEditContent.value.trim();
  if (!content || noteSavingId.value) return;
  noteSavingId.value = note.id;
  try {
    const updated = await noteApi.update(note.id, content);
    notes.value = notes.value.map((n) => (n.id === note.id ? { ...n, ...updated } : n));
    cancelNoteEdit();
  } catch (e) {
    await messageAlert(e?.message || '保存失败，请稍后重试', { type: 'error' });
  } finally {
    noteSavingId.value = null;
  }
}

async function removeNote(note) {
  if (!(await messageConfirm('确定删除这条笔记吗？'))) return;
  noteDeletingId.value = note.id;
  try {
    await noteApi.remove(note.id);
    notes.value = notes.value.filter((n) => n.id !== note.id);
  } catch (e) {
    await messageAlert(e?.message || '删除失败，请稍后重试', { type: 'error' });
  } finally {
    noteDeletingId.value = null;
  }
}

// ---------- 隐私设置 ----------
async function savePrivacy() {
  if (privacySaving.value) return;
  privacySaving.value = true;
  try {
    const preferences = await authApi.updatePrivacy({ ...privacy });
    userStore.user = { ...userStore.user, preferences };
    localStorage.setItem('user', JSON.stringify(userStore.user));
    await messageAlert('隐私设置已保存', { type: 'success' });
  } catch (e) {
    await messageAlert(e?.message || '保存失败，请稍后重试', { type: 'error' });
  } finally {
    privacySaving.value = false;
  }
}

const deletingId = ref(null);

async function removeComment(c) {
  if (!(await messageConfirm('确定删除这条评论吗？删除后不可恢复'))) return;
  deletingId.value = c.id;
  try {
    await commentApi.remove(c.id);
    comments.value = comments.value.filter(x => x.id !== c.id);
    stats.comments = Math.max(0, stats.comments - 1);
  } catch (e) {
    await messageAlert(e?.message || '删除失败，请稍后重试', { type: 'error' });
  } finally {
    deletingId.value = null;
  }
}

async function loadStats() {
  try {
    const [c, l, cm, f, w] = await Promise.allSettled([
      articleApi.myCollections({ pageSize: 1 }),
      articleApi.myLikes({ pageSize: 1 }),
      commentApi.myList(),
      followApi.stats(),
      articleApi.author(user.value.username, { pageSize: 1 }),
    ]);
    if (c.status === 'fulfilled') stats.collections = c.value.total;
    if (l.status === 'fulfilled') stats.likes = l.value.total;
    if (cm.status === 'fulfilled') stats.comments = cm.value.length;
    if (f.status === 'fulfilled') {
      stats.following = f.value.followingCount;
      stats.followers = f.value.followersCount;
    }
    if (w.status === 'fulfilled') stats.articles = w.value.articles?.length || 0;
  } catch { /* noop */ }
}

// 加载创作者中心数据
async function loadCreator() {
  try {
    const r = await articleApi.creatorCenter();
    Object.assign(creator, r);
  } catch { /* noop */ }
}

async function saveProfile() {
  saving.value = true;
  try {
    const updated = await authApi.updateProfile({ nickname: form.nickname, bio: form.bio });
    userStore.user = { ...userStore.user, ...updated };
    localStorage.setItem('user', JSON.stringify(userStore.user));
    await messageAlert('保存成功', { type: 'success' });
  } catch (e) {
    await messageAlert(e?.message || '保存失败', { type: 'error' });
  } finally {
    saving.value = false;
  }
}

function maskPhone(p) {
  if (!p || p.length < 7) return p;
  return p.slice(0, 3) + '****' + p.slice(-4);
}

async function savePassword() {
  if (!pwdForm.oldPassword || !pwdForm.newPassword) { await messageAlert('请填写原密码和新密码', { type: 'warning' }); return; }
  if (pwdForm.newPassword !== pwdForm.confirm) { await messageAlert('两次输入的新密码不一致', { type: 'warning' }); return; }
  if (pwdForm.newPassword.length < 6) { await messageAlert('新密码至少 6 位', { type: 'warning' }); return; }
  pwdSaving.value = true;
  try {
    await authApi.changePassword({ oldPassword: pwdForm.oldPassword, newPassword: pwdForm.newPassword });
    pwdForm.oldPassword = '';
    pwdForm.newPassword = '';
    pwdForm.confirm = '';
    await messageAlert('密码修改成功，下次登录请使用新密码', { type: 'success' });
  } catch (e) {
    await messageAlert(e?.message || '修改失败', { type: 'error' });
  } finally {
    pwdSaving.value = false;
  }
}

async function sendPhoneCode() {
  if (!/^1[3-9]\d{9}$/.test(phoneForm.phone)) { await messageAlert('请输入正确的 11 位手机号', { type: 'warning' }); return; }
  sendingCode.value = true;
  try {
    const r = await authApi.sendPhoneCode(phoneForm.phone);
    startCountdown();
    // 开发模式：后端未配置阿里云短信时直接回显验证码，自动填入便于联调
    if (r?.dev && r.code) {
      phoneForm.code = r.code;
      await messageAlert(`开发模式：验证码 ${r.code}（已自动填入）`, { type: 'info' });
    } else {
      await messageAlert('验证码已发送，请查收短信', { type: 'success' });
    }
  } catch (e) {
    await messageAlert(e?.message || '验证码发送失败', { type: 'error' });
  } finally {
    sendingCode.value = false;
  }
}

async function savePhone() {
  if (!/^1[3-9]\d{9}$/.test(phoneForm.phone)) { await messageAlert('请输入正确的 11 位手机号', { type: 'warning' }); return; }
  if (!/^\d{4,6}$/.test(phoneForm.code)) { await messageAlert('请输入短信验证码', { type: 'warning' }); return; }
  phoneSaving.value = true;
  try {
    const r = await authApi.bindPhone(phoneForm.phone, phoneForm.code);
    userStore.user = { ...userStore.user, phone: r.phone };
    localStorage.setItem('user', JSON.stringify(userStore.user));
    phoneForm.phone = '';
    phoneForm.code = '';
    await messageAlert('手机号绑定成功', { type: 'success' });
  } catch (e) {
    await messageAlert(e?.message || '绑定失败', { type: 'error' });
  } finally {
    phoneSaving.value = false;
  }
}

async function unbindPhone() {
  if (!(await messageConfirm('确定解绑当前手机号吗？'))) return;
  phoneSaving.value = true;
  try {
    await authApi.unbindPhone();
    userStore.user = { ...userStore.user, phone: null };
    localStorage.setItem('user', JSON.stringify(userStore.user));
    phoneForm.phone = '';
    phoneForm.code = '';
    await messageAlert('已解绑', { type: 'success' });
  } catch (e) {
    await messageAlert(e?.message || '解绑失败', { type: 'error' });
  } finally {
    phoneSaving.value = false;
  }
}

async function sendEmailCode() {
  const email = emailForm.email.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { await messageAlert('请输入正确的邮箱地址', { type: 'warning' }); return; }
  if (email === user.value?.email) { await messageAlert('新邮箱与当前邮箱相同', { type: 'warning' }); return; }
  emailSending.value = true;
  try {
    const r = await authApi.sendEmailCode(email);
    startEmailCountdown();
    // 开发模式：后端未配置 SMTP 时直接回显验证码，自动填入便于联调
    if (r?.dev && r.code) {
      emailForm.code = r.code;
      await messageAlert(`开发模式：验证码 ${r.code}（已自动填入）`, { type: 'info' });
    } else {
      await messageAlert('验证码已发送，请查收邮件', { type: 'success' });
    }
  } catch (e) {
    await messageAlert(e?.message || '验证码发送失败', { type: 'error' });
  } finally {
    emailSending.value = false;
  }
}

async function saveEmail() {
  const email = emailForm.email.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { await messageAlert('请输入正确的邮箱地址', { type: 'warning' }); return; }
  if (!/^\d{6}$/.test(emailForm.code)) { await messageAlert('请输入 6 位邮箱验证码', { type: 'warning' }); return; }
  emailSaving.value = true;
  try {
    const r = await authApi.updateEmail(email, emailForm.code);
    userStore.user = { ...userStore.user, email: r.email, emailVerified: true };
    localStorage.setItem('user', JSON.stringify(userStore.user));
    emailForm.email = '';
    emailForm.code = '';
    await messageAlert('邮箱修改成功，下次可用新邮箱登录', { type: 'success' });
  } catch (e) {
    await messageAlert(e?.message || '修改失败', { type: 'error' });
  } finally {
    emailSaving.value = false;
  }
}

async function loadLoginLogs() {
  if (!user.value) return;
  loginLogsLoading.value = true;
  try {
    const r = await authApi.loginLogs({ pageSize: 20 });
    loginLogs.value = r.list || [];
  } catch { /* noop */ }
  finally { loginLogsLoading.value = false; }
}

async function deactivate() {
  if (deactivateForm.confirm !== 'DELETE') { await messageAlert('请输入 DELETE 以确认', { type: 'warning' }); return; }
  if (!(await messageConfirm('最后确认：账号将永久注销，不可恢复。是否继续？', { type: 'error' }))) return;
  deactivating.value = true;
  try {
    await authApi.deactivate(deactivateForm.confirm);
    await messageAlert('账号已注销', { type: 'success' });
    userStore.logout();
    router.push('/');
  } catch (e) {
    await messageAlert(e?.message || '注销失败', { type: 'error' });
  } finally {
    deactivating.value = false;
  }
}

// 选择默认头像：点击即保存，顶栏与头部立即更新
async function pickAvatar(path) {
  if (currentAvatar.value === path || changingAvatar.value) return;
  changingAvatar.value = path;
  try {
    const updated = await authApi.updateProfile({ avatar: path });
    userStore.user = { ...userStore.user, ...updated };
    localStorage.setItem('user', JSON.stringify(userStore.user));
  } catch (e) {
    await messageAlert(e?.message || '头像更换失败', { type: 'error' });
  } finally {
    changingAvatar.value = '';
  }
}

function triggerPick() {
  fileInput.value?.click();
}

// 上传自定义头像
async function onFileChange(e) {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;
  if (!file.type.startsWith('image/')) {
    await messageAlert('请选择图片文件', { type: 'warning' });
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    await messageAlert('图片大小不能超过 5MB', { type: 'warning' });
    return;
  }

  uploading.value = true;
  try {
    const updated = await authApi.uploadAvatar(file);
    userStore.user = { ...userStore.user, ...updated };
    localStorage.setItem('user', JSON.stringify(userStore.user));
  } catch (err) {
    await messageAlert(err?.message || '头像上传失败', { type: 'error' });
  } finally {
    uploading.value = false;
  }
}

watch(active, (v) => loadTab(v));

onMounted(async () => {
  if (userStore.token) {
    await userStore.fetchMe();
  }
  if (user.value) {
    form.nickname = user.value.nickname || '';
    form.bio = user.value.bio || '';
    Object.assign(privacy, user.value.preferences?.privacy || {});
  }
  loadStats();
  loadCreator();
  loadTab('works');
  loadLoginLogs();
});
</script>
