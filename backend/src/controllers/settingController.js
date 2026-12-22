import { Setting } from '../models/index.js';
import { success, fail } from '../utils/helpers.js';

// 默认配置
const DEFAULTS = {
  siteName: '星途',
  siteDescription: '一个以学习为主题的博客，记录笔记、分享方法、构建你的学习闭环。',
  siteKeywords: '学习博客,技术文章,编程教程,前端开发,Vue',
  siteUrl: 'http://localhost:3000',
  logo: '/logo.svg',
  favicon: '/favicon.svg',
  icp: '',
  analyticsId: '',
  socialLinks: JSON.stringify({ github: '', weibo: '', twitter: '', rss: '/rss.xml' }),
  commentModeration: 'auto', // auto | manual
  articleReview: '0', // 0 关闭 | 1 开启
  footerText: '© 2026 星途. All rights reserved.',
};

// 获取所有设置（公开）
export async function getAll(req, res, next) {
  try {
    const rows = await Setting.findAll();
    const settings = { ...DEFAULTS };
    for (const r of rows) {
      try { settings[r.key] = JSON.parse(r.value); } catch { settings[r.key] = r.value; }
    }
    success(res, settings);
  } catch (err) { next(err); }
}

// 获取单个设置
export async function getOne(req, res, next) {
  try {
    const s = await Setting.findByPk(req.params.key);
    if (!s) return success(res, DEFAULTS[req.params.key] ?? null);
    try { success(res, JSON.parse(s.value)); } catch { success(res, s.value); }
  } catch (err) { next(err); }
}

// 更新设置（管理员）
export async function update(req, res, next) {
  try {
    const { key } = req.params;
    let { value } = req.body;
    if (value === undefined) return fail(res, 'value 不能为空', 400, 400);
    if (typeof value === 'object') value = JSON.stringify(value);

    const [s, created] = await Setting.findOrCreate({
      where: { key },
      defaults: { key, value: String(value) },
    });
    if (!created) {
      s.value = String(value);
      await s.save();
    }
    success(res, { key, value }, '更新成功');
  } catch (err) { next(err); }
}

// 批量更新设置（管理员）
export async function batchUpdate(req, res, next) {
  try {
    const entries = req.body;
    if (!entries || typeof entries !== 'object') return fail(res, '参数错误', 400, 400);
    for (const [key, value] of Object.entries(entries)) {
      const v = typeof value === 'object' ? JSON.stringify(value) : String(value);
      const [s, created] = await Setting.findOrCreate({
        where: { key },
        defaults: { key, value: v },
      });
      if (!created) { s.value = v; await s.save(); }
    }
    success(res, null, '批量更新成功');
  } catch (err) { next(err); }
}
