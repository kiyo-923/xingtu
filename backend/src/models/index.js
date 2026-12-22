import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';

// ============ 用户 ============
export const User = sequelize.define('User', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  username: { type: DataTypes.STRING(50), allowNull: false, unique: true },
  email: { type: DataTypes.STRING(100), allowNull: false, unique: true },
  password: { type: DataTypes.STRING(255), allowNull: true },
  nickname: { type: DataTypes.STRING(50) },
  avatar: { type: DataTypes.STRING(500) },
  bio: { type: DataTypes.TEXT },
  socialLinks: { type: DataTypes.JSON },
  role: {
    type: DataTypes.ENUM('visitor', 'user', 'author', 'admin'),
    defaultValue: 'user',
  },
  status: { type: DataTypes.ENUM('active', 'banned'), defaultValue: 'active' },
  emailVerified: { type: DataTypes.BOOLEAN, defaultValue: false },
  phone: { type: DataTypes.STRING(20) },
  preferences: { type: DataTypes.JSON, defaultValue: {} },
  // 作者评论审核开关：开启后其作品下的评论自动通过，无需审核
  autoApproveComments: { type: DataTypes.BOOLEAN, defaultValue: false },
  lastLoginAt: { type: DataTypes.DATE },
}, { tableName: 'users' });

// ============ 登录记录 ============
export const LoginLog = sequelize.define('LoginLog', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  userId: { type: DataTypes.INTEGER, allowNull: false },
  ip: { type: DataTypes.STRING(50) },
  userAgent: { type: DataTypes.STRING(500) },
  location: { type: DataTypes.STRING(200) },
  status: {
    type: DataTypes.ENUM('success', 'failed'),
    defaultValue: 'success',
  },
  message: { type: DataTypes.STRING(200) },
}, { tableName: 'login_logs' });

// ============ 分类 ============
export const Category = sequelize.define('Category', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING(50), allowNull: false },
  slug: { type: DataTypes.STRING(50), allowNull: false, unique: true },
  description: { type: DataTypes.TEXT },
  cover: { type: DataTypes.STRING(500) },
  sort: { type: DataTypes.INTEGER, defaultValue: 0 },
}, { tableName: 'categories' });

// ============ 标签 ============
export const Tag = sequelize.define('Tag', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING(50), allowNull: false, unique: true },
  slug: { type: DataTypes.STRING(50), allowNull: false, unique: true },
}, { tableName: 'tags' });

// ============ 文章 ============
export const Article = sequelize.define('Article', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  title: { type: DataTypes.STRING(200), allowNull: false },
  slug: { type: DataTypes.STRING(200), allowNull: false, unique: true },
  summary: { type: DataTypes.TEXT },
  content: { type: DataTypes.TEXT('long'), allowNull: false },
  extraContent: { type: DataTypes.TEXT('long') },   // 副内容：图片/视频/链接等富媒体扩展
  cover: {
    type: DataTypes.STRING(500),
    get() {
      const raw = this.getDataValue('cover');
      if (!raw) return null;
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed[0] || null;
        return raw;
      } catch {
        return raw;
      }
    },
    set(val) {
      if (Array.isArray(val)) {
        this.setDataValue('cover', val[0] || null);
      } else if (typeof val === 'string' && val.trim()) {
        this.setDataValue('cover', val.trim());
      } else {
        this.setDataValue('cover', null);
      }
    },
  },
  type: {
    type: DataTypes.ENUM('note', 'method', 'resource', 'review', 'qa'),
    defaultValue: 'note',
  },
  status: {
    type: DataTypes.ENUM('draft', 'published', 'private', 'scheduled', 'pending'),
    defaultValue: 'draft',
  },
  isTop: { type: DataTypes.BOOLEAN, defaultValue: false },
  isFeatured: { type: DataTypes.BOOLEAN, defaultValue: false },
  viewCount: { type: DataTypes.INTEGER, defaultValue: 0 },
  likeCount: { type: DataTypes.INTEGER, defaultValue: 0 },
  collectCount: { type: DataTypes.INTEGER, defaultValue: 0 },
  commentCount: { type: DataTypes.INTEGER, defaultValue: 0 },
  readingTime: { type: DataTypes.INTEGER, defaultValue: 0 },
  publishedAt: { type: DataTypes.DATE },
  scheduledAt: { type: DataTypes.DATE },         // 定时发布时间
  password: { type: DataTypes.STRING(100) },       // 密码保护（空=无保护）
  userId: { type: DataTypes.INTEGER, allowNull: false },
  categoryId: { type: DataTypes.INTEGER },
  seriesId: { type: DataTypes.INTEGER },           // 所属专栏
  seriesOrder: { type: DataTypes.INTEGER, defaultValue: 0 }, // 专栏内排序
}, {
  tableName: 'articles',
  paranoid: true,        // 软删除（回收站）
  // 默认查询不带出密码列，避免在列表/详情等响应中意外泄露；
  // 需要校验密码时显式使用 Article.scope('withSecret')
  defaultScope: { attributes: { exclude: ['password'] } },
  scopes: { withSecret: {} },
  indexes: [
    { fields: ['status', 'published_at'] },
    { fields: ['category_id'] },
    { fields: ['user_id'] },
    { fields: ['series_id'] },
  ],
});

