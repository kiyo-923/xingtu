# 星途 — API 接口文档

> **文档编号：** XT-API-2026-002
> **版本号：** V1.0
> **编写日期：** 2026年12月15日
> **Base URL：** `/api`
> **协议：** HTTP（开发）/ HTTPS（生产）
> **数据格式：** JSON
> **文档状态：** 定稿（基于 xingtu-backend Express 实际路由修订）

---

## 修订记录

| 版本 | 日期 | 修订人 | 修订内容 |
|------|------|--------|----------|
| V1.0 | 2026-12-15 | 项目组 | 初始版本，覆盖认证、文章、笔记、评论、社交、路线打卡、资源、媒体、专栏图库、搜索、通知公告、设置、AI、后台管理与 SEO 共 15 个业务域 |

---

## 1. 通用规范

### 1.1 请求规范

| 规范项 | 说明 |
|--------|------|
| **Base URL** | `http://localhost:3000/api`（后端）；前端 `src/api/request.js` 中配置为 `/api`，由 Vite 代理转发 |
| **认证方式** | Bearer Token（JWT） |
| **请求头** | `Content-Type: application/json`（上传接口为 `multipart/form-data`） |
| **认证头** | `Authorization: Bearer <token>` |
| **权限控制** | 中间件：`authenticate`（必须登录）/ `optionalAuth`（登录则解析身份，未登录放行）/ `requireRole('admin')`（仅管理员） |
| **限流** | 全局 200 次/分钟；认证接口 20 次/15 分钟；AI 对话 10 次/分钟；短信验证码 1 次/分钟且 5 次/15 分钟 |

### 1.2 统一响应格式

本项目所有业务接口由 `backend/src/utils/helpers.js` 统一包装，**成功码为 `0`**（不是 200）。

**成功响应（HTTP 200）：**
```json
{
  "code": 0,
  "message": "ok",
  "data": {}
}
```

**失败响应：**
```json
{
  "code": 1,
  "message": "用户名或密码错误"
}
```

> 说明：`fail(res, message, code = 1, status = 400)`。业务校验失败时 `code` 通常为 `1`；部分控制器显式传入 `400/401/403/404`，此时 `code` 与 HTTP 状态码一致（如文章不存在返回 `{"code":404,"message":"文章不存在"}`）。前端判断逻辑统一为 `code === 0` 为成功，其余按 `message` 提示。

**鉴权中间件失败响应（无 `code` 字段）：**
```json
{ "message": "未登录" }
```

**错误码：**

| code | 含义 | 对应 HTTP 状态码 |
|------|------|------------------|
| 0 | 成功 | 200 |
| 1 | 业务校验失败（参数错误、重复、密码错误等） | 400 |
| 400 | 请求参数错误 / 业务失败 | 400 |
| 401 | 未登录 / Token 过期 / 账号被封禁 | 401 |
| 403 | 权限不足（非作者、非管理员、私密主页、密码文章密码错误） | 403 |
| 404 | 资源不存在 | 404 |
| 500 | 服务器内部错误 | 500 |

### 1.3 字段命名约定

- 请求参数与响应字段统一为 **camelCase**（如 `categoryId`、`pageSize`、`seriesOrder`）。
- 数据库列为 snake_case，Sequelize 模型自动映射，**前端无需做字段转换**。
- 时间字段为 ISO 8601 字符串（如 `2026-12-15T08:30:00.000Z`），日期字段为 `YYYY-MM-DD`（如打卡 `date`）。

### 1.4 认证方式说明

- 登录/注册成功后返回 `token`，前端存入 `localStorage`。
- `request.js` 请求拦截器自动附加 `Authorization: Bearer <token>`。
- Token 有效期 **7 天**（`JWT_EXPIRES_IN` 可配置），过期后返回 401，前端应清除登录态并跳转登录页。
- 账号状态为 `banned`（封禁）或已注销时，`authenticate` 直接返回 401。

### 1.5 分页与排序约定

| 参数 | 类型 | 默认 | 说明 |
|------|------|------|------|
| page | Number | 1 | 页码，最小 1 |
| pageSize | Number | 10 | 每页条数，范围 1~50（超过 50 按 50 处理） |

