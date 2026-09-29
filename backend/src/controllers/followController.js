import { Op, fn, col } from 'sequelize';
import { Follow, User, Article } from '../models/index.js';
import { success, fail } from '../utils/helpers.js';

/**
 * 关注 / 取消关注用户
 * POST /api/follow/:userId
 */
export async function toggleFollow(req, res, next) {
  try {
    const targetId = Number(req.params.userId);
    if (targetId === req.user.id) return fail(res, '不能关注自己');

    const target = await User.findByPk(targetId);
    if (!target) return fail(res, '用户不存在', 1, 404);

    const existing = await Follow.findOne({
      where: { userId: req.user.id, targetType: 'user', targetId },
    });

    if (existing) {
      await existing.destroy();
      return success(res, { following: false }, '已取消关注');
    }

    await Follow.create({ userId: req.user.id, targetType: 'user', targetId });
    return success(res, { following: true }, '关注成功');
  } catch (e) { next(e); }
}

/**
 * 获取关注状态
 * GET /api/follow/check/:userId
 */
export async function checkFollow(req, res, next) {
  try {
    const targetId = Number(req.params.userId);
    if (!req.user) return success(res, { following: false });

    const existing = await Follow.findOne({
      where: { userId: req.user.id, targetType: 'user', targetId },
    });
    return success(res, { following: !!existing });
  } catch (e) { next(e); }
}

/**
 * 我的关注 / 粉丝统计
 * GET /api/follow/stats
 */
export async function stats(req, res, next) {
  try {
    const [followingCount, followersCount] = await Promise.all([
      Follow.count({ where: { userId: req.user.id, targetType: 'user' } }),
      Follow.count({ where: { targetType: 'user', targetId: req.user.id } }),
    ]);
    return success(res, { followingCount, followersCount });
  } catch (e) { next(e); }
}

/**
 * 我关注的人列表
 * GET /api/follow/following
 */
export async function followingList(req, res, next) {
  try {
    const follows = await Follow.findAll({
      where: { userId: req.user.id, targetType: 'user' },
      include: [{
        model: User,
        as: 'targetUser',
        attributes: ['id', 'username', 'nickname', 'avatar', 'bio', 'role'],
      }],
    });

    // 由于没有直接关联 targetUser，手动查
    const ids = follows.map((f) => f.targetId);
    const users = ids.length
      ? await User.findAll({ where: { id: { [Op.in]: ids } }, attributes: ['id', 'username', 'nickname', 'avatar', 'bio', 'role', 'createdAt'] })
      : [];

    // 统计文章数
    const counts = ids.length
      ? await Article.findAll({
          where: { userId: { [Op.in]: ids }, status: 'published' },
          attributes: ['userId', [fn('COUNT', col('id')), 'count']],
          group: ['userId'],
          raw: true,
        })
      : [];
    const countMap = Object.fromEntries(counts.map((c) => [c.userId, parseInt(c.count, 10)]));

    const list = users.map((u) => ({
      ...u.toJSON(),
      articleCount: countMap[u.id] || 0,
    }));

    return success(res, list);
  } catch (e) { next(e); }
}

/**
 * 我的粉丝列表
 * GET /api/follow/followers
 */
export async function followersList(req, res, next) {
  try {
    const follows = await Follow.findAll({
      where: { targetType: 'user', targetId: req.user.id },
    });

    const ids = follows.map((f) => f.userId);
    const users = ids.length
      ? await User.findAll({ where: { id: { [Op.in]: ids } }, attributes: ['id', 'username', 'nickname', 'avatar', 'bio', 'role', 'createdAt'] })
      : [];

    const counts = ids.length
      ? await Article.findAll({
          where: { userId: { [Op.in]: ids }, status: 'published' },
          attributes: ['userId', [fn('COUNT', col('id')), 'count']],
          group: ['userId'],
          raw: true,
        })
      : [];
    const countMap = Object.fromEntries(counts.map((c) => [c.userId, parseInt(c.count, 10)]));

    const list = users.map((u) => ({
      ...u.toJSON(),
      articleCount: countMap[u.id] || 0,
    }));

    return success(res, list);
  } catch (e) { next(e); }
}
