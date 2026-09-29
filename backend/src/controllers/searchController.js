import { Op } from 'sequelize';
import { Article, User, Category, Tag } from '../models/index.js';
import { success, paginate } from '../utils/helpers.js';

export async function search(req, res, next) {
  try {
    const { keyword, category, tag, sort = 'latest' } = req.query;
    if (!keyword?.trim()) return success(res, { list: [], total: 0 });

    const { page, pageSize, offset, limit } = paginate(req.query);

    const where = {
      status: 'published',
      [Op.or]: [
        { title: { [Op.like]: `%${keyword}%` } },
        { summary: { [Op.like]: `%${keyword}%` } },
        { content: { [Op.like]: `%${keyword}%` } },
      ],
    };

    const include = [
      { model: User, as: 'author', attributes: ['id', 'username', 'nickname', 'avatar'] },
      { model: Category, as: 'category', attributes: ['id', 'name', 'slug'] },
      { model: Tag, as: 'tags', attributes: ['id', 'name', 'slug'], through: { attributes: [] } },
    ];

    if (category) {
      include[1].where = { slug: category };
      include[1].required = true;
    }
    if (tag) {
      include[2].where = { slug: tag };
      include[2].required = true;
    }

    let order = [['publishedAt', 'DESC']];
    if (sort === 'hot') order = [['viewCount', 'DESC']];

    const { rows, count } = await Article.findAndCountAll({
      where, include, order, offset, limit, distinct: true,
    });

    success(res, {
      list: rows, total: count, page, pageSize,
      totalPages: Math.ceil(count / pageSize),
      keyword,
    });
  } catch (err) { next(err); }
}