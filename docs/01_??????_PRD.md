# 星途 — 项目需求规格说明书（PRD）

> **文档编号：** XT-PRD-2026-001
> **版本号：** V1.0
> **编写日期：** 2026 年 12 月 15 日
> **项目名称：** 星途 — 以输出倒逼输入的学习型博客
> **文档状态：** 定稿（基于 xingtu 前后端实际项目代码修订）

---

## 修订记录

| 版本 | 日期 | 修订人 | 修订内容 |
|------|------|--------|----------|
| V0.1 | 2026-11-20 | 项目组 | 初始版本，确定内容社区 + 学习路线的产品方向 |
| V0.8 | 2026-12-05 | 项目组 | 补充资源中心、知识图谱、阅读笔记与个人中心 |
| V1.0 | 2026-12-15 | 项目组 | **对齐实际代码**：修正技术栈、接口路径、数据模型、角色权限与隐私规则，补充后台管理、媒体、公告与搜索能力 |

---

## 1. 项目概述

### 1.1 项目背景

学习者在日常学习中普遍面临三个问题：

1. **知识碎片化**：文章、课程、工具、笔记散落在不同平台，收藏后很少回看。
2. **学习无反馈**：阅读量很大，但缺少输出、复盘和可量化的进度。
3. **路径不清晰**：资料很多，却不知道先学什么、学到哪一步、如何坚持。

「星途」以「用输出倒逼输入」为核心理念，将**文章创作、阅读笔记、学习路线、章节打卡、资源整理与知识图谱**整合到同一平台，帮助学习者把零散输入沉淀为可回顾、可继续的学习资产。

本项目为**前后端分离**的完整 Web 应用，前端与后端均已实现并可独立运行：

| 工程 | 技术栈 | 说明 |
|------|--------|------|
| **xingtu（前端）** | Vue 3 + Vite + Pinia + Vue Router + Tailwind CSS + Axios | 全部页面、交互与可视化 |
| **xingtu-backend（后端）** | Node.js + Express + Sequelize + SQLite（兼容 MySQL / PostgreSQL） | RESTful API、鉴权、上传与后台管理 |

前端开发环境通过 Vite 代理访问后端 `/api`；生产环境由 Express 托管前端 `dist` 构建产物，实现同源部署。

### 1.2 项目定位

| 维度 | 描述 |
|------|------|
| **产品类型** | 学习型博客 / 个人知识管理平台 |
| **目标用户** | 学生、自学者、开发者、需要持续输出与复盘的学习者 |
| **核心价值** | 用「写作 + 笔记 + 路线 + 打卡 + 图谱」形成学习闭环 |
| **差异化** | 不只是博客：文章、路线、资源与知识图谱互相关联 |
| **设计风格** | 深海蓝 + 星途金，星途/旅行隐喻，卡片化与轻量动效 |

### 1.3 建设目标

- **能记录**：文章、笔记、收藏、点赞与评论统一沉淀。
- **有方法**：学习路线、资源中心与知识图谱构成学习支架。
- **可坚持**：章节打卡与进度反馈形成正循环。
- **可管理**：后台支持内容审核、用户管理、资源维护与站点配置。

### 1.4 术语定义

| 术语 | 说明 |
|------|------|
| 星途 | 本学习型博客平台 |
| 文章 | 平台核心内容实体，支持富文本、封面、分类、标签与专栏 |
| 学习路线 | 由多个章节节点组成的学习计划 |
| 章节节点 | 路线中的单个学习阶段，可关联文章并独立打卡 |
| 打卡 | 用户完成路线章节或每日学习后的进度记录 |
| 阅读笔记 | 用户在阅读文章时记录的个人笔记，保存至个人中心 |
| 资源 | 书籍、课程、工具、网站、模板等学习资料 |
| 知识图谱 | 由文章、分类、标签节点及其关系构成的可视化归档 |
| 创作者中心 | 用户管理自己文章、草稿、回收站与数据统计的入口 |
| 知途 | 平台内置 AI 学习助手（需配置外部模型服务，可选启用） |
| 隐私开关 | 控制个人主页、收藏、点赞、笔记、关注粉丝是否公开的设置 |

---

## 2. 项目范围

### 2.1 纳入范围

- 用户注册、邮箱验证码、登录、退出、资料编辑、修改密码、手机号绑定/解绑、登录记录、账号注销
- 首页聚合：Hero、最新文章、热门文章、今日计划、订阅入口、RSS
- 文章：列表、分类/标签筛选、搜索、排序、详情、目录、富文本/Markdown 渲染、密码保护
- 文章创作：新建、编辑、草稿、定时发布、私密文章、回收站、恢复、彻底删除、专栏归属
- 阅读笔记：文章内新增/编辑/删除，个人中心统一管理
- 评论：树形回复、评论审核、作者管理自己文章评论、置顶、恶意评论标记
- 社交：点赞、收藏、关注/粉丝、作者主页
- 学习路线：路线列表、章节详情、关联文章、逐章打卡、进度联动
- 每日打卡：签到、连续天数、日历与统计
- 资源中心：五类资源、搜索与清空、分类筛选、排序、评分/精选展示
- 归档：时间线归档 + 知识图谱（节点、连线、悬停高亮、分类分支筛选、点击跳转）
- 个人中心：我的文章、收藏、点赞、评论、笔记、关注/粉丝、设置弹窗
- 隐私设置：公开个人主页、收藏、点赞、笔记、关注粉丝五项独立开关，接口层强制执行
- 图片与媒体：头像上传、媒体库上传/删除、图库、动态、专栏
- 搜索：全站搜索与搜索建议
- 通知与公告：站内通知、站点公告、强制阅读公告、维护公告
- 后台管理：数据看板、用户、文章审核、分类、标签、路线、评论、资源、媒体、专栏、图库、公告、站点设置、功能开关
- RSS、sitemap.xml、robots.txt
- AI 学习助手「知途」（可选，需配置模型服务）

### 2.2 排除范围 / 当前未实现项

以下内容不在本期交付范围，或在代码中仅有模型/占位：

- 移动端原生 App（本期仅响应式 Web）
- 即时通讯、私信聊天、视频直播
- 付费内容、会员体系、电商
- 第三方 OAuth 登录（微信/GitHub 等）
- 密码找回 / 邮箱重置密码
- 基于 Elasticsearch 的全文检索（当前使用数据库 `LIKE` 模糊查询）
- 邮件订阅的后端持久化（首页订阅输入框为前端演示，RSS 为真实可用能力）
- 今日计划的后端同步（当前保存在浏览器本地）
- 问答模块（`Question` / `Answer` 数据模型已预留，但未开放公开接口）
- 分类/标签关注（关注模型支持 `user/category/tag`，当前公开接口仅实现关注用户）
- 多租户、多站点、国际化

### 2.3 用户角色

| 角色 | 代号 | 说明 |
|------|------|------|
| 游客 | visitor | 未登录用户，可浏览公开内容 |
| 注册用户 | user | 已注册用户，可创作、评论、点赞、收藏、记笔记、打卡 |
| 作者 | author | 创作者身份，权限与注册用户一致，为后续创作者体系预留 |
| 管理员 | admin | 全站管理权限，可审核内容、管理用户与站点配置 |

> 实现说明：角色存储于 `users.role`，默认 `user`。后台接口统一使用 `authenticate + requireRole('admin')`；`author` 当前主要作为身份标识，不额外放大权限。

### 2.4 权限矩阵

