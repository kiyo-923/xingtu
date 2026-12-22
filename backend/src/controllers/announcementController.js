import { Op } from 'sequelize';
import { Announcement, AnnouncementRead, User } from '../models/index.js';
import { success, fail } from '../utils/helpers.js';
import { getDisabledFeatures } from '../middlewares/featureGuard.js';

/**
 * 公告状态（由时间与开关推导，无需定时任务，到点自动变化）
 * - draft   草稿：被手动停用（isActive=false）
 * - pending 待生效：已启用但未到开始时间
 * - active  生效中：已启用且在有效期内
 * - expired 已过期：已启用但已过结束时间
 */
export function computeStatus(a, now = new Date()) {
  if (!a.isActive) return 'draft';
  const start = a.startAt ? new Date(a.startAt) : null;
  const end = a.endAt ? new Date(a.endAt) : null;
  if (start && start > now) return 'pending';
  if (end && end < now) return 'expired';
  return 'active';
}

function withStatus(a) {
  const obj = a.get ? a.get({ plain: true }) : { ...a };
  obj.status = computeStatus(a);
  return obj;
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * 公告正文格式化：管理员可能直接粘贴纯文本（带换行/空行），
 * 前端用 v-html 渲染，纯文本换行不会生效，会挤成一整段。
 * 未包含 HTML 标签时，把每一行转成 <p> 段落，保证前台展示有格式。
 */
export function normalizeAnnouncementContent(content = '') {
  const raw = String(content ?? '');
  if (/<\/?[a-z][^>]*>/i.test(raw)) return raw;
  const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (!lines.length) return raw;
  return lines.map((l) => `<p>${escapeHtml(l)}</p>`).join('');
}

// ============ 公开接口 ============

/**
 * 获取当前活跃的公告（网站横幅用）
 * - 登录用户：返回每条公告当前用户是否已读过（_isRead），以及汇总的维护状态和强制阅读计数
 * - 未登录用户：_isRead 一律 false
 */
export async function activeList(req, res, next) {
  try {
    const now = new Date();
    const list = await Announcement.findAll({
      where: {
        isActive: true,
        [Op.and]: [
          { [Op.or]: [{ startAt: null }, { startAt: { [Op.lte]: now } }] },
          { [Op.or]: [{ endAt: null }, { endAt: { [Op.gte]: now } }] },
        ],
      },
      order: [['priority', 'DESC'], ['id', 'DESC']],
      limit: 5,
    });

    const userId = req.user?.id;

    // 登录用户：批量查已读记录，给每条公告加 _isRead
    let readMap = {};
    if (userId) {
      const ids = list.map((a) => a.id);
      if (ids.length) {
        const rows = await AnnouncementRead.findAll({
          where: { userId, announcementId: { [Op.in]: ids } },
          attributes: ['announcementId'],
        });
        readMap = Object.fromEntries(rows.map((r) => [r.announcementId, true]));
      }
    }

    // 汇总维护状态（任一公告 type=maintenance 且生效期间 → maintenance=true）
    const maintenance = list.some((a) => a.type === 'maintenance');
    // 强制阅读未确认数量（仅登录用户）
    const forceReadCount = userId
      ? list.filter((a) => a.forceRead && !readMap[a.id]).length
      : 0;

    const items = list.map((a) => {
      const obj = a.get({ plain: true });
      obj._isRead = !!readMap[a.id];
      obj.status = computeStatus(a, now);
      // 统一转成可渲染的富文本，历史纯文本公告也能保留分段格式
      obj.content = normalizeAnnouncementContent(obj.content);
      return obj;
    });

    success(res, {
      list: items,
      maintenance,
      forceReadCount,
      // 停服/功能开关：前端据此拦截入口并提示
      disabledFeatures: await getDisabledFeatures(),
    });
  } catch (err) { next(err); }
}

/** 公开详情（可选登录，返回公告完整内容） */
export async function detail(req, res, next) {
  try {
    const a = await Announcement.findByPk(req.params.id);
    if (!a) return fail(res, '公告不存在', 404, 404);
    if (!a.isActive) return fail(res, '公告已停用', 400, 400);

    const obj = a.get({ plain: true });
    obj.status = computeStatus(a);
    obj.content = normalizeAnnouncementContent(obj.content);
    // 登录用户附带是否已读
    if (req.user?.id) {
      const r = await AnnouncementRead.findOne({
        where: { announcementId: a.id, userId: req.user.id },
      });
      obj._isRead = !!r;
    } else {
      obj._isRead = false;
    }
    success(res, obj);
  } catch (err) { next(err); }
}

/** 标记公告已读（登录后调用，用于 forceRead 和维护公告的"我已阅读"） */
export async function markAsRead(req, res, next) {
  try {
    const id = parseInt(req.params.id);
    const a = await Announcement.findByPk(id);
    if (!a) return fail(res, '公告不存在', 404, 404);
    await AnnouncementRead.findOrCreate({
      where: { announcementId: id, userId: req.user.id },
    });
    success(res, { announcementId: id }, '已标记为已读');
  } catch (err) { next(err); }
}

// ============ admin 管理接口 ============

// 列表（带分页）
export async function list(req, res, next) {
  try {
    const page = parseInt(req.query.page) || 1;
    const pageSize = parseInt(req.query.pageSize) || 20;
    const type = req.query.type;
    const keyword = req.query.keyword?.trim();

    const where = {};
    if (type) where.type = type;
    if (keyword) {
      where.title = { [Op.like]: `%${keyword}%` };
    }

    const { count, rows } = await Announcement.findAndCountAll({
      where,
      include: [{ model: User, as: 'author', attributes: ['id', 'nickname', 'username'] }],
      order: [['priority', 'DESC'], ['id', 'DESC']],
      offset: (page - 1) * pageSize,
      limit: pageSize,
    });
    success(res, {
      list: rows.map((r) => withStatus(r)),
      total: count, page, pageSize,
      totalPages: Math.ceil(count / pageSize),
    });
  } catch (err) { next(err); }
}

// 创建
export async function create(req, res, next) {
  try {
    const {
      title, content, type, link, linkText,
      startAt, endAt, isActive, priority, dismissible, loginOnly, forceRead,
    } = req.body;
    if (!title?.trim() || !content?.trim()) return fail(res, '标题和内容不能为空', 400, 400);
    if (startAt && endAt && new Date(startAt) >= new Date(endAt)) {
      return fail(res, '结束时间必须晚于开始时间', 400, 400);
    }

    const a = await Announcement.create({
      title: title.trim(),
      content: content.trim(),
      type: type || 'info',
      link: link?.trim() || null,
      linkText: linkText?.trim() || '查看详情',
      startAt: startAt || null,
      endAt: endAt || null,
      isActive: isActive !== undefined ? !!isActive : true,
      priority: priority || 0,
      dismissible: dismissible !== undefined ? !!dismissible : true,
      loginOnly: loginOnly !== undefined ? !!loginOnly : false,
      forceRead: forceRead !== undefined ? !!forceRead : false,
      userId: req.user.id,
    });

    // 公告不再单独写通知行：通知列表接口会把生效中的公告实时合并进来，
    // 这样公告的编辑/停用/删除能立即同步到铃铛，也不会产生重复消息。
    success(res, withStatus(a), '公告已发布');
  } catch (err) { next(err); }
}

// 更新
export async function update(req, res, next) {
  try {
    const a = await Announcement.findByPk(req.params.id);
    if (!a) return fail(res, '公告不存在', 404, 404);

    const {
      title, content, type, link, linkText,
      startAt, endAt, isActive, priority, dismissible, loginOnly, forceRead,
    } = req.body;
    if (title !== undefined) a.title = title.trim();
    if (content !== undefined) a.content = content.trim();
    if (type !== undefined) a.type = type;
    if (link !== undefined) a.link = link?.trim() || null;
    if (linkText !== undefined) a.linkText = linkText?.trim() || '查看详情';
    if (startAt !== undefined) a.startAt = startAt || null;
    if (endAt !== undefined) a.endAt = endAt || null;
    if (isActive !== undefined) a.isActive = !!isActive;
    if (priority !== undefined) a.priority = priority || 0;
    if (dismissible !== undefined) a.dismissible = !!dismissible;
    if (loginOnly !== undefined) a.loginOnly = !!loginOnly;
    if (forceRead !== undefined) a.forceRead = !!forceRead;
    if (a.startAt && a.endAt && new Date(a.startAt) >= new Date(a.endAt)) {
      return fail(res, '结束时间必须晚于开始时间', 400, 400);
    }

    await a.save();
    success(res, withStatus(a), '公告已更新');
  } catch (err) { next(err); }
}

// 切换开关
export async function toggle(req, res, next) {
  try {
    const a = await Announcement.findByPk(req.params.id);
    if (!a) return fail(res, '公告不存在', 404, 404);
    a.isActive = !a.isActive;
    await a.save();
    success(res, { id: a.id, isActive: a.isActive, status: computeStatus(a) }, a.isActive ? '已启用' : '已停用');
  } catch (err) { next(err); }
}

// 删除
export async function remove(req, res, next) {
  try {
    const a = await Announcement.findByPk(req.params.id);
    if (!a) return fail(res, '公告不存在', 404, 404);
    // 级联清理已读记录
    await AnnouncementRead.destroy({ where: { announcementId: a.id } });
    await a.destroy();
    success(res, null, '已删除');
  } catch (err) { next(err); }
}
