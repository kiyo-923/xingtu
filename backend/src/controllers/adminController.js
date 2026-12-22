import { Op } from 'sequelize';
import {
  User, Article, Comment, Category, Tag, Like, Collection, Resource,
} from '../models/index.js';
import { success, fail, paginate, makeSlug } from '../utils/helpers.js';
import { create as createNotification } from './notificationController.js';

// ============ 看板统计 ============
export async function stats(req, res, next) {
  try {
    const weekAgo = new Date(Date.now() - 7 * 86400000);

    const [
      userTotal, userWeek, bannedCount,
      articleTotal, articlePublished, articlePending,
      commentTotal, commentPending,
      viewsAgg, likesAgg, collectsAgg,
      latestUsers, latestArticles,
    ] = await Promise.all([
      User.count(),
      User.count({ where: { createdAt: { [Op.gte]: weekAgo } } }),
      User.count({ where: { status: 'banned' } }),
      Article.count(),
      Article.count({ where: { status: 'published' } }),
      Article.count({ where: { status: 'pending' } }),
      Comment.count(),
      Comment.count({ where: { status: 'pending' } }),
      Article.sum('viewCount'),
      Article.sum('likeCount'),
      Article.sum('collectCount'),
      User.findAll({
        attributes: ['id', 'username', 'nickname', 'avatar', 'role', 'status', 'createdAt'],
        order: [['createdAt', 'DESC']],
        limit: 5,
      }),
      Article.findAll({
        attributes: ['id', 'title', 'slug', 'status', 'viewCount', 'likeCount', 'createdAt'],
        include: [{ model: User, as: 'author', attributes: ['id', 'username', 'nickname'] }],
        order: [['createdAt', 'DESC']],
        limit: 5,
      }),
    ]);

    success(res, {
      users: { total: userTotal, weekNew: userWeek, banned: bannedCount },
      articles: { total: articleTotal, published: articlePublished, pending: articlePending },
      comments: { total: commentTotal, pending: commentPending },
      engagement: { views: viewsAgg || 0, likes: likesAgg || 0, collects: collectsAgg || 0 },
      latestUsers,
      latestArticles,
    });
  } catch (err) { next(err); }
}

// ============ 用户管理 ============
export async function users(req, res, next) {
  try {
    const { page, pageSize, offset, limit } = paginate(req.query);
    const { keyword, role, status } = req.query;

    const where = {};
    if (keyword) {
      where[Op.or] = [
        { username: { [Op.like]: `%${keyword}%` } },
        { nickname: { [Op.like]: `%${keyword}%` } },
        { email: { [Op.like]: `%${keyword}%` } },
      ];
    }
    if (role) where.role = role;
    if (status) where.status = status;

    const { rows, count } = await User.findAndCountAll({
      where,
      attributes: ['id', 'username', 'nickname', 'email', 'avatar', 'bio', 'role', 'status', 'lastLoginAt', 'createdAt'],
      order: [['createdAt', 'DESC']],
      offset, limit,
    });

    // 补充每个用户的文章数与评论数
    const userIds = rows.map((u) => u.id);
    const [articleCounts, commentCounts] = await Promise.all([
      Article.findAll({
        attributes: ['userId', [Article.sequelize.fn('COUNT', '*'), 'cnt']],
        where: { userId: userIds },
        group: ['userId'],
        raw: true,
      }),
      Comment.findAll({
        attributes: ['userId', [Comment.sequelize.fn('COUNT', '*'), 'cnt']],
        where: { userId: userIds },
        group: ['userId'],
        raw: true,
      }),
    ]);
    const aMap = Object.fromEntries(articleCounts.map((r) => [r.userId, Number(r.cnt)]));
    const cMap = Object.fromEntries(commentCounts.map((r) => [r.userId, Number(r.cnt)]));

    const list = rows.map((u) => {
      const j = u.toJSON();
      j.articleCount = aMap[u.id] || 0;
      j.commentCount = cMap[u.id] || 0;
      return j;
    });

    success(res, { list, total: count, page, pageSize, totalPages: Math.ceil(count / pageSize) });
  } catch (err) { next(err); }
}

// 修改用户角色（不能修改自己）
export async function updateUserRole(req, res, next) {
  try {
    const { role } = req.body;
    if (!['visitor', 'user', 'author', 'admin'].includes(role)) {
      return fail(res, '无效角色', 400, 400);
    }
    const user = await User.findByPk(req.params.id);
    if (!user) return fail(res, '用户不存在', 404, 404);
    if (user.id === req.user.id) return fail(res, '不能修改自己的角色', 400, 400);

    user.role = role;
    await user.save();
    success(res, { id: user.id, role: user.role }, '角色已更新');
  } catch (err) { next(err); }
}

// 封禁/解封用户（不能操作自己和其他管理员）
export async function updateUserStatus(req, res, next) {
  try {
    const { status } = req.body;
    if (!['active', 'banned'].includes(status)) return fail(res, '无效状态', 400, 400);
    const user = await User.findByPk(req.params.id);
    if (!user) return fail(res, '用户不存在', 404, 404);
    if (user.id === req.user.id) return fail(res, '不能操作自己的账号', 400, 400);
    if (user.role === 'admin') return fail(res, '不能封禁管理员', 400, 400);

    user.status = status;
    await user.save();
    if (status === 'banned') {
      createNotification(user.id, 'system', '🚫 你的账号已被管理员封禁', '如有疑问请联系站长', '/about');
    }
    success(res, { id: user.id, status: user.status }, status === 'banned' ? '已封禁' : '已解封');
  } catch (err) { next(err); }
}