| 功能 | 游客 | 注册用户 | 作者 | 管理员 |
|------|:----:|:--------:|:----:|:------:|
| 浏览公开文章、资源、路线、图库 | ✅ | ✅ | ✅ | ✅ |
| 注册 / 登录 | ✅ | — | — | — |
| 发布 / 编辑 / 删除自己的文章 | ❌ | ✅ | ✅ | ✅ |
| 使用草稿、回收站、定时发布 | ❌ | ✅ | ✅ | ✅ |
| 阅读笔记增删改 | ❌ | ✅ | ✅ | ✅ |
| 评论 / 回复 | ❌ | ✅ | ✅ | ✅ |
| 点赞 / 收藏 / 关注用户 | ❌ | ✅ | ✅ | ✅ |
| 路线打卡 / 每日签到 | ❌ | ✅ | ✅ | ✅ |
| 查看他人主页 | ✅（受隐私限制） | ✅（受隐私限制） | ✅（受隐私限制） | ✅（不受限） |
| 个人中心 / 隐私设置 | ❌ | ✅ | ✅ | ✅ |
| 审核自己文章下的评论 | ❌ | ✅（仅自己文章） | ✅（仅自己文章） | ✅ |
| 后台数据看板 | ❌ | ❌ | ❌ | ✅ |
| 用户角色 / 封禁管理 | ❌ | ❌ | ❌ | ✅ |
| 文章审核 / 分类 / 标签 / 路线管理 | ❌ | ❌ | ❌ | ✅ |
| 资源 / 图库 / 媒体 / 公告 / 设置 | ❌ | ❌ | ❌ | ✅ |
| 全站评论审核与恶意评论检测 | ❌ | ❌ | ❌ | ✅ |

---

## 3. 信息架构与页面

### 3.1 前台页面

| 路由 | 页面 | 说明 | 登录要求 |
|------|------|------|:--------:|
| `/` | 首页 | Hero、最新文章、热门文章、今日计划、订阅 | 否 |
| `/articles` | 文章列表 | 搜索、分类/标签筛选、排序、分页 | 否 |
| `/article/:idOrSlug` | 文章详情 | 正文、目录、点赞/收藏、评论、笔记 | 否 |
| `/categories` | 分类总览 | 全部分类 | 否 |
| `/category/:slug` | 分类详情 | 分类下文章 | 否 |
| `/tags/:slug` | 标签详情 | 标签下文章 | 否 |
| `/resources` | 资源中心 | 搜索、筛选、排序、资源卡片 | 否 |
| `/gallery` | 图库 | 图片/音乐/视频作品 | 否 |
| `/archive` | 归档 | 知识图谱 / 时间线切换 | 否 |
| `/about` | 关于 | 项目介绍 | 否 |
| `/author/:idOrUsername` | 作者主页 | 文章、收藏、点赞、笔记、关注粉丝（受隐私控制） | 否 |
| `/users` | 用户发现 | 用户搜索与列表 | 否 |
| `/search` | 全站搜索 | 文章、资源、用户等聚合搜索 | 否 |
| `/roadmaps` | 路线列表 | 学习路线卡片 | 否 |
| `/roadmap/:id` | 路线详情 | 章节、关联文章、打卡、进度 | 否 |
| `/checkin` | 每日打卡 | 签到日历与统计 | 是 |
| `/plan/history` | 计划历史 | 今日计划历史记录（本地） | 否 |
| `/login` | 登录 | 账号/邮箱 + 密码 | 否 |
| `/register` | 注册 | 邮箱验证码 + 账号信息 | 否 |
| `/profile` | 个人中心 | 内容与设置 | 是 |
| `/admin/*` | 后台管理 | 管理端页面 | 管理员 |

### 3.2 后台页面

| 路由 | 页面 | 说明 |
|------|------|------|
| `/admin/dashboard` | 数据看板 | 用户、文章、评论、资源等统计 |
| `/admin/articles` | 文章管理 | 我的文章列表、状态与操作 |
| `/admin/article/new` | 新建文章 | 富文本编辑、封面、分类、标签、状态 |
| `/admin/article/:id/edit` | 编辑文章 | 同上，支持草稿与已发布内容 |
| `/admin/review` | 内容审核 | 待审核文章/资源审核 |
| `/admin/categories` | 分类管理 | 新增、编辑、删除 |
| `/admin/tags` | 标签管理 | 新增、编辑、删除 |
| `/admin/roadmaps` | 路线管理 | 路线与章节维护 |
| `/admin/users` | 用户管理 | 角色、封禁/解封 |
| `/admin/comments` | 评论管理 | 审核、删除、恶意评论检测 |
| `/admin/article-comments` | 我的文章评论 | 作者管理自己文章下的评论 |
| `/admin/media` | 媒体库 | 上传、预览、删除 |
| `/admin/series` | 专栏管理 | 专栏维护 |
| `/admin/galleries` | 图库管理 | 图库内容维护 |
| `/admin/resources` | 资源管理 | 资源增删改与审核 |
| `/admin/announcements` | 公告管理 | 公告发布、定时、强制阅读 |
| `/admin/settings` | 站点设置 | 审核开关、功能开关、维护模式等 |

---

## 4. 功能需求

### 4.1 模块总览

| 模块编号 | 模块名称 | 前端页面 | 后端控制器 |
|----------|----------|----------|------------|
| M-01 | 用户认证与账号 | 登录/注册/个人中心 | `authController` |
| M-02 | 首页与今日计划 | 首页 | `articleController` + 本地计划 |
| M-03 | 文章创作与管理 | 文章列表/详情/编辑器 | `articleController` |
| M-04 | 阅读笔记 | 文章详情/个人中心 | `noteController` |
| M-05 | 评论与审核 | 文章详情/后台 | `commentController` |
| M-06 | 社交互动 | 文章/作者主页 | `articleController` + `followController` |
| M-07 | 学习路线与打卡 | 路线/打卡 | `roadmapController` + `checkInController` |
| M-08 | 资源中心 | 资源页/后台 | `resourceController` |
| M-09 | 归档与知识图谱 | 归档页 | 前端基于文章数据构建 |
| M-10 | 个人中心与隐私 | 个人中心/作者主页 | `authController` + `articleController` |
| M-11 | 媒体、图库、专栏、动态 | 图库/后台 | `mediaController` / `galleryController` / `seriesController` / `momentController` |
| M-12 | 搜索、RSS、SEO、AI、通知 | 搜索/全站 | `searchController` / `rssController` / `seoController` / `aiController` / `notificationController` |
| M-13 | 后台管理 | 后台 | `adminController` + `settingController` + `announcementController` |

---

### 4.2 M-01：用户认证与账号

#### FR-0101 用户注册

| 属性 | 描述 |
|------|------|
| **触发条件** | 游客点击导航栏「注册」 |
| **前置条件** | 无 |
| **主流程** | 1. 输入用户名 → 2. 输入邮箱 → 3. 获取邮箱验证码 → 4. 输入密码与验证码 → 5. 提交注册 → 6. 自动登录并跳转首页 |

**业务规则：**
- 用户名、邮箱、密码、验证码均为必填。
- 密码长度不少于 6 位。
- 邮箱格式校验，且不可重复；用户名不可重复。
- 验证码有效期 5 分钟；开发模式下接口直接返回验证码，便于本地调试。
- 密码使用 `bcrypt`（10 轮）哈希存储，禁止明文落库。
- 注册成功后随机分配默认头像，写入 `emailVerified=true`，并记录一条成功登录日志。
- 注册成功即签发 JWT，实现自动登录。

**异常处理：**

