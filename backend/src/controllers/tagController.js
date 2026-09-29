import { Tag, Article } from '../models/index.js';
import { success, fail } from '../utils/helpers.js';

export async function list(req, res, next) {
  try {
    const tags = await Tag.findAll({ order: [['name', 'ASC']] });
    const withCount = await Promise.all(
      tags.map(async (t) => {
        const count = await Article.count({
          where: { status: 'published' },
          include: [{ model: Tag, as: 'tags', where: { id: t.id } }],
          distinct: true,
        });
        return { ...t.toJSON(), articleCount: count };
      })
    );
    success(res, withCount);
  } catch (err) { next(err); }
}

export async function detail(req, res, next) {
  try {
    const { slug } = req.params;
    const tag = await Tag.findOne({ where: { slug } });
    if (!tag) return fail(res, '标签不存在', 404, 404);
    success(res, tag);
  } catch (err) { next(err); }
}
