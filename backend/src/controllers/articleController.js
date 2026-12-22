import { Op } from 'sequelize';
import {
  Article, User, Category, Tag, Like, Collection, Setting, Follow, ArticleNote, Series,
} from '../models/index.js';
import {
  makeSlug, calcReadingTime, success, fail, paginate,
} from '../utils/helpers.js';
import { create as createNotification } from './notificationController.js';

// 允许通过 PUT /articles/:id 更新的字段白名单
// 排除 userId / slug / publishedAt / 各类统计数，防止越权转移归属或篡改数据
const UPDATABLE_FIELDS = [
  'title', 'summary', 'content', 'extraContent', 'cover', 'type',
  'categoryId', 'isTop', 'isFeatured', 'status', 'scheduledAt',
  'password', 'seriesId', 'seriesOrder',
];

// 详情页/解锁接口共用的关联查询
const DETAIL_INCLUDE = [
  { model: User, as: 'author', attributes: ['id', 'username', 'nickname', 'avatar', 'bio'] },
  { model: Category, as: 'category' },
  { model: Tag, as: 'tags', through: { attributes: [] } },
  { model: Series, as: 'series', attributes: ['id', 'title', 'slug', 'cover', 'description'] },
];

// 统一出口：剔除 password，只暴露 hasPassword；locked 时不返回正文
function toClientArticle(article, { locked = false } = {}) {
  const json = article.toJSON();
  const hasPassword = !!json.password;
  delete json.password;
  json.hasPassword = hasPassword;
  if (locked) {
    json.locked = true;
    delete json.content;
    delete json.extraContent;
  }
  return json;
}


// 我的文章列表（后台用）：admin 看全部，普通用户只看自己的
export async function myList(req, res, next) {
  try {
    const { page, pageSize, offset, limit } = paginate(req.query);
    const { status, keyword } = req.query;

    const where = {};
    // mine=1：强制只看当前登录用户自己的文章（管理员也一样）
    const mine = req.query.mine === '1' || req.query.mine === 'true';
    if (mine || req.user.role !== 'admin') {
      where.userId = req.user.id;
    }
    if (status) where.status = status;
    if (keyword) {
      where.title = { [Op.like]: `%${keyword}%` };
    }

    const include = [
      { model: User, as: 'author', attributes: ['id', 'username', 'nickname', 'avatar'] },
      { model: Category, as: 'category', attributes: ['id', 'name', 'slug'] },
      { model: Tag, as: 'tags', through: { attributes: [] } },
    ];

    const { rows, count } = await Article.findAndCountAll({
      where, include, order: [['updatedAt', 'DESC']], offset, limit,
    });

    success(res, {
      list: rows, total: count, page, pageSize,
      totalPages: Math.ceil(count / pageSize),
    });
  } catch (err) { next(err); }
}