| 异常场景 | 处理方式 |
|----------|----------|
| 参数不完整 | 提示「参数不完整」 |
| 密码少于 6 位 | 提示「密码至少 6 位」 |
| 邮箱格式错误 | 提示「邮箱格式不正确」 |
| 验证码错误/过期 | 提示对应错误信息 |
| 用户名或邮箱已存在 | 提示「用户名或邮箱已存在」 |
| 发送验证码过于频繁 | 触发限流，提示稍后再试 |

#### FR-0102 用户登录

| 属性 | 描述 |
|------|------|
| **触发条件** | 游客点击「登录」 |
| **主流程** | 1. 输入账号（用户名或邮箱）+ 密码 → 2. 提交 → 3. 校验密码 → 4. 返回 JWT 与用户信息 → 5. 写入本地登录态 → 6. 跳转原页面 |

**业务规则：**
- 支持用户名或邮箱登录。
- 密码错误与账号不存在统一提示「账号或密码错误」，不泄露账号存在性。
- 被 `banned` 的账号不可登录，提示「账号已被封禁」。
- 登录成功更新 `lastLoginAt`，并写入 `login_logs`（IP、UA、位置、状态）。
- JWT 默认有效期 7 天，前端以 `Authorization: Bearer <token>` 携带。

#### FR-0103 退出登录

- 清除本地 token 与用户信息，重置 Pinia 用户状态。
- 导航栏恢复为「登录 / 注册」。
- 退出不会删除服务端登录记录。

#### FR-0104 个人资料编辑

- 可编辑昵称、头像、简介、邮箱、手机号等资料。
- 头像通过 `POST /api/upload/avatar` 上传，限制 JPG/PNG/GIF/WEBP/SVG，最大 5MB。
- 保存调用 `PUT /api/auth/profile`，仅更新允许字段。
- 保存成功后同步更新本地用户状态与页面展示。

#### FR-0105 修改密码

- 输入旧密码、新密码、确认密码。
- 校验：非空、新密码不少于 6 位、两次输入一致。
- 后端校验旧密码，使用 bcrypt 重新哈希。
- 修改成功后建议用户重新登录；前端清除登录态。

#### FR-0106 手机号绑定与解绑

- 绑定：`POST /api/auth/phone/send-code` 获取短信验证码 → `PUT /api/auth/phone` 提交手机号与验证码。
- 解绑：`DELETE /api/auth/phone`。
- 短信发送受限流保护：同一 IP 每分钟 1 条、每 15 分钟最多 5 条。
- 短信服务依赖阿里云配置，未配置时该能力不可用，不影响其他功能。

#### FR-0107 登录记录

- `GET /api/auth/login-logs` 返回当前用户的登录时间、IP、浏览器、位置与状态。
- 用于账号安全自查，普通用户只能查看自己的记录。

#### FR-0108 账号注销

- `DELETE /api/auth/account` 执行账号注销（软删除/状态处理），需二次确认。
- 注销后当前登录态失效，无法继续访问需登录的接口。

#### FR-0109 隐私设置

- `PUT /api/auth/privacy` 保存五项隐私开关。
- 默认值：公开个人主页 `true`，收藏、点赞、笔记、关注粉丝均为 `false`。
- 开关存储于 `users.preferences.privacy`，未提交的字段保持原值。
- 隐私校验在接口层执行，不仅在前端隐藏入口。

#### FR-0110 路由守卫与接口鉴权

- 个人中心 `meta.auth`：未登录跳转 `/login?redirect=原路径`。
- 后台 `meta.auth` + `meta.role=['admin']`：非管理员跳转首页。
- 后端统一中间件：
  - `authenticate`：校验 JWT，账号不存在或封禁返回 401。
  - `optionalAuth`：有 token 则解析，无 token 也放行，用于公开但需个性化数据的接口。
  - `requireRole('admin')`：非管理员返回 403。

---

### 4.3 M-02：首页与今日计划

#### FR-0201 首页 Hero

- 品牌主张：「用输出倒逼输入」。
- 副文案：「一个以学习为主题的博客，记录笔记、分享方法、构建你的学习闭环」。
- 主按钮：「开始阅读」跳转文章列表；「学习路线」跳转路线列表。
- 背景包含纸飞机、圆环与学习符号的轻量动效。

#### FR-0202 最新文章与热门文章

- 最新文章：调用 `GET /api/articles?pageSize=6&sort=latest`，三列卡片展示。
- 热门文章：调用 `GET /api/articles?pageSize=5&sort=hot`，按浏览量排序展示前 5 条。
- 卡片包含封面、标题、摘要、作者、发布时间、阅读量/点赞/评论等元信息。

#### FR-0203 今日计划（本地）

- 支持「今日目标」与「待办事项」两类条目，目标最多 3 项。
- 支持优先级（高/中/低）、完成、删除、切换类型、快速添加。
- 顶部展示今日完成数、剩余数与百分比进度条。
- 支持查看历史记录（`/plan/history`）。
- **实现说明**：今日计划保存在浏览器本地（组合式函数 `useDailyPlan`），不跨设备同步。

#### FR-0204 订阅与 RSS

- 首页提供邮箱输入框与订阅按钮，当前为前端演示交互，不写入后端订阅表。
- 提供真实 RSS 源 `/rss.xml`，可使用阅读器订阅。
- 文章列表与详情提供 RSS/SEO 友好的公开数据。

---

### 4.4 M-03：文章创作与管理

#### FR-0301 文章列表

- 路由 `/articles`，支持：
  - 关键词搜索：标题、摘要模糊匹配。
  - 分类筛选：按分类 slug。
  - 标签筛选：按标签 slug。
  - 排序：最新（`publishedAt`）、最热（`viewCount`）、最多点赞（`likeCount`）。
  - 分页：`page`、`pageSize`，默认每页 10 条，最大 50 条。
- 仅返回 `status=published` 的文章。
- 卡片展示封面、标题、摘要、作者、分类、标签、发布时间、阅读量等。

#### FR-0302 文章详情

- 路由 `/article/:idOrSlug`，支持 ID 或 slug 访问。
- 可见性规则：
  - 已发布文章：所有人可见。
  - 非公开文章：仅作者本人或管理员可见，其他用户返回 404。
- 每次访问阅读量 `viewCount + 1`。
- 展示作者、分类、标签、发布时间、阅读时长、正文、上一篇/下一篇。
- 登录用户额外返回 `liked` / `collected` 状态。
- 密码保护文章：先调用 `POST /api/articles/:idOrSlug/verify-password` 校验密码后展示正文。
- 正文渲染：
  - 富文本经 DOMPurify 白名单清洗。
  - Markdown 使用 `marked` + KaTeX + highlight.js + Mermaid 渲染。
  - 自动为 `h1~h4` 补齐唯一 `id`，生成文章目录（桌面端右侧吸顶，移动端正文顶部折叠）。
  - 无标题文章兜底显示「正文」目录入口。

#### FR-0303 新建 / 编辑文章

- 路由 `/admin/article/new` 与 `/admin/article/:id/edit`，需登录。
- 表单字段：标题、摘要、封面、正文、类型、分类、标签、专栏、状态、定时时间、访问密码。
- 编辑器：Vue Quill 富文本，支持图片上传与媒体插入。
- 文章类型：`note`（笔记）、`method`（方法）、`resource`（资源）、`review`（复盘）、`qa`（问答）。
- 文章状态：`draft`（草稿）、`published`（已发布）、`private`（私密）、`scheduled`（定时）、`pending`（待审核）。
- 审核规则：
  - 站点设置 `articleReview=1` 时，普通用户提交 `published` 会自动转为 `pending`，管理员发布不受限。
  - 管理员审核通过后转为 `published` 并设置发布时间。
