import { connectDB } from './database.js';
import {
  User, Category, Tag, Article, Roadmap, Resource, Comment, Gallery,
} from '../models/index.js';
import bcrypt from 'bcryptjs';

// 模板常量：避免在模板字符串中直接写反引号
const BT = '`';
const F = BT.repeat(3);
const daysAgo = (n) => new Date(Date.now() - n * 86400000);
const SIZE_MAP = {
  landscape_16_9: [800, 450],
  landscape_4_3: [600, 450],
  square: [400, 400],
  square_hd: [400, 400],
  portrait_4_3: [450, 600],
  portrait_16_9: [450, 800],
};
const img = (prompt, size = 'landscape_16_9') => {
  const [w, h] = SIZE_MAP[size] || SIZE_MAP.landscape_16_9;
  const seed = encodeURIComponent(prompt.slice(0, 40));
  const label = encodeURIComponent(prompt.slice(0, 16));
  return `/api/placeholder?w=${w}&h=${h}&seed=${seed}&label=${label}`;
};

(async () => {
  await connectDB();
  console.log('开始初始化数据...');

  // ============ 1. 用户 ============
  const adminHash = await bcrypt.hash('123456', 10);
  const [admin] = await User.findOrCreate({
    where: { username: 'admin' },
    defaults: {
      username: 'admin', email: 'admin@xingtu.blog', password: adminHash,
      nickname: '星途站长', role: 'admin', bio: '热爱学习与分享，用输出倒逼输入。',
    },
  });

  const demoHash = await bcrypt.hash('123456', 10);
  const [demoUser] = await User.findOrCreate({
    where: { username: 'demo' },
    defaults: {
      username: 'demo', email: 'demo@xingtu.blog', password: demoHash,
      nickname: '学习者小明', role: 'user', bio: '终身学习践行者，目前在学前端。',
    },
  });
  console.log('✅ 用户创建完成');

  // ============ 2. 分类 ============
  const categoryData = [
    { name: '前端开发', slug: 'frontend', description: 'HTML/CSS、JavaScript、Vue 等前端技术', sort: 1 },
    { name: '后端开发', slug: 'backend', description: 'Node.js、数据库、API 设计与服务端实践', sort: 2 },
    { name: '计算机基础', slug: 'cs-basics', description: '计算机网络、操作系统、数据结构与算法', sort: 3 },
    { name: '学习方法', slug: 'method', description: '学习方法论、认知科学与时间管理', sort: 4 },
    { name: '语言学习', slug: 'language', description: '英语等语言学习心得与资料', sort: 5 },
    { name: '考试备考', slug: 'exam', description: '考研、考证经验分享与复盘', sort: 6 },
    { name: '工具效率', slug: 'tools', description: '开发工具、效率软件与工作流', sort: 7 },
    { name: '读书笔记', slug: 'reading', description: '好书精读与读书笔记', sort: 8 },
  ];
  const catMap = {};
  for (const c of categoryData) {
    const [cat] = await Category.findOrCreate({ where: { slug: c.slug }, defaults: c });
    catMap[c.slug] = cat;
  }
  console.log('✅ 分类创建完成');

  // ============ 3. 标签 ============
  const tagNames = [
    'Vue 3', 'JavaScript', 'CSS', 'TypeScript', 'Pinia',
    'Node.js', 'Express', 'MySQL', 'HTTP', '计算机基础',
    'Git', 'VS Code', '费曼学习法', '间隔重复', '英语',
    '考研', '读书笔记',
  ];
  const tagMap = {};
  for (const name of tagNames) {
    const slug = name.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-').replace(/^-|-$/g, '');
    const [tag] = await Tag.findOrCreate({ where: { name }, defaults: { name, slug } });
    tagMap[name] = tag;
  }
  console.log('✅ 标签创建完成');

  // ============ 4. 文章 ============
  const articleDefs = [
    {
      title: '欢迎来到星途',
      slug: 'welcome-to-learning-blog',
      category: 'method',
      type: 'note',
      tags: ['费曼学习法'],
      viewCount: 1286, likeCount: 89,
      isFeatured: true,
      publishedAt: daysAgo(42),
      cover: img('A breathtaking starry night sky with a brilliant shooting star streaking across, deep blue and purple gradient, stars forming a glowing path, vibrant digital art, inspiring journey concept'),
      summary: '星途是一个以学习为主题的博客，帮助你构建"输入 → 实践 → 输出 → 反馈"的完整学习闭环。',
      content: `# 欢迎来到星途

你好，欢迎来到 **星途** —— 一个记录学习旅程的地方。

## 为什么叫星途？

学习就像一场星际旅行：每一个知识点都是一颗星星，起初它们孤立而遥远；但随着积累，星星会连成星座，最终铺成一条属于你自己的路。

## 学习闭环

本站围绕一个简单但有效的理念构建：

> **输入 → 实践 → 输出 → 反馈**

- 📥 **输入**：阅读文档、书籍、课程
- 🔧 **实践**：动手写代码、做项目
- 📤 **输出**：写笔记、教别人（费曼学习法）
- 🔁 **反馈**：接受评论、复盘修正

![学习闭环](${img('Learning feedback loop concept, circular diagram with input practice output feedback arrows, vibrant blue and purple gradient, educational illustration', 'landscape_4_3')})

## 这里有什么

- 📚 **文章与笔记**：编程技术、学习方法、语言学习
- 🗺️ **学习路线**：按阶段规划的成长路径，可打卡跟踪进度
- 📦 **资源库**：精选的书籍、课程、工具与网站
- ✅ **每日打卡**：记录学习时长，保持连续性

![星途资源全景](${img('Blog website homepage with various learning resources, articles roadmaps and resources icons, colorful modern UI design', 'landscape_4_3')})

注册一个账号，就可以收藏文章、评论交流、跟随学习路线打卡。

${F}js
// 学习之旅，从第一行代码开始
function learn(topic) {
  return { topic, status: 'on the way', keepGoing: true };
}
${F}

愿你我都能在这条星途上，走得更远。`,
    },
    {
      title: 'Vue 3 Composition API 学习笔记',
      slug: 'vue3-composition-api-study-notes',
      category: 'frontend',
      type: 'note',
      tags: ['Vue 3', 'JavaScript', 'TypeScript'],
      viewCount: 2340, likeCount: 156,
      isFeatured: true,
      publishedAt: daysAgo(35),
      cover: img('Modern Vue.js logo style, vibrant green color scheme, clean code editor interface with geometric shapes, bright tech illustration, abstract composition API concept'),
      summary: '从 Options API 迁移到 Composition API 的核心要点：setup、ref/reactive、computed、watch 与组合式函数的最佳实践。',
      content: `# Vue 3 Composition API 学习笔记

最近把项目从 Options API 全面迁移到了 Composition API，整理一下核心知识点。

## 1. setup：组件的入口

${BT}<script setup>${BT} 是 Composition API 的语法糖，顶层声明的变量和函数可以直接在模板中使用：

${F}vue
<script setup>
import { ref } from 'vue';

const count = ref(0);
function inc() {
  count.value++;
}
</script>

<template>
  <button @click="inc">{{ count }}</button>
</template>
${F}

## 2. ref vs reactive

这是最容易混淆的两个 API：

- **ref**：适用于基本类型，通过 ${BT}.value${BT} 访问，模板中自动解包
- **reactive**：适用于对象类型，直接访问属性

${F}js
import { ref, reactive } from 'vue';

const count = ref(0);
console.log(count.value); // 0

const state = reactive({ name: 'Tom', age: 18 });
state.age++; // 直接修改，无需 .value
${F}

**经验法则**：拿不准就用 ${BT}ref${BT}。reactive 对象解构后会失去响应性，而 ref 更不容易出错。

![ref vs reactive 对比](${img('Comparison of ref and reactive in Vue 3, two panels showing different data types, vibrant green and blue color scheme, tech diagram', 'landscape_4_3')})

## 3. computed 计算属性

${F}js
import { ref, computed } from 'vue';

const items = ref([1, 2, 3]);
const total = computed(() => items.value.reduce((a, b) => a + b, 0));
${F}

computed 有缓存，依赖不变时不会重复计算，这是它相比方法调用的最大优势。

## 4. watch 侦听器

${F}js
// 侦听 ref
watch(count, (newVal, oldVal) => {
  console.log('count changed:', oldVal, '->', newVal);
});

// 侦听 getter，深度侦听对象
watch(
  () => state.age,
  (age) => console.log('age:', age)
);

// 默认立即执行一次
watchEffect(() => console.log(count.value));
${F}

## 5. 组合式函数（Composables）

Composition API 最大的价值是 **逻辑复用**。把通用逻辑抽成以 ${BT}use${BT} 开头的函数：

${F}js
// useToggle.js
import { ref } from 'vue';

export function useToggle(initial = false) {
  const state = ref(initial);
  const toggle = () => { state.value = !state.value; };
  return { state, toggle };
}
${F}

组件中使用：

${F}js
const { state: visible, toggle } = useToggle();
${F}

![组合式函数复用](${img('Composable functions concept, reusable logic blocks connecting together, Vue green theme with modular components illustration', 'square')})

## 常见坑

1. **忘记 ${BT}.value${BT}**：ref 在脚本里必须通过 ${BT}.value${BT} 访问
2. **解构 props 失去响应性**：要用 ${BT}toRefs${BT} 包裹
3. **异步中修改响应式数据**：Vue 3 中这是允许的，但要注意组件卸载后的内存泄漏

## 小结

Composition API 让相关逻辑能够聚合在一起，而不是被 options 拆得四分五裂。配合 TypeScript 使用时，类型推断也远比 Options API 顺滑，推荐新项目直接采用。`,
    },
    {
      title: '彻底搞懂 JavaScript 事件循环（Event Loop）',
      slug: 'javascript-event-loop-deep-dive',
      category: 'frontend',
      type: 'note',
      tags: ['JavaScript'],
      viewCount: 3120, likeCount: 215,
      isFeatured: false,
      publishedAt: daysAgo(29),
      cover: img('Abstract visualization of JavaScript event loop, circular flow diagram with colorful neon arrows, call stack and task queue, yellow and electric blue tech theme'),
      summary: '用一张执行流程图讲清楚调用栈、任务队列、微任务与宏任务的执行顺序，附经典面试题解析。',
      content: `# 彻底搞懂 JavaScript 事件循环

JavaScript 是 **单线程** 语言，但它通过事件循环（Event Loop）实现了非阻塞异步执行。这是面试高频考点，也是理解异步代码的基础。

## 1. 核心概念

事件循环涉及三个角色：

- **调用栈（Call Stack）**：执行同步代码，后进先出
- **Web APIs**：浏览器提供的异步能力，如 setTimeout、DOM 事件、fetch
- **任务队列（Task Queue）**：存放异步回调，又细分为宏任务队列和微任务队列

## 2. 宏任务与微任务

| 类型 | 常见 API |
|------|----------|
| 宏任务（macrotask） | setTimeout、setInterval、I/O、UI 渲染 |
| 微任务（microtask） | Promise.then/catch/finally、queueMicrotask、MutationObserver |

**关键规则**：每执行完一个宏任务，都会清空所有微任务，然后才进行下一轮。

![宏任务与微任务队列](${img('Macrotask and microtask queue visualization, two parallel queues with colorful task icons, JavaScript event loop diagram, yellow and blue', 'landscape_4_3')})

## 3. 执行顺序

一次事件循环的流程：

1. 执行调用栈中的同步代码
2. 同步代码清空后，执行 **所有** 微任务
3. 执行一个宏任务
4. 再次清空微任务
5. 必要时进行 UI 渲染
6. 重复以上步骤

![事件循环执行流程](${img('Event loop execution flowchart, step by step process diagram with vibrant arrows, call stack and queue illustration, electric blue theme', 'square')})

## 4. 经典面试题

${F}js
console.log('1');

setTimeout(() => console.log('2'), 0);

Promise.resolve().then(() => {
  console.log('3');
}).then(() => {
  console.log('4');
});

console.log('5');
${F}

输出顺序是：

${F}text
1, 5, 3, 4, 2
${F}

解析：

1. 同步代码先输出 ${BT}1${BT} 和 ${BT}5${BT}
2. ${BT}setTimeout${BT} 回调进入宏任务队列
3. Promise 的第一个 then 进入微任务队列
4. 同步清空后执行微任务：输出 ${BT}3${BT}，返回值使第二个 then 入队并继续执行，输出 ${BT}4${BT}
5. 微任务清空后执行宏任务，输出 ${BT}2${BT}

## 5. async/await 本质

${BT}async/await${BT} 只是 Promise 的语法糖：

${F}js
async function foo() {
  console.log('A');
  await bar();
  console.log('B'); // 相当于 bar().then(() => console.log('B'))
}
${F}

注意：${BT}await${BT} 后面的代码相当于放进了 ${BT}.then${BT} 微任务中，而 async 函数中 ${BT}await${BT} 之前的代码是同步执行的。

## 6. 容易踩的坑

${F}js
// 微任务无限加入会导致宏任务饿死
function trap() {
  Promise.resolve().then(trap);
}
trap();
setTimeout(() => console.log('永远不会执行'), 0);
${F}

微任务队列如果持续自我繁殖，宏任务将永远得不到执行，页面也会卡死。

## 小结

记住一句话：**同步优先，微任务其次，宏任务最后，且每轮宏任务后清空微任务**。配合具体题目多画几次执行图，事件循环就不再是难点。`,
    },
    {
      title: 'CSS Flex 布局完全指南',
      slug: 'css-flex-layout-complete-guide',
      category: 'frontend',
      type: 'note',
      tags: ['CSS'],
      viewCount: 1890, likeCount: 98,
      publishedAt: daysAgo(25),
      cover: img('Colorful CSS Flexbox layout illustration, vibrant boxes aligned in different patterns, purple pink and blue colors, modern web design concept, geometric'),
      summary: '容器属性与项目属性全解：justify-content、align-items、flex-grow/shrink/basis，附常见布局实战代码。',
      content: `# CSS Flex 布局完全指南

Flex（弹性布局）是目前最常用的一维布局方案，掌握它可以解决 80% 的页面布局需求。

## 1. 基本概念

设置 ${BT}display: flex${BT} 后，元素成为 flex 容器，它的直接子元素成为 flex 项目：

- **主轴（main axis）**：由 ${BT}flex-direction${BT} 决定，默认水平方向
- **交叉轴（cross axis）**：与主轴垂直的方向

${F}css
.container {
  display: flex;
}
${F}

## 2. 容器属性

### flex-direction：主轴方向

${F}css
.container {
  flex-direction: row | row-reverse | column | column-reverse;
}
${F}

### justify-content：主轴对齐

${F}css
.container {
  justify-content: flex-start | flex-end | center
                 | space-between | space-around | space-evenly;
}
${F}

### align-items：交叉轴对齐

${F}css
.container {
  align-items: stretch | flex-start | flex-end | center | baseline;
}
${F}

### flex-wrap：是否换行

默认所有项目挤在一行。内容过多时需要：

${F}css
.container {
  flex-wrap: nowrap | wrap | wrap-reverse;
}
${F}

![Flex 容器属性](${img('CSS Flexbox container properties visualization, colorful boxes aligned in different patterns, justify-content and align-items demonstration, purple and pink', 'landscape_4_3')})

## 3. 项目属性

### flex-grow / flex-shrink / flex-basis

${F}css
.item {
  flex-grow: 1;    /* 有剩余空间时放大比例，默认 0 */
  flex-shrink: 1;  /* 空间不足时缩小比例，默认 1 */
  flex-basis: auto;/* 初始大小 */
}
${F}

缩写 ${BT}flex: 1${BT} 等价于 ${BT}flex: 1 1 0%${BT}，表示项目等分剩余空间。

### align-self：单独对齐

可以覆盖容器的 ${BT}align-items${BT}，让某个项目单独对齐：

${F}css
.item-special {
  align-self: flex-end;
}
${F}

![Flex 项目属性](${img('Flex item properties illustration, flex-grow shrink and basis concept, colorful geometric boxes resizing, modern web design', 'square')})

## 4. 实战：常见布局

### 水平垂直居中

${F}css
.parent {
  display: flex;
  justify-content: center;
  align-items: center;
}
${F}

### 经典三栏（两侧固定，中间自适应）

${F}html
<div class="layout">
  <aside>左</aside>
  <main>中</main>
  <aside>右</aside>
</div>
${F}

${F}css
.layout { display: flex; }
aside { width: 200px; }
main { flex: 1; }
${F}

### 等距卡片列表

${F}css
.cards {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
}
.card {
  flex: 1 1 240px;
}
${F}

## 5. gap 间距

以前用 margin 制造间距，还要处理首尾多余边距；现在直接用 ${BT}gap${BT}：

${F}css
.container {
  display: flex;
  gap: 12px; /* 行间距和列间距还可以分别设置：row-gap / column-gap */
}
${F}

## 小结

Flex 适合一维布局（一行或一列），二维网格布局则应选择 Grid。推荐在浏览器 DevTools 的 Flex 调试器中直观调整各项属性，学习效率更高。`,
    },
    {
      title: 'Pinia 状态管理实战指南',
      slug: 'pinia-state-management-practice',
      category: 'frontend',
      type: 'note',
      tags: ['Pinia', 'Vue 3'],
      viewCount: 980, likeCount: 54,
      publishedAt: daysAgo(21),
      cover: img('Abstract golden pineapple icon representing Pinia, state management data flow diagram, warm yellow and orange palette, modern tech illustration'),
      summary: 'Pinia 的 store 定义、state/getters/actions 用法，组件外调用 store 的注意事项与持久化方案。',
      content: `# Pinia 状态管理实战指南

Pinia 是 Vue 3 官方推荐的状态管理库，相比 Vuex，它的 API 更简洁，对 TypeScript 支持也更好。

## 1. 定义 Store

${F}js
// stores/counter.js
import { defineStore } from 'pinia';
import { ref, computed } from 'vue';

export const useCounterStore = defineStore('counter', () => {
  const count = ref(0);
  const double = computed(() => count.value * 2);

  function increment() {
    count.value++;
  }

  return { count, double, increment };
});
${F}

这种写法叫 **Setup Store**，和组件写法一致，是推荐方式。

![Pinia Store 架构](${img('Pinia store architecture diagram, golden pineapple logo with state getters and actions flow, warm yellow and orange tech illustration', 'landscape_4_3')})

## 2. 组件中使用

${F}vue
<script setup>
import { useCounterStore } from '@/stores/counter';

const store = useCounterStore();
</script>

<template>
  <p>{{ store.count }}</p>
  <p>{{ store.double }}</p>
  <button @click="store.increment()">+1</button>
</template>
${F}

需要解构时使用 ${BT}storeToRefs${BT} 保持响应性（方法可以直接解构）：

${F}js
import { storeToRefs } from 'pinia';
const { count, double } = storeToRefs(store);
const { increment } = store;
${F}

## 3. State 的修改与重置

Pinia 中可以直接修改 state（不需要 mutations）：

${F}js
store.count++;
store.$reset(); // 重置为初始状态
store.$patch({ count: 10 }); // 批量修改
${F}

## 4. Getters 传参

getter 本质是 computed，想传参可以返回一个函数：

${F}js
const getUserById = computed(() => (id) => users.value.find((u) => u.id === id));
${F}

注意：返回函数的 getter 不会缓存结果。

## 5. 组件外使用 Store

这是最常见的坑。Pinia 实例必须先被 app 安装后才能使用 store，所以在路由守卫等地方，要 **在函数内部调用** useStore：

${F}js
// ❌ 错误：模块加载时就调用，此时 pinia 可能还未安装
// const store = useUserStore();

// ✅ 正确
router.beforeEach((to) => {
  const store = useUserStore();
  if (to.meta.requiresAuth && !store.token) return '/login';
});
${F}

![组件外调用 Store](${img('Vue component tree with Pinia stores, data flowing between components, golden accent colors, state management concept', 'square')})

## 6. 持久化

刷新页面后 state 会丢失，可以借助插件 ${BT}pinia-plugin-persistedstate${BT} 自动同步到 localStorage：

${F}js
// stores/user.js
export const useUserStore = defineStore('user', () => {
  const token = ref('');
  return { token };
}, {
  persist: true, // 自动持久化
});
${F}

## 小结

Pinia 的核心就三件套：**state（数据）、getters（计算属性）、actions（方法）**。它去掉了 Vuex 中冗余的 mutations 概念，配合组合式 API 写起来非常顺畅。`,
    },
    {
      title: '用 Node.js + Express 搭建 RESTful API',
      slug: 'nodejs-express-restful-api',
      category: 'backend',
      type: 'note',
      tags: ['Node.js', 'Express'],
      viewCount: 1560, likeCount: 88,
      publishedAt: daysAgo(17),
      cover: img('Server and RESTful API illustration, colorful HTTP routes visualized as glowing connections, Node.js green theme, network architecture diagram, vibrant'),
      summary: '从零搭建结构清晰的 Express API：路由分层、中间件、统一响应格式、错误处理与 JWT 鉴权实践。',
      content: `# 用 Node.js + Express 搭建 RESTful API

本文记录一个结构清晰的 Express 后端项目是如何搭建的，也是本站后端的技术原型。

## 1. 项目结构

推荐按职责分层：

${F}text
src/
├── app.js              # express 实例与中间件
├── server.js           # 启动入口
├── config/             # 配置（数据库等）
├── routes/             # 路由
├── controllers/        # 控制器（业务逻辑）
├── models/             # 数据模型
├── middlewares/        # 自定义中间件
└── utils/              # 工具函数
${F}

![Express 项目结构](${img('Express project folder structure visualization, colorful file tree with routes controllers models, Node.js green theme, clean architecture', 'landscape_4_3')})

## 2. 创建应用

${F}js
// app.js
import express from 'express';
import cors from 'cors';
import routes from './routes/index.js';

const app = express();

app.use(cors());
app.use(express.json()); // 解析 JSON 请求体

app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api', routes);

export default app;
${F}

## 3. RESTful 路由设计

资源命名用名词复数，用 HTTP 方法表达动作：

${F}js
import { Router } from 'express';
const router = Router();

router.get('/articles', list);       // 文章列表
router.get('/articles/:id', detail); // 文章详情
router.post('/articles', create);    // 创建文章
router.put('/articles/:id', update); // 更新文章
router.delete('/articles/:id', remove); // 删除文章

export default router;
${F}

![RESTful 路由设计](${img('RESTful API endpoints illustration, HTTP methods GET POST PUT DELETE with colorful route connections, Node.js green and blue', 'square')})

## 4. 统一响应格式

约定所有接口返回 ${BT}code / data / message${BT} 结构，前端拦截器可以统一处理：

${F}js
// utils/helpers.js
export function success(res, data, message = 'ok') {
  res.json({ code: 0, data, message });
}

export function fail(res, message, httpStatus = 400) {
  res.status(httpStatus).json({ code: 1, data: null, message });
}
${F}

## 5. 统一错误处理

利用 Express 的错误中间件（四个参数的函数）集中处理异常：

${F}js
// middlewares/error.js
export function errorHandler(err, req, res, next) {
  console.error(err);
  res.status(err.status || 500).json({
    code: 1,
    data: null,
    message: err.message || '服务器内部错误',
  });
}
${F}

控制器中用 ${BT}try/catch${BT} 捕获错误并 ${BT}next(err)${BT} 交给它处理。

## 6. JWT 鉴权中间件

${F}js
// middlewares/auth.js
import jwt from 'jsonwebtoken';

export function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ code: 1, message: '未登录' });
  }
  try {
    req.user = jwt.verify(header.slice(7), process.env.JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ code: 1, message: 'token 已过期' });
  }
}
${F}

保护路由只需加上中间件：

${F}js
router.post('/articles', authenticate, create);
${F}

## 7. 登录签发 token

${F}js
const token = jwt.sign(
  { id: user.id, role: user.role },
  process.env.JWT_SECRET,
  { expiresIn: '7d' }
);
success(res, { token });
${F}

## 小结

一个好用的 Express 项目关键在于：**分层清晰、响应格式统一、错误集中处理**。在此基础上再接入数据库和参数校验，就具备生产项目的雏形了。`,
    },
    {
      title: 'MySQL 索引原理与 SQL 优化笔记',
      slug: 'mysql-index-and-sql-tuning',
      category: 'backend',
      type: 'note',
      tags: ['MySQL'],
      viewCount: 1340, likeCount: 76,
      publishedAt: daysAgo(14),
      cover: img('Database B+ tree index structure visualization, colorful tree diagram with orange and blue data nodes, performance optimization concept, tech illustration'),
      summary: 'B+ 树索引为什么快？何时索引失效？EXPLAIN 怎么看？一篇笔记整理 SQL 优化的核心要点。',
      content: `# MySQL 索引原理与 SQL 优化笔记

数据库查询慢，十有八九和索引有关。这篇笔记整理索引原理和常见优化手段。

## 1. 为什么需要索引

没有索引时，查询需要 **全表扫描**，逐行比对，时间复杂度接近 O(n)。索引就像书的目录，能让数据库快速定位数据。

## 2. B+ 树索引

InnoDB 引擎的索引底层是 **B+ 树**：

- 非叶子节点只存键值，一个磁盘页能存放更多键，树更矮
- 数据只存在叶子节点，查询性能稳定
- 叶子节点之间用双向链表连接，非常适合范围查询

![B+ 树索引结构](${img('B+ tree index structure diagram, colorful tree with data nodes and leaf pointers, database optimization concept, orange and blue', 'landscape_4_3')})

## 3. 聚簇索引与二级索引

- **聚簇索引**：叶子节点直接存放整行数据，InnoDB 的主键索引就是聚簇索引
- **二级索引**：叶子节点存放主键值。用二级索引查非索引列时，需要再拿主键回表查一次，称为 **回表**

覆盖索引（查询列都在索引中）可以避免回表，是重要的优化手段。

## 4. 索引失效的常见场景

${F}sql
-- 1. 对索引列做函数或运算
SELECT * FROM articles WHERE YEAR(created_at) = 2026;

-- 2. 模糊查询以 % 开头
SELECT * FROM articles WHERE title LIKE '%Vue%';

-- 3. 字符串不加引号（隐式类型转换）
SELECT * FROM users WHERE phone = 13800000000;

-- 4. 复合索引不满足最左前缀
-- 索引 (a, b, c)，只查 b 或 c 用不到索引
${F}

![索引失效场景](${img('Database index failure scenarios, warning signs on SQL queries, colorful debug illustration with red and orange alerts', 'square')})

## 5. EXPLAIN 执行计划

在 SQL 前加 ${BT}EXPLAIN${BT} 查看执行计划，重点关注：

- **type**：访问类型，从好到差依次为 ${BT}system > const > eq_ref > ref > range > index > ALL${BT}，出现 ALL 说明全表扫描
- **key**：实际使用的索引，为 NULL 表示没走索引
- **rows**：预估扫描行数，越小越好
- **Extra**：出现 ${BT}Using filesort${BT} 或 ${BT}Using temporary${BT} 需要警惕

## 6. 实用优化建议

1. 频繁作为 WHERE、JOIN、ORDER BY 条件的列建索引
2. 区分度低的列（如状态字段只有几个值）不适合单独建索引
3. 能用复合索引覆盖的查询，避免建多个单列索引
4. 分页深度翻页优化：

${F}sql
-- ❌ 偏移量很大时，前面的行也要扫描
SELECT * FROM articles ORDER BY id LIMIT 100000, 10;

-- ✅ 利用索引延迟关联
SELECT * FROM articles
WHERE id >= (SELECT id FROM articles ORDER BY id LIMIT 100000, 1)
ORDER BY id LIMIT 10;
${F}

## 小结

索引优化的核心思路：**先 EXPLAIN 定位问题，再确保查询走对索引、减少扫描行数和回表次数**。索引不是越多越好，它会降低写入速度并占用空间，需要权衡。`,
    },
    {
      title: 'HTTP 缓存机制详解',
      slug: 'http-caching-explained',
      category: 'cs-basics',
      type: 'note',
      tags: ['HTTP', '计算机基础'],
      viewCount: 1120, likeCount: 65,
      publishedAt: daysAgo(11),
      cover: img('HTTP caching mechanism flowchart, browser and server communication, cache layers with vibrant blue and green colors, network protocol illustration'),
      summary: '强缓存与协商缓存的区别、Cache-Control 指令、Etag/Last-Modified 工作流程，以及前端如何合理配置缓存策略。',
      content: `# HTTP 缓存机制详解

合理使用缓存可以减少网络请求、加快页面加载、减轻服务器压力。HTTP 缓存分为 **强缓存** 和 **协商缓存** 两类。

## 1. 强缓存：不询问直接用

命中强缓存时，浏览器直接使用本地副本，不发送任何请求（DevTools 中显示 200 from disk/memory cache）。

### Expires（HTTP/1.0）

响应头指定一个绝对过期时间。问题在于客户端时间可能不准，已基本被淘汰。

### Cache-Control（HTTP/1.1）

${F}http
Cache-Control: max-age=31536000
${F}

常见指令：

- **max-age**：缓存有效秒数，优先级高于 Expires
- **no-cache**：不是不缓存，而是每次使用前必须向服务器验证
- **no-store**：完全不缓存
- **public / private**：是否允许中间代理缓存

![强缓存机制](${img('HTTP strong caching mechanism, browser cache layers with colorful arrows, Cache-Control and Expires visualization, blue and green', 'landscape_4_3')})

## 2. 协商缓存：问一下服务器

强缓存过期后，浏览器携带验证标识询问服务器：资源没变就返回 **304 Not Modified**（无响应体，节省带宽）；变了则返回 200 和新资源。

### Last-Modified / If-Modified-Since

服务器返回资源最后修改时间，浏览器下次请求时带上 ${BT}If-Modified-Since${BT}。

缺点：精度只到秒；文件被改但内容没变也会失效。

### ETag / If-None-Match

服务器根据内容生成指纹（哈希），浏览器下次带上 ${BT}If-None-Match${BT}。内容不变则指纹不变，比 Last-Modified 更精确，优先级也更高。

![协商缓存流程](${img('HTTP conditional request flowchart, ETag and Last-Modified validation process, browser server communication diagram, vibrant blue', 'square')})

## 3. 完整流程图

${F}text
发起请求
  │
  ├─ 有缓存且未过期？──是──▶ 使用强缓存（200 from cache）
  │        │否
  │        ▼
  ├─ 携带 ETag/Last-Modified 询问服务器
  │        │
  │        ├─ 资源未变 ──▶ 304，使用本地缓存
  │        └─ 资源已变 ──▶ 200，下载新资源
${F}

## 4. 实战缓存策略

### 带哈希的静态资源（如 Vite 打包产物）

文件名包含内容哈希，内容变文件名才变，可以放心使用超长强缓存：

${F}http
Cache-Control: max-age=31536000, immutable
${F}

### HTML 入口文件

HTML 引用了带哈希的资源，必须保证它是最新的，使用协商缓存：

${F}http
Cache-Control: no-cache
${F}

### 用户隐私数据

${F}http
Cache-Control: no-store
${F}

## 5. 缓存与刷新方式

- **地址栏回车 / 链接跳转**：正常校验缓存
- **F5**：浏览器会带上协商验证，跳过强缓存
- **Ctrl + F5**：强制刷新，所有缓存全部忽略

## 小结

缓存策略一句话总结：**HTML 协商缓存，带哈希的静态资源长缓存，敏感数据不缓存**。理解强缓存与协商缓存的配合，是前端性能优化的必修课。`,
    },
    {
      title: '费曼学习法实战：如何真正学会一个知识点',
      slug: 'feynman-technique-in-practice',
      category: 'method',
      type: 'method',
      tags: ['费曼学习法'],
      viewCount: 2680, likeCount: 198,
      isFeatured: true,
      publishedAt: daysAgo(8),
      cover: img('Inspiring learning illustration, a teacher explaining concepts with colorful diagrams, chalkboard with equations, warm orange and teal colors, education concept'),
      summary: '费曼学习法的四个步骤与实操模板：如何通过"教"来检验"懂"，以及卡壳时该如何回炉重学。',
      content: `# 费曼学习法实战：如何真正学会一个知识点

"我看懂了"和"我学会了"之间，往往隔着一次合上书的复述。费曼学习法就是专门戳破"虚假熟练"的利器。

## 1. 核心理念

费曼学习法源自物理学家理查德·费曼的学习方式，核心只有一句话：

> **如果你不能用简单的语言把一个概念讲清楚，说明你还没有真正理解它。**

教，是最好的学。因为输出会强迫大脑完成提取、重组和简化，这些都是被动阅读无法提供的深度加工。

## 2. 四个步骤

### 第一步：选择一个概念

拿出一张纸，写下你要学习的概念名称。目标越具体越好，比如"JavaScript 闭包"，而不是"学好 JavaScript"。

### 第二步：讲给一个完全不懂的人听

假设听众是一个零基础的人（甚至是小学生），用最简单的语言、自己的话把概念讲出来。可以写下来，也可以出声讲。

关键约束：**不能用术语解释术语**。

### 第三步：识别卡壳的地方

讲的过程中，凡是出现这些信号的地方，就是理解的缺口：

- 讲到一半接不下去
- 只能用书上的原话，换个说法就不会
- 对方追问"为什么"时答不上来
- 不得不借助一堆专业名词撑场面

### 第四步：回炉重学，再讲一遍

回到原材料，针对卡壳的地方重新学习，然后用更简单的语言再讲，直到整个解释顺畅、无跳跃。如此往复。

![费曼四步法](${img('Four steps of Feynman technique illustrated, concept teaching identification gap relearning, colorful numbered steps, warm orange and teal', 'landscape_4_3')})

## 3. 我的实操模板

学完一个技术知识点后，我会按这个结构写笔记：

${F}markdown
## 一句话解释
（不超过 30 字，说明它是什么）

## 生活类比
（用日常事物打比方）

## 它解决了什么问题
（没有它之前会怎样）

## 最小示例
（一段能跑起来的代码）

## 常见误区
（我自己踩过的坑）
${F}

以"闭包"为例，一句话解释可以是：**函数记住了它出生时周围的变量**。能写出这句话，比背十遍"函数和词法环境的组合"更能说明你懂了。

![学习笔记模板](${img('Study notes template structure, organized sections with colorful headers, learning notebook concept, warm orange tones', 'square')})

## 4. 没有听众怎么办

- **写公开博客**：读者就是你的听众，本站存在的意义之一
- **对空气/玩偶讲**：出声和默读的提取强度完全不同
- **学习小组互讲**：找一个学习伙伴互相讲解
- **录语音**：回听时会明显发现逻辑断裂处

## 5. 注意事项

1. 费曼学习法不是万能的：它检验和巩固理解，但不能替代必要的重复练习（比如算法题、肌肉记忆类技能）
2. 不要追求一次完美，卡壳本身就是收获——它精准定位了薄弱点
3. 类比要谨慎：类比能帮助入门，但任何类比都有失效的边界，最终要回到精确定义

## 小结

学习的幻觉来自"识别"（看得懂），真正的掌握需要"提取"（讲得出）。下次学完新东西，先别急着划下一项任务，合上资料试着讲五分钟——你会立刻知道自己到底懂没懂。`,
    },
    {
      title: '间隔重复：对抗遗忘的科学方法',
      slug: 'spaced-repetition-not-dont-forget',
      category: 'method',
      type: 'method',
      tags: ['间隔重复'],
      viewCount: 1450, likeCount: 92,
      publishedAt: daysAgo(5),
      cover: img('Spaced repetition timeline visualization, memory retention curve graph, colorful expanding intervals over time, blue and purple gradient, cognitive science illustration'),
      summary: '艾宾浩斯遗忘曲线告诉我们什么？Anki 等间隔重复软件如何安排复习？以及如何设计自己的复习节奏。',
      content: `# 间隔重复：对抗遗忘的科学方法

学了就忘，不是因为你笨，而是大脑的默认设置。好在认知科学给出了一个经过验证的对策：间隔重复（Spaced Repetition）。

## 1. 遗忘曲线

19 世纪心理学家艾宾浩斯通过实验发现：遗忘在学习之后立即开始，而且 **先快后慢**。一天之内，大部分无意义信息就会被遗忘。

但他同时发现：每次重新学习，遗忘的速度都会变慢，记忆保持得更久。

![遗忘曲线](${img('Ebbinghaus forgetting curve graph, memory retention declining over time with colorful wave, blue and purple gradient, cognitive science', 'landscape_4_3')})

## 2. 为什么间隔比集中有效

考前突击能应付明天的考试，但一周后所剩无几。这涉及两个概念：

- **集中练习（massed practice）**：短时间反复，短期表现好，长期留存差
- **间隔练习（spaced practice）**：拉开时间复习，当下感觉更费劲，但长期记忆牢固

间隔期间产生的"适度遗忘"反而是好事：重新提取时付出的努力，会加深记忆痕迹。

## 3. 最佳复习时机

理论上的最佳复习点是 **即将遗忘但还没完全遗忘的时候**。常见的节奏：

${F}text
学习后：1 天 → 3 天 → 7 天 → 16 天 → 35 天
${F}

每次成功回忆，下一个间隔就可以拉长；如果回忆失败，间隔缩短。这个调度正是 Anki 等软件自动完成的事。

## 4. Anki 实战

Anki 是最流行的间隔重复软件，核心是一张张问答卡片：

- **正面**：问题（如"什么是 JavaScript 闭包？"）
- **背面**：答案（一句话 + 最小代码示例）

使用要点：

1. **卡片要小**：一张卡只考一个知识点。塞满一屏的卡片等于没有拆分
2. **自己制作**：制卡本身就是一次主动加工，比下载别人的牌组效果好
3. **坚持每日清账**：Anki 每天安排到期卡片，二十分钟左右即可
4. **诚实打分**：看到答案觉得"有点印象"应该选"困难"，自我欺骗只会让卡片越积越多

![Anki 卡片界面](${img('Anki flashcard software interface, colorful question and answer cards, spaced repetition scheduler, blue and white UI', 'square')})

## 5. 不适合间隔重复的内容

- 需要整体理解、融会贯通的复杂主题（如系统设计）——更适合费曼讲解和项目实践
- 纯肌肉记忆技能（打字、乐器指法）——需要的是刻意练习
- 一次性使用的信息——不值得制卡

Anki 最适合 **事实性、可拆分、需要长期记住** 的知识：外语单词、API 用法、概念定义、医学法条等。

## 6. 低成本替代方案

不想用软件，可以用日历手动安排复习：

1. 学习当天做笔记并标记复习日期
2. 到期日打开笔记，先尝试默写要点，再对照
3. 记住了就把下一次间隔拉长，没记住就缩短

## 小结

对抗遗忘的公式：**主动回忆 + 逐渐拉长间隔**。把复习交给节奏而不是感觉，三个月后你会感谢现在每天多花的十五分钟。`,
    },
    {
      title: '如何流畅阅读英文技术文档',
      slug: 'reading-english-tech-docs',
      category: 'language',
      type: 'note',
      tags: ['英语'],
      viewCount: 870, likeCount: 41,
      publishedAt: daysAgo(4),
      cover: img('Reading English technical documentation, open book with colorful code snippets, language learning concept, warm yellow and blue colors, digital illustration'),
      summary: '技术英语没有那么难：文档的常见结构、高频词汇、查词策略，以及从"逐句翻译"到"直接理解"的进阶路径。',
      content: `# 如何流畅阅读英文技术文档

最前沿的技术资料几乎都是英文的，等翻译往往意味着落后半年。但好消息是：**技术英语可能是最容易读的英语**。

## 1. 为什么技术文档反而好读

- 句式规整：文档多用祈使句和简单句，很少有文学性的长难句
- 词汇封闭：技术高频词就那么多，重复出现率极高
- 你有知识背景：熟悉技术概念后，很多词猜都猜得到意思
- 代码是世界语言：示例代码承担了一半的解释功能

## 2. 技术文档的典型结构

官方文档通常遵循固定套路，熟悉后可以跳读：

- **Getting Started / Quick Start**：快速上手，初学者必看
- **Guide / Core Concepts**：核心概念，系统学习的主体
- **API Reference**：接口手册，需要时查阅，不用通读
- **Examples / Recipes**：实战示例
- **FAQ / Troubleshooting**：常见问题，遇到报错时来这里找

读文档前先想清楚目的：是入门、解决具体问题，还是查阅 API？目的不同，读法完全不同。

## 3. 高频"文档词汇"

这些词在技术文档里反复出现，记住它们阅读体验立刻提升：

${F}text
declare    声明
assign     赋值
invoke     调用
render     渲染
mutate     修改（使变化）
persist    持久化
deprecate  废弃（不推荐使用）
under the hood  底层、内部原理
out of the box  开箱即用
trade-off  权衡
boilerplate 样板代码
fallback   兜底方案
${F}

![技术文档高频词汇](${img('English technical vocabulary list visualization, colorful word cards with translations, language learning concept, warm yellow and blue', 'landscape_4_3')})

## 4. 查词策略

### 初学者：每篇控制查词数量

遇到生词先根据上下文和代码猜，不影响理解就跳过。一页查三五个关键词即可，每词必查会把阅读撕成碎片。

### 工具推荐

- **沉浸式翻译**：双语对照浏览器插件，入门期神器
- **沙拉查词 / 欧路词典**：鼠标取词，自动生词本
- **GitHub 上的中文翻译项目**：入门时先读中文建立框架，再回头读英文原文

### 进阶：英英理解

尝试用英文释义理解词汇，比如 ${BT}deprecate: to mark something as outdated and not recommended${BT}。翻译这层中转消失后，阅读速度会有质的飞跃。

![查词策略](${img('Dictionary lookup strategy illustration, magnifying glass on English text, translation tools concept, warm yellow and green', 'square')})

## 5. 进阶训练路径

1. **第一阶段**：双语对照读，读 5~10 篇高质量文档
2. **第二阶段**：纯英文阅读，只查关键词，每周 2 篇
3. **第三阶段**：读完用英文做笔记 / 给开源项目提英文 Issue
4. **第四阶段**：直接看英文视频、听英文 Podcast

配套词汇可以用 Anki 间隔重复（参见《间隔重复：对抗遗忘的科学方法》）。

## 6. 一个心理误区

很多人觉得"要先学好语法才能读英文"，于是去啃语法书，半年后还是不敢打开文档。真相是：**阅读能力是读出来的，不是准备出来的**。以你现在的水平，打开 Vue 或 Vite 的官方文档，第一页就能读懂大半。

## 小结

读英文技术文档 = 技术理解 × 语言能力，而技术理解你已经有了。从今天起把默认文档语言切成英文，痛苦两三周，之后就是一马平川。`,
    },
    {
      title: '考研复盘：我的一年备考时间线',
      slug: 'postgraduate-exam-retrospect',
      category: 'exam',
      type: 'review',
      tags: ['考研'],
      viewCount: 2210, likeCount: 174,
      publishedAt: daysAgo(2),
      cover: img('Study desk with colorful books, calendar timeline planning, exam preparation journey, motivational warm scene with orange and teal tones, student journey'),
      summary: '从择校到初试的完整时间线、各科复习安排、踩过的坑与心态管理，写给正在或准备考研的后来人。',
      content: `# 考研复盘：我的一年备考时间线

上岸后一直想写一份完整复盘，既是对自己一年的交代，也希望后来人少走弯路。本文按时间线展开。

## 1. 总体时间线

${F}text
1-2 月   择校 + 搜集资料 + 数学英语起步
3-6 月   基础阶段：数学一轮、英语单词长难句、专业课通读
7-8 月   强化阶段（暑假是黄金期）：大量刷题
9-10 月  提高阶段：真题、政治启动、报名
11-12 月 冲刺阶段：模拟、背诵、查漏补缺
${F}

![备考时间线](${img('One year exam preparation timeline, monthly milestones from January to December, colorful calendar journey, orange and teal motivational', 'landscape_4_3')})

## 2. 择校（1-2 月）

择校的重要性不亚于努力。我的原则：

- 先评估自身基础和能投入的时间，再定目标层次
- 查清目标院校的 **报录比、复录比、专业课是否压分、是否保护一志愿**
- 关注近年分数线趋势，别只看一年的数据
- 选定后就别反复刷择校帖，内耗最伤节奏

## 3. 数学

- **基础阶段（3-6 月）**：跟一位老师过完基础课，配合基础习题，重在概念，不追求难题
- **强化阶段（7-9 月）**：强化讲义刷两轮，建立题型框架
- **真题阶段（10-11 月）**：近 20 年真题按套卷计时做，错题二刷
- **冲刺（12 月）**：模拟卷保持手感，回归基础公式

最大的教训：**不要只看课不动手**。看课最轻松，会产生"我会了"的幻觉，一做题就现形。

![数学复习](${img('Mathematics study scene with formulas and graphs, colorful equation chalkboard, exam preparation warm scene, orange and blue', 'square')})

## 4. 英语

- 单词从第一天背到最后一天，用 App 间隔重复，每天 30-40 分钟
- 暑期前搞定长难句，之后直接上阅读真题
- 真题阅读精刷：逐句翻译、分析错误选项套路，近十年阅读值得做两遍
- 作文 10 月开始，整理自己的模板并动笔写，不要临场现编

## 5. 政治

- 8-9 月启动即可，强化课配选择题练习
- 选择题是拉开差距的关键，冲刺阶段各家模拟卷的选择题都刷一遍
- 大题 12 月跟紧背诵资料，性价比最高的策略

## 6. 专业课

- 尽早拿到 **指定教材、历年真题、学长学姐笔记**，信息差在专业课上影响最大
- 先通读建立框架，再按真题高频考点反复背诵
- 文科类专业背诵轮次至少 4-5 轮，背了忘是正常的，间隔重复即可
- 考前一定要模拟一次完整 3 小时，训练时间分配和手速

## 7. 作息与心态

- 固定作息比拼时长重要：我保持每天 8-9 小时有效学习，每周休半天
- 远离两类内容：制造焦虑的公众号、"别人复习多快"的小道消息
- 9-10 月弃考情绪高发期，允许自己低落，但第二天照常坐下
- 运动是最好的减压方式，每天半小时，后期拼的是体力

## 8. 踩坑清单

1. 资料贪多：每科跟好一位老师、一套书，反复吃透胜过走马观花
2. 计划过满：计划永远完不成会持续打击信心，按周计划留 20% 弹性
3. 忽视错题本：错题不二刷等于没做
4. 不模拟：考场上时间失控的人远比想象中多

## 小结

考研是一场信息战、方法战，最后才是疲劳战。方向对、节奏稳、能坚持，就已经超过了大部分对手。祝每一个认真备考的人，都能收到那句"拟录取"。`,
    },
    {
      title: 'VS Code 效率提升技巧大全',
      slug: 'vscode-productivity-tips',
      category: 'tools',
      type: 'note',
      tags: ['VS Code', 'Git'],
      viewCount: 1670, likeCount: 103,
      publishedAt: daysAgo(0),
      cover: img('VS Code editor interface with colorful syntax highlighting, keyboard shortcuts visualized as glowing keys, blue and orange tech theme, productivity tools illustration'),
      summary: '必会快捷键、多光标编辑、代码片段、实用插件推荐与 Git 工作流集成，让你的 VS Code 越用越顺手。',
      content: `# VS Code 效率提升技巧大全

工欲善其事，必先利其器。整理了我日常高频使用的 VS Code 技巧，每一条都能实实在在省下时间。

## 1. 必会快捷键

### 通用导航

${F}text
Ctrl + P          快速打开文件（最高频快捷键）
Ctrl + Shift + P  命令面板，所有命令都能搜
Ctrl + G          跳转到指定行
Ctrl + Shift + O  当前文件内跳转到符号（函数/变量）
Ctrl + Tab        在打开的文件间切换
${F}

### 编辑

${F}text
Ctrl + D          选中下一个相同内容（多光标编辑神器）
Ctrl + Shift + L  选中所有相同内容
Alt + ↑ / ↓       上下移动当前行
Shift + Alt + ↓   向下复制当前行
Ctrl + /          切换行注释
Alt + Shift + A   切换块注释
Ctrl + Enter      在下方插入新行（不用把光标移到行尾）
${F}

多光标编辑是 VS Code 最强大的能力之一：配合 ${BT}Ctrl + D${BT} 批量修改变量名、批量加引号，效率是逐行修改的十倍。

![快捷键速查](${img('Keyboard shortcuts visualization, glowing keys with colorful shortcuts labels, VS Code productivity theme, blue and orange', 'landscape_4_3')})

## 2. 代码片段（Snippets）

把重复出现的代码模板做成片段，输入几个字符就能展开：

${F}json
// 配置方式：Ctrl+Shift+P → Configure User Snippets
{
  "Vue script setup": {
    "prefix": "vsetup",
    "body": [
      "<script setup>",
      "import { ref } from 'vue';",
      "$0",
      "</script>"
    ]
  }
}
${F}

## 3. 内置 Git

左侧源代码管理面板可以完成日常 90% 的 Git 操作：

- 暂存单行/单块代码（Stage Selected Ranges），避免 ${BT}git add .${BT} 一锅端
- 行号左侧的颜色条直观显示增删改
- 内置差异对比，拖拽即可解决冲突
- 底部状态栏一键切换分支

配合终端使用：复杂操作（rebase、stash）还是命令行更可靠。

![内置 Git 面板](${img('Git version control integration in editor, colorful branch and commit visualization, source control panel, blue and green', 'square')})

## 4. 实用插件推荐

| 插件 | 作用 |
|------|------|
| Vue - Official | Vue 3 语言支持（Volar） |
| ESLint | 代码检查与自动修复 |
| Prettier | 代码格式化 |
| GitLens | 显示每行代码的作者与提交信息 |
| Tailwind CSS IntelliSense | Tailwind 类名自动补全 |
| Error Lens | 错误信息直接内联显示 |
| Path Intellisense | 文件路径补全 |

插件装多了会拖慢启动速度，按实际需要安装，并定期清理。

## 5. 其他提效细节

1. **${BT}.vscode/settings.json${BT}**：把格式化、保存自动修复等配置随项目共享，团队协作时风格统一
2. **工作区（Workspace）**：多文件夹项目保存为工作区，一键恢复布局
3. **Zen 模式**（${BT}Ctrl + K, Z${BT}）：隐藏一切干扰，专注写代码
4. **终端分屏**：${BT}Ctrl + Shift + 5${BT}，前端服务、后端服务、Git 各占一栏
5. **Emmet**：内置支持，输入 ${BT}!${BT} 回车直接生成 HTML 骨架，${BT}.container>ul>li*3${BT} 这种缩写能生成整段结构

## 小结

效率工具的学习原则是 **按需取用**：不必一次背下所有快捷键，每当你发现自己在重复某个操作时，花 30 秒查一下有没有更快的方式。一年下来，这些几秒的节省会累积成可观的差距。`,
    },
    {
      title: '《深度工作》读书笔记：专注力是这个时代的稀缺资源',
      slug: 'deep-work-reading-notes',
      category: 'reading',
      type: 'note',
      tags: ['读书笔记'],
      viewCount: 760, likeCount: 45,
      publishedAt: daysAgo(1),
      cover: img('Deep focus work scene, person concentrating at a clean desk with books and coffee, warm amber lighting, minimalist illustration with deep blue and gold tones, focus concept'),
      summary: '什么是深度工作？为什么在网络工具时代它越来越稀缺又越来越有价值？附四种深度模式与我实践后的具体做法。',
      content: `# 《深度工作》读书笔记

> 书名：《深度工作：如何有效使用每一点脑力》
> 作者：卡尔·纽波特（Cal Newport）

这本书解决了我长期以来的一个困惑：为什么坐在桌前一整天，却感觉什么都没干成？

## 1. 核心观点

作者把工作分为两类：

- **深度工作（Deep Work）**：在无干扰的状态下专注进行认知要求高的工作，能把能力推向极限、创造新价值且难以复制
- **浮浅工作（Shallow Work）**：认知要求不高的事务性工作，如回复邮件、无意义的会议、刷消息

核心论断：

> **深度工作的能力日益稀缺，而同时它在经济中的价值日益提升。因此，少数能够培养并掌握这种能力的人将会脱颖而出。**

知识工作者一边被即时通讯和会议切割成碎片，一边被要求产出创造性成果——这本身就是矛盾的。

## 2. 为什么深度工作变难了

- 随时在线的工具文化：消息默认需要秒回
- 以"忙碌"衡量产出：回复邮件和开会让人看起来很努力
- 最小阻力原则：大脑会本能选择更轻松的浮浅任务
- 注意力残留：每切换一次任务，一部分注意力会残留在上一件事上

![深度 vs 浮浅工作](${img('Modern workplace distractions illustration, notifications and messages fragmenting attention, contrasting focused vs distracted, amber and blue', 'landscape_4_3')})

## 3. 四种深度模式

作者介绍了适合不同人群的四种模式：

1. **禁欲模式**：长期隔绝外界，适合专职创作者，常人难及
2. **双峰模式**：把时间分成大块，一段深度闭关，一段处理俗务
3. **节奏模式**：每天固定时段深度工作（如每天清晨 3 小时），形成仪式感
4. **记者模式**：随时见缝插针进入深度状态，需要训练，不适合新手

我实践下来，**节奏模式对上班族最友好**：固定早起的两小时，雷打不动地用在最难的任务上。

![四种深度工作模式](${img('Four deep work patterns visualization, different schedule blocks for focus, colorful time management diagrams, deep blue and gold', 'square')})

## 4. 实践方法

### 仪式化

深度工作不是靠意志力硬撑，而要设计固定流程：在哪工作、工作多久、如何收尾、期间断网，都提前定好。

### 拥抱无聊

专注力像肌肉，而刷手机是在持续训练"分心"。可以刻意练习：排队时不掏手机、走路时不听播客，让大脑习惯没有刺激的时刻。

### 罗斯福式训练

设定一个紧迫但合理的截止时间，高强度冲刺完成任务，强迫自己保持极高专注度。

### 停工仪式

每天工作结束时，用固定仪式收尾：核对明日计划、清空未决事项，然后告诉自己"停工完成"。带着未闭合的任务，晚上也无法真正休息。

### 审视网络工具

对每个工具问一个问题：**它对我做成功核心事情的实质收益，是否大于它带来的注意力损耗？** 不是"有没有用"，而是"是不是核心利器"。按这个标准，大部分 App 和群消息都可以砍掉。

## 5. 我的实践清单

- 手机充电移出卧室，清晨前两小时不看消息
- 深度时段使用番茄钟 + 网站拦截，断网写作
- 每天只在固定两个时间批量处理消息
- 每周复盘：深度时长有多少？被什么打断最多？
- 给学习任务定义明确的产出（一篇笔记、一段可运行代码），而不是"看两小时书"

## 6. 一点反思

这本书也有争议：作者本人是终身教授，其经验对需要大量协作的岗位未必完全适用。但它的核心提醒对所有人都成立——**注意力是你最宝贵的资产，而你正在免费把它批发给各种应用。**

## 小结

在这个鼓励分心的时代，能够长时间专注于一件难事，本身就构成了竞争壁垒。与其追逐更多时间管理技巧，不如先保护好每天那两小时不被打扰的深度时刻。`,
    },
  ];

  const articleMap = {};
  for (const def of articleDefs) {
    const { tags, category, ...rest } = def;
    const [article, created] = await Article.findOrCreate({
      where: { slug: def.slug },
      defaults: {
        ...rest,
        userId: admin.id,
        categoryId: catMap[category].id,
        status: 'published',
        readingTime: Math.max(1, Math.round(def.content.length / 450)),
      },
    });
    if (!created) {
      await article.update({
        ...rest,
        userId: admin.id,
        categoryId: catMap[category].id,
        status: 'published',
        readingTime: Math.max(1, Math.round(def.content.length / 450)),
      });
    }
    if (tags?.length) {
      await article.setTags(tags.map((t) => tagMap[t]));
    }
    articleMap[def.slug] = article;
  }
  console.log(`✅ 文章创建完成（共 ${articleDefs.length} 篇）`);

  // ============ 5. 评论 ============
  const commentDefs = [
    { article: 'welcome-to-learning-blog', content: '新站打卡，界面很清爽，期待后续更多内容！' },
    { article: 'vue3-composition-api-study-notes', content: 'ref 和 reactive 的区别终于搞懂了，这篇笔记帮了大忙。' },
    { article: 'javascript-event-loop-deep-dive', content: '微任务和宏任务那段讲得太清楚了，已收藏，面试前再看一遍。' },
    { article: 'feynman-technique-in-practice', content: '试着给室友讲了一遍，卡壳的地方果然就是没懂透的地方，方法很神奇。' },
  ];
  for (const c of commentDefs) {
    const article = articleMap[c.article];
    const exists = await Comment.findOne({
      where: { articleId: article.id, userId: demoUser.id },
    });
    if (!exists) {
      await Comment.create({
        articleId: article.id, userId: demoUser.id,
        content: c.content, status: 'approved',
      });
      article.commentCount = (article.commentCount || 0) + 1;
      await article.save();
    }
  }
  console.log('✅ 评论创建完成');

  // ============ 6. 学习路线 ============
  const ids = (slugs) => slugs.map((s) => articleMap[s].id);
  const roadmapDefs = [
    {
      title: '前端工程师成长路线 2026',
      slug: 'frontend-2024',
      description: '从 HTML/CSS 基础到 Vue 3 工程化的完整进阶路径，适合零基础入门。',
      difficulty: 'beginner',
      cover: img('Frontend developer roadmap, journey from HTML to Vue, colorful path with milestones, blue green and orange, modern tech illustration'),
      nodes: [
        { title: 'HTML 与 CSS 基础', description: '掌握页面结构、盒模型与 Flex 布局', duration: '约 3 周', articleIds: ids(['css-flex-layout-complete-guide']) },
        { title: 'JavaScript 核心', description: '语法基础、异步编程与事件循环', duration: '约 6 周', articleIds: ids(['javascript-event-loop-deep-dive']) },
        { title: 'Vue 3 框架', description: 'Composition API、状态管理与路由', duration: '约 5 周', articleIds: ids(['vue3-composition-api-study-notes', 'pinia-state-management-practice']) },
        { title: 'TypeScript 与工程化', description: '类型系统、Vite、ESLint 与 CI/CD', duration: '约 4 周', articleIds: [] },
        { title: 'Node.js 服务端基础', description: '了解后端是如何工作的，走向全栈', duration: '约 4 周', articleIds: ids(['nodejs-express-restful-api']) },
      ],
    },
    {
      title: '后端开发入门路线',
      slug: 'backend-getting-started',
      description: '从 HTTP 协议到 Node.js 服务开发，再到数据库设计的后端入门路径。',
      difficulty: 'intermediate',
      cover: img('Backend developer roadmap, server architecture journey, colorful milestones from HTTP to database, green and blue tech illustration'),
      nodes: [
        { title: 'HTTP 与 Web 基础', description: '请求响应模型、状态码与缓存机制', duration: '约 2 周', articleIds: ids(['http-caching-explained']) },
        { title: 'Node.js 服务开发', description: 'Express 框架、中间件与 RESTful API', duration: '约 5 周', articleIds: ids(['nodejs-express-restful-api']) },
        { title: '数据库与 SQL', description: '索引原理、查询优化与数据建模', duration: '约 4 周', articleIds: ids(['mysql-index-and-sql-tuning']) },
        { title: '鉴权与安全', description: 'JWT、密码哈希与常见 Web 漏洞防护', duration: '约 3 周', articleIds: ids(['nodejs-express-restful-api']) },
        { title: '部署与运维基础', description: '进程管理、反向代理与日志监控', duration: '约 2 周', articleIds: [] },
      ],
    },
    {
      title: '自学计算机科学路线',
      slug: 'self-taught-cs',
      description: '补齐科班核心知识：网络、操作系统、数据库与算法，适合转行者系统补课。',
      difficulty: 'advanced',
      cover: img('Computer science self-study roadmap, knowledge tree with colorful branches, network OS database algorithms, vibrant purple and blue'),
      nodes: [
        { title: '计算机网络', description: 'TCP/IP、HTTP/HTTPS 与网络分层模型', duration: '约 6 周', articleIds: ids(['http-caching-explained']) },
        { title: '数据结构与算法', description: '线性表、树、图与常见算法范式', duration: '约 10 周', articleIds: [] },
        { title: '操作系统', description: '进程线程、内存管理与文件系统', duration: '约 8 周', articleIds: [] },
        { title: '数据库系统', description: '存储引擎、事务隔离与索引实现', duration: '约 6 周', articleIds: ids(['mysql-index-and-sql-tuning']) },
      ],
    },
    {
      title: '大学英语四级通关路线',
      slug: 'cet4-passing-roadmap',
      description: '从词汇积累到真题冲刺的四级备考路径，目标 425 分稳过线。',
      difficulty: 'beginner',
      cover: img('English vocabulary exam preparation roadmap, books checklist and flag milestone, bright orange and blue cheerful study illustration'),
      nodes: [
        { title: '词汇积累', description: '高频词优先，用间隔重复对抗遗忘', duration: '约 3 周', articleIds: ids(['spaced-repetition-not-dont-forget']) },
        { title: '听力专项', description: '预读选项、精听真题、重视转折词', duration: '约 2 周', articleIds: [] },
        { title: '阅读专项', description: '定位、同义替换与长篇匹配技巧', duration: '约 2 周', articleIds: [] },
        { title: '写作与翻译', description: '三段式模板与常用表达积累', duration: '约 1 周', articleIds: [] },
        { title: '真题冲刺', description: '严格计时模考，逐题复盘错因', duration: '约 2 周', articleIds: ids(['reading-english-tech-docs']) },
      ],
    },
    {
      title: 'AI 辅助高效学习路线',
      slug: 'ai-assisted-learning',
      description: '把大模型变成你的私人教练：提问、纠错、复盘的完整学习工作流。',
      difficulty: 'intermediate',
      cover: img('AI assistant helping human learning, chatbot and glowing brain hologram, purple and cyan futuristic education illustration'),
      nodes: [
        { title: '费曼学习法', description: '用输出倒逼输入，讲得清楚才算学会', duration: '约 1 周', articleIds: ids(['feynman-technique-in-practice']) },
        { title: '间隔重复记忆', description: '科学安排复习节奏，对抗遗忘曲线', duration: '约 1 周', articleIds: ids(['spaced-repetition-not-dont-forget']) },
        { title: '深度专注训练', description: '远离干扰源，进入深度工作状态', duration: '约 2 周', articleIds: ids(['deep-work-reading-notes']) },
        { title: '效率工具链', description: '编辑器与效率软件的进阶用法', duration: '约 1 周', articleIds: ids(['vscode-productivity-tips']) },
      ],
    },
    {
      title: '考研全程备考路线',
      slug: 'postgraduate-full-journey',
      description: '从择校到复试的全年规划：基础、强化、冲刺三阶段稳步推进。',
      difficulty: 'advanced',
      cover: img('Postgraduate exam preparation journey, mountain climbing to summit flag at sunrise, warm orange and purple gradient illustration'),
      nodes: [
        { title: '择校与规划', description: '确定目标院校，制定全年复习计划', duration: '约 2 周', articleIds: ids(['postgraduate-exam-retrospect']) },
        { title: '基础阶段', description: '英语词汇 + 数学教材 + 专业课一轮', duration: '约 12 周', articleIds: [] },
        { title: '强化阶段', description: '真题训练与错题本建设', duration: '约 12 周', articleIds: ids(['feynman-technique-in-practice']) },
        { title: '冲刺阶段', description: '全真模考、政治背诵与作文模板', duration: '约 8 周', articleIds: ids(['spaced-repetition-not-dont-forget']) },
        { title: '复试准备', description: '专业面试、英语口语与简历打磨', duration: '约 3 周', articleIds: [] },
      ],
    },
  ];

  for (const def of roadmapDefs) {
    const [roadmap, created] = await Roadmap.findOrCreate({
      where: { slug: def.slug },
      defaults: { ...def, status: 'published' },
    });
    if (!created) await roadmap.update({ ...def, status: 'published' });
  }
  console.log('✅ 学习路线创建完成');

  // ============ 7. 资源 ============
  const resourceDefs = [
    { name: 'Vue 3 官方文档', type: 'website', description: '最权威的 Vue 3 学习资料，示例质量极高', url: 'https://vuejs.org/', rating: 5, cover: img('Vue.js official documentation, green logo on clean white background, modern web framework branding', 'square') },
    { name: 'MDN Web Docs', type: 'website', description: 'Web 技术百科全书，前端必备书签', url: 'https://developer.mozilla.org/', rating: 5, cover: img('MDN Web Docs logo style, blue and white documentation concept, web technology encyclopedia illustration', 'square') },
    { name: 'Vite 官方文档', type: 'website', description: '新一代构建工具，文档清晰友好', url: 'https://vitejs.dev/', rating: 4.9, cover: img('Vite build tool logo, purple and yellow lightning speed concept, modern web development tool', 'square') },
    { name: 'Node.js 官方文档', type: 'website', description: 'Node.js API 权威参考', url: 'https://nodejs.org/docs', rating: 4.8, cover: img('Node.js green logo, server-side JavaScript concept, green hexagon with tech illustration', 'square') },
    { name: 'JavaScript 高级程序设计（第4版）', type: 'book', description: '俗称"红宝书"，系统学习 JavaScript 的经典教材', url: 'https://book.douban.com/subject/35175321/', rating: 4.9, cover: img('JavaScript programming book, red book cover style, classic programming textbook illustration', 'square') },
    { name: 'freeCodeCamp', type: 'course', description: '免费的交互式编程课程，适合零基础入门', url: 'https://www.freecodecamp.org/', rating: 4.8, cover: img('freeCodeCamp logo style, campfire and coding concept, warm orange flames, free education illustration', 'square') },
    { name: 'Anki', type: 'tool', description: '强大的间隔重复记忆软件，对抗遗忘', url: 'https://apps.ankiweb.net/', rating: 4.7, cover: img('Anki spaced repetition software, memory cards concept, blue and white flashcard illustration', 'square') },
    { name: 'Notion', type: 'tool', description: '一体化笔记与知识管理工具', url: 'https://www.notion.so/', rating: 4.5, cover: img('Notion app logo style, all-in-one workspace concept, black and white minimalist illustration', 'square') },
    { name: 'GitHub Skills', type: 'course', description: '通过交互式任务学习 Git 与 GitHub', url: 'https://skills.github.com/', rating: 4.5, cover: img('GitHub learning skills, interactive coding exercises, octocat logo purple and blue, git learning concept', 'square') },
  ];

  // 扩充资源库：覆盖前端、后端、计算机基础、效率工具与模板
  const moreResourceDefs = [
    // ---- 网站 ----
    { name: 'React 官方文档', type: 'website', description: '组件化 UI 框架的权威指南，新文档交互式示例非常友好', url: 'https://react.dev/', rating: 4.9, hint: 'React blue atom logo' },
    { name: 'TypeScript 官方文档', type: 'website', description: '类型系统与工程配置的完整参考，前端进阶必读', url: 'https://www.typescriptlang.org/docs/', rating: 4.9, hint: 'TypeScript blue TS logo' },
    { name: 'Pinia 官方文档', type: 'website', description: 'Vue 3 官方推荐的状态管理库，API 简洁易懂', url: 'https://pinia.vuejs.org/', rating: 4.8, hint: 'Pinia pineapple yellow logo' },
    { name: 'Tailwind CSS 官方文档', type: 'website', description: '原子化 CSS 框架文档，随查随用的样式速查表', url: 'https://tailwindcss.com/docs', rating: 4.8, hint: 'Tailwind cyan utility classes' },
    { name: 'Express 官方文档', type: 'website', description: 'Node.js 最流行的 Web 框架，路由与中间件参考', url: 'https://expressjs.com/', rating: 4.7, hint: 'Express minimal black logo' },
    { name: 'Can I use', type: 'website', description: '查询浏览器特性兼容性，前端兼容性排查神器', url: 'https://caniuse.com/', rating: 4.8, hint: 'browser compatibility chart' },
    { name: 'Stack Overflow', type: 'website', description: '全球开发者问答社区，遇到报错先来这里搜一搜', url: 'https://stackoverflow.com/', rating: 4.7, hint: 'Stack Overflow orange developer community' },
    { name: 'GitHub', type: 'website', description: '全球最大的代码托管平台，开源项目与学习资料的宝库', url: 'https://github.com/', rating: 4.9, hint: 'GitHub octocat purple code platform' },
    { name: '掘金', type: 'website', description: '国内高质量技术社区，前端与全栈实践文章丰富', url: 'https://juejin.cn/', rating: 4.6, hint: 'Chinese developer community blue' },
    { name: 'LeetCode 力扣', type: 'website', description: '算法刷题与面试准备平台，题库与题解都很完善', url: 'https://leetcode.cn/', rating: 4.7, hint: 'algorithm coding challenge orange' },
    { name: 'web.dev', type: 'website', description: 'Google 出品的现代 Web 开发指南，性能与最佳实践', url: 'https://web.dev/', rating: 4.7, hint: 'modern web development guide' },
    { name: '菜鸟教程', type: 'website', description: '中文入门教程合集，适合快速了解一门新技术', url: 'https://www.runoob.com/', rating: 4.4, hint: 'beginner programming tutorial' },

    // ---- 书籍 ----
    { name: '你不知道的 JavaScript（上卷）', type: 'book', description: '深入讲解作用域、闭包与 this，JS 进阶必读', url: 'https://book.douban.com/subject/26351021/', rating: 4.8, hint: 'JavaScript yellow book cover' },
    { name: 'CSS 世界', type: 'book', description: '系统梳理 CSS 布局与视觉效果，中文原创佳作', url: 'https://book.douban.com/subject/27615777/', rating: 4.7, hint: 'CSS world blue book cover' },
    { name: '代码整洁之道', type: 'book', description: '写出可读、可维护代码的经典指南', url: 'https://book.douban.com/subject/4199741/', rating: 4.8, hint: 'clean code programming book' },
    { name: '深入理解计算机系统', type: 'book', description: '从程序员视角理解计算机系统，CS 基础神书', url: 'https://book.douban.com/subject/26912767/', rating: 4.9, hint: 'computer systems black book' },
    { name: '算法（第 4 版）', type: 'book', description: 'Java 描述的经典算法教材，图与排序讲解清晰', url: 'https://book.douban.com/subject/19952400/', rating: 4.8, hint: 'algorithm textbook red and black' },
    { name: '重构：改善既有代码的设计', type: 'book', description: '重构手法的系统总结，让代码持续演进', url: 'https://book.douban.com/subject/30468597/', rating: 4.8, hint: 'refactoring code improvement book' },
    { name: '深入浅出 Node.js', type: 'book', description: '理解 Node.js 运行机制与异步编程模型', url: 'https://book.douban.com/subject/25768396/', rating: 4.6, hint: 'Node.js green server book' },
    { name: '如何阅读一本书', type: 'book', description: '经典阅读方法论，提升读书效率与理解深度', url: 'https://book.douban.com/subject/1013208/', rating: 4.6, hint: 'reading methodology book warm tones' },

    // ---- 课程 ----
    { name: '慕课网', type: 'course', description: '国内 IT 技能学习平台，实战项目课程丰富', url: 'https://www.imooc.com/', rating: 4.5, hint: 'online coding course platform' },
    { name: '极客时间', type: 'course', description: '技术专栏与体系课，适合系统化补强知识体系', url: 'https://time.geekbang.org/', rating: 4.6, hint: 'tech column learning platform' },
    { name: 'CS50', type: 'course', description: '哈佛大学计算机科学入门课，讲解生动扎实', url: 'https://cs50.harvard.edu/x/', rating: 4.9, hint: 'Harvard computer science course' },
    { name: 'The Odin Project', type: 'course', description: '开源全栈开发路线，项目驱动式学习', url: 'https://www.theodinproject.com/', rating: 4.8, hint: 'full stack learning roadmap' },
    { name: '中国大学 MOOC', type: 'course', description: '国内高校课程平台，计算机基础课程齐全', url: 'https://www.icourse163.org/', rating: 4.5, hint: 'Chinese university online course' },
    { name: 'Coursera', type: 'course', description: '全球名校在线课程，可旁听大量优质公开课', url: 'https://www.coursera.org/', rating: 4.6, hint: 'global online courses blue' },
    { name: 'Kaggle Learn', type: 'course', description: '数据科学与机器学习微课程，理论与练习结合', url: 'https://www.kaggle.com/learn', rating: 4.7, hint: 'data science learning notebook' },

    // ---- 工具 ----
    { name: 'Visual Studio Code', type: 'tool', description: '最流行的代码编辑器，插件生态极其丰富', url: 'https://code.visualstudio.com/', rating: 5, hint: 'VS Code blue editor logo' },
    { name: 'Git', type: 'tool', description: '分布式版本控制系统，协作与版本管理必备', url: 'https://git-scm.com/', rating: 4.9, hint: 'Git orange version control' },
    { name: 'Docker', type: 'tool', description: '容器化开发与部署工具，环境一致性利器', url: 'https://www.docker.com/', rating: 4.8, hint: 'Docker blue whale containers' },
    { name: 'Postman', type: 'tool', description: 'API 调试与测试平台，前后端联调必备', url: 'https://www.postman.com/', rating: 4.7, hint: 'Postman orange API testing' },
    { name: 'Obsidian', type: 'tool', description: '基于 Markdown 的双链笔记，构建个人知识网络', url: 'https://obsidian.md/', rating: 4.8, hint: 'Obsidian purple knowledge graph' },
    { name: 'Figma', type: 'tool', description: '在线协作设计工具，界面与原型设计首选', url: 'https://www.figma.com/', rating: 4.8, hint: 'Figma colorful UI design' },
    { name: 'Excalidraw', type: 'tool', description: '手绘风在线白板，画架构图与流程图很顺手', url: 'https://excalidraw.com/', rating: 4.7, hint: 'Excalidraw hand drawn diagram whiteboard' },

    // ---- 模板 / 组件库 ----
    { name: 'Element Plus', type: 'template', description: 'Vue 3 企业级 UI 组件库，后台管理系统常用', url: 'https://element-plus.org/', rating: 4.7, hint: 'Element Plus blue UI components' },
    { name: 'Naive UI', type: 'template', description: 'TypeScript 友好的 Vue 3 组件库，主题定制灵活', url: 'https://www.naiveui.com/', rating: 4.7, hint: 'Naive UI green components' },
    { name: 'Ant Design Vue', type: 'template', description: 'Ant Design 的 Vue 实现，组件齐全文档完善', url: 'https://antdv.com/', rating: 4.6, hint: 'Ant Design Vue blue enterprise UI' },
    { name: 'Vant', type: 'template', description: '轻量移动端 Vue 组件库，适合 H5 与小程序场景', url: 'https://vant-ui.github.io/vant/', rating: 4.6, hint: 'Vant mobile UI components' },
    { name: 'Flowbite', type: 'template', description: '基于 Tailwind CSS 的组件库，开箱即用的页面区块', url: 'https://flowbite.com/', rating: 4.5, hint: 'Tailwind CSS component blocks' },
    { name: 'VitePress', type: 'template', description: 'Vite 驱动的静态文档站生成器，写博客与文档都合适', url: 'https://vitepress.dev/', rating: 4.7, hint: 'VitePress documentation site green' },
  ].map(({ hint, ...r }) => ({
    ...r,
    cover: img(`Learning resource cover, ${r.name}, ${hint || r.type}, modern flat illustration`, 'square'),
  }));

  resourceDefs.push(...moreResourceDefs);
  for (const r of resourceDefs) {
    await Resource.findOrCreate({
      where: { name: r.name },
      defaults: { ...r, status: 'approved' },
    });
  }
  console.log('✅ 资源创建完成');

  // ============ 9. 多媒体 ============
  const galleryDefs = [
    // 相册
    { title: '山间云海日出', type: 'photo', url: img('Mountain sunrise above clouds, golden light, dramatic sky, landscape photography', 'landscape_16_9'), cover: img('Mountain sunrise above clouds, golden light, dramatic sky, landscape photography', 'landscape_4_3'), description: '清晨五点爬山等待的云海日出，金色阳光穿透云层洒在群山之上' },
    { title: '城市夜景灯光', type: 'photo', url: img('City skyline at night, neon lights, urban photography, blue and purple tones', 'landscape_16_9'), cover: img('City skyline at night, neon lights, urban photography, blue and purple tones', 'landscape_4_3'), description: '城市天际线的蓝调时刻，霓虹灯光与暮色交织' },
    { title: '森林小溪', type: 'photo', url: img('Forest stream with mossy rocks, green nature, peaceful water flow', 'landscape_16_9'), cover: img('Forest stream with mossy rocks, green nature, peaceful water flow', 'landscape_4_3'), description: '深山里的小溪，青苔覆盖的石头和潺潺流水' },
    { title: '沙漠星空', type: 'photo', url: img('Desert night sky with milky way, stars, long exposure photography', 'landscape_16_9'), cover: img('Desert night sky with milky way, stars, long exposure photography', 'landscape_4_3'), description: '沙漠腹地的银河，长曝光下的璀璨星空' },
    { title: '海边日落', type: 'photo', url: img('Beach sunset, orange sky, waves, silhouette of palm trees', 'landscape_16_9'), cover: img('Beach sunset, orange sky, waves, silhouette of palm trees', 'landscape_4_3'), description: '海边的橘色日落，椰子树的剪影与浪花' },
    { title: '樱花街道', type: 'photo', url: img('Cherry blossom street in spring, pink petals falling, Japan style', 'landscape_16_9'), cover: img('Cherry blossom street in spring, pink petals falling, Japan style', 'landscape_4_3'), description: '春日樱花盛开的街道，粉色花瓣随风飘落' },
    { title: '雪山倒影', type: 'photo', url: img('Snow mountain reflection in lake, mirror effect, blue and white', 'landscape_16_9'), cover: img('Snow mountain reflection in lake, mirror effect, blue and white', 'landscape_4_3'), description: '雪山在湖面的完美倒影，天地一色' },
    { title: '古镇夜景', type: 'photo', url: img('Ancient town at night, lanterns, traditional Chinese architecture, warm light', 'landscape_16_9'), cover: img('Ancient town at night, lanterns, traditional Chinese architecture, warm light', 'landscape_4_3'), description: '古镇夜晚的红灯笼，温暖的光映照着石板路' },
    // 音乐
    { title: '晴天 - 周杰伦', type: 'music', url: '', cover: img('Sunny day music album cover, blue sky, cheerful illustration', 'square'), description: '经典华语流行歌曲', duration: 269, sortOrder: 1 },
    { title: '夜曲 - 周杰伦', type: 'music', url: '', cover: img('Nocturne music album cover, dark blue night, moonlight', 'square'), description: '肖邦风格的夜曲', duration: 246, sortOrder: 2 },
    { title: 'Lemon - 米津玄师', type: 'music', url: '', cover: img('Lemon music album cover, yellow and white, fresh citrus', 'square'), description: '日剧主题曲', duration: 255, sortOrder: 3 },
    { title: 'Shape of You - Ed Sheeran', type: 'music', url: '', cover: img('Shape of You album cover, orange and blue geometric', 'square'), description: '全球热门单曲', duration: 263, sortOrder: 4 },
    { title: '起风了 - 买辣椒也用券', type: 'music', url: '', cover: img('Wind rises music cover, pastel colors, wind illustration', 'square'), description: '治愈系民谣', duration: 325, sortOrder: 5 },
    { title: 'River Flows in You - Yiruma', type: 'music', url: '', cover: img('River flows piano music cover, flowing water, serene blue', 'square'), description: '经典钢琴曲', duration: 194, sortOrder: 6 },
    // 视频
    { title: 'Vue 3 入门教程 - 第1集', type: 'video', url: '', cover: img('Vue 3 tutorial video thumbnail, green code on dark background', 'landscape_16_9'), description: 'Vue 3 Composition API 入门教学', duration: 1520, sortOrder: 1 },
    { title: 'CSS 动画实战 - 加载动画', type: 'video', url: '', cover: img('CSS animation tutorial, colorful loading spinners', 'landscape_16_9'), description: '用纯 CSS 制作 10 种加载动画', duration: 890, sortOrder: 2 },
    { title: 'JavaScript 面试题精讲', type: 'video', url: '', cover: img('JavaScript interview questions video, yellow code', 'landscape_16_9'), description: '高频面试题深度解析', duration: 2340, sortOrder: 3 },
    { title: 'Vite 构建工具原理解析', type: 'video', url: '', cover: img('Vite build tool video, lightning bolt, fast', 'landscape_16_9'), description: 'Vite 为什么这么快？深入原理', duration: 1680, sortOrder: 4 },
    { title: 'TypeScript 高级类型体操', type: 'video', url: '', cover: img('TypeScript advanced types video, blue logo', 'landscape_16_9'), description: '挑战 TypeScript 类型体操', duration: 1980, sortOrder: 5 },
    { title: 'Docker 容器化部署实战', type: 'video', url: '', cover: img('Docker container deployment video, whale logo', 'landscape_16_9'), description: '从零到一掌握 Docker 部署', duration: 2100, sortOrder: 6 },
  ];
  for (const g of galleryDefs) {
    await Gallery.findOrCreate({
      where: { title: g.title, type: g.type },
      defaults: { ...g, userId: 1 },
    });
  }
  console.log('✅ 多媒体创建完成');

  console.log('');
  console.log('🎉 数据初始化全部完成！');
  console.log('管理员账号: admin / 123456');
  console.log('体验账号:   demo / 123456');
  process.exit(0);
})().catch((err) => {
  console.error('❌ 初始化失败:', err);
  process.exit(1);
});