分页响应统一结构：

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "list": [],
    "total": 128,
    "page": 1,
    "pageSize": 10,
    "totalPages": 13
  }
}
```

排序参数（文章列表/搜索）：`sort=latest`（默认，按发布时间倒序）、`sort=hot`（浏览量倒序）、`sort=like`（点赞数倒序）。

---

## 2. 接口总览

| 模块 | 前缀 | 接口数 | 鉴权要求 |
|------|------|:------:|----------|
| 认证与账号 | `/api/auth` | 14 | 部分需登录 |
| 文章 | `/api/articles` | 20 | 读开放，写需登录 |
| 阅读笔记 | `/api/articles/:id/notes`、`/api/notes` | 5 | 登录 |
| 评论 | `/api/comments`、`/api/my` | 12 | 读开放，写需登录 |
| 关注 / 动态 / 用户发现 | `/api/follow`、`/api/moments`、`/api/users` | 12 | 登录（动态列表可匿名为空） |
| 学习路线与打卡 | `/api/roadmaps`、`/api/checkins` | 9 | 读开放，进度/打卡需登录 |
| 分类 / 标签 / 资源 | `/api/categories`、`/api/tags`、`/api/resources` | 9 | 读开放，管理需 admin |
| 专栏 / 图库 | `/api/series`、`/api/galleries` | 8 | 读开放，写需登录 |
| 上传与媒体 | `/api/upload`、`/api/media` | 4 | 登录 |
| 搜索 | `/api/search` | 2 | 开放 |
| 通知与公告 | `/api/notifications`、`/api/announcements` | 13 | 通知需登录，公告开放 |
| 站点设置 / 功能开关 | `/api/settings`、`/api/features` | 6 | 读开放，写需 admin |
| AI 助手（知途） | `/api/ai` | 1 | 开放（限流） |
| 后台管理 | `/api/admin` | 15 | admin |
| 站点级 | `/health`、`/rss.xml`、`/sitemap.xml`、`/robots.txt` | 4 | 开放 |

---

## 3. 认证与账号模块 API

### 3.1 发送邮箱验证码

```
POST /api/auth/send-code
```

**权限：** 公开（限流 20 次/15 分钟）

**请求体：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|:----:|------|
| email | String | ✅ | 待注册邮箱，需符合邮箱格式且未被注册 |

**成功响应：**
```json
{
  "code": 0,
  "message": "验证码已发送至邮箱，5 分钟内有效",
  "data": {}
}
```

**开发模式（未配置 SMTP 时）：**
```json
{
  "code": 0,
  "message": "开发模式：验证码 123456",
  "data": { "dev": true, "code": "123456" }
}
```

**错误码：** `1` 请输入邮箱 / 邮箱格式不正确 / 该邮箱已被注册

> 验证码保存在后端内存中，有效期 5 分钟，最多校验 3 次。

---

### 3.2 用户注册

```
POST /api/auth/register
```

**请求体：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|:----:|------|
| username | String | ✅ | 用户名（唯一） |
| email | String | ✅ | 邮箱（唯一），需先获取验证码 |
| password | String | ✅ | 密码（≥6 位，bcrypt 10 轮加密存储） |
| code | String | ✅ | 邮箱验证码 |

**成功响应：**
```json
{
  "code": 0,
  "message": "注册成功",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9....",
    "user": {
      "id": 21,
      "username": "student",
      "nickname": "student",
      "email": "student@example.com",
      "role": "user",
      "avatar": "/avatars/panda.svg",
      "preferences": {}
    }
  }
}
```

**错误码：**

| code | 说明 |
|------|------|
| 1 | 参数不完整 / 密码至少 6 位 / 邮箱格式不正确 |
| 1 | 验证码不存在或已失效 / 验证码已过期 / 验证码错误 / 尝试次数过多 |
| 1 | 用户名或邮箱已存在 |

> 注册成功即自动登录（返回 token），并按随机规则分配一个默认头像；同时写入一条 `success` 登录记录。

---

### 3.3 用户登录

```
POST /api/auth/login
```

**请求体：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|:----:|------|
| account | String | ✅ | 用户名或邮箱 |
| password | String | ✅ | 密码 |

**成功响应：**
```json
{
  "code": 0,
  "message": "登录成功",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9....",
    "user": {
      "id": 1,
      "username": "admin",
      "nickname": "星途管理员",
      "avatar": "/avatars/bear.svg",
      "email": "admin@xingtu.com",
      "role": "admin",
      "bio": "记录学习，构建自己的学习闭环。",
      "phone": null,
      "preferences": {
        "privacy": {
          "publicProfile": true,
          "showCollections": false,
          "showLikes": false,
          "showNotes": false,
          "showFollows": false
        }
      }
    }
  }
}
```

**错误码：**

| code | 说明 |
|------|------|
| 1 | 账号或密码错误（失败会写入 `failed` 登录记录） |
| 1 | 账号已被封禁 |

---

### 3.4 获取当前用户信息

```
GET /api/auth/me
```

**请求头：** `Authorization: Bearer <token>`　**权限：** 登录

**成功响应：** `data` 为完整用户对象（已排除 `password`），字段同登录返回的 `user`，另含 `status`、`emailVerified`、`autoApproveComments`、`lastLoginAt`、`createdAt`、`updatedAt`。

**错误码：** `401` 未登录 / 登录已过期 / 用户不存在或已被封禁

---

### 3.5 更新个人资料

```
PUT /api/auth/profile
```

**权限：** 登录

**请求体（字段白名单，均可选，至少一个）：**

| 参数 | 类型 | 说明 |
|------|------|------|
| nickname | String | 昵称 |
| bio | String | 个人简介 |
| avatar | String | 头像 URL（一般由头像上传接口返回） |

**成功响应：**
```json
{
  "code": 0,
  "message": "更新成功",
  "data": {
    "id": 1,
    "username": "admin",
    "nickname": "新昵称",
    "avatar": "/uploads/avatars/avatar_1_1765000000000_ab12cd.png",
    "email": "admin@xingtu.com",
    "role": "admin",
    "bio": "新的简介",
    "phone": null,
    "preferences": {}
  }
}
```

> **注意：** 邮箱与手机号不在此接口修改。手机号通过 3.8~3.10 的接口绑定/解绑；邮箱为注册凭证，注册后不可修改。

---

### 3.6 隐私设置

```
PUT /api/auth/privacy
```

**权限：** 登录

**请求体（五个布尔字段，均可选，只提交需要修改的项）：**

| 参数 | 类型 | 默认 | 说明 |
|------|------|------|------|
| publicProfile | Boolean | true | 主页是否公开。`false` 时非本人、非管理员访问作者主页返回 403 |
| showCollections | Boolean | false | 是否在主页展示「收藏」板块 |
| showLikes | Boolean | false | 是否在主页展示「点赞」板块 |
| showNotes | Boolean | false | 是否在主页展示「笔记」板块 |
| showFollows | Boolean | false | 是否在主页展示「关注/粉丝」板块 |

**成功响应：**
```json
{
  "code": 0,
  "message": "隐私设置已保存",
  "data": {
    "privacy": {
      "publicProfile": true,
      "showCollections": false,
      "showLikes": true,
      "showNotes": false,
      "showFollows": false
    }
  }
}
```

> 隐私开关会实时影响 `GET /api/articles/author/:idOrUsername` 返回的 `permissions`、`stats` 与 `sections`，实现主页内容的联动隐藏。

---

### 3.7 修改密码

```
PUT /api/auth/password
```

**权限：** 登录

**请求体：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|:----:|------|
| oldPassword | String | ✅ | 原密码 |
| newPassword | String | ✅ | 新密码（≥6 位） |

**成功响应：**
```json
{ "code": 0, "message": "密码修改成功", "data": {} }
```

**错误码：** `1` 请输入原密码和新密码 / 新密码至少 6 位 / 原密码错误

---

### 3.8 发送手机验证码

```
POST /api/auth/phone/send-code
```

**权限：** 登录（限流：1 次/分钟，5 次/15 分钟）

**请求体：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|:----:|------|
| phone | String | ✅ | 11 位手机号（正则 `^1[3-9]\d{9}$`） |

**成功响应：**
```json
{ "code": 0, "message": "验证码已发送，5 分钟内有效", "data": {} }
```

**开发模式：** `data` 为 `{ "dev": true, "code": "123456" }`

**错误码：** `1` 请输入手机号 / 手机号格式不正确 / 该手机号已被其他账号绑定 / 发送过于频繁，请稍后再试 / 短信服务配置异常，请联系管理员

---

### 3.9 绑定 / 换绑手机号

```
PUT /api/auth/phone
```

**权限：** 登录

**请求体：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|:----:|------|
| phone | String | ✅ | 手机号 |
| code | String | ✅ | 短信验证码 |

**成功响应：**
```json
{ "code": 0, "message": "手机号绑定成功", "data": { "phone": "13800138000" } }
```

**错误码：** `1` 请输入手机号 / 手机号格式不正确 / 请输入短信验证码 / 验证码错误或已过期 / 该手机号已被其他账号绑定

---

### 3.10 解绑手机号

```
DELETE /api/auth/phone
```

**权限：** 登录

**成功响应：**
```json
{ "code": 0, "message": "手机号已解绑", "data": {} }
```

**错误码：** `1` 未绑定手机号

---

### 3.11 登录记录

```
GET /api/auth/login-logs
```

**权限：** 登录

**查询参数：**

| 参数 | 类型 | 默认 | 说明 |
|------|------|------|------|
| page | Number | 1 | 页码 |
| pageSize | Number | 20 | 每页条数（最大 50） |

**成功响应：**
```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "list": [
      {
        "id": 305,
        "userId": 1,
        "ip": "127.0.0.1",
        "userAgent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) ...",
        "location": "本机",
        "status": "success",
        "message": "登录成功",
        "createdAt": "2026-12-15T02:10:31.000Z"
      }
    ],
    "total": 42
  }
}
```

> 与通用分页响应不同，此接口只返回 `list` 与 `total`，不含 `page/pageSize/totalPages`。

---

### 3.12 账号注销

```
DELETE /api/auth/account
```

**权限：** 登录

**请求体：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|:----:|------|
| confirm | String | ✅ | 固定传 `DELETE` 作为二次确认 |

**成功响应：**
```json
{ "code": 0, "message": "账号已注销", "data": {} }
```

**错误码：** `1` 请输入 DELETE 以确认注销

> 注销为「匿名化 + 软停用」：用户名改为 `deleted_{id}_{时间戳}`、邮箱改为 `deleted_{id}@removed.local`、清空密码/头像/简介/手机号/社交链接，状态置为 `banned`。历史文章与评论保留但作者显示为「已注销用户」。

---

### 3.13 修改登录邮箱

修改邮箱需两步：先向新邮箱发送验证码，再携带验证码提交。

#### 3.13.1 发送新邮箱验证码

```
POST /api/auth/email/send-code
```

**权限：** 登录（限流 20 次/15 分钟）

**请求体：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|:----:|------|
| email | String | ✅ | 新邮箱地址，格式合法、未被其他账号占用、且与当前邮箱不同 |

**成功响应：**
```json
{ "code": 0, "message": "验证码已发送至邮箱，5 分钟内有效", "data": {} }
```

**开发模式（未配置 SMTP）：** `data` 为 `{ "dev": true, "code": "123456" }`

**错误码：** `1` 请输入邮箱 / 邮箱格式不正确 / 新邮箱与当前邮箱相同 / 该邮箱已被其他账号使用

#### 3.13.2 提交新邮箱

```
PUT /api/auth/email
```

**权限：** 登录

**请求体：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|:----:|------|
| email | String | ✅ | 新邮箱地址 |
| code | String | ✅ | 新邮箱收到的 6 位验证码 |

**成功响应：**
```json
{ "code": 0, "message": "邮箱修改成功，下次可用新邮箱登录", "data": { "email": "num1@example.com" } }
```

**错误码：**

| code | 说明 |
|------|------|
| 1 | 请输入新邮箱 / 邮箱格式不正确 / 请输入邮箱验证码 |
| 1 | 新邮箱与当前邮箱相同 / 该邮箱已被其他账号使用 |
| 1 | 验证码不存在或已失效 / 验证码已过期 / 验证码错误 / 尝试次数过多 |
| 404 | 用户不存在 |

> 修改成功后 `emailVerified` 置为 `true`；用户名登录不受影响，邮箱登录需使用新地址。验证码与注册共用同一套内存存储（5 分钟有效、最多校验 3 次）。

---

## 4. 文章模块 API

### 4.1 文章列表

```
GET /api/articles
```

**权限：** 公开

**查询参数：**

| 参数 | 类型 | 默认 | 说明 |
|------|------|------|------|
| page | Number | 1 | 页码 |
| pageSize | Number | 10 | 每页条数（≤50） |
| category | String | - | 分类 slug |
| tag | String | - | 标签 slug |
| sort | String | latest | `latest` / `hot` / `like` |
| keyword | String | - | 标题或摘要模糊匹配 |

**成功响应：**
```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "list": [
      {
        "id": 12,
        "title": "如何搭建自己的学习闭环",
        "slug": "ruhe-dajian-ziJi-de-xuexi-bihuan-m1x2k3",
        "summary": "从输入到输出，把碎片笔记串成体系。",
        "cover": "/uploads/media/cover_12.jpg",
        "type": "method",
        "status": "published",
        "isTop": false,
        "isFeatured": true,
        "viewCount": 320,
        "likeCount": 18,
        "collectCount": 9,
        "commentCount": 4,
        "readingTime": 6,
        "publishedAt": "2026-11-20T03:00:00.000Z",
        "author": { "id": 1, "username": "admin", "nickname": "星途管理员", "avatar": "/avatars/bear.svg" },
        "category": { "id": 2, "name": "学习方法", "slug": "method" },
        "tags": [{ "id": 5, "name": "效率", "slug": "xiaolv-m1x2k4" }]
      }
    ],
    "total": 36,
    "page": 1,
    "pageSize": 10,
    "totalPages": 4
  }
}
```

> 列表仅返回 `status = published` 的文章；`content`、`extraContent` 等大字段不在此接口返回。

---

### 4.2 文章详情

```
GET /api/articles/:idOrSlug
```

**权限：** 公开（可选登录，用于返回点赞/收藏状态）

**路径参数：**

| 参数 | 说明 |
|------|------|
| idOrSlug | 纯数字按 `id` 查询，否则按 `slug` 查询 |

**成功响应：**
```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "article": {
      "id": 12,
      "title": "如何搭建自己的学习闭环",
      "slug": "ruhe-dajian-ziJi-de-xuexi-bihuan-m1x2k3",
      "summary": "从输入到输出，把碎片笔记串成体系。",
      "content": "<p>正文 HTML…</p>",
      "extraContent": "<p>扩展富媒体内容…</p>",
      "cover": "/uploads/media/cover_12.jpg",
      "type": "method",
      "status": "published",
      "hasPassword": false,
      "isTop": false,
      "isFeatured": true,
      "viewCount": 321,
      "likeCount": 18,
      "collectCount": 9,
      "commentCount": 4,
      "readingTime": 6,
      "publishedAt": "2026-11-20T03:00:00.000Z",
      "scheduledAt": null,
      "seriesId": 3,
      "seriesOrder": 2,
      "userId": 1,
      "categoryId": 2,
      "author": {
        "id": 1,
        "username": "admin",
        "nickname": "星途管理员",
        "avatar": "/avatars/bear.svg",
        "bio": "记录学习，构建学习闭环。"
      },
      "category": { "id": 2, "name": "学习方法", "slug": "method" },
      "tags": [{ "id": 5, "name": "效率", "slug": "xiaolv-m1x2k4" }],
      "series": { "id": 3, "title": "前端进阶之路", "slug": "qianduan-jinjie", "cover": null, "description": "系统梳理前端知识" },
      "liked": false,
      "collected": false
    },
    "related": [
      { "id": 9, "title": "番茄工作法的正确用法", "slug": "fanqie-gongzuofa-abc123", "cover": null, "summary": "…", "publishedAt": "2026-11-02T02:00:00.000Z" }
    ],
    "prev": { "id": 8, "title": "上一篇标题", "slug": "prev-slug" },
    "next": { "id": 15, "title": "下一篇标题", "slug": "next-slug" }
  }
}
```

**错误码：**

| code | 说明 |
|------|------|
| 404 | 文章不存在；或文章未发布且当前用户既非作者也非管理员 |

> 每次调用会令 `viewCount + 1`。`related` 为同分类下浏览量最高的 5 篇；`prev`/`next` 按 `publishedAt` 相邻。
>
> **密码文章：** 响应中不返回 `password` 字段，只返回布尔值 `hasPassword`。当文章设有密码且请求者既非作者也非管理员时，额外返回 `"locked": true`，且 `content`、`extraContent` 均不下发；前端需调用 4.11 解锁后使用其返回的完整文章对象渲染。

---

### 4.3 文章归档

```
GET /api/articles/archive
```

**权限：** 公开

**成功响应（按年月分组，无分页）：**
```json
{
  "code": 0,
  "message": "ok",
  "data": [
    {
      "year": "2026",
      "month": "11",
      "count": 2,
      "items": [
        {
          "id": 12,
          "title": "如何搭建自己的学习闭环",
          "slug": "ruhe-dajian-ziJi-de-xuexi-bihuan-m1x2k3",
          "date": "2026-11-20T03:00:00.000Z",
          "category": { "id": 2, "name": "学习方法", "slug": "method" },
          "tags": [{ "id": 5, "name": "效率", "slug": "xiaolv-m1x2k4" }]
        }
      ]
    }
  ]
}
```

---

### 4.4 作者主页

```
GET /api/articles/author/:idOrUsername
```

**权限：** 公开（可选登录；主页私密时仅本人/管理员可访问）

**路径参数：** `idOrUsername` 纯数字按 `id`，否则按 `username`。

**查询参数：** `page`、`pageSize`（用于作者已发布文章的分页）

**成功响应：**
```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "author": {
      "id": 3,
      "username": "demo",
      "nickname": "体验用户",
      "avatar": "/avatars/cat.svg",
      "bio": "在学习路上",
      "socialLinks": null
    },
    "list": [],
    "total": 8,
    "page": 1,
    "pageSize": 10,
    "totalPages": 1,
    "permissions": {
      "collections": false,
      "likes": true,
      "notes": false,
      "follows": false
    },
    "stats": {
      "articles": 8,
      "collections": null,
      "likes": 12,
      "notes": null,
      "following": null,
      "followers": null
    },
    "sections": {
      "collections": null,
      "likes": [ { "id": 7, "title": "…", "slug": "…", "author": {}, "category": {}, "tags": [] } ],
      "notes": null,
      "following": null,
      "followers": null
    }
  }
}
```

**错误码：**

| code | HTTP | 说明 |
|------|------|------|
| 404 | 404 | 作者不存在 |
| 403 | 403 | 该用户已开启主页隐私保护（`privacy.publicProfile = false`） |

> `author` 中已剔除 `preferences` 与 `role`。`permissions` 为四项板块的可见性；`stats` 中未授权的统计项为 `null`；`sections` 中未授权板块及无数据板块均为 `null`（有权限但无数据时为 `[]`）。收藏/点赞/笔记各取最近 50 条，关注/粉丝各取最多 100 条。

---

### 4.5 创建文章

```
POST /api/articles
```

**权限：** 登录

**请求体：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|:----:|------|
| title | String | ✅ | 标题（≤200 字），用于生成 `slug` |
| content | String | 条件 | 正文 HTML。与 `extraContent` 至少填一个 |
| extraContent | String | 条件 | 扩展富媒体内容。新前端只写此字段，非空时自动同步给 `content` |
| summary | String | 否 | 摘要，缺省取正文前 150 字 |
| cover | String | 否 | 封面图 URL（传数组时取第一张） |
| type | String | 否 | `note`（默认）/ `method` / `resource` / `review` / `qa` |
| categoryId | Number | 否 | 分类 ID |
| tags | String[] | 否 | 标签名数组，不存在时自动创建 |
| isTop | Boolean | 否 | 是否置顶 |
| isFeatured | Boolean | 否 | 是否精选 |
| status | String | 否 | `draft`（默认）/ `published` / `private` / `scheduled` / `pending` |
| scheduledAt | String | 否 | 定时发布时间（`status = scheduled` 时生效） |
| password | String | 否 | 文章访问密码 |
| seriesId | Number | 否 | 所属专栏 ID |
| seriesOrder | Number | 否 | 专栏内排序 |

**成功响应：** `data` 为创建后的文章对象，`message` 为 `创建成功` 或 `已提交审核，通过后自动发布`。

**错误码：** `1` 标题和内容不能为空

> 站点设置 `articleReview = "1"` 时，非管理员发布（`status=published`）会被自动改写为 `pending` 并等待审核；`readingTime` 按每 400 字 1 分钟自动计算。

---

### 4.6 更新文章

```
PUT /api/articles/:id
```

**权限：** 登录（仅作者本人或管理员）

**请求体：** 字段同 4.5（`tags` 传入时整体覆盖原标签集合）。

**成功响应：** `data` 为更新后的文章对象，`message` 为 `更新成功`。

**错误码：**

| code | 说明 |
|------|------|
| 404 | 文章不存在 |
| 403 | 无权操作 |
| 1 | （开启审核时）普通用户发布请求被改写为待审核 |

> 若 `content` 为空而 `extraContent` 非空，会用 `extraContent` 回填 `content`，避免清空正文；`status` 首次变为 `published` 时自动写入 `publishedAt`。

---

### 4.7 删除文章

```
DELETE /api/articles/:id
```

**权限：** 登录（作者本人或管理员）

**成功响应：**
```json
{ "code": 0, "message": "删除成功", "data": null }
```

> 软删除，文章进入回收站（`GET /api/articles/trash`），可通过 4.12 恢复。

---

### 4.8 点赞 / 取消点赞

```
POST /api/articles/:id/like
```

**权限：** 登录

**成功响应（点赞）：**
```json
{ "code": 0, "message": "ok", "data": { "liked": true, "likeCount": 19 } }
```

**成功响应（取消）：**
```json
{ "code": 0, "message": "ok", "data": { "liked": false, "likeCount": 18 } }
```

> 幂等切换。点赞他人文章会给作者发送 `like` 类型通知。

---

### 4.9 收藏 / 取消收藏

```
POST /api/articles/:id/collect
```

**权限：** 登录

**请求体（可选）：**

| 参数 | 类型 | 说明 |
|------|------|------|
| folder | String | 收藏夹名称，默认 `default` |

**成功响应：**
```json
{ "code": 0, "message": "ok", "data": { "collected": true } }
```

> 收藏他人文章会给作者发送 `collect` 类型通知。

---

### 4.10 置顶 / 取消置顶

```
POST /api/articles/:id/top
```

**权限：** 登录（作者本人或管理员）

**成功响应：**
```json
{ "code": 0, "message": "ok", "data": { "isTop": true } }
```

---

### 4.11 密码文章校验

```
POST /api/articles/:idOrSlug/verify-password
```

**权限：** 公开

**请求体：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|:----:|------|
| password | String | 条件 | 文章访问密码；文章无密码时可不传 |

**成功响应：**
```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "unlocked": true,
    "article": { "id": 12, "content": "<p>正文 HTML…</p>", "extraContent": "…", "hasPassword": true, "liked": false, "collected": false }
  }
}
```

> 校验通过后直接返回完整文章对象（含 `author`、`category`、`tags`、`series` 及当前用户的 `liked`/`collected`），前端无需再次请求详情；文章无密码时 `article` 同样返回。

**错误码：** `400` 请输入密码 / `403` 密码错误 / `404` 文章不存在

---

### 4.12 我的文章 / 草稿 / 回收站

#### 4.12.1 我的文章列表

```
GET /api/articles/my
```

**权限：** 登录（管理员默认看全部，`mine=1` 时只看自己）

| 参数 | 类型 | 说明 |
|------|------|------|
| page / pageSize | Number | 分页 |
| status | String | 按状态过滤 |
| keyword | String | 标题模糊匹配 |
| mine | String | `1` 或 `true` 时强制只查当前用户 |

**成功响应：** 标准分页结构，`list` 项含 `author`、`category`、`tags`。

#### 4.12.2 草稿箱

```
GET /api/articles/drafts
```

返回 `status` 为 `draft` 或 `scheduled` 的文章（标准分页结构）。

#### 4.12.3 回收站

```
GET /api/articles/trash
```

返回当前用户已软删除的文章（标准分页结构，含 `deletedAt`）。

#### 4.12.4 恢复文章

```
POST /api/articles/:id/restore
```

**成功响应：** `{ "code": 0, "message": "恢复成功", "data": null }`

#### 4.12.5 彻底删除

```
DELETE /api/articles/:id/force
```

**成功响应：** `{ "code": 0, "message": "彻底删除成功", "data": null }`

> 4.12.2~4.12.5 均只作用于当前用户自己的文章。

---

### 4.13 我的收藏 / 我的点赞

#### 4.13.1 我的收藏

```
GET /api/articles/my/collections
```

**权限：** 登录　**参数：** `page`、`pageSize`

**成功响应：** 标准分页结构，`list` 为文章对象（含 `author`、`category`），按收藏时间倒序。

#### 4.13.2 我的点赞

```
GET /api/articles/my/likes
```

**权限：** 登录　**参数：** `page`、`pageSize`

**成功响应：** 标准分页结构，`list` 为已发布文章对象，按点赞时间倒序。

---

### 4.14 创作统计 / 创作中心

#### 4.14.1 创作统计

```
GET /api/articles/stats
```

**权限：** 登录

**成功响应：**
```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "total": 12,
    "published": 9,
    "draft": 3,
    "views": 1580,
    "likes": 96,
    "collects": 41,
    "comments": 23
  }
}
```

#### 4.14.2 创作中心

```
GET /api/articles/my/creator-center
```

**权限：** 登录

**成功响应（节选）：**
```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "total": 12,
    "published": 9,
    "draft": 3,
    "views": 1580,
    "likes": 96,
    "collects": 41,
    "comments": 23,
    "avgViews": 176,
    "avgLikes": 11,
    "topArticles": [
      { "id": 12, "title": "如何搭建自己的学习闭环", "slug": "…", "viewCount": 321, "likeCount": 18, "commentCount": 4, "publishedAt": "2026-11-20T03:00:00.000Z" }
    ],
    "trend": [
      { "date": "12/15", "weekday": "二", "posts": 0, "views": 0, "likes": 0 }
    ],
    "achievements": [
      { "key": "first_post", "name": "首次发布", "icon": "✍️", "unlocked": true, "threshold": 1 }
    ],
    "level": { "name": "进阶", "icon": "🚀", "color": "pink", "next": 10, "progress": 9 }
  }
}
```

> `trend` 固定返回最近 14 天；`level` 依据已发布文章数分级（新手 <3 / 进阶 ≥3 / 达人 ≥10 / 专家 ≥20 / 大师 ≥50）；`achievements` 共 8 项成就。

---

## 5. 阅读笔记模块 API

### 5.1 当前文章下我的笔记

```
GET /api/articles/:articleId/notes
```

**权限：** 登录

**成功响应：**
```json
{
  "code": 0,
  "message": "ok",
  "data": [
    { "id": 31, "userId": 3, "articleId": 12, "content": "这里的闭环模型可以套用到我的周计划。", "createdAt": "2026-12-14T09:20:00.000Z", "updatedAt": "2026-12-14T09:20:00.000Z" }
  ]
}
```

> 仅返回当前用户自己的笔记，按创建时间倒序，无分页。

---

### 5.2 新增笔记

```
POST /api/articles/:articleId/notes
```

**权限：** 登录

**请求体：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|:----:|------|
| content | String | ✅ | 笔记内容，最长 5000 字（超出自动截断，首尾空白会被去除） |

**成功响应：**
```json
{ "code": 0, "message": "笔记已保存", "data": { "id": 32, "userId": 3, "articleId": 12, "content": "…", "updatedAt": "2026-12-15T01:00:00.000Z" } }
```

**错误码：** `1` 笔记内容不能为空 / `404` 文章不存在

---

### 5.3 我的全部笔记

```
GET /api/notes/my
```

**权限：** 登录

**成功响应：**
```json
{
  "code": 0,
  "message": "ok",
  "data": [
    {
      "id": 32,
      "userId": 3,
      "articleId": 12,
      "content": "…",
      "updatedAt": "2026-12-15T01:00:00.000Z",
      "article": { "id": 12, "title": "如何搭建自己的学习闭环", "slug": "…", "cover": null }
    }
  ]
}
```

> 按更新时间倒序，返回全部笔记。是否对他人可见由作者主页隐私项 `showNotes` 控制。

---

### 5.4 更新笔记

```
PUT /api/notes/:id
```

**权限：** 登录（仅笔记本人）

**请求体：** `content`（String，必填，≤5000 字）

**成功响应：** `{ "code": 0, "message": "笔记已更新", "data": { ...note } }`

**错误码：** `404` 笔记不存在（含非本人笔记，做了归属校验）

---

### 5.5 删除笔记

```
DELETE /api/notes/:id
```

**权限：** 登录（仅笔记本人）

**成功响应：** `{ "code": 0, "message": "笔记已删除", "data": null }`

---

## 6. 评论模块 API

### 6.1 文章评论列表

```
GET /api/articles/:articleId/comments
```

**权限：** 公开

**成功响应（树状结构，无分页）：**
```json
{
  "code": 0,
  "message": "ok",
  "data": [
    {
      "id": 88,
      "content": "写得很清楚，收藏了。",
      "articleId": 12,
      "userId": 5,
      "parentId": null,
      "status": "approved",
      "isPinned": true,
      "likeCount": 2,
      "createdAt": "2026-12-10T06:00:00.000Z",
      "user": { "id": 5, "username": "lisi", "nickname": "李四", "avatar": "/avatars/dog.svg" },
      "replyToUser": null,
      "replies": [
        {
          "id": 89,
          "content": "同感 +1",
          "parentId": 88,
          "user": { "id": 6, "username": "wangwu", "nickname": "王五" },
          "replyToUser": { "id": 5, "username": "lisi", "nickname": "李四" },
          "replies": []
        }
      ]
    }
  ]
}
```

> 仅返回 `status = approved` 的评论；所有后代回复统一平铺挂在根评论的 `replies` 下，用 `replyToUser` 标识回复对象；排序规则为「置顶优先，其次按时间倒序」。

---

### 6.2 发表评论

```
POST /api/comments
```

**权限：** 登录

**请求体：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|:----:|------|
| articleId | Number | ✅ | 文章 ID |
| content | String | ✅ | 评论内容（非空） |
| parentId | Number | 否 | 父评论 ID（回复时传） |

**成功响应（直接发布）：**
```json
{
  "code": 0,
  "message": "评论成功",
  "data": {
    "id": 90,
    "content": "受益匪浅",
    "articleId": 12,
    "userId": 3,
    "parentId": null,
    "status": "approved",
    "user": { "id": 3, "username": "demo", "nickname": "体验用户", "avatar": "/avatars/cat.svg" }
  }
}
```

**成功响应（待审核）：** `message` 为 `评论已提交，等待作者审核`，`data.status = "pending"`

**审核规则：**

| 条件 | 结果 |
|------|------|
| 评论者即文章作者 / 评论者为管理员 | 直接 `approved` |
| 站点设置 `commentModeration = "auto"` | 直接 `approved` |
| 文章作者开启 `autoApproveComments` | 直接 `approved` |
| 其余情况 | 进入 `pending`，并给评论者与作者各发一条通知 |

**错误码：** `1` 评论不能为空 / `404` 文章不存在

---

### 6.3 删除评论

```
DELETE /api/comments/:id
```

**权限：** 登录（评论作者本人 / 文章作者 / 管理员）

**成功响应：** `{ "code": 0, "message": "删除成功", "data": null }`

**错误码：** `404` 评论不存在 / `403` 无权操作

> 仅当被删评论为 `approved` 状态时才回减文章 `commentCount`；若非本人删除，会给评论作者发通知。

---

### 6.4 我的评论

```
GET /api/comments/my
```

**权限：** 登录

**成功响应：** `data` 为评论数组（最多 50 条，仅 `approved`），每条含所属 `article: { id, title, slug }`。

---

### 6.5 我名下文章的评论

```
GET /api/my/comments
```

**权限：** 登录（文章作者视角）

**查询参数：** `page`、`pageSize`、`status`、`keyword`

**成功响应：** 标准分页结构，`list` 项含 `user`、`article: { id, title, slug }`、`parent`。

---

### 6.6 待审核评论列表

```
GET /api/comments/pending
```

**权限：** 登录

**查询参数：** `page`、`pageSize`

**成功响应：** 标准分页结构。

> 管理员可见全站 `pending` + `flagged` 评论；普通作者仅可见自己文章下的 `pending` 评论。

---

### 6.7 审核评论

```
POST /api/comments/:id/moderate
```

**权限：** 登录（**仅该评论所属文章的作者**，管理员不具备代审权限）

**请求体：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|:----:|------|
| action | String | ✅ | `approve` 通过 / `reject` 拒绝 |

**成功响应：**
```json
{ "code": 0, "message": "已通过", "data": { "status": "approved" } }
```

**错误码：**

| code | 说明 |
|------|------|
| 400 | 无效操作 / 该评论已被标记为恶意内容，不能通过发布 / 该评论不在待审核状态 |
| 403 | 只有作品作者可以审核其作品下的评论 |
| 404 | 评论不存在 / 文章不存在 |

---

### 6.8 置顶 / 取消置顶评论

```
POST /api/comments/:id/pin
```

**权限：** 登录（仅文章作者）

**成功响应：**
```json
{ "code": 0, "message": "已置顶", "data": { "isPinned": true } }
```

**错误码：** `400` 只能置顶一级评论 / `403` 只有文章作者可以置顶评论

---

### 6.9 评论审核设置（作者自动通过）

#### 查询

```
GET /api/my/comment-settings
```

**成功响应：** `{ "code": 0, "message": "ok", "data": { "autoApprove": false } }`

#### 修改

```
PUT /api/my/comment-settings
```

**请求体：** `{ "autoApprove": true }`

**成功响应：** `{ "code": 0, "message": "已开启自动通过", "data": { "autoApprove": true } }`

---

### 6.10 恶意评论治理（管理员）

#### 6.10.1 批量检测

```
POST /api/admin/comments/detect
```

**权限：** admin

**成功响应：**
```json
{
  "code": 0,
  "message": "已标记 2 条恶意评论",
  "data": {
    "scanned": 7,
    "flagged": 2,
    "items": [{ "id": 95, "userId": 9, "reason": "垃圾广告 / spam" }]
  }
}
```

> 扫描全部 `pending` 评论，命中规则（辱骂/人身攻击、垃圾广告、违法不良信息）的自动置为 `flagged` 并通知发布者。

#### 6.10.2 标记单条恶意评论

```
POST /api/admin/comments/:id/flag
```

**权限：** admin

**请求体（可选）：** `{ "reason": "人工判定说明" }`

**成功响应：**
```json
{
  "code": 0,
  "message": "已标记为恶意评论并提醒发布者",
  "data": { "status": "flagged", "isMalicious": true, "reason": "垃圾广告 / spam" }
}
```

---

## 7. 社交模块 API（关注 / 动态 / 用户发现）

### 7.1 关注 / 取消关注

```
POST /api/follow/:userId
```

**权限：** 登录

**路径参数：** `userId` 目标用户 ID

**成功响应（关注）：**
```json
{
  "code": 0,
  "message": "关注成功",
  "data": {
    "following": true,
    "followingCount": 6,
    "followersCount": 2,
    "targetFollowersCount": 11
  }
}
```

**成功响应（取关）：** `following` 为 `false`，`message` 为 `已取消关注`

**错误码：** `1` 不能关注自己 / `1` 该账号已注销或不可关注 / `404` 用户不存在

> 幂等切换（并发重复点击不报错）；关注成功后会给被关注者发送 `follow` 类型通知，取关不通知。统计数与列表使用同一套「有效账号」过滤规则。

---

### 7.2 关注状态

```
GET /api/follow/check/:userId
```

**权限：** 公开（未登录返回 `false`）

**成功响应：** `{ "code": 0, "message": "ok", "data": { "following": true } }`

---

### 7.3 关注统计

```
GET /api/follow/stats
```

**权限：** 登录

**成功响应：** `{ "code": 0, "message": "ok", "data": { "followingCount": 6, "followersCount": 2 } }`

---

### 7.4 我关注的人

```
GET /api/follow/following
```

**权限：** 登录

**成功响应（数组，无分页）：**
```json
{
  "code": 0,
  "message": "ok",
  "data": [
    {
      "id": 1,
      "username": "admin",
      "nickname": "星途管理员",
      "avatar": "/avatars/bear.svg",
      "bio": "…",
      "role": "admin",
      "createdAt": "2026-01-01T00:00:00.000Z",
      "articleCount": 12,
      "isFollowing": true
    }
  ]
}
```

---

### 7.5 我的粉丝

```
GET /api/follow/followers
```

**权限：** 登录

**成功响应：** 结构同 7.4，`isFollowing` 表示我是否也关注了该粉丝（互关判断）。

---

### 7.6 用户搜索 / 发现

```
GET /api/users/search
```

**权限：** 公开（可选登录，用于返回 `isFollowing`）

**查询参数：**

| 参数 | 类型 | 说明 |
|------|------|------|
| keyword | String | 用户名或昵称模糊匹配；不传则返回全站活跃用户（最多 30 人） |

**成功响应：**
```json
{
  "code": 0,
  "message": "ok",
  "data": [
    {
      "id": 1,
      "username": "admin",
      "nickname": "星途管理员",
      "avatar": "/avatars/bear.svg",
      "bio": "…",
      "role": "admin",
      "createdAt": "2026-01-01T00:00:00.000Z",
      "articleCount": 12,
      "isFollowing": false
    }
  ]
}
```

> 仅返回 `status = active` 用户；按文章数降序、注册时间升序排列。

---

### 7.7 动态列表（朋友圈）

```
GET /api/moments
```

**权限：** 可选登录

**查询参数：** `page`、`pageSize`

**成功响应（已登录）：**
```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "list": [
      {
        "id": 15,
        "userId": 3,
        "content": "今天完成了路线第三章",
        "images": ["/uploads/media/m1.jpg"],
        "video": null,
        "audio": null,
        "mood": "开心",
        "location": "图书馆",
        "likes": 3,
        "comments": 0,
        "status": "published",
        "createdAt": "2026-12-15T00:30:00.000Z",
        "author": { "id": 3, "username": "demo", "nickname": "体验用户", "avatar": "/avatars/cat.svg", "role": "user" },
        "_liked": false
      }
    ],
    "total": 1,
    "page": 1,
    "pageSize": 10,
    "totalPages": 1
  }
}
```

**成功响应（未登录）：**
```json
{
  "code": 0,
  "message": "ok",
  "data": { "list": [], "total": 0, "page": 1, "pageSize": 10, "totalPages": 0, "loginRequired": true }
}
```

> **可见范围：仅当前用户自己 + 自己关注的人**，`status = deleted` 的动态不返回。未登录不会报错，而是返回空列表并带 `loginRequired: true`，前端据此引导登录。

---

### 7.8 动态详情

```
GET /api/moments/:id
```

**权限：** 登录（本人、关注者或管理员）

**成功响应：** `data` 为动态对象（含 `author`、`liked` 字段）。

**错误码：**

| code | 说明 |
|------|------|
| 401 | 请先登录后查看 |
| 403 | 只有关注该用户后才能查看 |
| 404 | 动态不存在 |

---

### 7.9 发布动态

```
POST /api/moments
```

**权限：** 登录

**请求体（文字与媒体至少一项）：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|:----:|------|
| content | String | 否 | 文字内容 |
| images | String[] | 否 | 图片 URL 数组，最多 9 张 |
| video | String | 否 | 视频 URL |
| audio | String | 否 | 音频 URL |
| mood | String | 否 | 心情标签 |
| location | String | 否 | 位置 |

**成功响应：** `{ "code": 0, "message": "发布成功", "data": { ...moment } }`

**错误码：** `1` 请填写文字或至少上传一张图片/一个文件

---

### 7.10 更新 / 删除动态

#### 更新

```
PUT /api/moments/:id
```

**权限：** 登录（本人或管理员）　**请求体：** 同 7.9（均可选）

**成功响应：** `{ "code": 0, "message": "更新成功", "data": { ...moment } }`

**错误码：** `404` 动态不存在 / `403` 无权限

#### 删除（软删除）

```
DELETE /api/moments/:id
```

**成功响应：** `{ "code": 0, "message": "删除成功", "data": null }`

---

### 7.11 动态点赞

```
POST /api/moments/:id/like
```

**权限：** 登录

**成功响应：** `{ "code": 0, "message": "已点赞", "data": { "liked": true } }`（取消时为 `已取消` / `false`）

---

## 8. 学习路线与打卡模块 API

### 8.1 路线列表

```
GET /api/roadmaps
```

**权限：** 公开

**成功响应（数组，无分页，仅 `published`）：**
```json
{
  "code": 0,
  "message": "ok",
  "data": [
    {
      "id": 1,
      "title": "前端工程师成长路线",
      "slug": "frontend-roadmap",
      "description": "从 HTML 到工程化…",
      "cover": "/uploads/media/roadmap_1.jpg",
      "difficulty": "beginner",
      "nodes": [{ "title": "第一章 HTML", "description": "…", "articleIds": [1, 2] }],
      "status": "published",
      "createdAt": "2026-10-01T00:00:00.000Z"
    }
  ]
}
```

---

### 8.2 路线详情

```
GET /api/roadmaps/:id
```

**权限：** 公开（可选登录，用于返回个人进度）

**成功响应：**
```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "roadmap": { "id": 1, "title": "前端工程师成长路线", "nodes": [] },
    "nodes": [
      {
        "title": "第一章 HTML",
        "description": "…",
        "articleIds": [1, 2],
        "articles": [
          { "id": 1, "title": "HTML 语义化", "slug": "html-yuyihua-abc", "cover": null }
        ]
      }
    ],
    "progress": { "id": 4, "userId": 3, "roadmapId": 1, "completedNodes": [0, 1] }
  }
}
```

**错误码：** `404` 路线不存在

> `nodes` 中每个节点的 `articles` 由 `articleIds` 关联查询得到；未登录或未开始学习时 `progress` 为 `null`。

---

### 8.3 更新节点进度（打卡钩子）

```
POST /api/roadmaps/:id/progress
```

**权限：** 登录

**请求体：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|:----:|------|
| nodeIndex | Number | ✅ | 章节索引（从 0 开始） |
| completed | Boolean | ✅ | `true` 标记完成 / `false` 取消完成 |

**成功响应：**
```json
{
  "code": 0,
  "message": "ok",
  "data": { "id": 4, "userId": 3, "roadmapId": 1, "completedNodes": [0, 1, 2] }
}
```

> 进度按「用户 + 路线」唯一存储，未存在时自动创建；重复提交幂等。

---

### 8.4 路线维护（管理员）

| 方法 | 路径 | 权限 | 说明 |
|------|------|------|------|
| POST | `/api/roadmaps` | admin | 创建路线，body 同路线字段（`title` 必填、`nodes` 为 JSON 数组） |
| PUT | `/api/roadmaps/:id` | admin | 更新路线（整体 `update`） |
| DELETE | `/api/roadmaps/:id` | admin | 删除路线 |

**说明：** 三个接口均返回 `data` 为路线对象（删除为 `null`），`message` 为 `创建成功 / 更新成功 / 删除成功`；路线不存在时返回 `404`。

---

### 8.5 每日打卡

```
POST /api/checkins
```

**权限：** 登录

**请求体：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|:----:|------|
| content | String | 否 | 今日学习内容 |
| duration | Number | 否 | 学习时长（分钟） |
| mood | String | 否 | 心情 |

**成功响应：**
```json
{
  "code": 0,
  "message": "打卡成功",
  "data": { "id": 77, "userId": 3, "date": "2026-12-15", "content": "看完路线第三章", "duration": 60, "mood": "专注" }
}
```

> 按「用户 + 日期」唯一，同一天重复提交为更新，`message` 变为 `今日打卡已更新`。

---

### 8.6 打卡统计

```
GET /api/checkins/stats
```

**权限：** 登录

**成功响应：**
```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "total": 23,
    "streak": 5,
    "totalDuration": 1380,
    "records": [
      { "id": 77, "date": "2026-12-15", "content": "…", "duration": 60, "mood": "专注" }
    ]
  }
}
```

> `streak` 为连续打卡天数（从今天往前回溯，最长统计 365 天）；`records` 为最近 30 条。

---

### 8.7 打卡日历

```
GET /api/checkins/calendar
```

**权限：** 登录

**查询参数：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|:----:|------|
| year | String | ✅ | 年份，如 `2026` |
| month | String | ✅ | 月份，如 `12` |

**成功响应：** `data` 为该月打卡记录数组（按日期升序）。

---

## 9. 分类、标签与资源模块 API

### 9.1 分类列表

```
GET /api/categories
```

**权限：** 公开

**成功响应：** `data` 为分类数组，每项含 `id`、`name`、`slug`、`description`、`cover`、`sort` 与统计字段 `articleCount`，按 `sort` 升序。

---

### 9.2 分类详情

```
GET /api/categories/:slug
```

**权限：** 公开　**错误码：** `404` 分类不存在

---

### 9.3 分类管理（管理员）

| 方法 | 路径 | 请求体 | 说明 |
|------|------|--------|------|
| POST | `/api/categories` | `name`（必填）、`slug`、`description`、`cover`、`sort` | 创建分类 |
| PUT | `/api/categories/:id` | 同上（部分） | 更新分类 |
| DELETE | `/api/categories/:id` | - | 删除分类；**分类下仍有文章时返回 `1` 该分类下还有文章，无法删除** |

---

### 9.4 标签列表

```
GET /api/tags
```

**权限：** 公开

**成功响应：** `data` 为标签数组，每项含 `id`、`name`、`slug`、`articleCount`，按名称升序。

---

### 9.5 标签详情

```
GET /api/tags/:slug
```

**权限：** 公开　**错误码：** `404` 标签不存在

> 标签的新增/修改/删除走后台接口：`POST /api/admin/tags`、`PUT /api/admin/tags/:id`、`DELETE /api/admin/tags/:id`。

---

### 9.6 资源列表

```
GET /api/resources
```

**权限：** 公开

**查询参数：**

| 参数 | 类型 | 说明 |
|------|------|------|
| type | String | `book` / `course` / `tool` / `website` / `template` |

**成功响应：**
```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "list": [
      {
        "id": 3,
        "name": "《深度学习入门》",
        "type": "book",
        "description": "…",
        "cover": "/uploads/media/book_3.jpg",
        "url": "https://example.com",
        "rating": 4.8,
        "ratingCount": 12,
        "status": "approved"
      }
    ],
    "total": 1
  }
}
```

> 仅返回 `status = approved` 的资源，按评分降序、创建时间降序。**该接口不分页**，前端负责搜索与筛选。

---

### 9.7 资源详情

```
GET /api/resources/:id
```

**权限：** 公开　**错误码：** `404` 资源不存在

---

## 10. 专栏与图库模块 API

### 10.1 专栏列表

```
GET /api/series
```

**权限：** 公开

**查询参数：** `page`、`pageSize`

**成功响应：** 标准分页结构，仅 `status = published` 的专栏。

---

### 10.2 专栏详情

```
GET /api/series/:idOrSlug
```

**权限：** 公开

**成功响应：**
```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "series": { "id": 3, "title": "Vue 3 实战系列", "slug": "vue3-shizhan", "description": "…", "cover": null, "status": "published", "userId": 1 },
    "articles": [
      { "id": 12, "title": "…", "slug": "…", "cover": null, "summary": "…", "seriesOrder": 2, "publishedAt": "2026-11-20T03:00:00.000Z", "readingTime": 6 }
    ],
    "count": 1
  }
}
```

> 文章按 `seriesOrder` 升序、发布时间倒序排列，仅含已发布文章。

---

### 10.3 专栏维护

| 方法 | 路径 | 权限 | 请求体 / 说明 |
|------|------|------|---------------|
| POST | `/api/series` | 登录 | `title`（必填）、`description`、`cover`、`slug`（缺省自动生成） |
| PUT | `/api/series/:id` | 作者本人或 admin | 更新专栏，非本人返回 `403` |
| DELETE | `/api/series/:id` | 作者本人或 admin | 删除专栏，**文章不删除**，仅将 `seriesId` 置空 |

---

### 10.4 图库列表

```
GET /api/galleries
```

**权限：** 公开

**查询参数：**

| 参数 | 类型 | 默认 | 说明 |
|------|------|------|------|
| type | String | - | `photo` / `music` / `video` |
| page | Number | 1 | 页码 |
| pageSize | Number | 20 | 每页条数 |

**成功响应：**
```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "list": [
      {
        "id": 5,
        "title": "图书馆的下午",
        "type": "photo",
        "url": "/uploads/media/photo_5.jpg",
        "cover": null,
        "description": "…",
        "duration": null,
        "sortOrder": 0,
        "userId": 3,
        "author": { "id": 3, "username": "demo", "nickname": "体验用户", "avatar": "/avatars/cat.svg" }
      }
    ],
    "total": 1,
    "page": 1,
    "pageSize": 20
  }
}
```

> 与通用分页结构不同，此接口不含 `totalPages`；排序为 `sortOrder` 升序、创建时间降序。

---

### 10.5 图库详情

```
GET /api/galleries/:id
```

**权限：** 公开　**成功响应：** `data` 为单条图库对象（含 `author`）。**错误码：** `404` 内容不存在

---

### 10.6 图库维护

| 方法 | 路径 | 权限 | 请求体 |
|------|------|------|--------|
| POST | `/api/galleries` | 登录 | `title`（必填）、`url`（必填）、`type`（默认 `photo`）、`cover`、`description`、`duration`、`sortOrder` |
| PUT | `/api/galleries/:id` | 登录 | 同上字段（部分） |
| DELETE | `/api/galleries/:id` | 登录 | - |

> **已知限制（待修复）：** 图库的更新与删除当前**未校验归属**，任意登录用户可修改/删除他人图库内容。正式上线前应补充「仅作者或管理员可操作」校验。

---

## 11. 上传与媒体模块 API

### 11.1 上传头像

```
POST /api/upload/avatar
```

**权限：** 登录　**Content-Type：** `multipart/form-data`

**表单字段：**

| 字段 | 类型 | 必填 | 说明 |
|------|------|:----:|------|
| avatar | File | ✅ | 图片文件，≤5MB，支持 JPG/JPEG/PNG/GIF/WEBP/SVG |

**成功响应：**
```json
{
  "code": 0,
  "message": "头像上传成功",
  "data": {
    "id": 1,
    "username": "admin",
    "nickname": "星途管理员",
    "avatar": "/uploads/avatars/avatar_1_1765000000000_ab12cd.png",
    "email": "admin@xingtu.com",
    "role": "admin",
    "bio": "…"
  }
}
```

**错误码：** `1` 请选择图片文件 / 仅支持 JPG/PNG/GIF/WEBP/SVG 格式图片 / 文件超过大小限制

> 上传成功后自动把 `avatar` 写入用户资料，无需再调用 3.5。

---

### 11.2 上传媒体文件

```
POST /api/media/upload
```

**权限：** 登录　**Content-Type：** `multipart/form-data`

**表单字段：**

| 字段 | 类型 | 必填 | 说明 |
|------|------|:----:|------|
| file | File | ✅ | ≤50MB。支持图片（jpg/jpeg/png/gif/webp/svg/bmp）、文档（pdf/doc/docx/xls/xlsx/ppt/pptx/txt/md）、压缩包（zip/rar/7z/gz）、视频（mp4/webm/mov/avi）、音频（mp3/wav/ogg/flac） |

**成功响应：**
```json
{
  "code": 0,
  "message": "上传成功",
  "data": {
    "id": 108,
    "filename": "media_1_1765000000000_x9y8z7.pdf",
    "originalName": "学习计划.pdf",
    "mimeType": "application/pdf",
    "size": 204800,
    "url": "/uploads/media/media_1_1765000000000_x9y8z7.pdf",
    "type": "file",
    "userId": 1
  }
}
```

**错误码：** `1` 请选择文件 / 不支持的文件类型: .xxx / 文件超过大小限制

> `type` 由 MIME 类型推导：`image` / `video` / `audio` / `file`。

---

### 11.3 我的媒体列表

```
GET /api/media
```

**权限：** 登录

**查询参数：** `page`、`pageSize`、`type`（`image`/`video`/`audio`/`file`）

**成功响应：** 标准分页结构，仅含当前用户上传的文件，按上传时间倒序。

---

### 11.4 删除媒体文件

```
DELETE /api/media/:id
```

**权限：** 登录（仅文件上传者）

**成功响应：** `{ "code": 0, "message": "删除成功", "data": null }`

**错误码：** `404` 文件不存在

> 删除记录的同时会删除磁盘文件；已发布文章中引用该链接的图片会失效。

---

## 12. 搜索模块 API

### 12.1 全站搜索

```
GET /api/search
```

**权限：** 公开

**查询参数：**

| 参数 | 类型 | 默认 | 说明 |
|------|------|------|------|
| keyword | String | - | 关键词；为空时直接返回空结果 |
| category | String | - | 分类 slug（过滤文章） |
| tag | String | - | 标签 slug（过滤文章） |
| sort | String | latest | `latest` / `hot` |
| page | Number | 1 | 页码 |
| pageSize | Number | 10 | 每页条数 |

**成功响应：**
```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "list": [],
    "total": 4,
    "page": 1,
    "pageSize": 10,
    "totalPages": 1,
    "keyword": "Vue",
    "users": [
      { "id": 4, "username": "vuefan", "nickname": "Vue 爱好者", "avatar": null, "bio": "…", "role": "author" }
    ],
    "categories": [
      { "id": 2, "name": "Vue", "slug": "vue", "description": "…", "articleCount": 6 }
    ],
    "tags": [
      { "id": 8, "name": "Vue3", "slug": "vue3-abc", "articleCount": 4 }
    ]
  }
}
```

> 文章在 `title`、`summary`、`content` 中模糊匹配；同时返回用户（≤6）、分类（≤6）、标签（≤6）三组聚合结果，分类/标签附带 `articleCount`。

---

### 12.2 搜索输入联想

```
GET /api/search/suggest?q=vue
```

**权限：** 公开

**查询参数：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|:----:|------|
| q | String | ✅ | 联想关键词；为空返回四个空数组 |

**成功响应：**
```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "articles": [{ "id": 12, "title": "Vue 3 响应式原理", "slug": "vue3-xiangyingshi-abc" }],
    "tags": [{ "id": 8, "name": "Vue3", "slug": "vue3-abc" }],
    "categories": [{ "id": 2, "name": "Vue", "slug": "vue" }],
    "users": [{ "id": 4, "username": "vuefan", "nickname": "Vue 爱好者", "avatar": null }]
  }
}
```

> 返回条数上限：文章 5、标签 4、分类 3、用户 3。

---

## 13. 通知与公告模块 API

### 13.1 通知列表

```
GET /api/notifications
```

**权限：** 登录

**查询参数：**

| 参数 | 类型 | 说明 |
|------|------|------|
| page / pageSize | Number | 分页 |
| unread | String | 传 `1` 时只返回未读 |

**成功响应：**
```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "list": [
      {
        "id": "ann-5",
        "announcementId": 5,
        "type": "notice",
        "title": "[公告] 系统维护通知",
        "content": "今晚 23:00-24:00 进行维护…",
        "link": null,
        "isRead": false,
        "createdAt": "2026-12-14T02:00:00.000Z"
      },
      {
        "id": 301,
        "userId": 3,
        "type": "like",
        "title": "❤️ 李四 点赞了你的文章",
        "content": "如何搭建自己的学习闭环",
        "link": "/article/ruhe-dajian-ziJi-de-xuexi-bihuan-m1x2k3",
        "isRead": false,
        "createdAt": "2026-12-15T01:20:00.000Z"
      }
    ],
    "total": 2,
    "unread": 2,
    "page": 1,
    "pageSize": 10,
    "totalPages": 1
  }
}
```

**通知类型 `type`：** `like` / `collect` / `comment` / `follow` / `system` / `notice`（站点公告）

> 生效中的站点公告实时合并进第一页，`id` 形如 `ann-{公告ID}`，`type` 为 `notice`；该类消息不写入 `notifications` 表，因此公告的编辑/停用会即时同步且不会产生重复消息。公告不计入 `total`/`totalPages`（避免翻页时总数漂移），仅作为第一页的额外条目排在列表前部。

---

### 13.2 标记单条已读

```
POST /api/notifications/:id/read
```

**权限：** 登录

**说明：** `id` 为 `ann-{id}` 时走公告已读记录（`announcement_reads`），否则更新通知的 `isRead`。

**成功响应：** `{ "code": 0, "message": "已标记为已读", "data": null }`

**错误码：** `404` 通知不存在 / 公告不存在

---

### 13.3 全部标记已读

```
POST /api/notifications/read-all
```

**权限：** 登录

**成功响应：** `{ "code": 0, "message": "全部已读", "data": null }`

> 同时把当前所有生效公告写入已读表。

---

### 13.4 删除 / 清空通知

| 方法 | 路径 | 说明 | 成功响应 |
|------|------|------|----------|
| DELETE | `/api/notifications/:id` | 删除单条通知 | `{ "code": 0, "message": "删除成功", "data": null }` |
| DELETE | `/api/notifications` | 清空当前用户全部通知 | `{ "code": 0, "message": "已清空 12 条通知", "data": { "deleted": 12 } }` |

> 站点公告为公共内容，不随个人通知一起清空。

---

### 13.5 当前生效公告

```
GET /api/announcements/active
```

**权限：** 公开（可选登录）

**成功响应：**
```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "list": [
      {
        "id": 5,
        "title": "系统维护通知",
        "content": "<p>今晚 23:00-24:00 进行维护</p>",
        "type": "maintenance",
        "link": null,
        "linkText": "查看详情",
        "startAt": null,
        "endAt": null,
        "isActive": true,
        "priority": 10,
        "dismissible": false,
        "loginOnly": false,
        "forceRead": true,
        "status": "active",
        "_isRead": false
      }
    ],
    "maintenance": true,
    "forceReadCount": 1,
    "disabledFeatures": []
  }
}
```

**说明：**

| 字段 | 说明 |
|------|------|
| maintenance | 是否存在生效中的 `type=maintenance` 公告（为 `true` 时后端拦截所有写操作） |
| forceReadCount | 当前登录用户未确认的强制阅读公告数（未登录为 0） |
| disabledFeatures | 被管理员停用的功能 key 数组 |
| status | `draft` / `pending` / `active` / `expired`（由时间与开关推导） |

> 最多返回 5 条，按 `priority` 降序、`id` 降序；纯文本公告会自动转换为 `<p>` 段落。

---

### 13.6 公告详情

```
GET /api/announcements/:id
```

**权限：** 公开（可选登录）

**错误码：** `404` 公告不存在 / `400` 公告已停用

---

### 13.7 标记公告已读

```
POST /api/announcements/:id/read
```

**权限：** 登录

**成功响应：** `{ "code": 0, "message": "已标记为已读", "data": { "announcementId": 5 } }`

---

### 13.8 公告管理（管理员）

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/admin/announcements` | 列表，参数 `page`、`pageSize`、`type`、`keyword`；返回 `{list,total,page,pageSize,totalPages}`，每项带 `status` 与 `author` |
| POST | `/api/admin/announcements` | 创建公告 |
| PUT | `/api/admin/announcements/:id` | 更新公告 |
| PATCH | `/api/admin/announcements/:id/toggle` | 启停切换，返回 `{id,isActive,status}` |
| DELETE | `/api/admin/announcements/:id` | 删除公告（级联清理已读记录） |