- 封面支持单图或多图输入，模型层统一取第一张作为封面。
- 自动生成 slug、摘要与阅读时长。

#### FR-0304 草稿、回收站与恢复

- 草稿：`GET /api/articles/drafts` 返回当前用户的草稿与定时文章。
- 回收站：文章使用 Sequelize `paranoid` 软删除，`GET /api/articles/trash` 查看。
- 恢复：`POST /api/articles/:id/restore`。
- 彻底删除：`DELETE /api/articles/:id/force`，仅作者或管理员可操作。

#### FR-0305 我的文章与创作者中心

- `GET /api/articles/my`：当前用户文章列表。
- `GET /api/articles/stats`：文章总数、已发布、草稿、阅读、点赞、收藏、评论等统计。
- `GET /api/articles/my/creator-center`：创作者中心聚合数据，含近 7 天趋势与成就。
- 支持置顶/取消置顶（`POST /api/articles/:id/top`）。

#### FR-0306 专栏

- 专栏用于组织系列文章，字段包括标题、slug、描述、封面、状态、作者。
- 公开接口：`GET /api/series`、`GET /api/series/:idOrSlug`。
- 作者可创建、编辑、删除自己的专栏。
- 文章可设置 `seriesId` 与 `seriesOrder`，在专栏内排序。

---

### 4.5 M-04：阅读笔记

#### FR-0401 文章内笔记

- 文章详情页操作栏提供「笔记」入口，打开右侧笔记抽屉。
- 未登录点击提示并跳转登录。
- 支持新增、编辑、删除笔记。
- 接口：
  - `GET /api/articles/:articleId/notes`
  - `POST /api/articles/:articleId/notes`
  - `PUT /api/notes/:id`
  - `DELETE /api/notes/:id`

**业务规则：**
- 笔记必须属于当前登录用户，禁止越权修改/删除他人笔记。
- 笔记内容不能为空。
- 同一用户可在同一文章下保存多条笔记。

#### FR-0402 个人中心笔记

- `GET /api/notes/my` 返回当前用户全部笔记，包含所属文章标题与链接。
- 个人中心「我的笔记」Tab 展示笔记内容、所属文章、更新时间。
- 支持直接编辑与删除，操作后列表即时刷新。

---

### 4.6 M-05：评论与审核

#### FR-0501 评论列表

- 文章详情页展示评论树，支持一层或多层回复（`parentId` 自关联）。
- 返回评论内容、作者、头像、时间、点赞数、回复列表。
- 评论状态：
  - `pending`：待审核
  - `approved`：已通过
  - `rejected`：已驳回
  - `flagged`：被标记
- 公开列表默认展示已通过评论；作者可见自己文章的待审核评论。

#### FR-0502 发表评论 / 回复

- `POST /api/comments`，需登录。
- 字段：`articleId`、`content`、`parentId`（可选）。
- 内容不能为空。
- 评论是否自动通过由文章作者的 `autoApproveComments` 设置与站点审核策略共同决定。
- 发表成功后刷新评论列表并更新文章评论数。

#### FR-0503 评论管理（作者）

- 作者可通过 `GET /api/my/comments` 查看自己文章下的评论。
- `POST /api/comments/:id/moderate` 审核通过/驳回。
- `POST /api/comments/:id/pin` 置顶/取消置顶。
- `GET/PUT /api/my/comment-settings` 配置自己文章评论是否自动通过。

#### FR-0504 评论管理（管理员）

- `GET /api/admin/comments` 分页查看全站评论。
- `POST /api/admin/comments/detect` 批量检测恶意评论。
- `POST /api/admin/comments/:id/flag` 标记恶意评论并记录原因。
- 管理员可删除违规评论。

---

### 4.7 M-06：社交互动

#### FR-0601 点赞

- `POST /api/articles/:id/like`，需登录。
- 幂等切换：已点赞则取消，未点赞则新增。
- 同步维护 `articles.like_count` 与 `likes` 记录。
- 返回最新点赞状态与数量。

#### FR-0602 收藏

- `POST /api/articles/:id/collect`，需登录。
- 使用 `collections` 表，支持文件夹字段（默认 `default`）。
- 唯一索引 `(user_id, article_id)` 防止重复收藏。
- 个人中心「我的收藏」通过 `GET /api/articles/my/collections` 获取。

#### FR-0603 关注与粉丝

- `POST /api/follow/:userId` 关注/取消关注。
- `GET /api/follow/check/:userId` 查询关注状态。
- `GET /api/follow/stats` 当前用户关注数/粉丝数。
- `GET /api/follow/following`、`GET /api/follow/followers` 列表。
- 关注关系记录于 `follows` 表，唯一索引防止重复。
- 不允许关注自己。

#### FR-0604 作者主页

- 路由 `/author/:idOrUsername`，支持 ID 或用户名。
- 展示作者资料、文章、收藏、点赞、笔记、关注与粉丝。
- 隐私规则见 FR-1002。

---

### 4.8 M-07：学习路线与打卡

#### FR-0701 路线列表

- 路由 `/roadmaps`，展示路线卡片：封面、标题、描述、难度、章节数。
- 难度：`beginner` / `intermediate` / `advanced`。
- 仅展示 `status=published` 的路线。

#### FR-0702 路线详情

- 路由 `/roadmap/:id`，展示路线信息与章节节点。
- 每个节点包含标题、描述、关联文章。
- 登录用户返回自己的 `completedNodes`。
- 展示完成数、总数与百分比进度条。

#### FR-0703 章节打卡

- `POST /api/roadmaps/:id/progress`，需登录。
- 请求体传章节节点标识；后端在 `completedNodes` 数组中切换该节点。
- 每个章节卡片底部有独立「打卡」按钮：
  - 未完成显示「打卡」。
  - 已完成显示「已打卡完成」，可再次点击取消。
  - 请求中显示「处理中…」并禁用，防止重复提交。
- 左侧时间轴节点同样可点击打卡，与按钮状态同步。
- 打卡成功后使用服务端返回的 `completedNodes` 更新本地进度，进度条与百分比即时变化。
- 已完成后章节卡片显示绿色边框与「本章已打卡完成」状态。

#### FR-0704 每日打卡

- `POST /api/checkins`：记录当天打卡（内容、时长、心情可选）。
- 唯一索引 `(user_id, date)` 保证每天一条。
- `GET /api/checkins/stats`：累计天数、连续天数等。
- `GET /api/checkins/calendar`：月度日历数据。
- 路由 `/checkin` 需登录。

---

### 4.9 M-08：资源中心

#### FR-0801 资源列表

- 路由 `/resources`，调用 `GET /api/resources`。
- 资源类型：`book`（书籍）、`course`（课程）、`tool`（工具）、`website`（网站）、`template`（模板）。
- 卡片展示：封面、名称、类型、描述、域名、评分、精选标识。
- 顶部展示资源总数与各类型数量。

#### FR-0802 搜索与清空

- 支持按名称、描述、网址关键词搜索。
- 搜索框有内容时显示清空按钮，点击清空并恢复完整列表。
- 搜索与分类筛选、排序可组合。

#### FR-0803 筛选与排序

- 分类筛选：全部 / 书籍 / 课程 / 工具 / 网站 / 模板，显示各分类数量。
- 排序：评分最高、最新收录、名称排序。
- 空状态提供「清除筛选」操作。

