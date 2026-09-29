import { Resource } from '../models/index.js';
import { success, fail, paginate } from '../utils/helpers.js';

export async function list(req, res, next) {
  try {
    const { type } = req.query;
    const where = { status: 'approved' };
    if (type) where.type = type;

    const { rows, count } = await Resource.findAndCountAll({
      where,
      order: [['rating', 'DESC'], ['createdAt', 'DESC']],
    });

    success(res, { list: rows, total: count });
  } catch (err) { next(err); }
}

export async function detail(req, res, next) {
  try {
    const { id } = req.params;
    const resource = await Resource.findByPk(id);
    if (!resource) return fail(res, '资源不存在', 404, 404);
    success(res, resource);
  } catch (err) { next(err); }
}
