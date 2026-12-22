import { Op } from 'sequelize';
import { Notification, Announcement, AnnouncementRead } from '../models/index.js';
import { success, fail, paginate } from '../utils/helpers.js';

/** 去掉富文本标签，生成消息列表里的两行预览文本 */
function plainText(html = '') {
  return String(html)
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/(p|div|li)>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** 当前生效中的站点公告 */
async function activeAnnouncements() {
  const now = new Date();
  return Announcement.findAll({
    where: {
      isActive: true,
      [Op.and]: [
        { [Op.or]: [{ startAt: null }, { startAt: { [Op.lte]: now } }] },
        { [Op.or]: [{ endAt: null }, { endAt: { [Op.gte]: now } }] },
      ],
    },
    order: [['priority', 'DESC'], ['id', 'DESC']],
    limit: 20,
  });
}

/**
 * 把公告转成一条"通知消息"：
 * - type: 'notice' 便于前端识别为公告
 * - announcementId: 点击时前端据此打开公告详情弹窗（而不是跳转 link）
 * - isRead: 复用 announcement_reads 里的已读记录
 */
function toNotice(a, readSet) {
  const text = plainText(a.content);
  return {
    id: `ann-${a.id}`,
    announcementId: a.id,
    type: 'notice',
    title: `[公告] ${a.title}`,
    content: text.length > 120 ? `${text.slice(0, 120)}…` : text,
    link: a.link || null,
    isRead: readSet.has(a.id),
    createdAt: a.createdAt,
  };
}

/** 当前用户已读过的公告 id 集合 */
async function readSetOf(userId, ids) {
  if (!ids.length) return new Set();
  const rows = await AnnouncementRead.findAll({
    where: { userId, announcementId: { [Op.in]: ids } },
    attributes: ['announcementId'],
  });
  return new Set(rows.map((r) => r.announcementId));
}

// 通知列表（当前用户）：普通通知 + 站点公告（合并后按时间倒序）
export async function list(req, res, next) {
  try {
    const { page, pageSize, offset, limit } = paginate(req.query);
    const onlyUnread = req.query.unread === '1';
    // 排除历史遗留的 type='announcement' 通知行：公告改为实时合并，避免重复
    const where = { userId: req.user.id, type: { [Op.ne]: 'announcement' } };
    if (onlyUnread) where.isRead = false;

    const { rows, count } = await Notification.findAndCountAll({
      where, order: [['createdAt', 'DESC']], offset, limit,
    });
    const notifUnread = await Notification.count({
      where: { userId: req.user.id, isRead: false, type: { [Op.ne]: 'announcement' } },
    });

    // 公告只在第一页合并，和普通通知混排
    let notices = [];
    if (page === 1) {
      const anns = await activeAnnouncements();
      const readSet = await readSetOf(req.user.id, anns.map((a) => a.id));
      notices = anns.map((a) => toNotice(a, readSet));
      if (onlyUnread) notices = notices.filter((n) => !n.isRead);
    }
    const noticeUnread = notices.filter((n) => !n.isRead).length;

    // 公告不计入分页总数（否则翻页时 total/totalPages 会随首页公告数量漂移），
    // 仅在第 1 页作为额外条目置顶展示
    const merged = [
      ...notices,
      ...rows.map((r) => r.get({ plain: true })),
    ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const total = count;
    const unread = notifUnread + noticeUnread;
    success(res, {
      list: merged,
      total,
      unread,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    });
  } catch (err) { next(err); }
}

// 标记单条已读（公告消息的 id 形如 ann-7，需用 announcementId 走公告已读接口）
export async function markRead(req, res, next) {
  try {
    const raw = String(req.params.id || '');
    if (raw.startsWith('ann-')) {
      const announcementId = parseInt(raw.slice(4));
      const a = await Announcement.findByPk(announcementId);
      if (!a) return fail(res, '公告不存在', 404, 404);
      await AnnouncementRead.findOrCreate({
        where: { announcementId, userId: req.user.id },
      });
      return success(res, null, '已标记为已读');
    }

    const n = await Notification.findOne({ where: { id: raw, userId: req.user.id } });
    if (!n) return fail(res, '通知不存在', 404, 404);
    n.isRead = true;
    await n.save();
    success(res, null, '已标记为已读');
  } catch (err) { next(err); }
}

// 全部标记已读（普通通知 + 生效中的公告）
export async function markAllRead(req, res, next) {
  try {
    await Notification.update(
      { isRead: true },
      { where: { userId: req.user.id, isRead: false, type: { [Op.ne]: 'announcement' } } },
    );

    const anns = await activeAnnouncements();
    if (anns.length) {
      await AnnouncementRead.bulkCreate(
        anns.map((a) => ({ announcementId: a.id, userId: req.user.id })),
        { ignoreDuplicates: true },
      );
    }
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

// 清空当前用户全部通知（站点公告为公共内容，不随个人通知一起删除）
export async function clearAll(req, res, next) {
  try {
    const count = await Notification.destroy({ where: { userId: req.user.id } });
    success(res, { deleted: count }, count > 0 ? `已清空 ${count} 条通知` : '没有可清空的通知');
  } catch (err) { next(err); }
}

// 创建通知（内部调用）
export async function create(userId, type, title, content, link) {
  return Notification.create({ userId, type, title, content, link });
}
