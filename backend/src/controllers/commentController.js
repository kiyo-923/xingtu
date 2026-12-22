import { Op } from 'sequelize';
import { Comment, Article, User, Setting } from '../models/index.js';
import { success, fail, paginate } from '../utils/helpers.js';
import { create as createNotification } from './notificationController.js';

export async function listByArticle(req, res, next) {
  try {
    const { articleId } = req.params;
    const all = await Comment.findAll({
      where: { articleId, status: 'approved' },
      include: [
        { model: User, as: 'user', attributes: ['id', 'username', 'nickname', 'avatar'] },
        {
          model: Comment, as: 'parent', required: false,
          include: [{ model: User, as: 'user', attributes: ['id', 'username', 'nickname'] }],
        },
      ],
      order: [['createdAt', 'ASC']],
    });

    // 组装树状评论：所有后代回复统一挂到根评论下平铺展示（层级关系用 replyToUser 标识）
    const map = {};
    const roots = [];
    for (const c of all) {
      const node = c.toJSON();
      node.replies = [];
      node.replyToUser = node.parent?.user || null;
      map[node.id] = node;
    }
    for (const node of Object.values(map)) {
      if (node.parentId && map[node.parentId]) {
        let root = map[node.parentId];
        while (root.parentId && map[root.parentId]) root = map[root.parentId];
        root.replies.push(node);
      } else {
        roots.push(node);
      }
    }
    roots.sort((a, b) => (b.isPinned - a.isPinned) || (new Date(b.createdAt) - new Date(a.createdAt)));
    success(res, roots);
  } catch (err) { next(err); }
}

// 恶意评论识别规则（admin 检测时使用）
const MALICIOUS_RULES = [
  { reason: '辱骂 / 人身攻击', re: /(傻逼|傻b|脑残|废物|去死|滚蛋|他妈的|fuck|shit|bitch|idiot)/i },
  { reason: '垃圾广告 / spam', re: /(加微信|加qq|代购|刷单|兼职日结|优惠券|扫码|推广链接|http[s]?:\/\/|www\.)/i },
  { reason: '违法 / 不良信息', re: /(赌博|博彩|毒品|代开发票|色情|裸聊)/i },
];

export function detectMalicious(content) {
  const text = String(content || '');
  for (const rule of MALICIOUS_RULES) {
    if (rule.re.test(text)) return rule.reason;
  }
  return null;
}

export async function create(req, res, next) {
  try {
    const { articleId, content, parentId } = req.body;
    if (!content?.trim()) return fail(res, '评论不能为空');

    const article = await Article.findByPk(articleId);
    if (!article) return fail(res, '文章不存在', 404, 404);

    // ===== 规则一：先判断身份 + 作者的自动通过设置，再决定是否进入审核 =====
    const isArticleAuthor = article.userId === req.user.id;
    const isAdmin = req.user.role === 'admin';
    const author = isArticleAuthor ? req.user : await User.findByPk(article.userId);

    const modSetting = await Setting.findOne({ where: { key: 'commentModeration' } });
    const siteAuto = modSetting?.value === 'auto';
    const authorAuto = !!author?.autoApproveComments;
    // 作者本人 / 管理员评论直接发布；作者开启自动通过的，也直接发布；其余进入待审核
    const needModeration = !isArticleAuthor && !isAdmin && !siteAuto && !authorAuto;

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

    const nickname = req.user.nickname || req.user.username;
    const link = `/article/${article.slug}#comment-${comment.id}`;
    const snippet = content.slice(0, 80);

    if (needModeration) {
      // 提醒评论者：评论待审核
      createNotification(
        req.user.id, 'comment',
        '⏳ 你的评论已提交，等待作者审核',
        snippet, link
      );
      // 提醒作者：有新的评论待审核
      if (article.userId !== req.user.id) {
        createNotification(
          article.userId, 'comment',
          `📝 ${nickname} 的评论待你审核`,
          snippet, '/admin/article-comments'
        );
      }
    } else {
      // 通知：回复评论 → 通知评论链上所有用户 + 文章作者；直接评论 → 通知文章作者
      const chainUsers = new Set();
      if (parentId) {
        let cur = await Comment.findByPk(parentId);
        while (cur) {
          if (cur.userId !== req.user.id) chainUsers.add(cur.userId);
          cur = cur.parentId ? await Comment.findByPk(cur.parentId) : null;
        }
      }

      for (const uid of chainUsers) {
        createNotification(uid, 'comment', `💬 ${nickname} 回复了你的评论`, snippet, link);
      }

      if (article.userId !== req.user.id && !chainUsers.has(article.userId)) {
        const msg = parentId ? `💬 ${nickname} 回复了你文章下的评论` : `💬 ${nickname} 评论了你的文章`;
        createNotification(article.userId, 'comment', msg, snippet, link);
      }
    }

    success(res, full, needModeration ? '评论已提交，等待作者审核' : '评论成功');
  } catch (err) { next(err); }
}

