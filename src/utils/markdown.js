import { marked } from 'marked';
// KaTeX 样式随 markdown 分包一起按需加载（首屏不再加载数学公式样式）
import 'katex/dist/katex.min.css';
import hljs from './highlight.js';
import markedKatex from 'marked-katex-extension';
import katex from 'katex';

marked.setOptions({ breaks: true, gfm: true });

// KaTeX 数学公式扩展（$...$ 行内 / $$...$$ 块级）
marked.use(markedKatex({ throwOnError: false }));

// Mermaid 体积很大（含 elk / cytoscape），仅当正文真的包含图表时再按需加载
let mermaidPromise = null;
function loadMermaid() {
  if (!mermaidPromise) {
    mermaidPromise = import('mermaid').then(({ default: mermaid }) => {
      mermaid.initialize({ startOnLoad: false, securityLevel: 'loose' });
      return mermaid;
    });
  }
  return mermaidPromise;
}

function headingSlug(text) {
  const clean = text.replace(/<[^>]+>/g, '').trim();
  const base = clean.toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return base || 'heading';
}

const renderer = new marked.Renderer();
// 注意：marked 默认同步解析，渲染器必须是同步函数，
// 返回 Promise 会被直接拼成 "[object Promise]"；Mermaid 在解析前单独预处理
renderer.code = ({ text, lang }) => {
  const code = text == null ? '' : String(text);
  // latex / math 代码块兜底：用 KaTeX 渲染
  if (lang && /^(latex|math|tex)$/i.test(lang)) {
    try {
      const html = katex.renderToString(code.trim(), { displayMode: true, throwOnError: false });
      return `<div class="katex-block">${html}</div>`;
    } catch { /* 交给 hljs */ }
  }
  const validLang = lang && hljs.getLanguage(lang) ? lang : 'plaintext';
  const highlighted = hljs.highlight(code, { language: validLang }).value;
  return `<pre class="hljs"><code class="language-${validLang}">${highlighted}</code></pre>`;
};
renderer.heading = ({ text, depth }) => {
  const id = headingSlug(text);
  return `<h${depth} id="${id}">${text}</h${depth}>`;
};

