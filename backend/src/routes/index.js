import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { authenticate, requireRole, optionalAuth } from '../middlewares/auth.js';
import * as auth from '../controllers/authController.js';
import * as article from '../controllers/articleController.js';
import * as comment from '../controllers/commentController.js';
import * as note from '../controllers/noteController.js';
import * as category from '../controllers/categoryController.js';
import * as search from '../controllers/searchController.js';
import * as roadmap from '../controllers/roadmapController.js';
import * as checkIn from '../controllers/checkInController.js';
import * as tag from '../controllers/tagController.js';
import * as resource from '../controllers/resourceController.js';
import { placeholder } from '../controllers/placeholderController.js';
import { avatarUpload, mediaUpload } from '../middlewares/upload.js';
import * as upload from '../controllers/uploadController.js';
import * as user from '../controllers/userController.js';
import * as media from '../controllers/mediaController.js';
import * as series from '../controllers/seriesController.js';
import * as gallery from '../controllers/galleryController.js';
import * as moment from '../controllers/momentController.js';
import * as follow from '../controllers/followController.js';
import { rssFeed as generate } from '../controllers/rssController.js';
import * as seo from '../controllers/seoController.js';
import * as notification from '../controllers/notificationController.js';
import * as setting from '../controllers/settingController.js';
import * as admin from '../controllers/adminController.js';
import * as ai from '../controllers/aiController.js';
import * as announcement from '../controllers/announcementController.js';
import { maintenanceGuard } from '../middlewares/maintenance.js';
import { featureGuard } from '../middlewares/featureGuard.js';
import * as feature from '../controllers/featureController.js';

const router = Router();

const limiter = rateLimit({ windowMs: 60 * 1000, max: 200 });
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20 });
// AI 助手：同一 IP 每分钟最多 10 条，防止盗刷
const aiLimiter = rateLimit({ windowMs: 60 * 1000, max: 10 });
// 短信验证码：同一 IP 每分钟最多 1 条、每 15 分钟最多 5 条，防止短信轰炸与盗刷
const smsLimiter = rateLimit({ windowMs: 60 * 1000, max: 1 });
const smsDailyLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 5 });
router.use(limiter);

// 维护期写操作拦截：type=maintenance 公告生效期间，阻止所有写操作
router.use(maintenanceGuard);
// 停服/功能开关：admin 勾选的功能对普通用户不可用
router.use(featureGuard);

router.post('/auth/send-code', authLimiter, auth.sendCode);
router.post('/auth/register', authLimiter, auth.register);
router.post('/auth/login', authLimiter, auth.login);
router.get('/auth/me', authenticate, auth.me);
router.put('/auth/profile', authenticate, auth.updateProfile);
router.put('/auth/privacy', authenticate, auth.updatePrivacy);
router.put('/auth/password', authenticate, auth.changePassword);
router.post('/auth/email/send-code', authenticate, authLimiter, auth.sendEmailCode);
router.put('/auth/email', authenticate, auth.updateEmail);
router.post('/auth/phone/send-code', authenticate, smsLimiter, smsDailyLimiter, auth.sendPhoneCode);
router.put('/auth/phone', authenticate, auth.bindPhone);
router.delete('/auth/phone', authenticate, auth.unbindPhone);
router.get('/auth/login-logs', authenticate, auth.loginLogs);
router.delete('/auth/account', authenticate, auth.deactivateAccount);

router.post('/upload/avatar', authenticate, (req, res, next) => {
  avatarUpload(req, res, (err) => {
    if (err) {
      return res.status(400).json({ code: 1, message: err.message || '上传失败' });
    }
    upload.uploadAvatar(req, res, next);
  });
});

