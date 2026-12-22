import { Setting } from '../models/index.js';
import { FEATURES } from '../config/features.js';
import { getDisabledFeatures, invalidateFeatureCache } from '../middlewares/featureGuard.js';
import { success, fail } from '../utils/helpers.js';

// 功能清单 + 当前启用状态（公开，前端据此做入口拦截与提示）
export async function list(req, res, next) {
  try {
    const disabled = await getDisabledFeatures();
    success(res, {
      features: FEATURES.map((f) => ({ ...f, disabled: disabled.includes(f.key) })),
      disabled,
    });
  } catch (err) { next(err); }
}

// 保存被停用的功能（仅 admin）
export async function update(req, res, next) {
  try {
    const input = req.body?.disabled;
    if (!Array.isArray(input)) return fail(res, '参数错误：disabled 必须是数组', 400, 400);

    const disabled = [...new Set(input.filter((k) => FEATURES.some((f) => f.key === k)))];
    const value = JSON.stringify(disabled);

    const [row, created] = await Setting.findOrCreate({
      where: { key: 'disabledFeatures' },
      defaults: { key: 'disabledFeatures', value },
    });
    if (!created) {
      row.value = value;
      await row.save();
    }
    invalidateFeatureCache();

    success(res, { disabled }, disabled.length ? '已更新暂停功能' : '已恢复全部功能');
  } catch (err) { next(err); }
}
