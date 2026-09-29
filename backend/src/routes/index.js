import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { authenticate, requireRole, optionalAuth } from '../middlewares/auth.js';
import * as auth from '../controllers/authController.js';
import * as article from '../controllers/articleController.js';
import * as comment from '../controllers/commentController.js';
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
import * as follow from '../controllers/followController.js';
import { rssFeed as generate } from '../controllers/rssController.js';
import * as seo from '../controllers/seoController.js';
import * as notification from '../controllers/notificationController.js';
import * as setting from '../controllers/settingController.js';

const router = Router();

const limiter = rateLimit({ windowMs: 60 * 1000, max: 200 });
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20 });
router.use(limiter);

router.post('/auth/register', authLimiter, auth.register);
router.post('/auth/login', authLimiter, auth.login);
router.get('/auth/me', authenticate, auth.me);
router.put('/auth/profile', authenticate, auth.updateProfile);

router.post('/upload/avatar', authenticate, (req, res, next) => {
  avatarUpload(req, res, (err) => {
    if (err) {
      return res.status(400).json({ code: 1, message: err.message || '上传失败' });
    }
    upload.uploadAvatar(req, res, next);
  });
});

router.get('/articles', article.list);
router.get('/articles/archive', article.archive);
router.get('/articles/author/:idOrUsername', article.author);
router.get('/articles/my/collections', authenticate, article.myCollections);
router.get('/articles/my/likes', authenticate, article.myLikes);
router.get('/articles/drafts', authenticate, article.drafts);
router.get('/articles/trash', authenticate, article.trash);
router.get('/articles/stats', authenticate, article.stats);
router.get('/articles/my/creator-center', authenticate, article.creatorCenter);
router.post('/articles/:idOrSlug/verify-password', article.verifyPassword);
router.post('/articles/:id/top', authenticate, requireRole('author', 'admin'), article.toggleTop);
router.post('/articles/:id/restore', authenticate, requireRole('author', 'admin'), article.restore);
router.delete('/articles/:id/force', authenticate, requireRole('author', 'admin'), article.destroy);
router.get('/articles/:idOrSlug', optionalAuth, article.detail);
router.post('/articles', authenticate, requireRole('author', 'admin'), article.create);
router.put('/articles/:id', authenticate, requireRole('author', 'admin'), article.update);
router.delete('/articles/:id', authenticate, requireRole('author', 'admin'), article.remove);
router.post('/articles/:id/like', authenticate, article.toggleLike);
router.post('/articles/:id/collect', authenticate, article.toggleCollect);

router.get('/articles/:articleId/comments', comment.listByArticle);
router.get('/comments/my', authenticate, comment.myList);
router.get('/comments/pending', authenticate, requireRole('admin'), comment.pendingList);
router.post('/comments/:id/moderate', authenticate, requireRole('admin'), comment.moderate);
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
router.post('/series', authenticate, requireRole('author', 'admin'), series.create);
router.put('/series/:id', authenticate, requireRole('author', 'admin'), series.update);
router.delete('/series/:id', authenticate, requireRole('author', 'admin'), series.remove);

// ============ 多媒体 ============
router.get('/galleries', gallery.list);
router.get('/galleries/:id', gallery.detail);
router.post('/galleries', authenticate, requireRole('author', 'admin'), gallery.create);
router.put('/galleries/:id', authenticate, requireRole('author', 'admin'), gallery.update);
router.delete('/galleries/:id', authenticate, requireRole('author', 'admin'), gallery.destroy);

// ============ 通知系统 ============
router.get('/notifications', authenticate, notification.list);
router.post('/notifications/:id/read', authenticate, notification.markRead);
router.post('/notifications/read-all', authenticate, notification.markAllRead);
router.delete('/notifications/:id', authenticate, notification.remove);

// ============ 站点设置 ============
router.get('/settings', setting.getAll);
router.get('/settings/:key', setting.getOne);
router.put('/settings/:key', authenticate, requireRole('admin'), setting.update);
router.post('/settings/batch', authenticate, requireRole('admin'), setting.batchUpdate);

// ============ SEO（sitemap.xml 和 robots.txt 在 app.js 根路径注册）============

export default router;