router.get('/articles', article.list);
router.get('/articles/my', authenticate, article.myList);
router.get('/articles/archive', article.archive);
router.get('/articles/author/:idOrUsername', optionalAuth, article.author);
router.get('/articles/my/collections', authenticate, article.myCollections);
router.get('/articles/my/likes', authenticate, article.myLikes);
router.get('/articles/drafts', authenticate, article.drafts);
router.get('/articles/trash', authenticate, article.trash);
router.get('/articles/stats', authenticate, article.stats);
router.get('/articles/my/creator-center', authenticate, article.creatorCenter);
router.post('/articles/:idOrSlug/verify-password', article.verifyPassword);
router.post('/articles/:id/top', authenticate, article.toggleTop);
router.post('/articles/:id/restore', authenticate, article.restore);
router.delete('/articles/:id/force', authenticate, article.destroy);
router.get('/articles/:idOrSlug', optionalAuth, article.detail);
router.post('/articles', authenticate, article.create);
router.put('/articles/:id', authenticate, article.update);
router.delete('/articles/:id', authenticate, article.remove);
router.post('/articles/:id/like', authenticate, article.toggleLike);
router.post('/articles/:id/collect', authenticate, article.toggleCollect);

// 阅读笔记
router.get('/articles/:articleId/notes', authenticate, note.listByArticle);
router.post('/articles/:articleId/notes', authenticate, note.create);
router.get('/notes/my', authenticate, note.myList);
router.put('/notes/:id', authenticate, note.update);
router.delete('/notes/:id', authenticate, note.remove);

router.get('/articles/:articleId/comments', comment.listByArticle);
router.get('/comments/my', authenticate, comment.myList);
router.get('/my/comments', authenticate, comment.listForMyArticles);
router.get('/comments/pending', authenticate, comment.pendingList);
router.post('/comments/:id/moderate', authenticate, comment.moderate);
router.get('/my/comment-settings', authenticate, comment.getCommentSettings);
router.put('/my/comment-settings', authenticate, comment.setCommentSettings);
router.post('/admin/comments/detect', authenticate, requireRole('admin'), comment.detectAll);
router.post('/admin/comments/:id/flag', authenticate, requireRole('admin'), comment.flag);
router.post('/comments/:id/pin', authenticate, comment.pin);
router.post('/comments', authenticate, comment.create);
router.delete('/comments/:id', authenticate, comment.remove);

router.get('/categories', category.list);
router.get('/categories/:slug', category.detail);
router.post('/categories', authenticate, requireRole('admin'), category.create);
router.put('/categories/:id', authenticate, requireRole('admin'), category.update);
router.delete('/categories/:id', authenticate, requireRole('admin'), category.remove);

router.get('/tags', tag.list);
router.get('/tags/:slug', tag.detail);

router.get('/resources', resource.list);
router.get('/resources/:id', resource.detail);

router.get('/placeholder', placeholder);
router.get('/rss.xml', generate);

router.get('/users/search', optionalAuth, user.search);

// ============ 关注系统 ============
router.post('/follow/:userId', authenticate, follow.toggleFollow);
router.get('/follow/check/:userId', optionalAuth, follow.checkFollow);
router.get('/follow/stats', authenticate, follow.stats);
router.get('/follow/following', authenticate, follow.followingList);
router.get('/follow/followers', authenticate, follow.followersList);

router.get('/search', search.search);
router.get('/search/suggest', search.suggest);

// ============ AI 助手（知途） ============
router.post('/ai/chat', aiLimiter, ai.chat);

router.get('/roadmaps', roadmap.list);
router.get('/roadmaps/:id', optionalAuth, roadmap.detail);
router.post('/roadmaps/:id/progress', authenticate, roadmap.toggleProgress);
router.post('/roadmaps', authenticate, requireRole('admin'), roadmap.create);
router.put('/roadmaps/:id', authenticate, requireRole('admin'), roadmap.update);
router.delete('/roadmaps/:id', authenticate, requireRole('admin'), roadmap.remove);

router.post('/checkins', authenticate, checkIn.checkIn);
router.get('/checkins/stats', authenticate, checkIn.stats);
router.get('/checkins/calendar', authenticate, checkIn.calendar);

// ============ 媒体管理 ============
router.post('/media/upload', authenticate, (req, res, next) => {
  mediaUpload(req, res, (err) => {
    if (err) return res.status(400).json({ code: 1, message: err.message });
    next();
  });
}, media.upload);
router.get('/media', authenticate, media.list);
router.delete('/media/:id', authenticate, media.remove);