// 我名下文章的评论（文章作者视角的评论管理）
export async function listForMyArticles(req, res, next) {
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
        {
          model: Article,
          attributes: ['id', 'title', 'slug'],
          required: true,                       // 只取"属于我"的文章下的评论
          where: { userId: req.user.id },
        },
        {
          model: Comment, as: 'parent', required: false,
          include: [{ model: User, as: 'user', attributes: ['id', 'username', 'nickname'] }],
        },
      ],
      order: [['createdAt', 'DESC']],
      offset, limit,
    });

    success(res, {
      list: rows, total: count, page, pageSize,
      totalPages: Math.ceil(count / pageSize),
    });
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

// 置顶/取消置顶评论（仅文章作者）
export async function pin(req, res, next) {
  try {
    const comment = await Comment.findByPk(req.params.id);
    if (!comment) return fail(res, '评论不存在', 404, 404);
    if (comment.parentId) return fail(res, '只能置顶一级评论', 400, 400);
    const article = await Article.findByPk(comment.articleId);
    if (!article || article.userId !== req.user.id) {
      return fail(res, '只有文章作者可以置顶评论', 403, 403);
    }
    comment.isPinned = !comment.isPinned;
    await comment.save();
    if (comment.isPinned && comment.userId !== req.user.id) {
      createNotification(
        comment.userId,
        'system',
        `📌 作者置顶了你的评论`,
        comment.content.slice(0, 80),
        `/article/${article.slug}#comment-${comment.id}`
      );
    }
    success(res, { isPinned: comment.isPinned }, comment.isPinned ? '已置顶' : '已取消置顶');
  } catch (err) { next(err); }
}

export async function remove(req, res, next) {
  try {
    const comment = await Comment.findByPk(req.params.id);
    if (!comment) return fail(res, '评论不存在', 404, 404);
    // 允许：评论作者本人 / 管理员 / 该评论所属文章的作者
    const article = await Article.findByPk(comment.articleId);
    const isArticleAuthor = article && article.userId === req.user.id;
    if (comment.userId !== req.user.id && req.user.role !== 'admin' && !isArticleAuthor) {
      return fail(res, '无权操作', 403, 403);
    }
    const wasOwn = comment.userId === req.user.id;
    const wasPublished = comment.status === 'approved';
    await comment.destroy();
    // 只有已发布的评论才计入过 commentCount，待审核/已拒绝/已标记的不能回减
    if (article && wasPublished) {
      article.commentCount = Math.max(0, article.commentCount - 1);
      await article.save();
    }
    if (!wasOwn) {
      createNotification(
        comment.userId,
        'system',
        `🗑️ 你的评论被作者删除了`,
        comment.content.slice(0, 80),
        `/article/${article.slug}`
      );
    }
    success(res, null, '删除成功');
  } catch (err) { next(err); }
}

// ============ 评论审核 ============
// 待审核列表：作者只看自己作品的；管理员看全站待审核 + 已标记恶意的（用于检测提醒）
export async function pendingList(req, res, next) {
  try {
    const { page, pageSize, offset, limit } = paginate(req.query);
    const where = req.user.role === 'admin'
      ? { status: { [Op.in]: ['pending', 'flagged'] } }
      : { status: 'pending' };
    const include = [
      { model: User, as: 'user', attributes: ['id', 'username', 'nickname', 'avatar'] },
      { model: Article, attributes: ['id', 'title', 'slug'], required: true },
    ];
    // 非管理员：仅限自己文章下的评论
    if (req.user.role !== 'admin') include[1].where = { userId: req.user.id };

    const { rows, count } = await Comment.findAndCountAll({
      where, include,
      order: [['createdAt', 'DESC']], offset, limit,
    });
    success(res, { list: rows, total: count, page, pageSize, totalPages: Math.ceil(count / pageSize) });
  } catch (err) { next(err); }
}