#### FR-0804 资源详情

- `GET /api/resources/:id` 返回资源详情。
- 资源可跳转外部链接，卡片显示目标域名。

#### FR-0805 资源管理

- 管理员可新增、编辑、删除资源。
- 资源状态：`pending` / `approved` / `rejected`，支持审核。
- 后台支持按状态与类型管理。

---

### 4.10 M-09：归档与知识图谱

#### FR-0901 视图切换

- 路由 `/archive`，支持「知识图谱」与「时间线归档」两种视图，默认知识图谱。

#### FR-0902 知识图谱

- 节点类型：
  - 文章节点（22 篇）
  - 分类节点（8 个）
  - 标签节点（20 个实际使用）
- 边关系：
  - 文章—分类
  - 文章—标签
- 布局：前端力导向布局，根据容器宽高自适应，节点自动排布。
- 交互：
  - 悬停节点高亮直接关联节点与连线。
  - 显示节点名称与类型提示。
  - 点击文章跳转文章详情，点击分类/标签跳转对应列表页。
- 图例展示三类节点数量与操作提示。

#### FR-0903 分类分支筛选

- 提供「分类筛选」面板，展示全部分类及文章数量。
- 规则：
  - 只保留所选分类，以及这些分类下文章与标签构成的整条分支。
  - 未选分类的分支（分类、文章、独立标签）整体隐藏，而不是只隐藏分类节点。
  - 文章若仍归属其他已选分类，则保留；否则移除。
  - 无分类文章始终保留，避免内容丢失。
- 提供「全选 / 清空」快捷操作。
- 「隐藏分类」按钮只隐藏分类节点本身，已筛选出的文章/标签分支保持不变。
- 顶部实时显示当前节点数。

#### FR-0904 时间线归档

- 按年月分组展示文章，支持折叠。
- 显示文章标题、日期、分类与标签。
- 数据来自 `GET /api/articles/archive`（仅已发布文章）。

---

### 4.11 M-10：个人中心与隐私

#### FR-1001 个人中心

- 路由 `/profile`，需登录。
- Tab：我的作品、收藏、点赞、评论、笔记。
- 支持分页、编辑、删除等操作。
- 个人资料与账号安全不再作为 Tab，而是收纳到 Tab 栏最右侧的「齿轮 + 扳手」设置图标。

#### FR-1002 设置弹窗

- 点击齿轮 + 扳手图标打开设置弹窗。
- 分为「个人资料」与「账号安全」两栏：
  - 个人资料：昵称、头像、简介、邮箱、手机号等。
  - 账号安全：修改密码、手机号绑定/解绑、登录记录、账号注销、隐私设置。

#### FR-1003 隐私设置

- 五项开关：
  1. 公开个人主页 `publicProfile`（默认开）
  2. 公开我的收藏 `showCollections`（默认关）
  3. 公开我的点赞 `showLikes`（默认关）
  4. 公开我的笔记 `showNotes`（默认关）
  5. 公开关注与粉丝 `showFollows`（默认关）
- 保存至 `users.preferences.privacy`。

#### FR-1004 隐私联动

- 作者主页接口使用 `optionalAuth`：
  - `publicProfile=false` 且访问者不是本人、不是管理员 → 返回 403，前端展示「该用户已开启主页隐私保护」。
  - 本人访问自己的主页 → 正常返回。
  - 管理员访问任意主页 → 不受隐私限制。
- 收藏/点赞/笔记/关注粉丝：
  - 对应开关关闭时，接口不返回该部分数据；统计数字显示为「—」。
  - 前端对应 Tab 显示锁图标与「该用户未公开…内容」提示。
- 隐私校验必须在接口层完成，不能只依赖前端隐藏。

---

### 4.12 M-11：媒体、图库、专栏、动态

#### FR-1101 媒体库

- `POST /api/media/upload`，需登录，`multipart/form-data`，字段名 `file`。
- 支持图片、文档、压缩包、视频、音频；单文件最大 50MB。
- 文件按类型与用户命名，记录到 `media` 表（文件名、原始名、MIME、大小、URL、类型、上传者）。
- `GET /api/media` 查看自己的媒体；`DELETE /api/media/:id` 删除。

#### FR-1102 图库

- 路由 `/gallery`，公开浏览图片/音乐/视频作品。
- 数据模型：标题、类型、URL、封面、描述、时长、排序、作者。
- 登录用户可创建/编辑/删除自己的图库内容；管理员可在后台统一管理。

#### FR-1103 动态

- 支持发布生活动态，包含文字、图片、视频、音频、心情、位置。
- 公开列表 `GET /api/moments`，详情 `GET /api/moments/:id`。
- 登录用户可创建、编辑、删除自己的动态，可点赞。

#### FR-1104 专栏

- 详见 FR-0306。

---

### 4.13 M-12：搜索、RSS、SEO、AI、通知

#### FR-1201 全站搜索

- `GET /api/search?keyword=` 聚合搜索文章，并返回匹配的用户、分类与标签。
- `GET /api/search/suggest?q=` 返回文章、标签、分类、用户的输入联想。
- 当前使用数据库 `LIKE` 模糊匹配，不依赖外部搜索引擎。

#### FR-1202 RSS 与 SEO

- `/rss.xml`：输出已发布文章的 RSS 订阅源。
- `/sitemap.xml`：输出站点地图。
- `/robots.txt`：输出爬虫规则。
- 均需在 SPA 路由回退之前注册。

#### FR-1203 AI 学习助手「知途」

- `POST /api/ai/chat`，同一 IP 每分钟最多 10 次。
- 用于学习问答、内容摘要或写作辅助（取决于外部模型配置）。
- 未配置模型服务时不可用，不影响核心功能。

#### FR-1204 通知

- `GET /api/notifications` 当前用户通知列表。
- `POST /api/notifications/:id/read` 单条已读。
- `POST /api/notifications/read-all` 全部已读。
- `DELETE /api/notifications/:id` 删除单条；`DELETE /api/notifications` 清空。

#### FR-1205 站点公告

- `GET /api/announcements/active` 返回当前生效公告。
- 支持类型：`info` / `warning` / `success` / `error` / `maintenance`。
- 支持定时展示（`startAt` / `endAt`）、手动开关、优先级、是否可关闭、是否仅登录可见、是否强制阅读。
- 登录用户可标记已读（`POST /api/announcements/:id/read`）。
- 维护类型公告生效期间，`maintenanceGuard` 会拦截写操作。

---

### 4.14 M-13：后台管理

#### FR-1301 数据看板

- `GET /api/admin/stats`：用户数、文章数、待审核文章、评论数、资源数等。
- 仅管理员可访问。

#### FR-1302 用户管理

- `GET /api/admin/users`：分页、关键词、角色、状态筛选。
- `PUT /api/admin/users/:id/role`：修改角色（user/author/admin）。
- `PUT /api/admin/users/:id/status`：封禁/解封（active/banned）。
- 管理员不可通过该接口越权删除自己或进行危险操作（前端二次确认）。

#### FR-1303 文章审核

- `GET /api/admin/articles/pending`：待审核文章列表。
- `POST /api/admin/articles/:id/moderate`：通过/驳回，可附理由。
- 审核通过后文章状态转为 `published`，设置发布时间。
- 站点设置 `articleReview` 控制普通用户发布是否进入审核。

#### FR-1304 分类与标签管理

- 分类：新增、编辑、删除（`/api/categories`，管理员）。
- 标签：新增、编辑、删除（`/api/admin/tags`）。
- 分类与标签均有唯一 slug，删除前需检查是否被文章引用。

