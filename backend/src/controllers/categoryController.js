import { Category, Article } from '../models/index.js';
import { success, fail } from '../utils/helpers.js';

export async function list(req, res, next) {
  try {
    const categories = await Category.findAll({ order: [['sort', 'ASC']] });
    const withCount = await Promise.all(
      categories.map(async (c) => {
        const count = await Article.count({
          where: { categoryId: c.id, status: 'published' },
        });
        return { ...c.toJSON(), articleCount: count };
      })
    );
    success(res, withCount);
  } catch (err) { next(err); }
}

export async function detail(req, res, next) {
  try {
    const category = await Category.findOne({ where: { slug: req.params.slug } });
    if (!category) return fail(res, '分类不存在', 404, 404);
    success(res, category);
  } catch (err) { next(err); }
}

export async function create(req, res, next) {
  try {
    const { name, slug, description, cover, sort = 0 } = req.body;
    const cat = await Category.create({ name, slug, description, cover, sort });
    success(res, cat, '创建成功');
  } catch (err) { next(err); }
}

export async function update(req, res, next) {
  try {
    const cat = await Category.findByPk(req.params.id);
    if (!cat) return fail(res, '分类不存在', 404, 404);
    await cat.update(req.body);
    success(res, cat, '更新成功');
  } catch (err) { next(err); }
}

export async function remove(req, res, next) {
  try {
    const cat = await Category.findByPk(req.params.id);
    if (!cat) return fail(res, '分类不存在', 404, 404);
    const count = await Article.count({ where: { categoryId: cat.id } });
    if (count > 0) return fail(res, '该分类下还有文章，无法删除');
    await cat.destroy();
    success(res, null, '删除成功');
  } catch (err) { next(err); }
}