**创建/更新请求体：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|:----:|------|
| title | String | ✅ | 标题 |
| content | String | ✅ | 内容，支持 HTML 或纯文本（纯文本按行转 `<p>`） |
| type | String | 否 | `info`（默认，蓝）/ `warning`（橙）/ `success`（绿）/ `error`（红）/ `maintenance`（紫，维护） |
| link | String | 否 | 跳转链接 |
| linkText | String | 否 | 链接文案，默认「查看详情」 |
| startAt | String | 否 | 开始展示时间，`null` 不限 |
| endAt | String | 否 | 结束展示时间，`null` 不限 |
| isActive | Boolean | 否 | 手动开关，默认 `true` |
| priority | Number | 否 | 权重，越大越靠前，默认 0 |
| dismissible | Boolean | 否 | 是否允许用户关闭，默认 `true` |
| loginOnly | Boolean | 否 | 是否仅登录用户可见，默认 `false` |
| forceRead | Boolean | 否 | 是否强制阅读（不可点外部关闭），默认 `false` |

**错误码：** `400` 标题和内容不能为空 / 结束时间必须晚于开始时间

---

## 14. 站点设置与功能开关 API

### 14.1 获取全部设置

```
GET /api/settings
```

**权限：** 公开

**成功响应（默认值与数据库值合并，值已尝试 JSON 解析）：**
```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "siteName": "星途",
    "siteDescription": "一个以学习为主题的博客，记录笔记、分享方法、构建你的学习闭环。",
    "siteKeywords": "学习博客,技术文章,编程教程,前端开发,Vue",
    "siteUrl": "http://localhost:3000",
    "logo": "/logo.svg",
    "favicon": "/favicon.svg",
    "icp": "",
    "analyticsId": "",
    "socialLinks": { "github": "", "weibo": "", "twitter": "", "rss": "/rss.xml" },
    "commentModeration": "auto",
    "articleReview": "0",
    "footerText": "© 2026 星途. All rights reserved."
  }
}
```