// 审核操作（通过/拒绝）：只有作品作者可以执行，管理员不得代替作者审核
export async function moderate(req, res, next) {
  try {
    const { id } = req.params;
    const { action } = req.body; // 'approve' | 'reject'
    if (!['approve', 'reject'].includes(action)) return fail(res, '无效操作', 400, 400);
    const comment = await Comment.findByPk(id);
    if (!comment) return fail(res, '评论不存在', 404, 404);

    const article = await Article.findByPk(comment.articleId);
    if (!article) return fail(res, '文章不存在', 404, 404);

    // 权限：必须是该作品的作者（管理员身份不赋予审核权）
    if (article.userId !== req.user.id) {
      return fail(res, '只有作品作者可以审核其作品下的评论', 403, 403);
    }
    // 已被标记为恶意的评论不允许发布
    if (comment.status === 'flagged' || comment.isMalicious) {
      return fail(res, '该评论已被标记为恶意内容，不能通过发布', 400, 400);
    }
    if (comment.status !== 'pending') {
      return fail(res, '该评论不在待审核状态', 400, 400);
    }

    comment.status = action === 'approve' ? 'approved' : 'rejected';
    await comment.save();

    if (action === 'approve') {
      article.commentCount += 1;
      await article.save();
    }

    // 提醒评论者审核结果
    createNotification(
      comment.userId, 'comment',
      action === 'approve' ? '✅ 你的评论已通过作者审核' : '❌ 你的评论未通过作者审核',
      comment.content.slice(0, 80),
      `/article/${article.slug}#comment-${comment.id}`
    );

    success(res, { status: comment.status }, action === 'approve' ? '已通过' : '已拒绝');
  } catch (err) { next(err); }
}

// ============ 恶意评论治理（admin）============
// 标记单条评论为恶意：提醒发布者 + 记录行为；待审核的直接阻止发布
export async function flag(req, res, next) {
  try {
    const comment = await Comment.findByPk(req.params.id);
    if (!comment) return fail(res, '评论不存在', 404, 404);

    const reason = (req.body.reason || '').trim() || detectMalicious(comment.content) || '人工判定为恶意内容';
    comment.isMalicious = true;
    comment.maliciousReason = reason.slice(0, 200);
    comment.flaggedBy = req.user.id;
    comment.flaggedAt = new Date();
    // 待审核 / 已标记的保持不可发布；已发布的保留展示，仅记录标记
    if (comment.status === 'pending' || comment.status === 'flagged') {
      comment.status = 'flagged';
    }
    await comment.save();

    const article = await Article.findByPk(comment.articleId);
    createNotification(
      comment.userId, 'system',
      '⚠️ 你的评论被检测为恶意内容',
      `原因：${reason}`,
      article ? `/article/${article.slug}#comment-${comment.id}` : '/notifications'
    );

    success(res, {
      status: comment.status,
      isMalicious: true,
      reason: comment.maliciousReason,
    }, '已标记为恶意评论并提醒发布者');
  } catch (err) { next(err); }
}

// 批量检测（admin）：扫描待审核评论，自动标记命中规则的恶意内容
export async function detectAll(req, res, next) {
  try {
    const pending = await Comment.findAll({ where: { status: 'pending' } });
    const hit = [];
    for (const c of pending) {
      const reason = detectMalicious(c.content);
      if (!reason) continue;
      c.isMalicious = true;
      c.maliciousReason = reason;
      c.flaggedBy = req.user.id;
      c.flaggedAt = new Date();
      c.status = 'flagged';
      await c.save();
      hit.push({ id: c.id, userId: c.userId, reason });

      const article = await Article.findByPk(c.articleId);
      createNotification(
        c.userId, 'system',
        '⚠️ 你的评论被检测为恶意内容',
        `原因：${reason}`,
        article ? `/article/${article.slug}#comment-${c.id}` : '/notifications'
      );
    }
    success(res, { scanned: pending.length, flagged: hit.length, items: hit },
      hit.length ? `已标记 ${hit.length} 条恶意评论` : '未发现恶意评论');
  } catch (err) { next(err); }
}

// ============ 作者自动通过开关 ============
export async function getCommentSettings(req, res, next) {
  try {
    success(res, { autoApprove: !!req.user.autoApproveComments });
  } catch (err) { next(err); }
}

export async function setCommentSettings(req, res, next) {
  try {
    const enabled = !!req.body.autoApprove;
    req.user.autoApproveComments = enabled;
    await req.user.save();
    success(res, { autoApprove: enabled }, enabled ? '已开启自动通过' : '已关闭自动通过');
  } catch (err) { next(err); }
}