import { Op, fn, col } from 'sequelize';
import { Follow, User, Article } from '../models/index.js';
import { success, fail } from '../utils/helpers.js';
import { create as createNotification } from './notificationController.js';

/**
 * 有效账号 id 集合：排除已封禁 / 已注销（username 以 deleted_ 开头）的账号。
 * 关注数、粉丝数与两个列表都必须基于这同一份集合，
 * 否则会出现「数字 4、列表只有 3 个」这类不一致。
 */
async function activeUserIds() {
  const users = await User.findAll({ attributes: ['id', 'status', 'username'], raw: true });
  return new Set(
    users
      .filter((u) => u.status === 'active' && !/^deleted_/.test(u.username || ''))
      .map((u) => u.id)
  );
}

// 当前用户的关注数 / 粉丝数（与列表使用同一筛选规则）
async function countBoth(userId, activeIds) {
  const [following, followers] = await Promise.all([
    Follow.findAll({ where: { userId, targetType: 'user' }, attributes: ['targetId'], raw: true }),
    Follow.findAll({ where: { targetType: 'user', targetId: userId }, attributes: ['userId'], raw: true }),
  ]);
  return {
    followingCount: following.filter((f) => activeIds.has(f.targetId)).length,
    followersCount: followers.filter((f) => activeIds.has(f.userId)).length,
  };
}

/**
 * 关注 / 取消关注用户
 * POST /api/follow/:userId
 * 返回双向最新数据，前端一次请求即可同步「关注数 / 粉丝数 / 按钮状态」
 */
export async function toggleFollow(req, res, next) {
  try {
    const targetId = Number(req.params.userId);
    if (targetId === req.user.id) return fail(res, '不能关注自己');

    const target = await User.findByPk(targetId);
    if (!target) return fail(res, '用户不存在', 1, 404);

    const activeIds = await activeUserIds();
    if (!activeIds.has(targetId)) return fail(res, '该账号已注销或不可关注', 1, 400);

    const existing = await Follow.findOne({
      where: { userId: req.user.id, targetType: 'user', targetId },
    });

    let following;
    if (existing) {
      await existing.destroy();
      following = false;
    } else {
      try {
        await Follow.create({ userId: req.user.id, targetType: 'user', targetId });
      } catch (err) {
        // 并发重复点击命中唯一索引：视为已关注，保持幂等
        if (err.name !== 'SequelizeUniqueConstraintError') throw err;
      }
      following = true;
    }

    // 关注成功 → 通知被关注者（取消关注不发通知，避免骚扰）
    if (following) {
      const me = await User.findByPk(req.user.id, { attributes: ['id', 'username', 'nickname'] });
      const name = me?.nickname || me?.username || '有人';
      createNotification(
        targetId,
        'follow',
        `👥 ${name} 关注了你`,
        '去看看 TA 的主页',
        `/author/${me?.username || ''}`
      ).catch(() => {});
    }

    const mine = await countBoth(req.user.id, activeIds);
    const targetStats = await countBoth(targetId, activeIds);

    return success(res, {
      following,
      followingCount: mine.followingCount,
      followersCount: mine.followersCount,
      targetFollowersCount: targetStats.followersCount,
    }, following ? '关注成功' : '已取消关注');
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
    const activeIds = await activeUserIds();
    const { followingCount, followersCount } = await countBoth(req.user.id, activeIds);
    return success(res, { followingCount, followersCount });
  } catch (e) { next(e); }
}

/**
 * 我关注的人列表
 * GET /api/follow/following
 */
export async function followingList(req, res, next) {
  try {
    const activeIds = await activeUserIds();
    const follows = await Follow.findAll({
      where: { userId: req.user.id, targetType: 'user' },
      order: [['createdAt', 'DESC']],
    });

    const ids = follows.map((f) => f.targetId).filter((id) => activeIds.has(id));
    const users = ids.length
      ? await User.findAll({
          where: { id: { [Op.in]: ids }, status: 'active' },
          attributes: ['id', 'username', 'nickname', 'avatar', 'bio', 'role', 'createdAt'],
        })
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
      isFollowing: true,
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
    const activeIds = await activeUserIds();
    const follows = await Follow.findAll({
      where: { targetType: 'user', targetId: req.user.id },
    });

    const ids = follows.map((f) => f.userId).filter((id) => activeIds.has(id));
    const users = ids.length
      ? await User.findAll({
          where: { id: { [Op.in]: ids }, status: 'active' },
          attributes: ['id', 'username', 'nickname', 'avatar', 'bio', 'role', 'createdAt'],
        })
      : [];

    // 查询当前用户是否也关注了这些粉丝（互相关注）
    const mutualFollows = ids.length
      ? await Follow.findAll({
          where: { userId: req.user.id, targetType: 'user', targetId: { [Op.in]: ids } },
          attributes: ['targetId'],
        })
      : [];
    const followingIds = new Set(mutualFollows.map((f) => f.targetId));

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
      isFollowing: followingIds.has(u.id),
    }));

    return success(res, list);
  } catch (e) { next(e); }
}