> 关键设置项：`commentModeration`（`auto` 评论直接发布 / `manual` 需审核）、`articleReview`（`0` 关闭审核 / `1` 开启，发布转 `pending`）。

---

### 14.2 获取单个设置

```
GET /api/settings/:key
```

**权限：** 公开　**说明：** 键不存在时返回默认值，无默认值则返回 `null`。

---

### 14.3 更新单个设置

```
PUT /api/settings/:key
```

**权限：** admin

**请求体：** `{ "value": "任意值" }`（对象会自动 JSON 序列化）

**成功响应：** `{ "code": 0, "message": "更新成功", "data": { "key": "siteName", "value": "星途" } }`

**错误码：** `400` value 不能为空

---

### 14.4 批量更新设置

```
POST /api/settings/batch
```

**权限：** admin

**请求体：** 键值对象，如 `{ "siteName": "星途", "articleReview": "1" }`

**成功响应：** `{ "code": 0, "message": "批量更新成功", "data": null }`

---

### 14.5 功能开关清单

```
GET /api/features
```

**权限：** 公开

**成功响应：**
```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "features": [
      { "key": "comment", "name": "发布评论", "description": "禁止用户在文章下发表评论与回复", "disabled": false },
      { "key": "article", "name": "发表文章", "description": "禁止发布或编辑文章", "disabled": false },
      { "key": "moment", "name": "发布动态", "description": "禁止发布多媒体动态（朋友圈）", "disabled": false },
      { "key": "ai", "name": "AI 助手提问", "description": "禁止使用智能体对话", "disabled": false },
      { "key": "upload", "name": "上传文件", "description": "禁止上传图片与附件", "disabled": false }
    ],
    "disabled": []
  }
}
```