// ============ 文章-标签 ============
export const ArticleTag = sequelize.define('ArticleTag', {
  articleId: { type: DataTypes.INTEGER, primaryKey: true },
  tagId: { type: DataTypes.INTEGER, primaryKey: true },
}, { tableName: 'article_tags', timestamps: false });

// ============ 评论 ============
export const Comment = sequelize.define('Comment', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  content: { type: DataTypes.TEXT, allowNull: false },
  articleId: { type: DataTypes.INTEGER },
  userId: { type: DataTypes.INTEGER, allowNull: false },
  parentId: { type: DataTypes.INTEGER },
  status: {
    type: DataTypes.ENUM('pending', 'approved', 'rejected', 'flagged'),
    defaultValue: 'approved',
  },
  likeCount: { type: DataTypes.INTEGER, defaultValue: 0 },
  isPinned: { type: DataTypes.BOOLEAN, defaultValue: false },
  // 恶意评论治理（admin 检测）
  isMalicious: { type: DataTypes.BOOLEAN, defaultValue: false },
  maliciousReason: { type: DataTypes.STRING(200) },
  flaggedBy: { type: DataTypes.INTEGER },
  flaggedAt: { type: DataTypes.DATE },
}, { tableName: 'comments' });

// ============ 点赞 ============
export const Like = sequelize.define('Like', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  userId: { type: DataTypes.INTEGER, allowNull: false },
  targetType: {
    type: DataTypes.ENUM('article', 'comment', 'question', 'answer', 'moment'),
    allowNull: false,
  },
  targetId: { type: DataTypes.INTEGER, allowNull: false },
}, {
  tableName: 'likes',
  indexes: [{ unique: true, fields: ['user_id', 'target_type', 'target_id'] }],
});

// ============ 收藏 ============
export const Collection = sequelize.define('Collection', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  userId: { type: DataTypes.INTEGER, allowNull: false },
  articleId: { type: DataTypes.INTEGER, allowNull: false },
  folder: { type: DataTypes.STRING(50), defaultValue: 'default' },
}, {
  tableName: 'collections',
  indexes: [{ unique: true, fields: ['user_id', 'article_id'] }],
});

// ============ 阅读笔记 ============
export const ArticleNote = sequelize.define('ArticleNote', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  userId: { type: DataTypes.INTEGER, allowNull: false },
  articleId: { type: DataTypes.INTEGER, allowNull: false },
  content: { type: DataTypes.TEXT, allowNull: false },
}, {
  tableName: 'article_notes',
  indexes: [{ fields: ['user_id', 'article_id'] }],
});

// ============ 关注 ============
export const Follow = sequelize.define('Follow', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  userId: { type: DataTypes.INTEGER, allowNull: false },
  targetType: { type: DataTypes.ENUM('user', 'category', 'tag'), allowNull: false },
  targetId: { type: DataTypes.INTEGER, allowNull: false },
}, {
  tableName: 'follows',
  indexes: [{ unique: true, fields: ['user_id', 'target_type', 'target_id'] }],
});