/* ---------- 视频渲染 ---------- */
function escapeAttr(s) {
  return String(s).replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function parseBilibiliId(url) {
  const m = String(url).match(/BV[0-9A-Za-z]{10}/);
  if (m) return m[0];
  const av = String(url).match(/av(\d+)/i);
  if (av) return av[0];
  if (/^https?:\/\//.test(url)) return url;
  return url;
}

function parseYouTubeId(url) {
  const m = String(url).match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([A-Za-z0-9_-]{6,})/);
  if (m) return m[1];
  if (/^[A-Za-z0-9_-]{6,}$/.test(url)) return url;
  return url;
}

const videoRegex = /@\[(bilibili|youtube|video)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g;
function renderVideoEmbeds(md) {
  return md.replace(videoRegex, (m, type, url, title) => {
    const safeTitle = title ? escapeAttr(title) : '';
    if (type === 'bilibili') {
      const id = parseBilibiliId(url);
      const page = /^https?:\/\//.test(id) ? id : `https://www.bilibili.com/video/${id}`;
      const src = /^https?:\/\//.test(id)
        ? id
        : `https://player.bilibili.com/player.html?bvid=${id}&high_quality=1&autoplay=0`;
      return `<div class="video-embed" data-platform="bilibili"><iframe src="${escapeAttr(src)}" allowfullscreen frameborder="0" loading="lazy" title="${safeTitle}"></iframe><a class="video-embed__link" href="${escapeAttr(page)}" target="_blank" rel="noopener">在 B 站打开</a></div>`;
    }
    if (type === 'youtube') {
      const id = parseYouTubeId(url);
      const isUrl = /^https?:\/\//.test(id);
      const src = isUrl ? id : `https://www.youtube.com/embed/${id}`;
      const watchUrl = isUrl ? id : `https://www.youtube.com/watch?v=${id}`;
      return `<div class="video-embed" data-platform="youtube"><iframe src="${escapeAttr(src)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen frameborder="0" loading="lazy" title="${safeTitle}"></iframe><a class="video-embed__link" href="${escapeAttr(watchUrl)}" target="_blank" rel="noopener">在 YouTube 打开</a></div>`;
    }
    if (type === 'video') {
      return `<div class="video-embed" data-platform="file"><video controls preload="metadata" src="${escapeAttr(url)}" title="${safeTitle}"></video></div>`;
    }
    return m;
  });
}

marked.use({ renderer });

/* ---------- Mermaid 预处理（异步） ---------- */
const mermaidFence = /^[ \t]*```mermaid[ \t]*\r?\n([\s\S]*?)^[ \t]*```[ \t]*$/gm;

async function maskMermaid(md) {
  const blocks = [];
  const masked = md.replace(mermaidFence, (m, code) => {
    const key = `@@MERMAIDPLACEHOLDER${blocks.length}END@@`;
    blocks.push({ key, code });
    return key;
  });
  if (!blocks.length) return { masked, blocks: [] };

  const mermaid = await loadMermaid();
  for (const b of blocks) {
    const svgId = `mermaid-${Math.random().toString(36).slice(2, 10)}`;
    try {
      const { svg } = await mermaid.render(svgId, b.code);
      b.block = `<div class="mermaid-block">${svg}</div>`;
    } catch (err) {
      b.block = `<pre class="mermaid-error">Mermaid 渲染失败：${(err?.message || err).slice(0, 120)}</pre>`;
    }
  }
  return { masked, blocks: blocks.map(({ key, block }) => ({ key, block })) };
}

function unmask(html, blocks) {
  if (!blocks.length) return html;
  let out = html;
  // 用函数形式替换，避免 SVG/HTML 中的 $& 等字符被当成替换模式解析
  for (const { key, block } of blocks) {
    out = out.replaceAll(`<p>${key}</p>`, () => block).replaceAll(key, () => block);
  }
  return out;
}

/**
 * 渲染 Markdown → HTML
 * 支持 GFM / KaTeX 数学公式 / Mermaid 图表 / 代码高亮 / 视频嵌入
 * @param {string} content
 * @returns {Promise<string>}
 */
export async function renderMarkdown(content) {
  if (!content) return '';
  const { masked: noMermaid, blocks: mermaidBlocks } = await maskMermaid(String(content));
  const withVideos = renderVideoEmbeds(noMermaid);
  const placeholders = [];
  const masked = withVideos.replace(/<div class="video-embed"[\s\S]*?<\/div>/g, (block) => {
    const key = `@@VIDEOPLACEHOLDER${placeholders.length}END@@`;
    placeholders.push({ key, block });
    return key;
  });
  const html = await marked.parse(masked);
  return unmask(unmask(html, placeholders), mermaidBlocks);
}

// 兼容老的同步调用（不含 Mermaid 代码块时可同步解析）
export function renderMarkdownSync(content) {
  if (!content) return '';
  try {
    const withVideos = renderVideoEmbeds(String(content));
    const placeholders = [];
    const masked = withVideos.replace(/<div class="video-embed"[\s\S]*?<\/div>/g, (block) => {
      const key = `@@VIDEOPLACEHOLDER${placeholders.length}END@@`;
      placeholders.push({ key, block });
      return key;
    });
    const html = marked.parse(masked);
    return html
      .replace(/<p>@@VIDEOPLACEHOLDER(\d+)END@@<\/p>/g, (m, i) => placeholders[Number(i)].block)
      .replace(/@@VIDEOPLACEHOLDER(\d+)END@@/g, (m, i) => placeholders[Number(i)].block);
  } catch {
    return String(content);
  }
}
export { katex };
