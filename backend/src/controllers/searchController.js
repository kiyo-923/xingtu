import { Op } from 'sequelize';
import { Article, User, Category, Tag } from '../models/index.js';
import { success, paginate } from '../utils/helpers.js';

// 输入联想：按关键词模糊匹配文章 / 标签 / 分类 / 用户，供搜索框实时下拉使用
export async function suggest(req, res, next) {
  try {
    const q = (req.query.q || '').trim();
    if (!q) return success(res, { articles: [], tags: [], categories: [], users: [] });

    const like = `%${q}%`;
    const [articles, tags, categories, users] = await Promise.all([
      Article.findAll({
        where: {
          status: 'published',
          [Op.or]: [
            { title: { [Op.like]: like } },
            { summary: { [Op.like]: like } },
          ],
        },
        attributes: ['id', 'title', 'slug'],
        order: [['publishedAt', 'DESC']],
        limit: 5,
      }),
      Tag.findAll({
        where: { name: { [Op.like]: like } },
        attributes: ['id', 'name', 'slug'],
        limit: 4,
      }),
      Category.findAll({
        where: { name: { [Op.like]: like } },
        attributes: ['id', 'name', 'slug'],
        limit: 3,
      }),
      User.findAll({
        where: {
          [Op.or]: [
            { username: { [Op.like]: like } },
            { nickname: { [Op.like]: like } },
          ],
        },
        attributes: ['id', 'username', 'nickname', 'avatar'],
        limit: 3,
      }),
    ]);

    success(res, {
      articles: articles.map((a) => a.toJSON()),
      tags: tags.map((t) => t.toJSON()),
      categories: categories.map((c) => c.toJSON()),
      users: users.map((u) => u.toJSON()),
    });
  } catch (err) { next(err); }
}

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

    // 全站搜索：同时检索用户、分类、标签
    const like = `%${keyword}%`;
    const users = await User.findAll({
      where: {
        [Op.or]: [
          { username: { [Op.like]: like } },
          { nickname: { [Op.like]: like } },
          { bio: { [Op.like]: like } },
        ],
      },
      attributes: ['id', 'username', 'nickname', 'avatar', 'bio', 'role'],
      limit: 6,
    });

    const categories = await Category.findAll({
      where: {
        [Op.or]: [
          { name: { [Op.like]: like } },
          { description: { [Op.like]: like } },
        ],
      },
      limit: 6,
    });
    const categoriesWithCount = await Promise.all(
      categories.map(async (c) => ({
        ...c.toJSON(),
        articleCount: await Article.count({ where: { categoryId: c.id, status: 'published' } }),
      }))
    );

    const tags = await Tag.findAll({
      where: { name: { [Op.like]: like } },
      limit: 6,
    });
    const tagsWithCount = await Promise.all(
      tags.map(async (t) => ({
        ...t.toJSON(),
        articleCount: await Article.count({
          include: [{ model: Tag, as: 'tags', where: { id: t.id } }],
          where: { status: 'published' },
        }),
      }))
    );

    success(res, {
      list: rows, total: count, page, pageSize,
      totalPages: Math.ceil(count / pageSize),
      keyword,
      users,
      categories: categoriesWithCount,
      tags: tagsWithCount,
    });
  } catch (err) { next(err); }
}