// ============ 学习路线 ============
export const Roadmap = sequelize.define('Roadmap', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  title: { type: DataTypes.STRING(200), allowNull: false },
  slug: { type: DataTypes.STRING(200), unique: true },
  description: { type: DataTypes.TEXT },
  cover: { type: DataTypes.STRING(500) },
  difficulty: {
    type: DataTypes.ENUM('beginner', 'intermediate', 'advanced'),
    defaultValue: 'beginner',
  },
  nodes: { type: DataTypes.JSON, defaultValue: [] },
  status: {
    type: DataTypes.ENUM('draft', 'published'),
    defaultValue: 'published',
  },
}, { tableName: 'roadmaps' });

// ============ 路线进度 ============
export const RoadmapProgress = sequelize.define('RoadmapProgress', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  userId: { type: DataTypes.INTEGER, allowNull: false },
  roadmapId: { type: DataTypes.INTEGER, allowNull: false },
  completedNodes: { type: DataTypes.JSON, defaultValue: [] },
}, {
  tableName: 'roadmap_progress',
  indexes: [{ unique: true, fields: ['user_id', 'roadmap_id'] }],
});

// ============ 资源 ============
export const Resource = sequelize.define('Resource', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING(200), allowNull: false },
  type: {
    type: DataTypes.ENUM('book', 'course', 'tool', 'website', 'template'),
    allowNull: false,
  },
  description: { type: DataTypes.TEXT },
  cover: { type: DataTypes.STRING(500) },
  url: { type: DataTypes.STRING(500) },
  rating: { type: DataTypes.FLOAT, defaultValue: 0 },
  ratingCount: { type: DataTypes.INTEGER, defaultValue: 0 },
  status: {
    type: DataTypes.ENUM('pending', 'approved', 'rejected'),
    defaultValue: 'approved',
  },
  userId: { type: DataTypes.INTEGER },
}, { tableName: 'resources' });

// ============ 问答 ============
export const Question = sequelize.define('Question', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  title: { type: DataTypes.STRING(200), allowNull: false },
  content: { type: DataTypes.TEXT, allowNull: false },
  userId: { type: DataTypes.INTEGER, allowNull: false },
  viewCount: { type: DataTypes.INTEGER, defaultValue: 0 },
  answerCount: { type: DataTypes.INTEGER, defaultValue: 0 },
  isResolved: { type: DataTypes.BOOLEAN, defaultValue: false },
}, { tableName: 'questions' });

export const Answer = sequelize.define('Answer', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  content: { type: DataTypes.TEXT, allowNull: false },
  questionId: { type: DataTypes.INTEGER, allowNull: false },
  userId: { type: DataTypes.INTEGER, allowNull: false },
  isAccepted: { type: DataTypes.BOOLEAN, defaultValue: false },
  likeCount: { type: DataTypes.INTEGER, defaultValue: 0 },
}, { tableName: 'answers' });

// ============ 打卡 ============
export const CheckIn = sequelize.define('CheckIn', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  userId: { type: DataTypes.INTEGER, allowNull: false },
  date: { type: DataTypes.DATEONLY, allowNull: false },
  content: { type: DataTypes.TEXT },
  duration: { type: DataTypes.INTEGER, defaultValue: 0 },
  mood: { type: DataTypes.STRING(20) },
}, {
  tableName: 'check_ins',
  indexes: [{ unique: true, fields: ['user_id', 'date'] }],
});

// ============ 通知 ============
export const Notification = sequelize.define('Notification', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  userId: { type: DataTypes.INTEGER, allowNull: false },
  type: { type: DataTypes.STRING(50), allowNull: false },
  title: { type: DataTypes.STRING(200) },
  content: { type: DataTypes.TEXT },
  link: { type: DataTypes.STRING(500) },
  isRead: { type: DataTypes.BOOLEAN, defaultValue: false },
}, { tableName: 'notifications' });

// ============ 媒体文件 ============
export const Media = sequelize.define('Media', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  filename: { type: DataTypes.STRING(255), allowNull: false },
  originalName: { type: DataTypes.STRING(255) },
  mimeType: { type: DataTypes.STRING(100) },
  size: { type: DataTypes.BIGINT, defaultValue: 0 },
  url: { type: DataTypes.STRING(500), allowNull: false },
  type: {
    type: DataTypes.ENUM('image', 'file', 'video', 'audio'),
    defaultValue: 'image',
  },
  userId: { type: DataTypes.INTEGER, allowNull: false },
}, { tableName: 'media' });