export async function archive(req, res, next) {
  try {
    const articles = await Article.findAll({
      where: { status: 'published' },
      attributes: ['id', 'title', 'slug', 'publishedAt', 'createdAt'],
      include: [
        { model: Category, as: 'category', attributes: ['id', 'name', 'slug'] },
        { model: Tag, as: 'tags', attributes: ['id', 'name', 'slug'], through: { attributes: [] } },
      ],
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
        category: a.category ? { id: a.category.id, name: a.category.name, slug: a.category.slug } : null,
        tags: (a.tags || []).map((t) => ({ id: t.id, name: t.name, slug: t.slug })),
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
      attributes: ['id', 'username', 'nickname', 'avatar', 'bio', 'socialLinks', 'preferences', 'role'],
    });
    if (!author) return fail(res, '作者不存在', 404, 404);

    // 主页隐私：仅本人和管理员可访问已设为私密的主页
    const isSelf = req.user?.id === author.id;
    const isAdmin = req.user?.role === 'admin';
    if (author.preferences?.privacy?.publicProfile === false && !isSelf && !isAdmin) {
      return fail(res, '该用户已开启主页隐私保护', 403, 403);
    }

    const authorData = author.toJSON();
    delete authorData.preferences;
    delete authorData.role;

    const privacy = {
      publicProfile: true,
      showCollections: false,
      showLikes: false,
      showNotes: false,
      showFollows: false,
      ...(author.preferences?.privacy || {}),
    };
    const canViewAll = isSelf || isAdmin;
    const permissions = {
      collections: canViewAll || privacy.showCollections === true,
      likes: canViewAll || privacy.showLikes === true,
      notes: canViewAll || privacy.showNotes === true,
      follows: canViewAll || privacy.showFollows === true,
    };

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

    const articleAttrs = [
      'id', 'title', 'slug', 'cover', 'summary', 'publishedAt', 'createdAt',
      'readingTime', 'viewCount', 'likeCount',
    ];
    const articleInclude = [
      { model: Category, as: 'category', attributes: ['id', 'name', 'slug'] },
      { model: Tag, as: 'tags', attributes: ['id', 'name', 'slug'], through: { attributes: [] } },
      { model: User, as: 'author', attributes: ['id', 'username', 'nickname', 'avatar'] },
    ];

    const [collectionCount, likeCount, noteCount, followingCount, followerCount] = await Promise.all([
      Collection.count({ where: { userId: author.id } }),
      Like.count({ where: { userId: author.id, targetType: 'article' } }),
      ArticleNote.count({ where: { userId: author.id } }),
      Follow.count({ where: { userId: author.id, targetType: 'user' } }),
      Follow.count({ where: { targetType: 'user', targetId: author.id } }),
    ]);

    let collections = null;
    if (permissions.collections) {
      const collectionRows = await Collection.findAll({
        where: { userId: author.id },
        order: [['createdAt', 'DESC']],
        limit: 50,
      });
      const ids = collectionRows.map((r) => r.articleId);
      const collectedArticles = ids.length
        ? await Article.findAll({
          where: { id: ids, status: 'published' },
          attributes: articleAttrs,
          include: articleInclude,
        })
        : [];
      const map = Object.fromEntries(collectedArticles.map((a) => [a.id, a]));
      collections = ids.map((id) => map[id]).filter(Boolean);
    }

    let likes = null;
    if (permissions.likes) {
      const likeRows = await Like.findAll({
        where: { userId: author.id, targetType: 'article' },
        order: [['createdAt', 'DESC']],
        limit: 50,
      });
      const ids = likeRows.map((r) => r.targetId);
      if (ids.length) {
        const likedArticles = await Article.findAll({
          where: { id: ids, status: 'published' },
          attributes: articleAttrs,
          include: articleInclude,
        });
        const map = Object.fromEntries(likedArticles.map((a) => [a.id, a]));
        likes = ids.map((id) => map[id]).filter(Boolean);
      } else {
        likes = [];
      }
    }

    let notes = null;
    if (permissions.notes) {
      const noteRows = await ArticleNote.findAll({
        where: { userId: author.id },
        order: [['updatedAt', 'DESC']],
        limit: 50,
      });
      const noteArticleIds = [...new Set(noteRows.map((n) => n.articleId))];
      const noteArticles = noteArticleIds.length
        ? await Article.findAll({
          where: { id: noteArticleIds, status: 'published' },
          attributes: ['id', 'title', 'slug', 'cover'],
        })
        : [];
      const map = Object.fromEntries(noteArticles.map((a) => [a.id, a]));
      notes = noteRows
        .filter((n) => map[n.articleId])
        .map((n) => ({
          id: n.id,
          content: n.content,
          createdAt: n.createdAt,
          updatedAt: n.updatedAt,
          article: map[n.articleId],
        }));
    }

    let following = null;
    let followers = null;
    if (permissions.follows) {
      const [followingRows, followerRows] = await Promise.all([
        Follow.findAll({
          where: { userId: author.id, targetType: 'user' },
          order: [['createdAt', 'DESC']],
          limit: 100,
        }),
        Follow.findAll({
          where: { targetType: 'user', targetId: author.id },
          order: [['createdAt', 'DESC']],
          limit: 100,
        }),
      ]);
      const userIds = [...new Set([
        ...followingRows.map((r) => r.targetId),
        ...followerRows.map((r) => r.userId),
      ])];
      const users = userIds.length
        ? await User.findAll({
          where: { id: userIds },
          attributes: ['id', 'username', 'nickname', 'avatar', 'bio'],
        })
        : [];
      const userMap = Object.fromEntries(users.map((u) => [u.id, u]));
      following = followingRows.map((r) => userMap[r.targetId]).filter(Boolean);
      followers = followerRows.map((r) => userMap[r.userId]).filter(Boolean);
    }

    success(res, {
      author: authorData,
      list: rows,
      total: count, page, pageSize,
      totalPages: Math.ceil(count / pageSize),
      permissions,
      stats: {
        articles: count,
        collections: permissions.collections ? collectionCount : null,
        likes: permissions.likes ? likeCount : null,
        notes: permissions.notes ? noteCount : null,
        following: permissions.follows ? followingCount : null,
        followers: permissions.follows ? followerCount : null,
      },
      sections: { collections, likes, notes, following, followers },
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
    const article = await Article.scope('withSecret').findOne({
      where,
      include: DETAIL_INCLUDE,
    });
    if (!article) return fail(res, '文章不存在', 404, 404);

    // 非已发布文章：仅作者本人或管理员可查看，其余返回 404
    const isPublished = article.status === 'published';
    const isOwner = req.user && (article.userId === req.user.id);
    const isAdmin = req.user && req.user.role === 'admin';
    if (!isPublished && !isOwner && !isAdmin) {
      return fail(res, '文章不存在', 404, 404);
    }

    article.viewCount += 1;
    await article.save();

    // 查询当前用户的点赞/收藏状态
    let liked = false, collected = false;
    if (req.user) {
      [liked, collected] = await Promise.all([
        Like.count({ where: { userId: req.user.id, targetType: 'article', targetId: article.id } }),
        Collection.count({ where: { userId: req.user.id, articleId: article.id } }),
      ]);
      liked = !!liked;
      collected = !!collected;
    }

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

    success(res, {
      // 有密码且非作者/管理员：不返回正文，前端凭 verify-password 解锁
      article: { ...toClientArticle(article, { locked: !!article.password && !isOwner && !isAdmin }), liked, collected },
      related, prev, next,
    });
  } catch (err) { next(err); }
}

export async function create(req, res, next) {
  try {
    const {
      title, summary, content, cover, type,
      categoryId, tags = [], isTop, isFeatured, status = 'draft',
      scheduledAt, password, seriesId, seriesOrder, extraContent,
    } = req.body;

    if (!title || (!content && !extraContent)) return fail(res, '标题和内容不能为空');

    // 新前端只写 extraContent（富文本），向后兼容：extraContent 非空时同步给 content
    const finalContent = content || extraContent || '';

    // 开启文章审核时，普通用户发布需先进入待审核
    const reviewSetting = await Setting.findOne({ where: { key: 'articleReview' } });
    const needReview = reviewSetting?.value === '1' && req.user.role !== 'admin';
    const finalStatus = (needReview && status === 'published') ? 'pending' : status;

    const article = await Article.create({
      title,
      slug: makeSlug(title),
      summary: summary || finalContent.slice(0, 150),
      content: finalContent, cover, type, categoryId,
      extraContent: extraContent || null,
      isTop: !!isTop,
      isFeatured: !!isFeatured,
      status: finalStatus,
      readingTime: calcReadingTime(finalContent),
      publishedAt: finalStatus === 'published' ? new Date() : null,
      scheduledAt: finalStatus === 'scheduled' ? scheduledAt : null,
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

      success(res, toClientArticle(article), finalStatus === 'pending' ? '已提交审核，通过后自动发布' : '创建成功');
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

    const { tags } = req.body;
    // 仅接收白名单字段，避免请求体直接覆盖 userId、统计数、slug 等敏感列
    const data = {};
    for (const field of UPDATABLE_FIELDS) {
      if (req.body[field] !== undefined) data[field] = req.body[field];
    }
    // 新前端只写 extraContent（富文本正文），防止 content 空串清空数据库原有字段
    if ((!data.content || String(data.content).trim() === '') && data.extraContent) {
      data.content = data.extraContent;
    }
    if (data.content) data.readingTime = calcReadingTime(String(data.content));

    // 开启文章审核时，普通用户发布需先进入待审核
    if (data.status === 'published' && req.user.role !== 'admin') {
      const reviewSetting = await Setting.findOne({ where: { key: 'articleReview' } });
      if (reviewSetting?.value === '1') {
        data.status = 'pending';
        data.publishedAt = null;
      }
    }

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

    success(res, toClientArticle(article), '更新成功');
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
      if (article.userId !== req.user.id) {
        const nickname = req.user.nickname || req.user.username;
        createNotification(
          article.userId,
          'like',
          `❤️ ${nickname} 点赞了你的文章`,
          article.title.slice(0, 80),
          `/article/${article.slug}`
        );
      }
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
      if (article.userId !== req.user.id) {
        const nickname = req.user.nickname || req.user.username;
        createNotification(
          article.userId,
          'collect',
          `⭐ ${nickname} 收藏了你的文章`,
          article.title.slice(0, 80),
          `/article/${article.slug}`
        );
      }
      success(res, { collected: true });
    }
  } catch (err) { next(err); }
}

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

export async function verifyPassword(req, res, next) {
  try {
    const article = await Article.scope('withSecret').findOne({
      where: /^\d+$/.test(req.params.idOrSlug) ? { id: req.params.idOrSlug } : { slug: req.params.idOrSlug },
      include: DETAIL_INCLUDE,
    });
    if (!article) return fail(res, '文章不存在', 404, 404);
    if (article.status !== 'published' && article.userId !== req.user?.id && req.user?.role !== 'admin') {
      return fail(res, '文章不存在', 404, 404);
    }
    if (!article.password) return success(res, { unlocked: true, article: toClientArticle(article) });

    const { password } = req.body;
    if (!password) return fail(res, '请输入密码', 400, 400);
    if (password !== article.password) return fail(res, '密码错误', 403, 403);

    // 解锁成功：一次性返回完整正文与互动状态，前端无需再请求详情
    let liked = false, collected = false;
    if (req.user) {
      const [likeCount, collectCount] = await Promise.all([
        Like.count({ where: { userId: req.user.id, targetType: 'article', targetId: article.id } }),
        Collection.count({ where: { userId: req.user.id, articleId: article.id } }),
      ]);
      liked = !!likeCount;
      collected = !!collectCount;
    }
    success(res, { unlocked: true, article: { ...toClientArticle(article), liked, collected } });
  } catch (err) { next(err); }
}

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

export async function creatorCenter(req, res, next) {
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

    const topArticles = await Article.findAll({
      where: { userId: uid, status: 'published' },
      attributes: ['id', 'title', 'slug', 'viewCount', 'likeCount', 'commentCount', 'publishedAt'],
      order: [['viewCount', 'DESC']],
      limit: 3,
      subQuery: false,
    });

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

    let level = { name: '新手', icon: '🌱', color: 'green', next: 3, progress: published };
    if (published >= 50) level = { name: '大师', icon: '👑', color: 'yellow', next: null, progress: 50 };
    else if (published >= 20) level = { name: '专家', icon: '🌟', color: 'purple', next: 50, progress: published };
    else if (published >= 10) level = { name: '达人', icon: '⚡', color: 'blue', next: 20, progress: published };
    else if (published >= 3) level = { name: '进阶', icon: '🚀', color: 'pink', next: 10, progress: published };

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