// ============ 专栏/合集 ============
router.get('/series', series.list);
router.get('/series/:idOrSlug', series.detail);
router.post('/series', authenticate, series.create);
router.put('/series/:id', authenticate, series.update);
router.delete('/series/:id', authenticate, series.remove);

// ============ 多媒体 ============
router.get('/galleries', gallery.list);
router.get('/galleries/:id', gallery.detail);
router.post('/galleries', authenticate, gallery.create);
router.put('/galleries/:id', authenticate, gallery.update);
router.delete('/galleries/:id', authenticate, gallery.destroy);

// 生活动态
router.get('/moments', optionalAuth, moment.list);
router.get('/moments/:id', optionalAuth, moment.detail);
router.post('/moments', authenticate, moment.create);
router.put('/moments/:id', authenticate, moment.update);
router.delete('/moments/:id', authenticate, moment.remove);
router.post('/moments/:id/like', authenticate, moment.toggleLike);

// ============ 通知系统 ============
router.get('/notifications', authenticate, notification.list);
router.post('/notifications/:id/read', authenticate, notification.markRead);
router.post('/notifications/read-all', authenticate, notification.markAllRead);
router.delete('/notifications', authenticate, notification.clearAll);
router.delete('/notifications/:id', authenticate, notification.remove);

// ============ 站点设置 / 停服开关 ============
router.get('/features', feature.list);
router.put('/admin/features', authenticate, requireRole('admin'), feature.update);

router.get('/settings', setting.getAll);
router.get('/settings/:key', setting.getOne);
router.put('/settings/:key', authenticate, requireRole('admin'), setting.update);
router.post('/settings/batch', authenticate, requireRole('admin'), setting.batchUpdate);

// ============ 后台管理（管理员专用）============
router.get('/admin/stats', authenticate, requireRole('admin'), admin.stats);
router.get('/admin/users', authenticate, requireRole('admin'), admin.users);
router.put('/admin/users/:id/role', authenticate, requireRole('admin'), admin.updateUserRole);
router.put('/admin/users/:id/status', authenticate, requireRole('admin'), admin.updateUserStatus);
router.get('/admin/articles/pending', authenticate, requireRole('admin'), admin.pendingArticles);
router.post('/admin/articles/:id/moderate', authenticate, requireRole('admin'), admin.moderateArticle);
router.get('/admin/comments', authenticate, requireRole('admin'), admin.comments);
router.post('/admin/tags', authenticate, requireRole('admin'), admin.createTag);
router.put('/admin/tags/:id', authenticate, requireRole('admin'), admin.updateTag);
router.delete('/admin/tags/:id', authenticate, requireRole('admin'), admin.removeTag);
router.get('/admin/resources', authenticate, requireRole('admin'), admin.resources);
router.post('/admin/resources', authenticate, requireRole('admin'), admin.createResource);
router.put('/admin/resources/:id', authenticate, requireRole('admin'), admin.updateResource);
router.delete('/admin/resources/:id', authenticate, requireRole('admin'), admin.removeResource);
router.post('/admin/resources/:id/moderate', authenticate, requireRole('admin'), admin.moderateResource);

// ============ 站点公告 ============
router.get('/announcements/active', announcement.activeList);
router.get('/announcements/:id', announcement.detail);
router.post('/announcements/:id/read', authenticate, announcement.markAsRead);
router.get('/admin/announcements', authenticate, requireRole('admin'), announcement.list);
router.post('/admin/announcements', authenticate, requireRole('admin'), announcement.create);
router.put('/admin/announcements/:id', authenticate, requireRole('admin'), announcement.update);
router.patch('/admin/announcements/:id/toggle', authenticate, requireRole('admin'), announcement.toggle);
router.delete('/admin/announcements/:id', authenticate, requireRole('admin'), announcement.remove);

// ============ SEO（sitemap.xml 和 robots.txt 在 app.js 根路径注册）============

export default router;