#### FR-1305 路线管理

- 管理员可创建、编辑、删除路线。
- 路线节点以 JSON 存储，包含章节标题、描述、关联文章等。

#### FR-1306 评论管理

- 全站评论列表、审核、删除、恶意评论检测与标记。
- 作者侧评论管理见 FR-0503。

#### FR-1307 资源管理

- 资源列表、新增、编辑、删除、审核。
- 资源状态与类型见 FR-0801 / FR-0805。

#### FR-1308 媒体、专栏、图库管理

- 媒体库上传与删除。
- 专栏、图库内容维护。

#### FR-1309 公告管理

- 新增、编辑、删除、启用/停用公告。
- 支持定时、优先级、强制阅读、仅登录可见等配置。

#### FR-1310 站点设置与功能开关

- `GET /api/settings`、`GET /api/settings/:key` 公开读取站点配置。
- `PUT /api/settings/:key`、`POST /api/settings/batch` 管理员更新。
- `GET /api/features` 获取功能开关；`PUT /api/admin/features` 管理员更新。
- `featureGuard` 对普通用户拦截被关闭的功能；`maintenanceGuard` 在维护期拦截写操作。

---

## 5. 技术约束

### 5.1 前端技术栈

| 技术 | 版本 | 用途 |
|------|------|------|
| Vue | 3.5.40 | 前端框架（Composition API + `<script setup>`） |
| Vite | 8.1.5 | 构建与开发服务器 |
| Vue Router | 4.4.5 | 路由与守卫 |
| Pinia | 2.2.4 | 用户状态与全局状态 |
| Tailwind CSS | 3.4.19 | 原子化样式与响应式布局 |
| Axios | 1.7.7 | HTTP 请求封装 |
| Vue Quill / Quill | 1.2.0 / 1.3.7 | 富文本编辑器 |
| marked | 14.1.2 | Markdown 渲染 |
| marked-katex-extension / KaTeX | 5.1.13 / 0.16.11 | 数学公式渲染 |
| highlight.js | 11.10.0 | 代码高亮 |
| Mermaid | 12.2.0 | 流程图/时序图渲染 |
| DOMPurify | 3.4.17 | HTML 安全清洗 |
| dayjs | 1.11.13 | 日期处理 |
| VueUse | 11.1.0 | 组合式工具函数 |

### 5.2 后端技术栈

| 技术 | 版本 | 用途 |
|------|------|------|
| Node.js | ≥ 22.18 / ≥ 24.12（前端 engines） | 运行时 |
| Express | 4.19.2 | Web 框架与路由 |
| Sequelize | 6.37.3 | ORM 与模型关联 |
| SQLite | sqlite3 6.0.1 / better-sqlite3 13.0.3 | 默认数据库 |
| MySQL / PostgreSQL | mysql2 3.11.3 / pg 8.23.0 | 可选数据库 |
| jsonwebtoken | 9.0.2 | JWT 签发与校验 |
| bcryptjs | 2.4.3 | 密码哈希 |
| Helmet | 7.1.0 | 安全响应头与 CSP |
| express-rate-limit | 7.4.0 | 接口限流 |
| express-validator | 7.4.0 | 参数校验 |
| Multer | 1.4.5-lts.1 | 文件上传 |
| Nodemailer | 6.9.16 | 邮箱验证码 |
| Winston | 3.15.0 | 日志 |
| ioredis | 5.4.1 | 可选缓存 |
| 阿里云短信 SDK | 2.0.0 | 手机号验证码 |

### 5.3 系统架构

```
┌──────────────────────────────────────────────┐
│  浏览器（Vue 3 SPA）                          │
│  Views / Components / Pinia / Router         │
│  Quill 编辑器 · Markdown/KaTeX/Mermaid 渲染  │
│  DOMPurify 清洗 · 知识图谱力导向布局          │
└──────────────────────┬───────────────────────┘
                       │ Axios / REST / JWT
┌──────────────────────▼───────────────────────┐
│  Express 应用                                 │
│  routes → controllers → models               │
│  middlewares: auth / upload / maintenance    │
│              featureGuard / rateLimit        │
└──────────────────────┬───────────────────────┘
                       │ Sequelize ORM
┌──────────────────────▼───────────────────────┐
│  SQLite（默认） / MySQL / PostgreSQL          │
│  25 个数据模型 · 软删除 · JSON 字段           │
└──────────────────────────────────────────────┘
```

### 5.4 响应格式

成功：

```json
{
  "code": 0,
  "message": "ok",
  "data": {}
}
```

失败：

```json
{
  "code": 1,
  "message": "错误说明"
}
```

- HTTP 状态码：`400` 参数错误、`401` 未登录/登录过期、`403` 权限不足、`404` 资源不存在、`500` 服务器错误。
- 列表接口统一返回 `{ list, total, page, pageSize, totalPages }`。
- 分页参数：`page` 默认 1，`pageSize` 默认 10，最大 50。

### 5.5 鉴权与安全约束

| 项目 | 规则 |
|------|------|
| 登录态 | JWT，默认 7 天，`Authorization: Bearer <token>` |
| 密码 | bcrypt 哈希（10 轮），禁止明文 |
| 路由守卫 | 前端 `meta.auth` / `meta.role` |
| 接口鉴权 | `authenticate` / `optionalAuth` / `requireRole('admin')` |
| 请求限流 | 全局限流 200 次/分钟；登录注册 20 次/15 分钟；AI 10 次/分钟；短信 1 次/分钟、5 次/15 分钟 |
| 安全响应头 | Helmet + CSP |
| XSS | 前端 DOMPurify 白名单清洗富文本 |
| SQL 注入 | Sequelize 参数化查询 |
| 上传限制 | 头像 5MB；媒体 50MB；扩展名白名单 |
| 隐私 | 接口层校验，未授权返回 403 |

### 5.6 部署与运行

| 场景 | 命令 |
|------|------|
| 安装依赖 | `npm install`（前端）；`cd backend && npm install` |
| 初始化数据 | `cd backend && npm run seed` |
| 开发前端 | `npm run dev` |
| 开发后端 | `cd backend && npm run dev` |
| 生产构建 | `npm run build` |
| 生产启动 | `cd backend && npm start`（Express 托管 `dist`） |

环境变量至少包含：`JWT_SECRET`、`JWT_EXPIRES_IN`、`DB_DIALECT`、数据库连接参数、`UPLOADS_PATH`；可选：邮箱 SMTP、阿里云短信、AI 模型服务、Redis。

---

## 6. 数据设计

### 6.1 数据模型总览

项目共 25 个 Sequelize 模型，按业务域分组如下：

| 业务域 | 数据表 | 说明 |
|--------|--------|------|
| 用户与安全 | `users`、`login_logs` | 账号与登录记录 |
| 内容组织 | `articles`、`categories`、`tags`、`article_tags`、`series` | 文章、分类、标签、文章标签、专栏 |
| 互动沉淀 | `comments`、`likes`、`collections`、`article_notes`、`follows` | 评论、点赞、收藏、笔记、关注 |
| 学习成长 | `roadmaps`、`roadmap_progress`、`check_ins`、`resources` | 路线、路线进度、每日打卡、资源 |
| 多媒体 | `media`、`galleries`、`moments` | 媒体库、图库、动态 |
| 通知公告 | `notifications`、`announcements`、`announcement_reads` | 通知、公告、公告已读 |
| 站点配置 | `settings` | 键值配置 |
| 预留 | `questions`、`answers` | 问答（未开放公开接口） |

