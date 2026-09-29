import { Op, fn, col } from 'sequelize';
import { User, Article, Follow } from '../models/index.js';
import { success } from '../utils/helpers.js';

/**
 * 搜索 / 发现用户
 * GET /api/users/search?keyword=
 * 按用户名或昵称模糊匹配，返回公开资料与已发布文章数。
 * 不传 keyword 时返回全站用户（用于「发现用户」浏览）。
 * 若已登录，附带 isFollowing 关注状态。
 */
export async function search(req, res, next) {
  try {
    const { keyword } = req.query;

    const where = { status: 'active' };
    if (keyword) {
      where[Op.or] = [
        { username: { [Op.like]: `%${keyword}%` } },
        { nickname: { [Op.like]: `%${keyword}%` } },
      ];
    }

    const users = await User.findAll({
      where,
      attributes: ['id', 'username', 'nickname', 'avatar', 'bio', 'role', 'createdAt'],
      order: [['id', 'ASC']],
      limit: 30,
    });

    // 批量统计每人的已发布文章数
    const ids = users.map((u) => u.id);
    const counts = ids.length
      ? await Article.findAll({
          where: { userId: { [Op.in]: ids }, status: 'published' },
          attributes: ['userId', [fn('COUNT', col('id')), 'count']],
          group: ['userId'],
          raw: true,
        })
      : [];
    const countMap = Object.fromEntries(counts.map((c) => [c.userId, parseInt(c.count, 10)]));

    // 批量查询当前用户的关注状态
    let followSet = new Set();
    if (req.user && ids.length) {
      const follows = await Follow.findAll({
        where: { userId: req.user.id, targetType: 'user', targetId: { [Op.in]: ids } },
        attributes: ['targetId'],
        raw: true,
      });
      followSet = new Set(follows.map((f) => f.targetId));
    }

    const list = users
      .map((u) => ({
        ...u.toJSON(),
        articleCount: countMap[u.id] || 0,
        isFollowing: followSet.has(u.id),
      }))
      // 排除当前登录用户自己
      .filter((u) => u.id !== req.user?.id);

    // 文章多的用户排前面，其次注册早的
    list.sort((a, b) => b.articleCount - a.articleCount || a.id - b.id);

    success(res, list);
  } catch (err) {
    next(err);
  }
}