> 被停用的功能，后端通过 `featureGuard` 中间件直接拦截对应请求并返回错误；前端据此隐藏入口。

---

### 14.6 更新停用功能

```
PUT /api/admin/features
```

**权限：** admin

**请求体：**

```json
{ "disabled": ["comment", "upload"] }
```

**成功响应：**
```json
{ "code": 0, "message": "已更新暂停功能", "data": { "disabled": ["comment", "upload"] } }
```

**错误码：** `400` 参数错误：disabled 必须是数组

> 传空数组表示恢复全部功能，`message` 为 `已恢复全部功能`。

---

## 15. AI 助手（知途）API

### 15.1 对话

```
POST /api/ai/chat
```

**权限：** 公开（限流 10 次/分钟/IP）

**请求体：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|:----:|------|
| message | String | ✅ | 用户问题，≤2000 字 |
| history | Array | 否 | 最近对话上下文，最多取最后 6 条，元素为 `{role:"user"\|"assistant", content}`，`content` 截断至 1000 字 |

**请求示例：**
```json
{
  "message": "站内有没有讲 Vue 响应式原理的文章？",
  "history": [
    { "role": "user", "content": "你好" },
    { "role": "assistant", "content": "你好，我是知途，可以帮你找站内文章。" }
  ]
}
```