### 6.2 核心表说明

#### users（用户）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER PK | 用户 ID |
| username | STRING(50) UNIQUE | 用户名 |
| email | STRING(100) UNIQUE | 邮箱 |
| password | STRING(255) | bcrypt 哈希 |
| nickname | STRING(50) | 昵称 |
| avatar | STRING(500) | 头像 URL |
| bio | TEXT | 简介 |
| socialLinks | JSON | 社交链接 |
| role | ENUM | visitor/user/author/admin |
| status | ENUM | active/banned |
| emailVerified | BOOLEAN | 邮箱是否验证 |
| phone | STRING(20) | 手机号 |
| preferences | JSON | 隐私等偏好 |
| autoApproveComments | BOOLEAN | 自己文章评论是否自动通过 |
| lastLoginAt | DATE | 最近登录时间 |

#### articles（文章）

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER PK | 文章 ID |
| title | STRING(200) | 标题 |
| slug | STRING(200) UNIQUE | URL 标识 |
| summary | TEXT | 摘要 |
| content | LONGTEXT | 正文 |
| extraContent | LONGTEXT | 富媒体扩展内容 |
| cover | STRING(500) | 封面 |
| type | ENUM | note/method/resource/review/qa |
| status | ENUM | draft/published/private/scheduled/pending |
| isTop / isFeatured | BOOLEAN | 置顶 / 精选 |
| viewCount / likeCount / collectCount / commentCount | INTEGER | 计数 |
| readingTime | INTEGER | 预计阅读时长 |
| publishedAt / scheduledAt | DATE | 发布时间 / 定时时间 |
| password | STRING(100) | 访问密码（空=无保护） |
| userId | INTEGER FK | 作者 |
| categoryId | INTEGER FK | 分类 |
| seriesId / seriesOrder | INTEGER | 专栏与排序 |
| deletedAt | DATE | 软删除时间 |

索引：`(status, published_at)`、`category_id`、`user_id`、`series_id`。

#### 其他核心表

| 表 | 关键字段 | 说明 |
|----|----------|------|
| `comments` | articleId、userId、parentId、status、isPinned、isMalicious | 评论与回复 |
| `likes` | userId、targetType、targetId | 通用点赞，唯一索引防重 |
| `collections` | userId、articleId、folder | 收藏，唯一索引防重 |
| `article_notes` | userId、articleId、content | 阅读笔记 |
| `follows` | userId、targetType、targetId | 关注关系，唯一索引防重 |
| `roadmaps` | title、slug、difficulty、nodes(JSON)、status | 学习路线 |
| `roadmap_progress` | userId、roadmapId、completedNodes(JSON) | 打卡进度，唯一索引 |
| `check_ins` | userId、date、content、duration、mood | 每日打卡，`(user_id,date)` 唯一 |
| `resources` | name、type、url、rating、status | 学习资源 |
| `media` | filename、url、mimeType、size、type、userId | 媒体库 |
| `series` | title、slug、description、status、userId | 专栏 |
| `galleries` | title、type、url、cover、sortOrder、userId | 图库 |
| `moments` | content、images(JSON)、video、audio、mood、likes | 动态 |
| `notifications` | userId、type、title、content、link、isRead | 站内通知 |
| `announcements` | title、content、type、startAt、endAt、isActive、forceRead | 站点公告 |
| `settings` | key、value | 站点配置 |

### 6.3 状态枚举

| 实体 | 枚举值 |
|------|--------|
| 用户角色 | visitor / user / author / admin |
| 用户状态 | active / banned |
| 文章状态 | draft / published / private / scheduled / pending |
| 文章类型 | note / method / resource / review / qa |
| 评论状态 | pending / approved / rejected / flagged |
| 资源类型 | book / course / tool / website / template |
| 资源状态 | pending / approved / rejected |
| 路线难度 | beginner / intermediate / advanced |
| 媒体类型 | image / file / video / audio |
| 公告类型 | info / warning / success / error / maintenance |

### 6.4 隐私字段

`users.preferences.privacy` 结构：

```json
{
  "publicProfile": true,
  "showCollections": false,
  "showLikes": false,
  "showNotes": false,
  "showFollows": false
}
```

读取时与默认值合并，避免历史用户缺少字段导致判断异常。

---

## 7. 非功能需求

### 7.1 安全性

- 密码必须哈希存储，接口与日志不得输出密码。
- 所有需登录接口必须校验 JWT；后台接口必须校验管理员角色。
- 隐私开关必须在接口层生效，禁止仅前端隐藏。
- 富文本渲染必须经过 DOMPurify 清洗，防止 XSS。
- 文件上传必须限制扩展名与大小，文件名随机化。
- 关键接口配置限流，防止暴力登录与短信轰炸。
- 生产环境必须替换默认 JWT 密钥与测试账号密码。

### 7.2 性能

- 本地开发环境首屏可交互时间目标 < 2 秒。
- 列表接口在千级数据量下响应目标 < 500ms。
- 文章列表、归档、图谱均采用分页或按需加载，避免一次性渲染过多节点。
- 知识图谱节点规模增大时，应增加抽稀、聚合或按分类加载策略。

### 7.3 兼容性

- 支持 Chrome、Edge、Firefox、Safari 近两年版本。
- 响应式适配桌面端（≥1280px）、平板与移动端（≥375px）。
- 桌面端文章目录右侧吸顶；移动端目录折叠到正文顶部。
- 深浅色主题下文字与背景对比度满足可读性要求。

### 7.4 易用性

- 表单错误提示明确，避免只提示「操作失败」。
- 空状态提供下一步操作入口（如「清除筛选」「开始阅读」）。
- 危险操作（删除、注销、彻底删除）必须二次确认。
- 加载状态使用骨架屏或禁用按钮，避免重复提交。

### 7.5 可维护性

- 前后端分离，接口统一 `/api` 前缀与响应结构。
- 后端按 `routes / controllers / middlewares / models / config / utils` 分层。
- 前端按 `views / components / composables / api / stores / router` 组织。
- 环境相关配置通过 `.env` 管理，不硬编码密钥。

### 7.6 数据可靠性

- 文章使用软删除，回收站可恢复。
- 关注、点赞、收藏、路线进度均有唯一索引，防止重复数据。
- 关键计数（点赞、收藏、评论）与明细表同步维护。
- 生产环境建议使用 MySQL/PostgreSQL，并配置定期备份。

---

## 8. 验收标准

### 8.1 核心验收用例

| 编号 | 场景 | 操作 | 预期结果 |
|------|------|------|----------|
| AC-01 | 注册 | 输入用户名、邮箱、验证码、密码 | 注册成功并自动登录，密码以哈希存储 |
| AC-02 | 登录 | admin / 123456 | 登录成功，进入管理员状态 |
| AC-03 | 文章审核 | 开启 `articleReview` 后普通用户发布文章 | 文章进入 `pending`，管理员通过后公开可见 |
| AC-04 | 文章目录 | 打开含 h1~h4 的文章 | 自动生成目录，点击可跳转对应标题 |
| AC-05 | 阅读笔记 | 在文章内新增笔记 → 个人中心查看 → 编辑 → 删除 | 全流程成功，数据仅本人可见 |
| AC-06 | 路线打卡 | 点击章节「打卡」→ 再点击取消 | 进度条、百分比、按钮状态同步变化 |
| AC-07 | 资源搜索 | 输入关键词 → 点击清空 | 列表按关键词过滤，清空后恢复全部 |
| AC-08 | 图谱筛选 | 取消一个分类 → 清空 → 只选一个分类 → 隐藏分类 | 节点数按分支变化，隐藏分类不删除文章/标签分支 |
| AC-09 | 隐私主页 | 关闭「公开个人主页」，匿名访问作者主页 | 返回 403，页面显示隐私保护提示 |
| AC-10 | 隐私内容 | 关闭「公开收藏」，其他用户访问作者主页 | 收藏 Tab 显示锁定提示，统计显示「—」 |
| AC-11 | 权限越权 | 普通用户访问 `/admin/users` 或后台接口 | 前端跳首页，接口返回 403 |
| AC-12 | 上传限制 | 上传超过 5MB 的头像 / 超过 50MB 的媒体 | 请求被拒绝并提示文件过大 |
| AC-13 | 构建 | 执行 `npm run build` | 构建成功，无编译错误 |
| AC-14 | 响应式 | 1440px 与 375px 宽度访问首页、文章、路线、图谱 | 无横向滚动、无内容遮挡，目录自适应 |

