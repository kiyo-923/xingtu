// 可停用的功能清单：admin 在"站点设置 - 功能开关"中勾选后即不可用
// 新增功能只需在此追加一项，并在下方 FEATURE_RULES 中登记对应的请求匹配规则
export const FEATURES = [
  { key: 'comment', name: '发布评论', description: '禁止用户在文章下发表评论与回复' },
  { key: 'article', name: '发表文章', description: '禁止发布或编辑文章' },
  { key: 'moment', name: '发布动态', description: '禁止发布多媒体动态（朋友圈）' },
  { key: 'ai', name: 'AI 助手提问', description: '禁止使用智能体对话' },
  { key: 'upload', name: '上传文件', description: '禁止上传图片与附件' },
];

// key -> 需要拦截的请求（方法 + 路径正则）
export const FEATURE_RULES = {
  comment: { methods: ['POST'], paths: [/^\/comments$/] },
  article: { methods: ['POST', 'PUT'], paths: [/^\/articles$/, /^\/articles\/\d+$/] },
  moment: { methods: ['POST', 'PUT'], paths: [/^\/moments$/, /^\/moments\/\d+$/] },
  ai: { methods: ['POST'], paths: [/^\/ai\/chat$/] },
  upload: { methods: ['POST'], paths: [/^\/upload\//, /^\/media\/upload$/] },
};

/** 把数据库里的 JSON 值安全解析成合法 key 数组 */
export function parseDisabledFeatures(value) {
  let arr = value;
  if (typeof value === 'string') {
    try { arr = JSON.parse(value); } catch { arr = []; }
  }
  if (!Array.isArray(arr)) return [];
  return [...new Set(arr.filter((k) => FEATURES.some((f) => f.key === k)))];
}

/** 返回当前请求命中的功能 key（未命中返回 null） */
export function matchFeature(method, path, disabledKeys) {
  const m = (method || '').toUpperCase();
  for (const key of disabledKeys) {
    const rule = FEATURE_RULES[key];
    if (!rule || !rule.methods.includes(m)) continue;
    if (rule.paths.some((re) => re.test(path))) return key;
  }
  return null;
}

export function featureName(key) {
  return FEATURES.find((f) => f.key === key)?.name || key;
}