**成功响应：**
```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "reply": "站内有相关的文章，推荐：[《Vue 3 响应式原理》](/article/vue3-xiangyingshi-abc)。",
    "articles": [
      { "id": 12, "title": "Vue 3 响应式原理", "slug": "vue3-xiangyingshi-abc", "url": "/article/vue3-xiangyingshi-abc" }
    ]
  }
}
```

**说明：**

- 后端先用关键词检索站内已发布文章（标题 3 分、摘要 2 分、正文 1 分，取前 6 篇）作为知识库，再调用大模型（默认 `qwen-plus`，超时 30 秒）。
- **未配置 `DASHSCOPE_API_KEY` 或模型调用失败时不会报 500**，而是降级为「知识库检索结果 + Markdown 链接」文本返回。
- `reply` 为 Markdown 文本，可能包含链接、LaTeX 公式（`$...$` / `$$...$$`）与 Mermaid 代码块，前端分别用 marked / KaTeX / Mermaid 渲染。

**错误码：** `1` 请输入您的问题 / `1` 问题太长了，请精简后再问 / `500` 知途开小差了，请稍后再试

---

## 16. 后台管理 API（管理员专用）

> 本章所有接口均需 `Authorization: Bearer <token>` 且用户角色为 `admin`，否则返回 `403 权限不足`。