### 8.2 质量检查

- 前端生产构建通过。
- 后端健康检查 `/health` 返回 `{ status: 'ok' }`。
- 关键接口使用真实账号完成联调：登录、文章、笔记、评论、点赞、收藏、关注、路线、打卡、隐私。
- 浏览器完成端到端验证：设置弹窗、作者主页、图谱筛选、路线打卡。
- 布局检查：卡片底部对齐、无文本溢出、无元素重叠。

---

## 9. 风险与约束

| 风险 | 影响 | 应对 |
|------|------|------|
| SQLite 单机写入并发有限 | 高并发下写入排队 | 生产切换 MySQL/PostgreSQL；增加索引与连接池 |
| 邮件、短信、AI 依赖外部服务 | 未配置时相关功能不可用 | 功能降级；开发模式返回验证码；明确提示 |
| 富文本 XSS | 恶意脚本注入 | DOMPurify 清洗；CSP；后端输入长度限制 |
| 隐私逻辑回归 | 私密内容被越权访问 | 接口层统一校验；补充权限测试用例 |
| 默认测试密码过弱 | 演示环境被误登录 | 生产环境强制修改；初始化脚本区分环境 |
| 图谱规模增长 | 节点过多导致卡顿 | 按分类加载、节点聚合、限制渲染数量 |
| 今日计划/订阅为本地演示 | 用户误以为已云端保存 | 页面明确说明；后续接入后端持久化 |
| 外部链接资源失效 | 资源中心体验下降 | 管理员定期维护；增加失效反馈机制 |

---

## 10. 测试账号与演示数据

### 10.1 测试账号

| 账号 | 密码 | 角色 | 用途 |
|------|------|------|------|
| admin | 123456 | admin | 管理员，进入后台 |
| demo | 123456 | user | 普通用户，验证前台功能 |

> 当前种子数据中的用户密码统一为 `123456`，仅用于本地演示；生产环境必须修改。

### 10.2 演示数据快照

截至 2026-12-15 本地数据库：

| 数据 | 数量 |
|------|------|
| 文章 | 22 篇 |
| 分类 | 8 个 |
| 标签 | 21 个（图谱实际使用 20 个） |
| 资源 | 49 个 |
| 学习路线 | 6 条 |
| 图库图片 | 21 张 |
| 注册用户 | 11 位 |

---

## 附录 A：项目目录结构

```
xingtu/                              ← 前端（Vue 3 + Vite）
├── src/
│   ├── api/                         ← Axios 封装与接口模块
│   ├── components/                  ← 公共组件（ArticleCard、DailyPlan、TableOfContents…）
│   ├── composables/                 ← 组合式函数（useDailyPlan、useMessage…）
│   ├── layouts/                     ← AdminLayout 等布局
│   ├── router/index.js              ← 路由与守卫
│   ├── stores/user.js               ← Pinia 用户状态
│   ├── utils/                       ← 富文本、格式化等工具
│   ├── views/                       ← 前台与后台页面
│   └── assets/                      ← 样式与静态资源
├── backend/
│   ├── src/
│   │   ├── app.js                   ← Express 应用、Helmet、静态资源、SPA 回退
│   │   ├── server.js                ← 启动入口
│   │   ├── config/                  ← 数据库、种子数据
│   │   ├── controllers/             ← 业务控制器
│   │   ├── middlewares/             ← auth、upload、maintenance、featureGuard
│   │   ├── models/index.js          ← 25 个 Sequelize 模型与关联
│   │   ├── routes/index.js          ← RESTful 路由
│   │   └── utils/                   ← JWT、响应、分页、slug、阅读时长
│   └── uploads/                     ← 头像与媒体文件
└── package.json
```

## 附录 B：关键接口索引

| 领域 | 方法与路径 |
|------|------------|
| 认证 | `POST /api/auth/register`、`POST /api/auth/login`、`GET /api/auth/me` |
| 资料 | `PUT /api/auth/profile`、`PUT /api/auth/password`、`PUT /api/auth/privacy` |
| 手机 | `POST /api/auth/phone/send-code`、`PUT /api/auth/phone`、`DELETE /api/auth/phone` |
| 文章 | `GET /api/articles`、`GET /api/articles/:idOrSlug`、`POST/PUT/DELETE /api/articles` |
| 草稿/回收站 | `GET /api/articles/drafts`、`GET /api/articles/trash`、`POST /api/articles/:id/restore` |
| 文章互动 | `POST /api/articles/:id/like`、`POST /api/articles/:id/collect` |
| 笔记 | `GET/POST /api/articles/:articleId/notes`、`GET /api/notes/my`、`PUT/DELETE /api/notes/:id` |
| 评论 | `GET/POST /api/articles/:articleId/comments`、`POST /api/comments`、`DELETE /api/comments/:id` |
| 关注 | `POST /api/follow/:userId`、`GET /api/follow/following`、`GET /api/follow/followers` |
| 路线 | `GET /api/roadmaps`、`GET /api/roadmaps/:id`、`POST /api/roadmaps/:id/progress` |
| 打卡 | `POST /api/checkins`、`GET /api/checkins/stats`、`GET /api/checkins/calendar` |
| 资源 | `GET /api/resources`、`GET /api/resources/:id` |
| 归档 | `GET /api/articles/archive` |
| 搜索 | `GET /api/search`、`GET /api/search/suggest` |
| 媒体 | `POST /api/media/upload`、`GET /api/media`、`DELETE /api/media/:id` |
| 图库 | `GET /api/galleries`、`GET /api/galleries/:id` |
| 专栏 | `GET /api/series`、`GET /api/series/:idOrSlug` |
| 动态 | `GET /api/moments`、`POST /api/moments` |
| 通知 | `GET /api/notifications`、`POST /api/notifications/:id/read` |
| 公告 | `GET /api/announcements/active`、`POST /api/announcements/:id/read` |
| 后台 | `GET /api/admin/stats`、`GET /api/admin/users`、`GET /api/admin/articles/pending` |
| 设置 | `GET /api/settings`、`GET /api/features`、`PUT /api/admin/features` |
| AI | `POST /api/ai/chat` |
| SEO | `GET /rss.xml`、`GET /sitemap.xml`、`GET /robots.txt` |

## 附录 C：文档说明

- 本文档描述的是**当前代码已实现或已预留**的能力，未实现项已明确标注。
- 若后续接入 MySQL/PostgreSQL、Redis、全文检索或 AI 服务，应同步更新第 5、6、9 章。
- 文档中的数量为本地演示数据快照，不作为系统容量上限。