// ============ 专栏/合集 ============
export const Series = sequelize.define('Series', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  title: { type: DataTypes.STRING(200), allowNull: false },
  slug: { type: DataTypes.STRING(200), allowNull: false, unique: true },
  description: { type: DataTypes.TEXT },
  cover: { type: DataTypes.STRING(500) },
  status: {
    type: DataTypes.ENUM('draft', 'published'),
    defaultValue: 'published',
  },
  userId: { type: DataTypes.INTEGER, allowNull: false },
}, { tableName: 'series' });

// ============ 生活动态（朋友圈/时刻） ============
export const Moment = sequelize.define('Moment', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  userId: { type: DataTypes.INTEGER, allowNull: false },
  content: { type: DataTypes.TEXT },
  images: { type: DataTypes.JSON, defaultValue: [] },
  video: { type: DataTypes.STRING(500) },
  audio: { type: DataTypes.STRING(500) },
  mood: { type: DataTypes.STRING(50) },
  location: { type: DataTypes.STRING(200) },
  likes: { type: DataTypes.INTEGER, defaultValue: 0 },
  comments: { type: DataTypes.INTEGER, defaultValue: 0 },
  status: { type: DataTypes.ENUM('published', 'deleted'), defaultValue: 'published' },
}, { tableName: 'moments' });

// ============ 相册 ============
export const Gallery = sequelize.define('Gallery', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  title: { type: DataTypes.STRING(200), allowNull: false },
  type: {
    type: DataTypes.ENUM('photo', 'music', 'video'),
    defaultValue: 'photo',
  },
  url: { type: DataTypes.STRING(500), allowNull: false },
  cover: { type: DataTypes.STRING(500) },
  description: { type: DataTypes.TEXT },
  duration: { type: DataTypes.INTEGER },
  sortOrder: { type: DataTypes.INTEGER, defaultValue: 0 },
  userId: { type: DataTypes.INTEGER, allowNull: false },
}, { tableName: 'galleries' });

// ============ 站点公告 ============
export const Announcement = sequelize.define('Announcement', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  title: { type: DataTypes.STRING(200), allowNull: false },
  content: { type: DataTypes.TEXT, allowNull: false },
  // 类型决定颜色：info(蓝) / warning(橙) / success(绿) / error(红) / maintenance(紫 - 系统维护)
  type: {
    type: DataTypes.ENUM('info', 'warning', 'success', 'error', 'maintenance'),
    defaultValue: 'info',
  },
  link: { type: DataTypes.STRING(500) },
  linkText: { type: DataTypes.STRING(50) },
  // 定时展示：startAt 之前不显示，endAt 之后不显示；null 表示不限制
  startAt: { type: DataTypes.DATE },
  endAt: { type: DataTypes.DATE },
  // 手动开关，优先级高于时间
  isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
  // 越大越靠前
  priority: { type: DataTypes.INTEGER, defaultValue: 0 },
  // 是否允许用户关闭（点 × 不再出现）
  dismissible: { type: DataTypes.BOOLEAN, defaultValue: true },
  // 是否只对登录用户展示
  loginOnly: { type: DataTypes.BOOLEAN, defaultValue: false },
  // 强制阅读：登录用户必须确认后才能关闭横幅，不可点外部关闭
  forceRead: { type: DataTypes.BOOLEAN, defaultValue: false },
  userId: { type: DataTypes.INTEGER },
}, { tableName: 'announcements' });

// 公告已读记录（多对多：Announcement <-> User）
export const AnnouncementRead = sequelize.define('AnnouncementRead', {
  announcementId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'announcement_id',
  },
  userId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'user_id',
  },
}, {
  tableName: 'announcement_reads',
  indexes: [
    { unique: true, fields: ['announcement_id', 'user_id'] },
  ],
});

// ============ 站点设置 ============
export const Setting = sequelize.define('Setting', {
  key: { type: DataTypes.STRING(100), primaryKey: true },
  value: { type: DataTypes.TEXT },
}, { tableName: 'settings' });

// ============ 关联关系 ============
User.hasMany(Article, { foreignKey: 'userId', as: 'articles' });
Article.belongsTo(User, { foreignKey: 'userId', as: 'author' });