### 16.1 数据看板

```
GET /api/admin/stats
```

**成功响应：**
```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "users": { "total": 26, "weekNew": 4, "banned": 1 },
    "articles": { "total": 48, "published": 41, "pending": 3 },
    "comments": { "total": 132, "pending": 2 },
    "engagement": { "views": 15800, "likes": 960, "collects": 410 },
    "latestUsers": [{ "id": 26, "username": "newbie", "nickname": "新手", "avatar": null, "role": "user", "status": "active", "createdAt": "2026-12-14T08:00:00.000Z" }],
    "latestArticles": [{ "id": 48, "title": "…", "slug": "…", "status": "pending", "viewCount": 0, "likeCount": 0, "createdAt": "2026-12-15T01:00:00.000Z", "author": { "id": 4, "username": "vuefan", "nickname": "Vue 爱好者" } }]
  }
}
```

> `latestUsers`、`latestArticles` 各取最近 5 条。

---

### 16.2 用户列表

```
GET /api/admin/users
```

**查询参数：**

| 参数 | 类型 | 说明 |
|------|------|------|
| page / pageSize | Number | 分页 |
| keyword | String | 用户名 / 昵称 / 邮箱模糊匹配 |
| role | String | `visitor` / `user` / `author` / `admin` |
| status | String | `active` / `banned` |

**成功响应：** 标准分页结构，`list` 项含 `id,username,nickname,email,avatar,bio,role,status,lastLoginAt,createdAt`，并补充 `articleCount`、`commentCount`。

---

### 16.3 修改用户角色

```
PUT /api/admin/users/:id/role
```

**请求体：** `{ "role": "author" }`

**成功响应：** `{ "code": 0, "message": "角色已更新", "data": { "id": 4, "role": "author" } }`

**错误码：** `400` 无效角色 / 不能修改自己的角色 / `404` 用户不存在

---

### 16.4 封禁 / 解封用户

```
PUT /api/admin/users/:id/status
```

**请求体：** `{ "status": "banned" }`（或 `active`）

**成功响应：** `{ "code": 0, "message": "已封禁", "data": { "id": 9, "status": "banned" } }`

**错误码：** `400` 无效状态 / 不能操作自己的账号 / 不能封禁管理员 / `404` 用户不存在

> 封禁会向该用户发送 `system` 类型通知。

---

### 16.5 待审核文章列表

```
GET /api/admin/articles/pending
```

**查询参数：** `page`、`pageSize`

**成功响应：** 标准分页结构，`list` 为 `status = pending` 的文章（含 `author`、`category`），按创建时间升序。

---

### 16.6 审核文章

```
POST /api/admin/articles/:id/moderate
```

**请求体：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|:----:|------|
| action | String | ✅ | `approve` 通过并发布 / `reject` 退回草稿 |
| reason | String | 否 | 退回理由，会写入通知 |

**成功响应：**
```json
{ "code": 0, "message": "已通过并发布", "data": { "id": 48, "status": "published" } }
```

**错误码：** `400` 无效操作 / 该文章不在待审核状态 / `404` 文章不存在

---

### 16.7 全站评论管理

```
GET /api/admin/comments
```

**查询参数：** `page`、`pageSize`、`status`、`keyword`

**成功响应：** 标准分页结构，`list` 项含 `user`、`article: { id, title, slug }`。

> 恶意评论的检测与标记见 6.10。

---

### 16.8 标签管理

| 方法 | 路径 | 请求体 | 说明 |
|------|------|--------|------|
| POST | `/api/admin/tags` | `name`（必填） | 创建标签，`slug` 自动生成；重名返回 `1` 标签已存在 |
| PUT | `/api/admin/tags/:id` | `name`（必填） | 更新标签；重名返回 `1` 标签名已被占用 |
| DELETE | `/api/admin/tags/:id` | - | 删除标签 |

---

