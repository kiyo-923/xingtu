import { Series, Article } from '../models/index.js';
import { makeSlug, success, fail, paginate } from '../utils/helpers.js';

// 专栏列表（公开）
export async function list(req, res, next) {
  try {
    const { page, pageSize, offset, limit } = paginate(req.query);
    const where = { status: 'published' };
    const { rows, count } = await Series.findAndCountAll({
      where, order: [['createdAt', 'DESC']], offset, limit,
    });
    success(res, { list: rows, total: count, page, pageSize, totalPages: Math.ceil(count / pageSize) });
  } catch (err) { next(err); }
}

// 专栏详情（含文章列表）
export async function detail(req, res, next) {
  try {
    const { idOrSlug } = req.params;
    const where = /^\d+$/.test(idOrSlug) ? { id: idOrSlug } : { slug: idOrSlug };
    const series = await Series.findOne({ where });
    if (!series) return fail(res, '专栏不存在', 404, 404);

    const articles = await Article.findAll({
      where: { seriesId: series.id, status: 'published' },
      order: [['seriesOrder', 'ASC'], ['publishedAt', 'DESC']],
      attributes: ['id', 'title', 'slug', 'cover', 'summary', 'seriesOrder', 'publishedAt', 'readingTime'],
    });

    success(res, { series, articles, count: articles.length });
  } catch (err) { next(err); }
}

// 创建专栏
export async function create(req, res, next) {
  try {
    const { title, description, cover, slug } = req.body;
    if (!title) return fail(res, '标题不能为空', 400, 400);
    const series = await Series.create({
      title,
      slug: slug || makeSlug(title),
      description, cover,
      userId: req.user.id,
    });
    success(res, series, '创建成功');
  } catch (err) { next(err); }
}

// 更新专栏
export async function update(req, res, next) {
  try {
    const series = await Series.findByPk(req.params.id);
    if (!series) return fail(res, '专栏不存在', 404, 404);
    if (series.userId !== req.user.id && req.user.role !== 'admin') {
      return fail(res, '无权操作', 403, 403);
    }
    await series.update(req.body);
    success(res, series, '更新成功');
  } catch (err) { next(err); }
}

// 删除专栏（不删文章，只解除关联）
export async function remove(req, res, next) {
  try {
    const series = await Series.findByPk(req.params.id);
    if (!series) return fail(res, '专栏不存在', 404, 404);
    if (series.userId !== req.user.id && req.user.role !== 'admin') {
      return fail(res, '无权操作', 403, 403);
    }
    // 解除文章关联
    await Article.update({ seriesId: null }, { where: { seriesId: series.id } });
    await series.destroy();
    success(res, null, '删除成功');
  } catch (err) { next(err); }
}
