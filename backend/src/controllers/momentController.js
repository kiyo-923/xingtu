import { Moment, User, Like, Follow } from '../models/index.js';
import { Op } from 'sequelize';
import { success, fail, paginate } from '../utils/helpers.js';

// 朋友圈动态列表：仅展示「我自己 + 我关注的人」，需登录
export async function list(req, res, next) {
  try {
    const { page, pageSize, offset, limit } = paginate(req.query);
    if (!req.user) {
      return success(res, { list: [], total: 0, page, pageSize, totalPages: 0, loginRequired: true });
    }

    const following = await Follow.findAll({
      where: { userId: req.user.id, targetType: 'user' },
      attributes: ['targetId'],
      raw: true,
    });
    const visibleIds = [req.user.id, ...following.map((f) => f.targetId)];

    const { rows, count } = await Moment.findAndCountAll({
      where: { status: 'published', userId: { [Op.in]: visibleIds } },
      include: [{ model: User, as: 'author', attributes: ['id', 'username', 'nickname', 'avatar', 'role'] }],
      order: [['createdAt', 'DESC']],
      offset, limit,
    });

    let likedIds = [];
    if (rows.length) {
      const likes = await Like.findAll({
        where: { userId: req.user.id, targetType: 'moment', targetId: { [Op.in]: rows.map((r) => r.id) } },
        attributes: ['targetId'],
        raw: true,
      });
      likedIds = likes.map((l) => l.targetId);
    }
    const list = rows.map((m) => ({ ...m.toJSON(), _liked: likedIds.includes(m.id) }));

    success(res, { list, total: count, page, pageSize, totalPages: Math.ceil(count / pageSize) });
  } catch (err) { next(err); }
}

// 动态详情（同样只对本人 / 关注者开放）
export async function detail(req, res, next) {
  try {
    if (!req.user) return fail(res, '请先登录后查看', 401, 401);
    const moment = await Moment.findOne({
      where: { id: req.params.id, status: 'published' },
      include: [{ model: User, as: 'author', attributes: ['id', 'username', 'nickname', 'avatar', 'role'] }],
    });
    if (!moment) return fail(res, '动态不存在', 404, 404);

    if (moment.userId !== req.user.id && req.user.role !== 'admin') {
      const follow = await Follow.findOne({
        where: { userId: req.user.id, targetType: 'user', targetId: moment.userId },
      });
      if (!follow) return fail(res, '只有关注该用户后才能查看', 403, 403);
    }

    const like = await Like.findOne({ where: { userId: req.user.id, targetType: 'moment', targetId: moment.id } });
    success(res, { ...moment.toJSON(), liked: !!like });
  } catch (err) { next(err); }
}

// 创建动态
export async function create(req, res, next) {
  try {
    const { content, images = [], video, audio, mood, location } = req.body;
    if (!content && !images.length && !video && !audio) {
      return fail(res, '请填写文字或至少上传一张图片/一个文件');
    }
    const moment = await Moment.create({
      userId: req.user.id,
      content: content?.trim() || '',
      images: Array.isArray(images) ? images.slice(0, 9) : [],
      video: video || null,
      audio: audio || null,
      mood: mood?.trim() || null,
      location: location?.trim() || null,
    });
    success(res, moment, '发布成功');
  } catch (err) { next(err); }
}

// 更新动态
export async function update(req, res, next) {
  try {
    const moment = await Moment.findByPk(req.params.id);
    if (!moment) return fail(res, '动态不存在', 404, 404);
    if (moment.userId !== req.user.id && req.user.role !== 'admin') return fail(res, '无权限', 403, 403);

    const { content, images, video, audio, mood, location } = req.body;
    if (content !== undefined) moment.content = content.trim();
    if (images !== undefined) moment.images = Array.isArray(images) ? images.slice(0, 9) : [];
    if (video !== undefined) moment.video = video || null;
    if (audio !== undefined) moment.audio = audio || null;
    if (mood !== undefined) moment.mood = mood || null;
    if (location !== undefined) moment.location = location || null;

    await moment.save();
    success(res, moment, '更新成功');
  } catch (err) { next(err); }
}

// 删除动态（软删）
export async function remove(req, res, next) {
  try {
    const moment = await Moment.findByPk(req.params.id);
    if (!moment) return fail(res, '动态不存在', 404, 404);
    if (moment.userId !== req.user.id && req.user.role !== 'admin') return fail(res, '无权限', 403, 403);
    moment.status = 'deleted';
    await moment.save();
    success(res, null, '删除成功');
  } catch (err) { next(err); }
}

// 点赞/取消点赞
export async function toggleLike(req, res, next) {
  try {
    const moment = await Moment.findByPk(req.params.id);
    if (!moment) return fail(res, '动态不存在', 404, 404);
    const where = { userId: req.user.id, targetType: 'moment', targetId: moment.id };
    const existing = await Like.findOne({ where });
    if (existing) {
      await existing.destroy();
      await moment.decrement('likes');
      success(res, { liked: false }, '已取消');
    } else {
      await Like.create(where);
      await moment.increment('likes');
      success(res, { liked: true }, '已点赞');
    }
  } catch (err) { next(err); }
}
