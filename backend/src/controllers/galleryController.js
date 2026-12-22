import { Gallery } from '../models/index.js';

const ok = (res, data, message = 'ok') => res.json({ code: 0, data, message });
const fail = (res, message, status = 400) => res.status(status).json({ code: 1, message });

export async function list(req, res, next) {
  try {
    const { type, page = 1, pageSize = 20 } = req.query;
    const where = {};
    if (type && ['photo', 'music', 'video'].includes(type)) where.type = type;
    const { count, rows } = await Gallery.findAndCountAll({
      where,
      order: [['sortOrder', 'ASC'], ['createdAt', 'DESC']],
      limit: Number(pageSize),
      offset: (Number(page) - 1) * Number(pageSize),
      include: [{ association: 'author', attributes: ['id', 'username', 'nickname', 'avatar'] }],
    });
    ok(res, { list: rows, total: count, page: Number(page), pageSize: Number(pageSize) });
  } catch (e) { next(e); }
}

export async function detail(req, res, next) {
  try {
    const item = await Gallery.findByPk(req.params.id, {
      include: [{ association: 'author', attributes: ['id', 'username', 'nickname', 'avatar'] }],
    });
    if (!item) return fail(res, '内容不存在', 404);
    ok(res, item);
  } catch (e) { next(e); }
}

export async function create(req, res, next) {
  try {
    const { title, type = 'photo', url, cover, description, duration, sortOrder = 0 } = req.body;
    if (!title || !url) return fail(res, '标题和URL不能为空');
    const item = await Gallery.create({
      title, type, url, cover, description,
      duration: duration ? Number(duration) : null,
      sortOrder: Number(sortOrder) || 0,
      userId: req.user.id,
    });
    ok(res, item, '创建成功');
  } catch (e) { next(e); }
}

export async function update(req, res, next) {
  try {
    const item = await Gallery.findByPk(req.params.id);
    if (!item) return fail(res, '内容不存在', 404);
    if (item.userId !== req.user.id && req.user.role !== 'admin') {
      return fail(res, '无权操作', 403);
    }
    const fields = ['title', 'type', 'url', 'cover', 'description', 'duration', 'sortOrder'];
    for (const f of fields) {
      if (req.body[f] !== undefined) item[f] = req.body[f];
    }
    await item.save();
    ok(res, item, '更新成功');
  } catch (e) { next(e); }
}

export async function destroy(req, res, next) {
  try {
    const item = await Gallery.findByPk(req.params.id);
    if (!item) return fail(res, '内容不存在', 404);
    if (item.userId !== req.user.id && req.user.role !== 'admin') {
      return fail(res, '无权操作', 403);
    }
    await item.destroy();
    ok(res, null, '删除成功');
  } catch (e) { next(e); }
}
