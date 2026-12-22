// 副内容渲染器：富文本（HTML）为主，兼容 Markdown
// 展示前统一做白名单清洗，放行 KaTeX 数学公式 / Mermaid SVG / 可信 iframe
import DOMPurify from 'dompurify';
import { renderMarkdown, renderMarkdownSync } from './markdown';

const TRUSTED_IFRAME_HOSTS = [
  'player.bilibili.com',
  'www.bilibili.com',
  'bilibili.com',
  'www.youtube.com',
  'youtube.com',
  'youtube-nocookie.com',
];

let purifyConfigured = false;

function setupPurify() {
  if (purifyConfigured) return;
  purifyConfigured = true;

  DOMPurify.addHook('uponSanitizeElement', (node, data) => {
    if (data.tagName === 'iframe') {
      let host = '';
      try { host = new URL(node.getAttribute('src') || '').hostname; } catch { /* invalid url */ }
      const ok = TRUSTED_IFRAME_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
      if (!ok) node.remove();
    }
  });

  DOMPurify.addHook('afterSanitizeAttributes', (node) => {
    if (node.tagName === 'A' && node.getAttribute('target') === '_blank') {
      node.setAttribute('rel', 'noopener noreferrer');
    }
  });
}

// KaTeX 渲染输出的 MathML + HTML 标签
const KATEX_TAGS = [
  'math', 'semantics', 'annotation', 'annotation-xml',
  'mrow', 'mi', 'mo', 'mn', 'ms', 'msubsup', 'msup', 'msub',
  'mfrac', 'msqrt', 'mroot', 'mtable', 'mtr', 'mtd',
  'munder', 'mover', 'munderover', 'mtext', 'mspace', 'mpadded',
  'menclose', 'mstyle', 'mprescripts', 'none',
];

// Mermaid 生成的 SVG 标签
const SVG_TAGS = [
  'svg', 'g', 'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon',
  'text', 'tspan', 'image', 'use', 'defs', 'style', 'symbol', 'marker', 'pattern',
  'clipPath', 'linearGradient', 'radialGradient', 'stop', 'foreignObject',
];

const PURIFY_OPTS = {
  ALLOWED_TAGS: [
    'p', 'br', 'hr',
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
    'strong', 'b', 'em', 'i', 'u', 's', 'del', 'sub', 'sup', 'span',
    'ul', 'ol', 'li',
    'blockquote', 'pre', 'code',
    'a', 'img',
    'div', 'iframe', 'video', 'source',
    'figure', 'figcaption',
    'table', 'thead', 'tbody', 'tr', 'th', 'td',
    // KaTeX
    ...KATEX_TAGS,
    // SVG / Mermaid
    ...SVG_TAGS,
  ],
  ALLOWED_ATTR: [
    'href', 'src', 'alt', 'title', 'target', 'rel',
    'class', 'style', 'id',
    'controls', 'preload', 'allowfullscreen', 'frameborder',
    'allow', 'loading',
    'data-platform', 'data-src',
    'colspan', 'rowspan',
    'contenteditable',
    // KaTeX / MathML
    'xmlns', 'display', 'dir', 'mathvariant', 'mathsize',
    // SVG
    'viewBox', 'width', 'height', 'x', 'y', 'cx', 'cy', 'r', 'rx', 'ry',
    'x1', 'y1', 'x2', 'y2', 'd', 'points', 'text-anchor', 'font-size',
    'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin',
    'transform', 'marker-end', 'marker-start', 'marker-mid',
    'preserveAspectRatio', 'clip-path',
    'gradientUnits', 'gradientTransform', 'offset', 'stop-color', 'stop-opacity',
    // 全局通用
    'aria-hidden', 'focusable',
  ],
  ALLOW_DATA_ATTR: true,
};

function looksLikeHtml(text) {
  return /<[a-z][^>]*>/i.test(text);
}

function headingSlug(text) {
  const clean = String(text).replace(/<[^>]+>/g, '').trim();
  const base = clean.toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return base || 'heading';
}

/**
 * 为富文本标题补齐 id 锚点。
 * 富文本编辑器输出的 h1~h4 默认没有 id，而目录依赖 id 定位与滚动高亮。
 * @param {string} html
 * @returns {string}
 */
export function ensureHeadingIds(html) {
  if (!html) return '';
  const used = new Set();
  return String(html).replace(/<h([1-4])([^>]*)>([\s\S]*?)<\/h\1>/gi, (match, level, attrs, inner) => {
    const existing = /id="([^"]*)"/i.exec(attrs)?.[1];
    const base = existing || headingSlug(inner);
    let id = base;
    let n = 2;
    while (!id || used.has(id)) id = `${base}-${n++}`;
    used.add(id);
    const cleanAttrs = attrs.replace(/\s*id="[^"]*"/i, '');
    return `<h${level}${cleanAttrs} id="${id}">${inner}</h${level}>`;
  });
}

/**
 * 渲染副内容（异步，支持 Mermaid 图表）
 * @param {string} raw
 * @returns {Promise<string>}
 */
export async function renderExtraContent(raw) {
  if (!raw) return '';
  setupPurify();
  const html = looksLikeHtml(raw) ? String(raw) : await renderMarkdown(String(raw));
  return DOMPurify.sanitize(html, PURIFY_OPTS);
}

/**
 * 同步版本（不含 Mermaid 时可用，KaTeX 仍可正常渲染）
 * @param {string} raw
 * @returns {string}
 */
export function renderExtraContentSync(raw) {
  if (!raw) return '';
  setupPurify();
  const html = looksLikeHtml(raw) ? String(raw) : renderMarkdownSync(String(raw));
  return DOMPurify.sanitize(html, PURIFY_OPTS);
}