### 16.9 资源管理

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/admin/resources` | 列表，参数 `page`、`pageSize`、`type`、`status`、`keyword`（名称模糊），返回标准分页结构 |
| POST | `/api/admin/resources` | 创建，`name` 与 `type` 必填，其余字段透传，`userId` 取当前管理员 |
| PUT | `/api/admin/resources/:id` | 更新（字段透传） |
| DELETE | `/api/admin/resources/:id` | 删除 |
| POST | `/api/admin/resources/:id/moderate` | 审核，body `{ "action": "approve" \| "reject" }`，返回 `{status}` |

**错误码：** `1` 名称和类型不能为空 / `400` 无效操作 / `404` 资源不存在

---

## 17. 站点级接口

| 方法 | 路径 | 说明 | 响应类型 |
|------|------|------|----------|
| GET | `/health` | 健康检查 | JSON：`{ "status": "ok", "time": "2026-12-15T..." }` |
| GET | `/rss.xml` | RSS 订阅源（全部已发布文章） | `application/rss+xml` |
| GET | `/sitemap.xml` | 站点地图（文章、分类、标签、作者页） | `application/xml` |
| GET | `/robots.txt` | 爬虫规则 | `text/plain` |

> 以上 4 个接口不带 `/api` 前缀，直接注册在根路径；`/uploads/**` 为静态资源目录（缓存 7 天）。

---

## 18. 接口总览表

### 18.1 认证与账号

| 方法 | 路径 | 权限 | 说明 |
|------|------|------|------|
| POST | `/api/auth/send-code` | 公开 | 发送邮箱验证码 |
| POST | `/api/auth/register` | 公开 | 注册 |
| POST | `/api/auth/login` | 公开 | 登录 |
| GET | `/api/auth/me` | 登录 | 当前用户信息 |
| PUT | `/api/auth/profile` | 登录 | 更新昵称/简介/头像 |
| PUT | `/api/auth/privacy` | 登录 | 隐私设置 |
| PUT | `/api/auth/password` | 登录 | 修改密码 |
| POST | `/api/auth/email/send-code` | 登录 | 发送新邮箱验证码 |
| PUT | `/api/auth/email` | 登录 | 修改登录邮箱 |
| POST | `/api/auth/phone/send-code` | 登录 | 发送手机验证码 |
| PUT | `/api/auth/phone` | 登录 | 绑定/换绑手机 |
| DELETE | `/api/auth/phone` | 登录 | 解绑手机 |
| GET | `/api/auth/login-logs` | 登录 | 登录记录 |
| DELETE | `/api/auth/account` | 登录 | 注销账号 |

### 18.2 文章、笔记、评论

| 方法 | 路径 | 权限 | 说明 |
|------|------|------|------|
| GET | `/api/articles` | 公开 | 文章列表 |
| GET | `/api/articles/archive` | 公开 | 归档（按年月分组） |
| GET | `/api/articles/author/:idOrUsername` | 可选登录 | 作者主页（含隐私控制） |
| GET | `/api/articles/:idOrSlug` | 可选登录 | 文章详情 |
| GET | `/api/articles/my` | 登录 | 我的文章 |
| GET | `/api/articles/my/collections` | 登录 | 我的收藏 |
| GET | `/api/articles/my/likes` | 登录 | 我的点赞 |
| GET | `/api/articles/my/creator-center` | 登录 | 创作中心 |
| GET | `/api/articles/drafts` | 登录 | 草稿箱 |
| GET | `/api/articles/trash` | 登录 | 回收站 |
| GET | `/api/articles/stats` | 登录 | 创作统计 |
| POST | `/api/articles` | 登录 | 创建文章 |
| PUT | `/api/articles/:id` | 作者/admin | 更新文章 |
| DELETE | `/api/articles/:id` | 作者/admin | 删除（软删） |
| POST | `/api/articles/:id/like` | 登录 | 点赞切换 |
| POST | `/api/articles/:id/collect` | 登录 | 收藏切换 |
| POST | `/api/articles/:id/top` | 作者/admin | 置顶切换 |
| POST | `/api/articles/:id/restore` | 登录 | 从回收站恢复 |
| DELETE | `/api/articles/:id/force` | 登录 | 彻底删除 |
| POST | `/api/articles/:idOrSlug/verify-password` | 公开 | 校验文章密码 |
| GET | `/api/articles/:articleId/notes` | 登录 | 该文章下我的笔记 |
| POST | `/api/articles/:articleId/notes` | 登录 | 新增笔记 |
| GET | `/api/notes/my` | 登录 | 我的全部笔记 |
| PUT | `/api/notes/:id` | 登录 | 更新笔记 |
| DELETE | `/api/notes/:id` | 登录 | 删除笔记 |
| GET | `/api/articles/:articleId/comments` | 公开 | 评论树 |
| POST | `/api/comments` | 登录 | 发表评论 |
| DELETE | `/api/comments/:id` | 本人/作者/admin | 删除评论 |
| POST | `/api/comments/:id/pin` | 文章作者 | 置顶评论 |
| POST | `/api/comments/:id/moderate` | 文章作者 | 审核评论 |
| GET | `/api/comments/my` | 登录 | 我的评论 |
| GET | `/api/comments/pending` | 登录 | 待审核评论 |
| GET | `/api/my/comments` | 登录 | 我名下文章的评论 |
| GET | `/api/my/comment-settings` | 登录 | 查询自动通过设置 |
| PUT | `/api/my/comment-settings` | 登录 | 修改自动通过设置 |

### 18.3 社交、路线、资源

| 方法 | 路径 | 权限 | 说明 |
|------|------|------|------|
| POST | `/api/follow/:userId` | 登录 | 关注/取关 |
| GET | `/api/follow/check/:userId` | 可选登录 | 关注状态 |
| GET | `/api/follow/stats` | 登录 | 关注/粉丝数 |
| GET | `/api/follow/following` | 登录 | 关注列表 |
| GET | `/api/follow/followers` | 登录 | 粉丝列表 |
| GET | `/api/users/search` | 可选登录 | 用户搜索/发现 |
| GET | `/api/moments` | 可选登录 | 动态列表（自己+关注） |
| GET | `/api/moments/:id` | 登录 | 动态详情 |
| POST | `/api/moments` | 登录 | 发布动态 |
| PUT | `/api/moments/:id` | 本人/admin | 更新动态 |
| DELETE | `/api/moments/:id` | 本人/admin | 删除动态 |
| POST | `/api/moments/:id/like` | 登录 | 动态点赞 |
| GET | `/api/roadmaps` | 公开 | 路线列表 |
| GET | `/api/roadmaps/:id` | 可选登录 | 路线详情 |
| POST | `/api/roadmaps/:id/progress` | 登录 | 更新章节进度 |
| POST | `/api/roadmaps` | admin | 创建路线 |
| PUT | `/api/roadmaps/:id` | admin | 更新路线 |
| DELETE | `/api/roadmaps/:id` | admin | 删除路线 |
| POST | `/api/checkins` | 登录 | 每日打卡 |
| GET | `/api/checkins/stats` | 登录 | 打卡统计 |
| GET | `/api/checkins/calendar` | 登录 | 打卡日历 |
| GET | `/api/categories` | 公开 | 分类列表 |
| GET | `/api/categories/:slug` | 公开 | 分类详情 |
| POST | `/api/categories` | admin | 创建分类 |
| PUT | `/api/categories/:id` | admin | 更新分类 |
| DELETE | `/api/categories/:id` | admin | 删除分类 |
| GET | `/api/tags` | 公开 | 标签列表 |
| GET | `/api/tags/:slug` | 公开 | 标签详情 |
| GET | `/api/resources` | 公开 | 资源列表 |
| GET | `/api/resources/:id` | 公开 | 资源详情 |

### 18.4 专栏、图库、媒体、搜索

| 方法 | 路径 | 权限 | 说明 |
|------|------|------|------|
| GET | `/api/series` | 公开 | 专栏列表 |
| GET | `/api/series/:idOrSlug` | 公开 | 专栏详情 |
| POST | `/api/series` | 登录 | 创建专栏 |
| PUT | `/api/series/:id` | 本人/admin | 更新专栏 |
| DELETE | `/api/series/:id` | 本人/admin | 删除专栏 |
| GET | `/api/galleries` | 公开 | 图库列表 |
| GET | `/api/galleries/:id` | 公开 | 图库详情 |
| POST | `/api/galleries` | 登录 | 新增图库内容 |
| PUT | `/api/galleries/:id` | 登录 | 更新图库内容 |
| DELETE | `/api/galleries/:id` | 登录 | 删除图库内容 |
| POST | `/api/upload/avatar` | 登录 | 上传头像（字段 `avatar`） |
| POST | `/api/media/upload` | 登录 | 上传媒体（字段 `file`） |
| GET | `/api/media` | 登录 | 我的媒体列表 |
| DELETE | `/api/media/:id` | 登录 | 删除媒体 |
| GET | `/api/search` | 公开 | 全站搜索 |
| GET | `/api/search/suggest` | 公开 | 搜索联想 |

### 18.5 通知、设置、AI、后台

| 方法 | 路径 | 权限 | 说明 |
|------|------|------|------|
| GET | `/api/notifications` | 登录 | 通知列表（含公告） |
| POST | `/api/notifications/:id/read` | 登录 | 单条已读 |
| POST | `/api/notifications/read-all` | 登录 | 全部已读 |
| DELETE | `/api/notifications/:id` | 登录 | 删除单条 |
| DELETE | `/api/notifications` | 登录 | 清空通知 |
| GET | `/api/announcements/active` | 可选登录 | 生效公告 |
| GET | `/api/announcements/:id` | 可选登录 | 公告详情 |
| POST | `/api/announcements/:id/read` | 登录 | 公告已读 |
| GET | `/api/admin/announcements` | admin | 公告管理列表 |
| POST | `/api/admin/announcements` | admin | 创建公告 |
| PUT | `/api/admin/announcements/:id` | admin | 更新公告 |
| PATCH | `/api/admin/announcements/:id/toggle` | admin | 启停公告 |
| DELETE | `/api/admin/announcements/:id` | admin | 删除公告 |
| GET | `/api/settings` | 公开 | 全部站点设置 |
| GET | `/api/settings/:key` | 公开 | 单个设置 |
| PUT | `/api/settings/:key` | admin | 更新设置 |
| POST | `/api/settings/batch` | admin | 批量更新设置 |
| GET | `/api/features` | 公开 | 功能开关清单 |
| PUT | `/api/admin/features` | admin | 更新停用功能 |
| POST | `/api/ai/chat` | 公开 | AI 助手对话 |
| GET | `/api/admin/stats` | admin | 数据看板 |
| GET | `/api/admin/users` | admin | 用户列表 |
| PUT | `/api/admin/users/:id/role` | admin | 修改角色 |
| PUT | `/api/admin/users/:id/status` | admin | 封禁/解封 |
| GET | `/api/admin/articles/pending` | admin | 待审文章 |
| POST | `/api/admin/articles/:id/moderate` | admin | 审核文章 |
| GET | `/api/admin/comments` | admin | 全站评论管理 |
| POST | `/api/admin/comments/detect` | admin | 批量检测恶意评论 |
| POST | `/api/admin/comments/:id/flag` | admin | 标记恶意评论 |
| POST | `/api/admin/tags` | admin | 创建标签 |
| PUT | `/api/admin/tags/:id` | admin | 更新标签 |
| DELETE | `/api/admin/tags/:id` | admin | 删除标签 |
| GET | `/api/admin/resources` | admin | 资源管理列表 |
| POST | `/api/admin/resources` | admin | 创建资源 |
| PUT | `/api/admin/resources/:id` | admin | 更新资源 |
| DELETE | `/api/admin/resources/:id` | admin | 删除资源 |
| POST | `/api/admin/resources/:id/moderate` | admin | 审核资源 |

---

## 19. 附录

### 19.1 枚举汇总

**用户角色 `role`**

| 值 | 说明 |
|----|------|
| visitor | 游客（受限浏览） |
| user | 普通用户（默认） |
| author | 作者 |
| admin | 管理员（唯一拥有后台权限的角色） |

**用户状态 `status`**

| 值 | 说明 |
|----|------|
| active | 正常（默认） |
| banned | 封禁（无法登录，Token 失效） |

**文章状态 `status`**

| 值 | 说明 |
|----|------|
| draft | 草稿（默认） |
| published | 已发布 |
| private | 私密（仅作者/管理员可见） |
| scheduled | 定时发布（`scheduledAt` 指定时间） |
| pending | 待审核（开启文章审核时，普通用户发布后进入） |

**文章类型 `type`**

| 值 | 说明 |
|----|------|
| note | 学习笔记（默认） |
| method | 方法总结 |
| resource | 资源分享 |
| review | 复盘/书评 |
| qa | 问答 |

**评论状态 `status`**

| 值 | 说明 |
|----|------|
| pending | 待审核 |
| approved | 已通过（默认展示） |
| rejected | 已拒绝 |
| flagged | 已标记为恶意（不可发布） |

**资源类型 `type` / 资源状态 `status`**

| 枚举 | 值 |
|------|----|
| type | `book` / `course` / `tool` / `website` / `template` |
| status | `pending` / `approved` / `rejected` |

**路线难度 `difficulty`：** `beginner` / `intermediate` / `advanced`
**路线状态 `status`：** `draft` / `published`

**媒体类型 `type`：** `image` / `video` / `audio` / `file`
**图库类型 `type`：** `photo` / `music` / `video`
**动态状态 `status`：** `published` / `deleted`

**公告类型 `type`：** `info`（蓝）/ `warning`（橙）/ `success`（绿）/ `error`（红）/ `maintenance`（紫，维护期拦截写操作）

**通知类型 `type`：** `like` / `collect` / `comment` / `follow` / `system` / `notice`

**功能开关 key：** `comment` / `article` / `moment` / `ai` / `upload`

### 19.2 隐私字段默认值

| 字段 | 默认 | 作用 |
|------|------|------|
| publicProfile | true | 主页是否公开；`false` 时非本人/非管理员访问作者主页返回 403 |
| showCollections | false | 主页「收藏」板块是否展示 |
| showLikes | false | 主页「点赞」板块是否展示 |
| showNotes | false | 主页「笔记」板块是否展示 |
| showFollows | false | 主页「关注/粉丝」板块是否展示 |

> 隐私项存储在 `users.preferences.privacy`，五项互相独立；本人与管理员始终可见全部内容。

### 19.3 测试账号

| 角色 | 账号 | 密码 | 说明 |
|------|------|------|------|
| 管理员 | `admin` | `123456` | 可访问全部后台接口 |
| 普通用户 | `demo` | `123456` | 用于体验前台功能 |

> 以上账号由 `backend/src/config/seed.js` 初始化生成，密码统一使用 bcrypt 10 轮加密。

### 19.4 对接注意事项

1. **成功码是 `0`**，不是 200；鉴权中间件失败响应只含 `message`，不含 `code`，前端需兼容两种错误结构。
2. 文章详情接口不再返回 `password` 字段，改为布尔值 `hasPassword`；有密码的文章对非作者返回 `locked: true` 且不下发正文，需调用 `POST /api/articles/:idOrSlug/verify-password` 解锁。
3. 列表类接口的 `content`/`extraContent` 大字段不返回，需详情接口获取，避免响应体过大。
4. 上传接口使用 `multipart/form-data`，字段名固定：头像 `avatar`、媒体 `file`，且均需携带 Token。
5. 维护公告（`type = maintenance`）生效期间，后端会拦截所有写操作（POST/PUT/PATCH/DELETE），前端应显示维护提示。
6. 被停用的功能（`/api/features` 中 `disabled` 包含的 key）会由后端直接拦截，前端应同步隐藏入口。
7. 图库的更新/删除接口**暂未校验归属**，属已知待修复项（见 10.6）。
8. 动态列表未登录时不报错，返回空列表并携带 `loginRequired: true`。
9. 分页参数上限为 `pageSize = 50`；`/api/auth/login-logs`、`/api/resources`、`/api/galleries` 的响应结构与通用分页略有差异，需按各自文档处理。
