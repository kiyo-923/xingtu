# 星途 · Xingtu

> 一个以「学习」为主题的博客社区：写文章、记笔记、走路线、日打卡，把碎片化的学习沉淀成可追踪的成长路径。

- 前端：Vue 3 + Vite + Pinia + Vue Router + Tailwind CSS
- 后端：Node.js + Express + Sequelize + JWT
- 数据库：SQLite（开发）/ PostgreSQL（生产），兼容 MySQL
- 文档：[需求文档](docs/01_项目需求文档_PRD.md) · [API 文档](docs/02_API接口文档.md) · [数据库设计](docs/03_数据库设计文档.md)

---

## 目录

- [1. 功能概览](#1-功能概览)
- [2. 技术栈](#2-技术栈)
- [3. 目录结构](#3-目录结构)
- [4. 功能实现细节](#4-功能实现细节)
- [5. 核心代码解析](#5-核心代码解析)
- [6. 本地开发](#6-本地开发)
- [7. 生产部署](#7-生产部署)
- [8. 常见问题](#8-常见问题)
- [9. 已知限制与后续规划](#9-已知限制与后续规划)

---

## 1. 功能概览

| 模块 | 主要能力 |
|------|----------|
| 认证与账号 | 邮箱验证码注册、账号密码登录、JWT 鉴权、登录记录、修改密码、修改登录邮箱、手机号绑定/解绑、账号注销 |
| 内容创作 | 富文本 + 副内容双字段、草稿/定时/私密/待审/发布五态、文章密码保护、回收站与彻底删除、专栏合集、置顶与精选 |
| 阅读体验 | 自动目录（滚动高亮）、Markdown/KaTeX/Mermaid/代码高亮、阅读笔记抽屉、评论树与置顶、相关推荐、上下篇 |
| 学习成长 | 学习路线（JSON 章节 + 关联文章）、章节打卡与进度、每日打卡（连续天数/月度日历/学习时长） |
| 社交互动 | 关注/粉丝、关注动态流、点赞、收藏、站内通知（公告自动合并） |
| 内容发现 | 全站搜索（文章 + 用户 + 分类 + 标签）、输入联想、归档时间轴、分类/标签页、资源库、图库 |
| 站点治理 | 站点设置、功能开关（评论/发文/动态/AI/上传）、公告（定时/强制阅读/维护模式）、评论审核与恶意评论检测 |
| 后台管理 | 数据看板、用户与角色、文章审核、评论管理、分类/标签/资源/路线/专栏/图库/媒体/公告/设置 |
| AI 助手 | 站内知识库检索 + 大模型对话，未配置密钥时自动降级为检索结果 |
| SEO | RSS 订阅、sitemap.xml、robots.txt、服务端 SPA 回退 |

---

## 2. 技术栈

| 层次 | 选型 |
|------|------|
| 视图 | Vue 3.5（`<script setup>`）、Vue Router 4、Pinia 2、Tailwind CSS 3 |
| 富文本 | Quill（`@vueup/vue-quill`）+ marked + KaTeX + Mermaid + highlight.js，输出统一经 DOMPurify 白名单清洗 |
| 构建 | Vite 8（`manualChunks` 拆 vendor / markdown 两个大包） |
| 服务端 | Express 4、Sequelize 6、jsonwebtoken、bcryptjs、multer、nodemailer、express-rate-limit、helmet、winston |
| 数据库 | SQLite（`better-sqlite3`/`sqlite3`，零配置本地开发）、PostgreSQL（`pg`）、MySQL（`mysql2`） |
| 三方服务 | 阿里云号码认证短信（Dypnsapi）、SMTP 邮件、阿里云百炼 DashScope（AI 对话） |
| 部署 | 单 Node 服务托管前端 `dist` + API；Render Blueprint（`render.yaml`）一键部署 |

---

## 3. 目录结构

```
xingtu/
├── src/                        # 前端
│   ├── api/
│   │   ├── request.js          # axios 实例：token 注入、code!=0 抛错、401 跳登录、503 维护提示
│   │   └── index.js            # 22 个业务 API 模块（authApi/articleApi/...）
│   ├── components/             # 通用组件：目录、评论、公告横幅、AI 悬浮窗、每日待办等
│   ├── composables/            # useDailyPlan / useMessage / useSelection / useOperationGuard
│   ├── layouts/                # 前台布局 + AdminLayout（后台侧边栏）
│   ├── router/index.js         # 路由表 + 全局守卫（登录态、角色）
│   ├── stores/                 # user / theme / announcement
│   ├── utils/                  # markdown 渲染、富文本清洗、格式化、图标
│   ├── views/                  # 前台页面（21 个）
│   │   └── admin/              # 后台页面（16 个）
│   └── styles/
├── backend/                    # 后端
│   ├── src/
│   │   ├── app.js              # Express 装配：helmet/CORS/静态资源/SPA 回退/SEO
│   │   ├── server.js           # 启动入口：connectDB → listen
│   │   ├── config/
│   │   │   ├── database.js     # 双数据库连接 + 增量补列迁移
│   │   │   ├── features.js     # 功能开关定义与路由匹配
│   │   │   └── seed.js         # 种子数据（账号/文章/路线/资源/公告）
│   │   ├── models/index.js     # 25 个 Sequelize 模型 + 关联
│   │   ├── controllers/        # 26 个控制器（业务实现）
│   │   ├── middlewares/        # auth / featureGuard / maintenance / upload / error
│   │   ├── routes/index.js     # 132 条路由 + 限流器
│   │   └── utils/              # helpers / email / sms / verificationCode / network
│   ├── uploads/                # 运行时上传目录（avatars / media）
│   ├── database.sqlite         # 开发数据库文件（首次启动自动生成）
│   └── .env                    # 后端环境变量（参照 .env.example）
├── docs/                       # PRD、API 文档、数据库设计文档
├── ppt/                        # 答辩 PPT 与项目截图
├── dist/                       # 前端构建产物（生产由后端托管）
├── vite.config.js              # 开发代理：/api、/uploads、/rss.xml、/sitemap.xml、/robots.txt
└── render.yaml                 # Render 部署蓝图
```

---

## 4. 功能实现细节

### 4.1 认证与账号安全

**注册流程**（`backend/src/controllers/authController.js`）

1. `POST /api/auth/send-code`：校验邮箱格式与唯一性 → 生成 6 位验证码存入内存 Map（5 分钟有效、最多校验 3 次）→ 通过 SMTP 发送；未配置 SMTP 时进入开发模式，直接把验证码放在响应里便于联调。
2. `POST /api/auth/register`：校验验证码 → `bcrypt.hash(password, 10)` → 创建用户并随机分配一个默认头像（`/avatars/*.svg`）→ 写一条 `success` 登录记录 → 直接签发 token 完成自动登录。

**登录与鉴权**

- 登录支持用户名或邮箱（`Op.or`），失败会写 `failed` 登录记录；封禁账号（`status = 'banned'`）拒绝登录。
- JWT 载荷只有 `{ id, role }`，有效期 7 天（`JWT_EXPIRES_IN`）。
- `authenticate` 每次请求都回查数据库并校验 `status !== 'banned'`，因此**封禁与注销可以立即生效**，不必等 token 过期。
- `optionalAuth` 用于「登录则识别身份、未登录也放行」的接口（文章详情、作者主页、搜索），解析结果同时挂到 `req.user` 与 `req.userId`。

**账号安全能力**

| 能力 | 实现要点 |
|------|----------|
| 隐私设置 | 五项布尔开关存 `users.preferences.privacy`，`PUT /api/auth/privacy` 按默认值合并后保存 |
| 登录记录 | `login_logs` 记录 IP / UA / 归属地，按时间倒序分页 |
| 邮箱验证码 | 内存存储 + 过期时间 + 尝试次数上限，避免写入数据库 |
| 修改邮箱 | 新邮箱验证码校验 + 唯一性检查后更新 `users.email`，与注册共用验证码存储 |
| 手机绑定 | 阿里云 Dypnsapi 短信认证；三类常见错误码映射为可读文案，不抛 500 |
| 账号注销 | 匿名化用户名/邮箱、清空密码与资料、状态置 `banned`，历史内容保留 |

### 4.2 内容体系（文章）

**文章状态机**（`Article.status`）

```
draft ──提交──> published ──作者/管理员──> private
  │                ▲
  ├──定时──> scheduled（记录 scheduledAt，由后端每 60s 轮询自动转 published）
  └──开启审核且非管理员──> pending ──管理员通过──> published
                              └──驳回──> draft（带原因通知）
```

- 站点设置 `articleReview = "1"` 时，普通用户发布请求会被自动改写为 `pending`，管理员在「内容审核」页通过后才变成 `published`。
- 列表 / 归档 / 搜索只查 `published`；详情接口对未发布文章仅作者与管理员可见，其余返回 404。

**双正文字段**

新编辑器只写 `extraContent`（可含图片、视频、公式、Mermaid、代码块），控制器在 `content` 为空时用 `extraContent` 回填，既兼容旧数据，又避免「保存空正文把文章清空」。

**其它实现要点**

| 能力 | 实现要点 |
|------|----------|
| slug | `slugify(title, { lower, strict }) + '-' + Date.now().toString(36)`，中英文标题均可用 |
| 阅读时长 | 按正文长度每 400 字 1 分钟自动计算 |
| 封面 | 模型层 `get/set` 做规范化：传数组只取第一张，空串落 `NULL` |
| 标签 | 按名称 `findOrCreate`，不存在自动建；更新文章时整体覆盖关联 |
| 密码文章 | `articles.password` 存明文口令，详情接口只返回 `hasPassword`；非作者访问返回 `locked` 且不下发正文，`verify-password` 通过后返回完整内容 |
| 软删除 | `paranoid: true`，普通删除进回收站（`deleted_at`），支持恢复与彻底删除 |
| 专栏 | `articles.series_id + series_order` 归集，专栏详情按 order 升序；删除专栏只解绑文章 |

### 4.3 阅读体验

- **目录**：`src/utils/richText.js` 的 `ensureHeadingIds()` 给富文本 `h1~h4` 补唯一 `id`，`TableOfContents.vue` 依据标题层级生成大纲并用 `IntersectionObserver` 做滚动高亮。
- **内容渲染**：`renderExtraContent()` 判断是 HTML 还是 Markdown，Markdown 走 marked + KaTeX + Mermaid，最后统一 `DOMPurify.sanitize`（iframe 仅放行 B 站/YouTube 域名，外链自动补 `rel="noopener noreferrer"`）。
- **阅读笔记**：文章页右侧抽屉，`POST /api/articles/:articleId/notes` 保存，单条上限 5000 字；个人中心「我的笔记」聚合展示并可按隐私设置对外隐藏。
- **评论**：评论树由后端一次性组装（根评论 + `replies` 平铺 + `replyToUser`），前端 `CommentItem.vue` 递归渲染；作者可置顶一级评论、开启「评论自动通过」。

### 4.4 学习成长

**学习路线**

- 路线章节不单独建表，直接以 JSON 数组存 `roadmaps.nodes`（`{ title, description, articleIds }`）；详情接口把 `articleIds` 批量查出并回填为文章对象。
- 进度存 `roadmap_progress.completed_nodes`（已完成的章节下标数组），`POST /api/roadmaps/:id/progress` 用 Set 做增删，重复提交结果一致（幂等）。
- 前端每个章节卡片带打卡按钮，完成后进度条与百分比立即更新。

**每日打卡**

- `check_ins` 以 `(user_id, date)` 唯一，同一天重复提交为「更新」；`date` 用 `DATEONLY` 避免时区漂移。
- `GET /api/checkins/stats` 在应用层回溯计算连续天数（`streak`，最多 365 天）与总时长；`GET /api/checkins/calendar?year&month` 供日历着色。

### 4.5 社交与通知

- **关注**：`follows` 多态表 + 唯一索引，重复点击幂等；关注数 / 粉丝数与列表共用「有效账号」过滤（排除封禁与已注销），保证数字与列表一致。
- **动态可见性**：只看自己和关注的人；未登录时接口不报错，返回空列表 + `loginRequired: true`，前端据此展示登录引导。
- **通知合并**：站点公告不写入 `notifications`，通知列表在第一页把生效公告实时转换为 `type = 'notice'`、`id = 'ann-<公告ID>'` 的消息合并排序，公告改/删立即同步且不产生重复消息。

### 4.6 站点治理

| 能力 | 实现要点 |
|------|----------|
| 站点设置 | `settings` 键值表 + 代码内默认值合并；对象自动 JSON 序列化 |
| 功能开关 | `disabledFeatures` 配置 + `featureGuard` 中间件按方法与路径匹配拦截，3 秒内存缓存，管理员豁免 |
| 维护模式 | 存在生效中的 `type = 'maintenance'` 公告时，拦截所有写操作返回 503；登录、公告已读、后台管理、上传等路径放行 |
| 公告状态 | 不落库，由 `is_active` + `start_at` + `end_at` 实时推导为 draft/pending/active/expired |
| 强制阅读 | `force_read` 公告未确认时前端弹不可关闭的阅读器，确认后写 `announcement_reads` |
| 评论审核 | 四种条件自动通过（作者本人/管理员、站点自动、作者开关、全局 auto），其余进 `pending` |
| 恶意评论 | 规则匹配（辱骂/广告/违法）后置 `flagged`，通知发布者；`flagged` 不允许被审核通过 |

### 4.7 检索与 SEO

- **搜索**：文章在 `title/summary/content` 三字段模糊匹配，同时聚合用户、分类、标签；`/api/search/suggest` 提供 5/4/3/3 条联想。
- **SEO**：`rssController` 输出 RSS 2.0；`seoController` 动态生成 sitemap（文章/分类/标签/作者）与 robots；三者都在 SPA 回退之前注册。
- **生产环境**：后端检测到 `dist` 存在即托管静态资源，非 `/api` 等前缀的请求回退 `index.html`，实现前后端同域部署。

### 4.8 AI 助手（知途）

1. 关键词检索站内已发布文章（标题 3 分 / 摘要 2 分 / 正文 1 分，取前 6 篇）作为知识上下文；
2. 携带最近 6 轮对话调用 DashScope（默认 `qwen-plus`，30 秒超时）；
3. **未配置 `DASHSCOPE_API_KEY` 或调用失败时自动降级**，直接返回「检索结果 + Markdown 链接」，接口不报错；
4. 回复为 Markdown（支持 KaTeX、Mermaid），前端按与文章正文相同的管线渲染。

### 4.9 权限矩阵

| 操作 | 游客 | 登录用户 | 作者 | 管理员 |
|------|:----:|:--------:|:----:|:------:|
| 浏览文章/路线/资源/图库 | ✅ | ✅ | ✅ | ✅ |
| 点赞 / 收藏 / 关注 / 记笔记 | ❌ | ✅ | ✅ | ✅ |
| 发表评论 | ❌ | ✅ | ✅ | ✅ |
| 审核自己文章下的评论 | ❌ | ❌ | ✅ | ❌ |
| 创建/编辑文章 | ❌ | ✅ | ✅ | ✅ |
| 编辑他人文章 | ❌ | ❌ | ❌ | ✅ |
| 后台管理（用户/审核/设置等） | ❌ | ❌ | ❌ | ✅ |
| 访问私密主页 | ❌ | ❌ | 本人 ✅ | ✅ |

---

## 5. 核心代码解析

### 5.1 统一响应与 Token 签发

`backend/src/utils/helpers.js`

```js
export function generateToken(user) {
  return jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

export function success(res, data = null, message = 'ok') {
  return res.json({ code: 0, message, data });
}

export function fail(res, message = 'error', code = 1, status = 400) {
  return res.status(status).json({ code, message });
}
```

> 约定：**成功码是 `0`**。分页接口统一返回 `{ list, total, page, pageSize, totalPages }`。

### 5.2 鉴权中间件

`backend/src/middlewares/auth.js`

```js
export async function authenticate(req, res, next) {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) return res.status(401).json({ message: '未登录' });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findByPk(decoded.id, {
      attributes: { exclude: ['password'] },
    });
    if (!user || user.status === 'banned') {
      return res.status(401).json({ message: '用户不存在或已被封禁' });
    }
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: '登录已过期，请重新登录' });
  }
}
```

> 关键点：`exclude: ['password']` 让密码永远不会出现在任何响应里；逐请求校验 `status`，封禁即时生效。

### 5.3 文章列表查询（过滤 + 排序 + 分页）

`backend/src/controllers/articleController.js`

```js
const where = { status: 'published' };
if (keyword) {
  where[Op.or] = [
    { title: { [Op.like]: `%${keyword}%` } },
    { summary: { [Op.like]: `%${keyword}%` } },
  ];
}
if (category) {
  const cat = await Category.findOne({ where: { slug: category } });
  if (cat) where.categoryId = cat.id;      // 先按 slug 查 ID，再用主键过滤
}
if (tag) {
  include[2].where = { slug: tag };        // 标签过滤走 INNER JOIN
  include[2].required = true;
}

let order = [['publishedAt', 'DESC']];
if (sort === 'hot') order = [['viewCount', 'DESC']];
if (sort === 'like') order = [['likeCount', 'DESC']];

const { rows, count } = await Article.findAndCountAll({
  where, include, order, offset, limit, distinct: true,
});
```

> `sort` 只认 `latest / hot / like` 三个固定值，其余一律回落发布时间倒序（等价于白名单，不接受前端传列名）；`distinct: true` 解决多对多 include 造成的 `count` 膨胀。

### 5.4 作者主页隐私联动

`backend/src/controllers/articleController.js`

```js
const privacy = {
  publicProfile: true, showCollections: false, showLikes: false,
  showNotes: false, showFollows: false,
  ...(author.preferences?.privacy || {}),
};
const canViewAll = isSelf || isAdmin;
const permissions = {
  collections: canViewAll || privacy.showCollections === true,
  likes: canViewAll || privacy.showLikes === true,
  notes: canViewAll || privacy.showNotes === true,
  follows: canViewAll || privacy.showFollows === true,
};
```

- `publicProfile === false` 且访问者非本人/管理员 → 直接 `403`，前端显示隐私提示页。
- 未授权板块的 `stats` 与 `sections` 均返回 `null`（授权但无数据返回 `[]`），前端据此隐藏整个卡片，而不是只隐藏数字。

### 5.5 路线章节打卡（幂等写入）

`backend/src/controllers/roadmapController.js`

```js
const [progress] = await RoadmapProgress.findOrCreate({
  where: { userId: req.user.id, roadmapId: id },
  defaults: { completedNodes: [] },
});
const set = new Set(progress.completedNodes || []);
if (completed) set.add(nodeIndex); else set.delete(nodeIndex);
progress.completedNodes = [...set];
await progress.save();
```

### 5.6 前端请求拦截（token / 错误码 / 401 / 503）

`src/api/request.js`

```js
instance.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

instance.interceptors.response.use(
  (res) => {
    const { code, data, message } = res.data;
    if (code === 503) { const e = new Error(message); e.__maintenance = true; return Promise.reject(e); }
    if (code !== 0) return Promise.reject(new Error(message || '请求失败'));
    return data;                       // 业务层直接拿到 data
  },
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (!location.pathname.startsWith('/login')) location.href = '/login';
    }
    return Promise.reject(err.response?.data || err);
  }
);
```

> 该拦截器让页面里只写 `const list = await articleApi.list(params)`，无需层层判断 `code`。

### 5.7 富文本安全渲染

`src/utils/richText.js`

```js
DOMPurify.addHook('uponSanitizeElement', (node, data) => {
  if (data.tagName === 'iframe') {
    let host = '';
    try { host = new URL(node.getAttribute('src') || '').hostname; } catch {}
    const ok = TRUSTED_IFRAME_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
    if (!ok) node.remove();
  }
});

export async function renderExtraContent(raw) {
  if (!raw) return '';
  setupPurify();
  const html = looksLikeHtml(raw) ? String(raw) : await renderMarkdown(String(raw));
  return DOMPurify.sanitize(html, PURIFY_OPTS);
}
```

> 白名单放行 KaTeX 的 MathML 标签与 Mermaid 的 SVG 标签，同时移除不可信 iframe，兼顾「能渲染公式图表」与「防 XSS」。

### 5.8 数据库连接与增量迁移

`backend/src/config/database.js`

```js
const isPostgres = !!process.env.DATABASE_URL;

sequelize = isPostgres
  ? new Sequelize(process.env.DATABASE_URL, {
      dialect: 'postgres',
      define: { timestamps: true, underscored: true },
      dialectOptions: process.env.NODE_ENV === 'production'
        ? { ssl: { require: true, rejectUnauthorized: false } } : {},
    })
  : new Sequelize({
      dialect: 'sqlite',
      storage: process.env.DB_PATH || path.join(__dirname, '../../database.sqlite'),
      define: { timestamps: true, underscored: true },
    });

export async function connectDB() {
  await sequelize.authenticate();
  await migrate();     // 为旧表补列（queryInterface，跨库安全）
  await sequelize.sync(); // 只建缺失表，不做 alter / force
}
```

> `underscored: true`：模型里写 `userId`，数据库落地 `user_id`，接口输出仍是 `userId`。生产**禁止** `sync({ alter: true })`。

### 5.9 维护模式与功能开关

`backend/src/middlewares/maintenance.js`

```js
const WRITE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const BYPASS_PREFIXES = ['/auth/', '/announcements', '/notifications', '/admin/', '/upload', '/media/upload'];

export async function maintenanceGuard(req, res, next) {
  if (!WRITE_METHODS.has(req.method)) return next();
  if (BYPASS_PREFIXES.some((p) => req.path.startsWith(p))) return next();

  const active = await Announcement.findAll({ where: { isActive: true, type: 'maintenance', /* 时间区间 */ } });
  if (active.length) {
    return res.status(503).json({ code: 503, message: '系统维护中，部分功能暂不可用，请稍后再试。' });
  }
  next();
}
```

> 只拦「用户创作类」写操作，登录、已读、后台管理、上传放行，避免维护期管理员无法处理事务。

---

## 6. 本地开发

### 6.1 环境要求

- Node.js `^22.18.0 || >=24.12.0`（见根 `package.json` 的 `engines`）
- npm 10+
- 无需安装数据库（默认 SQLite 文件库）

### 6.2 安装依赖

```bash
# 前端（根目录）
npm install

# 后端
cd backend
npm install
```

### 6.3 后端环境变量

复制 `backend/.env.example` 为 `backend/.env`：

```env
# ===== 基础 =====
PORT=3000
NODE_ENV=development
JWT_SECRET=your-super-secret-key
JWT_EXPIRES_IN=7d

# ===== 数据库（三选一）=====
# 1) 不配置任何项 → SQLite（backend/database.sqlite）
# 2) DB_PATH=E:/data/xingtu.sqlite → 指定 SQLite 路径
# 3) DATABASE_URL=postgres://user:pass@host:5432/xingtu → PostgreSQL（配置后自动切换）
DB_PATH=
DATABASE_URL=

# ===== 文件存储 =====
UPLOADS_PATH=

# ===== 邮箱验证码（不配置则进入开发模式，验证码直接返回）=====
SMTP_HOST=
SMTP_PORT=465
SMTP_USER=
SMTP_PASS=
SMTP_FROM=

# ===== 阿里云短信（三项齐全才真实发送）=====
ALIYUN_SMS_ACCESS_KEY_ID=
ALIYUN_SMS_ACCESS_KEY_SECRET=
ALIYUN_SMS_SCENE_CODE=
ALIYUN_SMS_ENDPOINT=dypnsapi.aliyuncs.com

# ===== AI 助手（不配置则降级为站内检索）=====
DASHSCOPE_API_KEY=
AI_MODEL=qwen-plus

# ===== SEO =====
BASE_URL=http://localhost:3000

# ===== Redis（可选，当前 server.js 中已注释）=====
REDIS_HOST=
REDIS_PORT=
```

### 6.4 初始化数据库

```bash
cd backend
npm run seed     # 建表 + 写入演示数据（幂等，重复执行不会重复插入）
```

首次启动时 `connectDB()` 也会自动建表并补齐缺失列，`seed` 只是额外灌入演示内容。

### 6.5 启动开发环境

需要两个终端：

```bash
# 终端 1：后端 API（http://localhost:3000）
cd backend
npm run dev        # nodemon 热重载

# 终端 2：前端（http://localhost:5173）
npm run dev        # 根目录执行
```

前端通过 Vite 代理访问后端：`/api`、`/uploads`、`/rss.xml`、`/sitemap.xml`、`/robots.txt` 全部转发到 `http://localhost:3000`。

### 6.5.1 代码检查与测试

```bash
npm run lint        # ESLint（flat config：src/ 前端代码，0 error 视为通过）
npm run test        # Vitest 单元测试（tests/unit）
```

### 6.6 默认账号

| 角色 | 账号 | 密码 |
|------|------|------|
| 管理员 | `admin` | `123456` |
| 普通用户 | `demo` | `123456` |

---

## 7. 生产部署

### 7.1 单服务部署（推荐）

前端构建为静态文件，由后端 Express 同域托管，只暴露一个端口：

```
构建: 根目录 npm install && npm run build   → 产出 dist/
启动: 根目录 npm start（等价于 cd backend && node src/server.js）
访问: http://<server>:3000
```

`backend/src/app.js` 的逻辑：

- 若根目录存在 `dist`，则 `express.static(dist)` 托管资源；
- 非 `/api`、`/health`、`/uploads`、`/rss.xml`、`/sitemap.xml`、`/robots.txt` 的 GET 请求全部回退 `index.html`（支持前端 history 路由刷新）；
- `/uploads` 以 7 天缓存托管用户上传文件。

### 7.2 环境变量（生产）

| 变量 | 必填 | 说明 |
|------|:----:|------|
| `NODE_ENV` | ✅ | `production`（PostgreSQL 强制 SSL） |
| `PORT` | 否 | 默认 3000，云平台会自动注入 |
| `JWT_SECRET` | ✅ | 强随机串，泄露等于全站登录态失守 |
| `DATABASE_URL` | 建议 | PostgreSQL 连接串；不配则用 SQLite 文件 |
| `UPLOADS_PATH` | 建议 | 指向持久化磁盘（如 `/var/data/uploads`） |
| `CLIENT_URL` | 建议 | 跨域白名单，多个域名用逗号分隔；生产未配置时拒绝所有跨域请求（同源访问不受影响） |
| `BASE_URL` | ✅ | 站点对外域名，用于 sitemap/RSS 绝对链接 |
| `SMTP_*` | 否 | 不配置则注册验证码走开发模式 |
| `ALIYUN_SMS_*` | 否 | 三项齐全才发真实短信 |
| `DASHSCOPE_API_KEY` | 否 | 不配置则 AI 助手降级为站内检索 |

### 7.3 Render 一键部署

仓库自带 `render.yaml`：PostgreSQL 免费库 + Node Web 服务，`buildCommand: npm install && npm run build && cd backend && npm install`（后端依赖必须单独安装，否则 `npm start` 会因缺少模块失败），`startCommand: cd backend && npm run seed && npm start`（seed 幂等，保证新库首次启动即有管理员与演示数据），健康检查 `/health`。

注意事项：

- 免费 Web 服务 15 分钟无请求会休眠，冷启动约 30–50 秒。
- 免费实例磁盘为 **ephemeral**：用户上传的头像/附件在重启后会丢失（默认头像 `/avatars/*.svg` 随代码持久）。生产请挂载持久磁盘或改用对象存储（OSS/S3）。
- 部署后把 `CLIENT_URL` / `BASE_URL` 改为实际域名。

### 7.4 Nginx 反向代理参考

```nginx
server {
  listen 80;
  server_name blog.example.com;

  client_max_body_size 60m;          # 与上传上限（媒体 50MB）保持一致

  location /uploads/ {
    proxy_pass http://127.0.0.1:3000;
    expires 7d;
    access_log off;
  }

  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```

### 7.5 使用 PM2 常驻

```bash
npm i -g pm2
cd backend
pm2 start src/server.js --name xingtu
pm2 save && pm2 startup
```

> 必须在 `backend` 目录启动，`dotenv` 默认从当前工作目录读取 `.env`。

### 7.6 数据库切换

- **SQLite → PostgreSQL**：设置 `DATABASE_URL` 后重启，`connectDB()` 自动按新库建表；历史数据需自行导出迁移。
- **MySQL**：`backend` 已安装 `mysql2`，将 `config/database.js` 的 `dialect` 改为 `mysql` 并补连接参数即可（模型层无方言特定写法）。
- 新增字段时，务必同步在 `migrate()` 中登记 `addColumnIfNotExists`，否则旧库不会自动补列。

### 7.7 上线检查清单

- [ ] `JWT_SECRET` 已替换为强随机值
- [ ] `NODE_ENV=production`，`DATABASE_URL` 指向生产库
- [ ] `BASE_URL` 为真实域名（影响 sitemap / RSS）
- [ ] 已执行 `npm run seed` 或迁移旧数据
- [ ] 管理员密码已修改（默认 `admin/123456`）
- [ ] `UPLOADS_PATH` 指向持久化目录并已备份
- [ ] Nginx `client_max_body_size` ≥ 60m
- [ ] 访问 `/health`、`/rss.xml`、`/sitemap.xml` 正常

---

## 8. 常见问题

**Q：注册时收不到验证码？**
A：未配置 `SMTP_*` 时会进入开发模式，验证码直接出现在 `POST /api/auth/send-code` 的响应 `data.code` 与后端日志中，用它完成注册即可。

**Q：接口都返回 `code: 0` 但页面还是报错？**
A：鉴权中间件失败时返回的是 `{ message }`（无 `code`），而业务失败返回 `{ code, message }`。排查时先看 HTTP 状态码，再看 `message`。

**Q：上传图片 413 / 失败？**
A：检查 `client_max_body_size`（Nginx）与 `middlewares/upload.js` 的大小限制：头像 5MB、媒体 50MB，且字段名必须是 `avatar` / `file`。图片仅支持 JPG/PNG/GIF/WEBP，SVG 已禁用（避免同源直出执行脚本）。

**Q：数据库文件在哪？**
A：默认 `backend/database.sqlite`，可用 `DB_PATH` 改路径；生产建议直接用 PostgreSQL。

**Q：改完模型字段没生效？**
A：`sync()` 不会改已有表结构，需要在 `config/database.js` 的 `migrate()` 里加 `addColumnIfNotExists('表名', '列名', { type })`，或删库重建（会丢数据）。

**Q：前端刷新页面 404？**
A：生产必须让后端托管 `dist`（`app.js` 已实现 SPA 回退）；若用 Nginx 直出静态文件，需自行配置 `try_files $uri $uri/ /index.html`。

---

## 9. 已知限制与后续规划

| 项 | 现状 | 计划 |
|----|------|------|
| 定时发布 | 依赖后端进程内 60s 轮询（`server.js`），多实例部署时每实例都会执行，靠状态条件保证幂等 | 数据量大后改用队列/分布式锁 |
| 搜索 | `LIKE %keyword%` 模糊匹配 | 数据量增大后接入全文检索 |
| 索引 | `comments`/`notifications`/`media` 等表未建二级索引 | 按数据库文档 4.4 建议补齐 |
| 上传存储 | 本地磁盘，云平台免费实例重启会丢文件 | 对接 OSS/S3 |
| 动态评论 | `moments.comments` 仅冗余计数字段 | 实现动态评论 |
| 问答社区 | `questions`/`answers` 已建模未开放接口 | 后续版本实现 |

---

## 10. 相关文档

- [项目需求规格说明书（PRD）](docs/01_项目需求文档_PRD.md)
- [API 接口文档](docs/02_API接口文档.md)
- [数据库设计文档](docs/03_数据库设计文档.md)