Category.hasMany(Article, { foreignKey: 'categoryId', as: 'articles' });
Article.belongsTo(Category, { foreignKey: 'categoryId', as: 'category' });

Article.belongsToMany(Tag, { through: ArticleTag, foreignKey: 'articleId', otherKey: 'tagId', as: 'tags' });
Tag.belongsToMany(Article, { through: ArticleTag, foreignKey: 'tagId', otherKey: 'articleId', as: 'articles' });

Article.hasMany(Comment, { foreignKey: 'articleId', as: 'comments' });
Comment.belongsTo(Article, { foreignKey: 'articleId' });
Comment.belongsTo(User, { foreignKey: 'userId', as: 'user' });
Comment.hasMany(Comment, { foreignKey: 'parentId', as: 'replies' });
Comment.belongsTo(Comment, { foreignKey: 'parentId', as: 'parent' });

User.hasMany(Comment, { foreignKey: 'userId' });
User.hasMany(Like, { foreignKey: 'userId' });
User.hasMany(Collection, { foreignKey: 'userId' });
Collection.belongsTo(Article, { foreignKey: 'articleId', as: 'article' });
User.hasMany(Follow, { foreignKey: 'userId' });
User.hasMany(ArticleNote, { foreignKey: 'userId', as: 'notes' });
Article.hasMany(ArticleNote, { foreignKey: 'articleId', as: 'notes' });
ArticleNote.belongsTo(Article, { foreignKey: 'articleId', as: 'article' });
ArticleNote.belongsTo(User, { foreignKey: 'userId', as: 'user' });

// 登录记录关联
User.hasMany(LoginLog, { foreignKey: 'userId', as: 'loginLogs' });
LoginLog.belongsTo(User, { foreignKey: 'userId' });

Roadmap.hasMany(RoadmapProgress, { foreignKey: 'roadmapId' });
RoadmapProgress.belongsTo(Roadmap, { foreignKey: 'roadmapId', as: 'roadmap' });

Question.belongsTo(User, { foreignKey: 'userId', as: 'user' });
Question.hasMany(Answer, { foreignKey: 'questionId', as: 'answers' });
Answer.belongsTo(User, { foreignKey: 'userId', as: 'user' });
Answer.belongsTo(Question, { foreignKey: 'questionId' });

CheckIn.belongsTo(User, { foreignKey: 'userId' });
Notification.belongsTo(User, { foreignKey: 'userId' });

// 媒体关联
User.hasMany(Media, { foreignKey: 'userId', as: 'media' });
Media.belongsTo(User, { foreignKey: 'userId', as: 'uploader' });

// 专栏关联
User.hasMany(Series, { foreignKey: 'userId', as: 'series' });
Series.belongsTo(User, { foreignKey: 'userId', as: 'author' });
Series.hasMany(Article, { foreignKey: 'seriesId', as: 'articles' });
Article.belongsTo(Series, { foreignKey: 'seriesId', as: 'series' });

// 多媒体关联
User.hasMany(Gallery, { foreignKey: 'userId', as: 'galleries' });
Gallery.belongsTo(User, { foreignKey: 'userId', as: 'author' });

User.hasMany(Moment, { foreignKey: 'userId', as: 'moments' });
Moment.belongsTo(User, { foreignKey: 'userId', as: 'author' });

User.hasMany(Announcement, { foreignKey: 'userId', as: 'announcements' });
Announcement.belongsTo(User, { foreignKey: 'userId', as: 'author' });

// 公告已读记录关联
Announcement.hasMany(AnnouncementRead, { foreignKey: 'announcementId', as: 'reads' });
AnnouncementRead.belongsTo(Announcement, { foreignKey: 'announcementId' });
User.hasMany(AnnouncementRead, { foreignKey: 'userId' });
AnnouncementRead.belongsTo(User, { foreignKey: 'userId' });

export default {
  sequelize, User, Category, Tag, Article, ArticleTag,
  Comment, Like, Collection, Follow, Roadmap, RoadmapProgress,
  Resource, Question, Answer, CheckIn, Notification, Setting,
  Media, Series, Gallery, Moment, LoginLog, Announcement, AnnouncementRead,
  ArticleNote,
};