// ============ 文章审核 ============
export async function pendingArticles(req, res, next) {
  try {
    const { page, pageSize, offset, limit } = paginate(req.query);
    const { rows, count } = await Article.findAndCountAll({
      where: { status: 'pending' },
      include: [
        { model: User, as: 'author', attributes: ['id', 'username', 'nickname', 'avatar'] },
        { model: Category, as: 'category', attributes: ['id', 'name', 'slug'] },
      ],
      order: [['createdAt', 'ASC']],
      offset, limit,
    });
    success(res, { list: rows, total: count, page, pageSize, totalPages: Math.ceil(count / pageSize) });
  } catch (err) { next(err); }
}

// 审核文章：approve → 发布；reject → 退回草稿
export async function moderateArticle(req, res, next) {
  try {
    const { action, reason } = req.body;
    if (!['approve', 'reject'].includes(action)) return fail(res, '无效操作', 400, 400);
    const article = await Article.findByPk(req.params.id);
    if (!article) return fail(res, '文章不存在', 404, 404);
    if (article.status !== 'pending') return fail(res, '该文章不在待审核状态', 400, 400);

    if (action === 'approve') {
      article.status = 'published';
      article.publishedAt = article.publishedAt || new Date();
      createNotification(
        article.userId, 'system',
        `✅ 你的文章《${article.title}》已通过审核并发布`,
        '感谢你的分享！', `/article/${article.slug}`,
      );
    } else {
      article.status = 'draft';
      createNotification(
        article.userId, 'system',
        `❌ 你的文章《${article.title}》未通过审核，已退回草稿`,
        reason || '请修改后重新提交', `/admin/article/${article.id}/edit`,
      );
    }
    await article.save();
    success(res, { id: article.id, status: article.status }, action === 'approve' ? '已通过并发布' : '已退回草稿');
  } catch (err) { next(err); }
}

// ============ 评论管理 ============
export async function comments(req, res, next) {
  try {
    const { page, pageSize, offset, limit } = paginate(req.query);
    const { status, keyword } = req.query;

    const where = {};
    if (status) where.status = status;
    if (keyword) where.content = { [Op.like]: `%${keyword}%` };

    const { rows, count } = await Comment.findAndCountAll({
      where,
      include: [
        { model: User, as: 'user', attributes: ['id', 'username', 'nickname', 'avatar'] },
        { model: Article, attributes: ['id', 'title', 'slug'] },
      ],
      order: [['createdAt', 'DESC']],
      offset, limit,
    });
    success(res, { list: rows, total: count, page, pageSize, totalPages: Math.ceil(count / pageSize) });
  } catch (err) { next(err); }
}

// ============ 标签管理 ============
export async function createTag(req, res, next) {
  try {
    const { name } = req.body;
    if (!name?.trim()) return fail(res, '标签名不能为空');
    const exists = await Tag.findOne({ where: { name: name.trim() } });
    if (exists) return fail(res, '标签已存在');
    const tag = await Tag.create({ name: name.trim(), slug: makeSlug(name.trim()) });
    success(res, tag, '创建成功');
  } catch (err) { next(err); }
}

export async function updateTag(req, res, next) {
  try {
    const tag = await Tag.findByPk(req.params.id);
    if (!tag) return fail(res, '标签不存在', 404, 404);
    const { name } = req.body;
    if (!name?.trim()) return fail(res, '标签名不能为空');
    const dup = await Tag.findOne({ where: { name: name.trim(), id: { [Op.ne]: tag.id } } });
    if (dup) return fail(res, '标签名已被占用');
    await tag.update({ name: name.trim() });
    success(res, tag, '更新成功');
  } catch (err) { next(err); }
}

export async function removeTag(req, res, next) {
  try {
    const tag = await Tag.findByPk(req.params.id);
    if (!tag) return fail(res, '标签不存在', 404, 404);
    await tag.destroy();
    success(res, null, '删除成功');
  } catch (err) { next(err); }
}

// ============ 资源管理 ============
export async function resources(req, res, next) {
  try {
    const { page, pageSize, offset, limit } = paginate(req.query);
    const { type, status, keyword } = req.query;
    const where = {};
    if (type) where.type = type;
    if (status) where.status = status;
    if (keyword) where.name = { [Op.like]: `%${keyword}%` };
    const { rows, count } = await Resource.findAndCountAll({
      where,
      order: [['createdAt', 'DESC']],
      offset, limit,
    });
    success(res, { list: rows, total: count, page, pageSize, totalPages: Math.ceil(count / pageSize) });
  } catch (err) { next(err); }
}

export async function createResource(req, res, next) {
  try {
    const { name, type } = req.body;
    if (!name?.trim() || !type) return fail(res, '名称和类型不能为空');
    const resource = await Resource.create({ ...req.body, userId: req.user.id });
    success(res, resource, '创建成功');
  } catch (err) { next(err); }
}

export async function updateResource(req, res, next) {
  try {
    const resource = await Resource.findByPk(req.params.id);
    if (!resource) return fail(res, '资源不存在', 404, 404);
    await resource.update(req.body);
    success(res, resource, '更新成功');
  } catch (err) { next(err); }
}

export async function removeResource(req, res, next) {
  try {
    const resource = await Resource.findByPk(req.params.id);
    if (!resource) return fail(res, '资源不存在', 404, 404);
    await resource.destroy();
    success(res, null, '删除成功');
  } catch (err) { next(err); }
}

export async function moderateResource(req, res, next) {
  try {
    const { action } = req.body;
    if (!['approve', 'reject'].includes(action)) return fail(res, '无效操作', 400, 400);
    const resource = await Resource.findByPk(req.params.id);
    if (!resource) return fail(res, '资源不存在', 404, 404);
    resource.status = action === 'approve' ? 'approved' : 'rejected';
    await resource.save();
    success(res, { status: resource.status }, action === 'approve' ? '已通过' : '已拒绝');
  } catch (err) { next(err); }
}
