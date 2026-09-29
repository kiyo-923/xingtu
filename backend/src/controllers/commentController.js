import { Comment, Article, User, Setting } from '../models/index.js';
import { success, fail, paginate } from '../utils/helpers.js';

export async function listByArticle(req, res, next) {
  try {
    const { articleId } = req.params;
    const comments = await Comment.findAll({
      where: { articleId, parentId: null, status: 'approved' },
      include: [
        { model: User, as: 'user', attributes: ['id', 'username', 'nickname', 'avatar'] },
        {
          model: Comment, as: 'replies',
          where: { status: 'approved' },
          required: false,
          include: [{ model: User, as: 'user', attributes: ['id', 'username', 'nickname', 'avatar'] }],
        },
      ],
      order: [['createdAt', 'DESC'], [{ model: Comment, as: 'replies' }, 'createdAt', 'ASC']],
    });
    success(res, comments);
  } catch (err) { next(err); }
}

export async function create(req, res, next) {
  try {
    const { articleId, content, parentId } = req.body;
    if (!content?.trim()) return fail(res, '评论不能为空');

    const article = await Article.findByPk(articleId);
    if (!article) return fail(res, '文章不存在', 404, 404);

    // 根据站点设置决定是否需要审核
    const modSetting = await Setting.findOne({ where: { key: 'commentModeration' } });
    const needModeration = modSetting?.value === 'manual';

    const comment = await Comment.create({
      articleId, content, parentId: parentId || null,
      userId: req.user.id,
      status: needModeration ? 'pending' : 'approved',
    });

    if (!needModeration) {
      article.commentCount += 1;
      await article.save();
    }

    const full = await Comment.findByPk(comment.id, {
      include: [{ model: User, as: 'user', attributes: ['id', 'username', 'nickname', 'avatar'] }],
    });
    success(res, full, needModeration ? '评论已提交，等待审核' : '评论成功');
  } catch (err) { next(err); }
}

export async function myList(req, res, next) {
  try {
    const comments = await Comment.findAll({
      where: { userId: req.user.id, status: 'approved' },
      include: [{
        model: Article,
        attributes: ['id', 'title', 'slug'],
      }],
      order: [['createdAt', 'DESC']],
      limit: 50,
    });
    success(res, comments);
  } catch (err) { next(err); }
}

export async function remove(req, res, next) {
  try {
    const comment = await Comment.findByPk(req.params.id);
    if (!comment) return fail(res, '评论不存在', 404, 404);
    if (comment.userId !== req.user.id && req.user.role !== 'admin') {
      return fail(res, '无权操作', 403, 403);
    }
    await comment.destroy();
    const article = await Article.findByPk(comment.articleId);
    if (article) {
      article.commentCount = Math.max(0, article.commentCount - 1);
      await article.save();
    }
    success(res, null, '删除成功');
  } catch (err) { next(err); }
}

// ============ 评论审核 ============
// 待审核列表（管理员）
export async function pendingList(req, res, next) {
  try {
    const { page, pageSize, offset, limit } = paginate(req.query);
    const { rows, count } = await Comment.findAndCountAll({
      where: { status: 'pending' },
      include: [
        { model: User, as: 'user', attributes: ['id', 'username', 'nickname', 'avatar'] },
        { model: Article, attributes: ['id', 'title', 'slug'] },
      ],
      order: [['createdAt', 'DESC']], offset, limit,
    });
    success(res, { list: rows, total: count, page, pageSize, totalPages: Math.ceil(count / pageSize) });
  } catch (err) { next(err); }
}

// 审核操作（通过/拒绝）
export async function moderate(req, res, next) {
  try {
    const { id } = req.params;
    const { action } = req.body; // 'approve' | 'reject'
    if (!['approve', 'reject'].includes(action)) return fail(res, '无效操作', 400, 400);
    const comment = await Comment.findByPk(id);
    if (!comment) return fail(res, '评论不存在', 404, 404);

    comment.status = action === 'approve' ? 'approved' : 'rejected';
    await comment.save();

    if (action === 'approve') {
      const article = await Article.findByPk(comment.articleId);
      if (article) {
        article.commentCount += 1;
        await article.save();
      }
    }
    success(res, { status: comment.status }, action === 'approve' ? '已通过' : '已拒绝');
  } catch (err) { next(err); }
}