import jwt from 'jsonwebtoken';
import { Setting, User } from '../models/index.js';
import { parseDisabledFeatures, matchFeature, featureName } from '../config/features.js';

// 功能开关读取得很频繁，加短缓存减少数据库查询；admin 修改后立即失效
const CACHE_TTL = 3000;
let cache = { at: 0, disabled: [] };

export async function getDisabledFeatures() {
  if (Date.now() - cache.at < CACHE_TTL) return cache.disabled;
  try {
    const row = await Setting.findByPk('disabledFeatures');
    const disabled = parseDisabledFeatures(row?.value);
    cache = { at: Date.now(), disabled };
    return disabled;
  } catch (err) {
    console.error('[featureGuard] read settings failed:', err.message);
    return cache.disabled;
  }
}

export function invalidateFeatureCache() {
  cache.at = 0;
}

// 路由级中间件执行时还没有经过 authenticate，这里自行识别管理员，避免停服把自己也锁死
async function isAdminRequest(req) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return false;
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findByPk(decoded.id, { attributes: ['role', 'status'] });
    return user?.role === 'admin' && user.status !== 'banned';
  } catch {
    return false;
  }
}

// 停服/禁用：命中被勾选的功能时拦截并给出明确提示；管理员除外
export async function featureGuard(req, res, next) {
  try {
    const method = (req.method || '').toUpperCase();
    if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) return next();

    const disabled = await getDisabledFeatures();
    if (!disabled.length) return next();

    const hit = matchFeature(method, req.path, disabled);
    if (!hit) return next();
    if (await isAdminRequest(req)) return next();

    return res.status(403).json({
      code: 403,
      message: `「${featureName(hit)}」功能已被管理员暂停，请稍后再试。`,
    });
  } catch (err) {
    console.error('[featureGuard] check failed:', err.message);
    next();
  }
}
