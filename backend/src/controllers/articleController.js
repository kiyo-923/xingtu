import { Op } from 'sequelize';
import {
  Article, User, Category, Tag, Like, Collection,
} from '../models/index.js';
import {
  makeSlug, calcReadingTime, success, fail, paginate,
} from '../utils/helpers.js';

export async function archive(req, res, next) {
  try {
    const articles = await Article.findAll({
      where: { status: 'published' },
      attributes: ['id', 'title', 'slug', 'publishedAt'],
      order: [['publishedAt', 'DESC']],
    });
    const groups = {};
    for (const a of articles) {
      const d = a.publishedAt || a.createdAt;
      const key = d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` : '未知';
      if (!groups[key]) groups[key] = [];
      groups[key].push({
        id: a.id, title: a.title, slug: a.slug,
        date: a.publishedAt || a.createdAt,
      });
    }
    const list = Object.entries(groups).map(([key, items]) => {
      const [y, m] = key.split('-');
      return { year: y, month: m, count: items.length, items };
    });
    success(res, list);
  } catch (err) { next(err); }
}

export async function author(req, res, next) {
  try {
    const { idOrUsername } = req.params;
    const where = /^\d+$/.test(idOrUsername)
      ? { id: idOrUsername }
      : { username: idOrUsername };
    const author = await User.findOne({
      where,
      attributes: ['id', 'username', 'nickname', 'avatar', 'bio', 'socialLinks'],
    });
    if (!author) return fail(res, '作者不存在', 404, 404);

    const { page, pageSize, offset, limit } = paginate(req.query);
    const { rows, count } = await Article.findAndCountAll({
      where: { userId: author.id, status: 'published' },
      include: [
        { model: Category, as: 'category', attributes: ['id', 'name', 'slug'] },
        { model: Tag, as: 'tags', attributes: ['id', 'name', 'slug'], through: { attributes: [] } },
      ],
      order: [['publishedAt', 'DESC']],
      offset, limit, distinct: true,
    });

    success(res, {
      author,
      list: rows,
      total: count, page, pageSize,
      totalPages: Math.ceil(count / pageSize),
    });
  } catch (err) { next(err); }
}

export async function list(req, res, next) {
  try {
    const { page, pageSize, offset, limit } = paginate(req.query);
    const { category, tag, sort = 'latest', keyword } = req.query;

    const where = { status: 'published' };
    if (keyword) {
      where[Op.or] = [
        { title: { [Op.like]: `%${keyword}%` } },
        { summary: { [Op.like]: `%${keyword}%` } },
      ];
    }
    if (category) {
      const cat = await Category.findOne({ where: { slug: category } });
      if (cat) where.categoryId = cat.id;
    }

    const include = [
      { model: User, as: 'author', attributes: ['id', 'username', 'nickname', 'avatar'] },
      { model: Category, as: 'category', attributes: ['id', 'name', 'slug'] },
      { model: Tag, as: 'tags', attributes: ['id', 'name', 'slug'], through: { attributes: [] } },
    ];

    if (tag) {
      include[2].where = { slug: tag };
      include[2].required = true;
    }

    let order = [['publishedAt', 'DESC']];
    if (sort === 'hot') order = [['viewCount', 'DESC']];
    if (sort === 'like') order = [['likeCount', 'DESC']];

    const { rows, count } = await Article.findAndCountAll({
      where, include, order, offset, limit, distinct: true,
    });

    success(res, {
      list: rows, total: count, page, pageSize,
      totalPages: Math.ceil(count / pageSize),
    });
  } catch (err) { next(err); }
}

export async function detail(req, res, next) {
  try {
    const { idOrSlug } = req.params;
    const where = /^\d+$/.test(idOrSlug) ? { id: idOrSlug } : { slug: idOrSlug };
    const article = await Article.findOne({
      where,
      include: [
        { model: User, as: 'author', attributes: ['id', 'username', 'nickname', 'avatar', 'bio'] },
        { model: Category, as: 'category' },
        { model: Tag, as: 'tags', through: { attributes: [] } },
      ],
    });
    if (!article) return fail(res, '文章不存在', 404, 404);

    article.viewCount += 1;
    await article.save();

    const related = await Article.findAll({
      where: {
        status: 'published',
        id: { [Op.ne]: article.id },
        categoryId: article.categoryId,
      },
      limit: 5,
      order: [['viewCount', 'DESC']],
      attributes: ['id', 'title', 'slug', 'cover', 'summary', 'publishedAt'],
    });

    // 上一篇 / 下一篇
    const [prev, next] = await Promise.all([
      Article.findOne({
        where: {
          status: 'published',
          id: { [Op.ne]: article.id },
          publishedAt: { [Op.lt]: article.publishedAt || article.createdAt },
        },
        attributes: ['id', 'title', 'slug'],
        order: [['publishedAt', 'DESC']],
      }),
      Article.findOne({
        where: {
          status: 'published',
          id: { [Op.ne]: article.id },
          publishedAt: { [Op.gt]: article.publishedAt || article.createdAt },
        },
        attributes: ['id', 'title', 'slug'],
        order: [['publishedAt', 'ASC']],
      }),
    ]);

    success(res, { article, related, prev, next });
  } catch (err) { next(err); }
}

export async function create(req, res, next) {
  try {
    const {
      title, summary, content, cover, type,
      categoryId, tags = [], isTop, isFeatured, status = 'draft',
      scheduledAt, password, seriesId, seriesOrder,
    } = req.body;

    if (!title || !content) return fail(res, '标题和内容不能为空');

    const article = await Article.create({
      title,
      slug: makeSlug(title),
      summary: summary || content.slice(0, 150),
      content, cover, type, categoryId,
      isTop: !!isTop,
      isFeatured: !!isFeatured,
      status,
      readingTime: calcReadingTime(content),
      publishedAt: status === 'published' ? new Date() : null,
      scheduledAt: status === 'scheduled' ? scheduledAt : null,
      password: password || null,
      seriesId: seriesId || null,
      seriesOrder: seriesOrder || 0,
      userId: req.user.id,
    });

    if (tags.length) {
      const tagRecords = await Promise.all(
        tags.map(async (name) => {
          const [t] = await Tag.findOrCreate({
            where: { name },
            defaults: { name, slug: makeSlug(name) },
          });
          return t;
        })
      );
      await article.setTags(tagRecords);
    }

    success(res, article, '创建成功');
  } catch (err) { next(err); }
}

export async function update(req, res, next) {
  try {
    const { id } = req.params;
    const article = await Article.findByPk(id);
    if (!article) return fail(res, '文章不存在', 404, 404);
    if (article.userId !== req.user.id && req.user.role !== 'admin') {
      return fail(res, '无权操作', 403, 403);
    }

    const { tags, ...data } = req.body;
    if (data.content) data.readingTime = calcReadingTime(data.content);
    if (data.status === 'published' && !article.publishedAt) {
      data.publishedAt = new Date();
    }
    if (data.status === 'scheduled' && data.scheduledAt) {
      data.publishedAt = null;
    }

    await article.update(data);

    if (tags) {
      const tagRecords = await Promise.all(
        tags.map(async (name) => {
          const [t] = await Tag.findOrCreate({
            where: { name },
            defaults: { name, slug: makeSlug(name) },
          });
          return t;
        })
      );
      await article.setTags(tagRecords);
    }

    success(res, article, '更新成功');
  } catch (err) { next(err); }
}

export async function remove(req, res, next) {
  try {
    const article = await Article.findByPk(req.params.id);
    if (!article) return fail(res, '文章不存在', 404, 404);
    if (article.userId !== req.user.id && req.user.role !== 'admin') {
      return fail(res, '无权操作', 403, 403);
    }
    await article.destroy();
    success(res, null, '删除成功');
  } catch (err) { next(err); }
}

export async function myCollections(req, res, next) {
  try {
    const { page, pageSize, offset, limit } = paginate(req.query);
    const { rows, count } = await Collection.findAndCountAll({
      where: { userId: req.user.id },
      include: [{
        model: Article, as: 'article',
        where: { status: 'published' },
        include: [
          { model: User, as: 'author', attributes: ['id', 'username', 'nickname', 'avatar'] },
          { model: Category, as: 'category', attributes: ['id', 'name', 'slug'] },
        ],
      }],
      order: [['createdAt', 'DESC']],
      offset, limit, distinct: true,
    });
    success(res, {
      list: rows.map(r => r.article), total: count, page, pageSize,
      totalPages: Math.ceil(count / pageSize),
    });
  } catch (err) { next(err); }
}

export async function myLikes(req, res, next) {
  try {
    const { page, pageSize, offset, limit } = paginate(req.query);
    const likes = await Like.findAll({
      where: { userId: req.user.id, targetType: 'article' },
      order: [['createdAt', 'DESC']],
    });
    const ids = likes.map(l => l.targetId);
    const { rows, count } = ids.length
      ? await Article.findAndCountAll({
          where: { id: { [Op.in]: ids }, status: 'published' },
          include: [
            { model: User, as: 'author', attributes: ['id', 'username', 'nickname', 'avatar'] },
            { model: Category, as: 'category', attributes: ['id', 'name', 'slug'] },
          ],
          offset, limit, distinct: true,
        })
      : { rows: [], count: 0 };
    // 按点赞时间顺序排列
    const order = ids;
    rows.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
    success(res, {
      list: rows, total: count, page, pageSize,
      totalPages: Math.ceil(count / pageSize),
    });
  } catch (err) { next(err); }
}

export async function toggleLike(req, res, next) {
  try {
    const article = await Article.findByPk(req.params.id);
    if (!article) return fail(res, '文章不存在', 404, 404);

    const existing = await Like.findOne({
      where: { userId: req.user.id, targetType: 'article', targetId: article.id },
    });

    if (existing) {
      await existing.destroy();
      article.likeCount = Math.max(0, article.likeCount - 1);
      await article.save();
      success(res, { liked: false, likeCount: article.likeCount });
    } else {
      await Like.create({ userId: req.user.id, targetType: 'article', targetId: article.id });
      article.likeCount += 1;
      await article.save();
      success(res, { liked: true, likeCount: article.likeCount });
    }
  } catch (err) { next(err); }
}

export async function toggleCollect(req, res, next) {
  try {
    const article = await Article.findByPk(req.params.id);
    if (!article) return fail(res, '文章不存在', 404, 404);

    const existing = await Collection.findOne({
      where: { userId: req.user.id, articleId: article.id },
    });

    if (existing) {
      await existing.destroy();
      article.collectCount = Math.max(0, article.collectCount - 1);
      await article.save();
      success(res, { collected: false });
    } else {
      await Collection.create({
        userId: req.user.id, articleId: article.id,
        folder: req.body.folder || 'default',
      });
      article.collectCount += 1;
      await article.save();
      success(res, { collected: true });
    }
  } catch (err) { next(err); }
}

// ============ 草稿箱 ============
export async function drafts(req, res, next) {
  try {
    const { page, pageSize, offset, limit } = paginate(req.query);
    const where = { userId: req.user.id, status: { [Op.in]: ['draft', 'scheduled'] } };
    const { rows, count } = await Article.findAndCountAll({
      where, order: [['updatedAt', 'DESC']], offset, limit,
    });
    success(res, { list: rows, total: count, page, pageSize, totalPages: Math.ceil(count / pageSize) });
  } catch (err) { next(err); }
}

// ============ 回收站 ============
export async function trash(req, res, next) {
  try {
    const { page, pageSize, offset, limit } = paginate(req.query);
    const { rows, count } = await Article.findAndCountAll({
      where: { userId: req.user.id, deletedAt: { [Op.ne]: null } },
      paranoid: false,
      order: [['deletedAt', 'DESC']], offset, limit,
    });
    success(res, { list: rows, total: count, page, pageSize, totalPages: Math.ceil(count / pageSize) });
  } catch (err) { next(err); }
}

// 恢复软删除的文章
export async function restore(req, res, next) {
  try {
    const article = await Article.findOne({
      where: { id: req.params.id, userId: req.user.id },
      paranoid: false,
    });
    if (!article) return fail(res, '文章不存在', 404, 404);
    await article.restore();
    success(res, null, '恢复成功');
  } catch (err) { next(err); }
}

// 彻底删除（从回收站清除）
export async function destroy(req, res, next) {
  try {
    const article = await Article.findOne({
      where: { id: req.params.id, userId: req.user.id },
      paranoid: false,
    });
    if (!article) return fail(res, '文章不存在', 404, 404);
    await article.destroy({ force: true });
    success(res, null, '彻底删除成功');
  } catch (err) { next(err); }
}

// 置顶 / 取消置顶
export async function toggleTop(req, res, next) {
  try {
    const article = await Article.findByPk(req.params.id);
    if (!article) return fail(res, '文章不存在', 404, 404);
    if (article.userId !== req.user.id && req.user.role !== 'admin') {
      return fail(res, '无权操作', 403, 403);
    }
    article.isTop = !article.isTop;
    await article.save();
    success(res, { isTop: article.isTop });
  } catch (err) { next(err); }
}

// 密码验证（读者访问受保护文章）
export async function verifyPassword(req, res, next) {
  try {
    const article = await Article.findOne({
      where: /^\d+$/.test(req.params.idOrSlug) ? { id: req.params.idOrSlug } : { slug: req.params.idOrSlug },
    });
    if (!article) return fail(res, '文章不存在', 404, 404);
    if (!article.password) return success(res, { unlocked: true });
    const { password } = req.body;
    if (!password) return fail(res, '请输入密码', 400, 400);
    if (password !== article.password) return fail(res, '密码错误', 403, 403);
    success(res, { unlocked: true });
  } catch (err) { next(err); }
}

// 作者数据统计
export async function stats(req, res, next) {
  try {
    const uid = req.user.id;
    const [total, published, draft, views, likes, collects, comments] = await Promise.all([
      Article.count({ where: { userId: uid } }),
      Article.count({ where: { userId: uid, status: 'published' } }),
      Article.count({ where: { userId: uid, status: { [Op.in]: ['draft', 'scheduled'] } } }),
      Article.sum('viewCount', { where: { userId: uid } }),
      Article.sum('likeCount', { where: { userId: uid } }),
      Article.sum('collectCount', { where: { userId: uid } }),
      Article.sum('commentCount', { where: { userId: uid } }),
    ]);
    success(res, {
      total: total || 0, published: published || 0, draft: draft || 0,
      views: views || 0, likes: likes || 0, collects: collects || 0, comments: comments || 0,
    });
  } catch (err) { next(err); }
}

// 创作者中心：综合数据分析
export async function creatorCenter(req, res, next) {
  try {
    const uid = req.user.id;

    // 基础统计
    const [total, published, draft, views, likes, collects, comments] = await Promise.all([
      Article.count({ where: { userId: uid } }),
      Article.count({ where: { userId: uid, status: 'published' } }),
      Article.count({ where: { userId: uid, status: { [Op.in]: ['draft', 'scheduled'] } } }),
      Article.sum('viewCount', { where: { userId: uid } }),
      Article.sum('likeCount', { where: { userId: uid } }),
      Article.sum('collectCount', { where: { userId: uid } }),
      Article.sum('commentCount', { where: { userId: uid } }),
    ]);

    // 热门作品 Top 3
    const topArticles = await Article.findAll({
      where: { userId: uid, status: 'published' },
      attributes: ['id', 'title', 'slug', 'viewCount', 'likeCount', 'commentCount', 'publishedAt'],
      order: [['viewCount', 'DESC']],
      limit: 3,
      subQuery: false,
    });

    // 近 14 天发布趋势
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 13);
    startDate.setHours(0, 0, 0, 0);

    const recentArticles = await Article.findAll({
      where: {
        userId: uid,
        status: 'published',
        publishedAt: { [Op.gte]: startDate },
      },
      attributes: ['publishedAt', 'viewCount', 'likeCount'],
    });

    // 按 14 天日期分组：发布数 + 互动数（浏览+点赞）
    const trend = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      d.setHours(0, 0, 0, 0);
      const next = new Date(d);
      next.setDate(next.getDate() + 1);
      const dayItems = recentArticles.filter(a => {
        const pd = a.publishedAt;
        return pd && pd >= d && pd < next;
      });
      trend.push({
        date: `${d.getMonth() + 1}/${d.getDate()}`,
        weekday: ['日', '一', '二', '三', '四', '五', '六'][d.getDay()],
        posts: dayItems.length,
        views: dayItems.reduce((s, a) => s + (a.viewCount || 0), 0),
        likes: dayItems.reduce((s, a) => s + (a.likeCount || 0), 0),
      });
    }

    // 创作成就
    const achievements = [
      { key: 'first_post', name: '首次发布', icon: '✍️', unlocked: published >= 1, threshold: 1 },
      { key: 'five_posts', name: '五篇作品', icon: '📚', unlocked: published >= 5, threshold: 5 },
      { key: 'ten_posts', name: '十篇达成', icon: '🎯', unlocked: published >= 10, threshold: 10 },
      { key: 'hundred_views', name: '百次浏览', icon: '👀', unlocked: views >= 100, threshold: 100 },
      { key: 'thousand_views', name: '千次浏览', icon: '🔥', unlocked: views >= 1000, threshold: 1000 },
      { key: 'first_like', name: '获得首赞', icon: '❤️', unlocked: likes >= 1, threshold: 1 },
      { key: 'hundred_likes', name: '百赞成就', icon: '💎', unlocked: likes >= 100, threshold: 100 },
      { key: 'first_comment', name: '首条评论', icon: '💬', unlocked: comments >= 1, threshold: 1 },
    ];

    // 创作者等级
    let level = { name: '新手', icon: '🌱', color: 'green', next: 3, progress: published };
    if (published >= 50) level = { name: '大师', icon: '👑', color: 'yellow', next: null, progress: 50 };
    else if (published >= 20) level = { name: '专家', icon: '🌟', color: 'purple', next: 50, progress: published };
    else if (published >= 10) level = { name: '达人', icon: '⚡', color: 'blue', next: 20, progress: published };
    else if (published >= 3) level = { name: '进阶', icon: '🚀', color: 'pink', next: 10, progress: published };

    // 平均互动率（每篇文章平均浏览、点赞、评论）
    const avgViews = published ? Math.round((views || 0) / published) : 0;
    const avgLikes = published ? Math.round((likes || 0) / published) : 0;

    success(res, {
      total: total || 0, published: published || 0, draft: draft || 0,
      views: views || 0, likes: likes || 0, collects: collects || 0, comments: comments || 0,
      avgViews, avgLikes,
      topArticles, trend, achievements, level,
    });
  } catch (err) { next(err); }
}