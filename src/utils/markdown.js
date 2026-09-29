import { marked } from 'marked';
import hljs from 'highlight.js';

marked.setOptions({ breaks: true, gfm: true });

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
renderer.code = (code, lang) => {
  const validLang = lang && hljs.getLanguage(lang) ? lang : 'plaintext';
  const highlighted = hljs.highlight(code, { language: validLang }).value;
  return `<pre class="hljs"><code class="language-${validLang}">${highlighted}</code></pre>`;
};
renderer.heading = ({ text, depth }) => {
  const id = headingSlug(text);
  return `<h${depth} id="${id}">${text}</h${depth}>`;
};

marked.use({ renderer });

export function renderMarkdown(content) {
  return marked.parse(content);
}