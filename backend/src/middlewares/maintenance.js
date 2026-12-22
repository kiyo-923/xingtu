import { Op } from 'sequelize';
import { Announcement } from '../models/index.js';

const WRITE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

// 维护中间件：检测是否存在生效中的 type=maintenance 公告
// 若在维护期内，拦截所有写操作（发帖/评论/发布/AI 聊天等）
// 放行路径：auth 登录注册、announcement / notifications（已读状态类操作）、
//          admin 管理路由、上传接口——这些不属于"用户创作内容"，维护期也不该被挡
const BYPASS_PREFIXES = [
  '/auth/',
  '/announcements',
  '/notifications',
  '/admin/',
  '/upload',
  '/media/upload',
];

export async function maintenanceGuard(req, res, next) {
  const method = (req.method || '').toUpperCase();
  if (!WRITE_METHODS.has(method)) return next();

  const path = req.path;
  if (BYPASS_PREFIXES.some((p) => path.startsWith(p))) return next();

  try {
    const now = new Date();
    const activeList = await Announcement.findAll({
      where: {
        isActive: true,
        type: 'maintenance',
        [Op.and]: [
          { [Op.or]: [{ startAt: null }, { startAt: { [Op.lte]: now } }] },
          { [Op.or]: [{ endAt: null }, { endAt: { [Op.gte]: now } }] },
        ],
      },
      attributes: ['id', 'title'],
      limit: 1,
    });

    if (activeList.length > 0) {
      return res.status(503).json({
        code: 503,
        message: '系统维护中，部分功能暂不可用，请稍后再试。',
      });
    }
    next();
  } catch (err) {
    console.error('[maintenanceGuard] check failed:', err.message);
    next();
  }
}
