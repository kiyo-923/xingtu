<template>
  <div class="py-10">
    <header class="text-center mb-10">
      <div class="mb-4 flex justify-center"><AppIcon name="star" class="w-14 h-14 text-amber-400" /></div>
      <h1 class="text-4xl font-bold">关于星途</h1>
      <p class="mt-3 text-gray-500">用输出倒逼输入 · 让学习有迹可循</p>
    </header>

    <section class="card p-8 mb-6">
      <h2 class="text-2xl font-bold mb-4 flex items-center gap-2"><AppIcon name="target" class="w-6 h-6" /> 站点简介</h2>
      <p class="leading-8 text-gray-600 dark:text-gray-300">
        <strong>星途</strong> 是一个以"学习"为主题的博客社区，名字取自"星辰大海，跬步可期"。
        相信每一个知识点都像一颗星星，起初孤立而遥远，但随着积累，星星会连成星座，最终铺成一条属于你自己的路。
      </p>
      <p class="mt-4 leading-8 text-gray-600 dark:text-gray-300">
        本站围绕「输入 → 实践 → 输出 → 反馈」的学习闭环构建，
        希望帮助每一位学习者把"看懂了"变成"学会了"，把碎片信息变成结构化知识。
      </p>
    </section>

    <section class="card p-8 mb-6">
      <h2 class="text-2xl font-bold mb-4 flex items-center gap-2"><AppIcon name="sparkles" class="w-6 h-6" /> 你能在这里做什么</h2>
      <div class="grid sm:grid-cols-2 gap-4">
        <div v-for="f in features" :key="f.title"
          class="p-4 rounded-lg bg-gray-50 dark:bg-gray-700/40">
          <div class="mb-2 text-primary-600"><AppIcon :name="f.icon" class="w-6 h-6" /></div>
          <h3 class="font-bold">{{ f.title }}</h3>
          <p class="mt-1 text-sm text-gray-500">{{ f.desc }}</p>
        </div>
      </div>
    </section>

    <section class="card p-8 mb-6">
      <h2 class="text-2xl font-bold mb-4 flex items-center gap-2"><AppIcon name="wrench" class="w-6 h-6" /> 技术栈</h2>
      <div class="flex flex-wrap gap-2">
        <span v-for="t in techStack" :key="t" class="tag-pill !text-sm !px-3 !py-1">{{ t }}</span>
      </div>
      <p class="mt-4 text-sm text-gray-500">
        项目源码开放，欢迎学习参考与二次创作。
      </p>
    </section>

    <section class="card p-8 mb-6">
      <h2 class="text-2xl font-bold mb-4 flex items-center gap-2"><AppIcon name="mail" class="w-6 h-6" /> 联系站长</h2>
      <div class="space-y-3 text-gray-600 dark:text-gray-300">
        <p class="flex items-center gap-2"><AppIcon name="mail" class="w-4 h-4 text-gray-400" /> 邮箱：<span class="text-primary-600">admin@xingtu.blog</span></p>
        <p class="flex items-center gap-2"><AppIcon name="github" class="w-4 h-4 text-gray-400" /> GitHub：<a href="https://github.com" target="_blank" class="text-primary-600 hover:underline">@xingtu-blog</a></p>
        <p class="flex items-center gap-2"><AppIcon name="lightbulb" class="w-4 h-4 text-gray-400" /> 如果你有建议或想投稿，欢迎留言或邮件联系～</p>
      </div>
    </section>

    <section class="card p-8">
      <h2 class="text-2xl font-bold mb-2 flex items-center gap-2"><AppIcon name="rocket" class="w-6 h-6" /> 开始你的学习之旅</h2>
      <p class="text-gray-600 dark:text-gray-300 mb-4">注册账号，即可收藏文章、评论交流、跟随学习路线打卡。</p>
      <div class="flex gap-3">
        <router-link to="/register" class="btn-primary">立即注册</router-link>
        <router-link to="/articles" class="btn-ghost border border-gray-200 dark:border-gray-600">浏览文章</router-link>
      </div>
    </section>
  </div>
</template>

<script setup>
import AppIcon from '@/components/AppIcon.vue';

const features = [
  { icon: 'book', title: '阅读与笔记', desc: '编程、方法、语言等学习笔记与文章' },
  { icon: 'map', title: '学习路线', desc: '按阶段规划的成长路径，可打卡跟踪进度' },
  { icon: 'box', title: '资源库', desc: '精选书籍、课程、工具与网站' },
  { icon: 'check-circle', title: '每日打卡', desc: '记录学习时长，保持连续性' },
  { icon: 'bookmark', title: '收藏与标签', desc: '收藏喜欢的文章，按标签浏览' },
  { icon: 'chat', title: '评论交流', desc: '在文章下与作者和其他读者讨论' },
];

const techStack = ['Vue 3', 'Vite', 'Pinia', 'Vue Router', 'Tailwind CSS', 'Node.js', 'Express', 'Sequelize', 'SQLite', 'highlight.js', 'marked'];
</script>
