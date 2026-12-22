/**
 * 后端 Markdown 渲染工具
 * 用于邮件、站内通知等纯服务端场景，把 Markdown 文本转成安全 HTML
 * （AI 助手知途的回复仍返回原始 Markdown，由前端统一渲染，因为前端有
 *  KaTeX 公式、Mermaid 图表、代码高亮等客户端增强能力）
 */
import { marked } from 'marked';

marked.setOptions({ breaks: true, gfm: true });

/**
 * 把 Markdown 转成 HTML
 * @param {string} input
 * @returns {string}
 */
export function md2html(input) {
  if (!input) return '';
  try {
    return marked.parse(String(input));
  } catch (err) {
    console.error('[markdown] 渲染失败:', err.message);
    return String(input);
  }
}

/**
 * 去除 Markdown 语法，取纯文本（截断可选）
 * @param {string} input
 * @param {number} max
 * @returns {string}
 */
export function md2text(input, max = 200) {
  if (!input) return '';
  const plain = String(input)
    .replace(/```[\s\S]*?```/g, ' [代码] ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' [图片] ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/`[^`]*`/g, '')
    .replace(/[#>*_~\-|]/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return plain.length > max ? plain.slice(0, max) + '…' : plain;
}
