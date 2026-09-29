import { Notification } from '../models/index.js';
import { success, fail, paginate } from '../utils/helpers.js';

// 通知列表（当前用户）
export async function list(req, res, next) {
  try {
    const { page, pageSize, offset, limit } = paginate(req.query);
    const where = { userId: req.user.id };
    if (req.query.unread === '1') where.isRead = false;

    const { rows, count } = await Notification.findAndCountAll({
      where, order: [['createdAt', 'DESC']], offset, limit,
    });
    const unread = await Notification.count({ where: { userId: req.user.id, isRead: false } });
    success(res, { list: rows, total: count, unread, page, pageSize, totalPages: Math.ceil(count / pageSize) });
  } catch (err) { next(err); }
}

// 标记单条已读
export async function markRead(req, res, next) {
  try {
    const n = await Notification.findOne({ where: { id: req.params.id, userId: req.user.id } });
    if (!n) return fail(res, '通知不存在', 404, 404);
    n.isRead = true;
    await n.save();
    success(res, null, '已标记为已读');
  } catch (err) { next(err); }
}

// 全部标记已读
export async function markAllRead(req, res, next) {
  try {
    await Notification.update({ isRead: true }, { where: { userId: req.user.id, isRead: false } });
    success(res, null, '全部已读');
  } catch (err) { next(err); }
}

// 删除通知
export async function remove(req, res, next) {
  try {
    const n = await Notification.findOne({ where: { id: req.params.id, userId: req.user.id } });
    if (!n) return fail(res, '通知不存在', 404, 404);
    await n.destroy();
    success(res, null, '删除成功');
  } catch (err) { next(err); }
}

// 创建通知（内部调用）
export async function create(userId, type, title, content, link) {
  return Notification.create({ userId, type, title, content, link });
}
