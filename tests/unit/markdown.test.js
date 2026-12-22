import { describe, it, expect } from 'vitest';
import { renderMarkdown } from '../../src/utils/markdown.js';

describe('renderMarkdown', () => {
  it('渲染基础 Markdown 语法', async () => {
    const html = await renderMarkdown('**加粗** 和 `code`');
    expect(html).toContain('<strong>加粗</strong>');
    expect(html).toContain('<code>code</code>');
  });

  it('代码块带语法高亮类名', async () => {
    const html = await renderMarkdown('```js\nconst a = 1;\n```');
    expect(html).toContain('class="hljs"');
    // 高亮后原文被 span 包裹，校验关键字与数字分别着色
    expect(html).toContain('hljs-keyword');
    expect(html).toContain('hljs-number');
  });

  it('空内容不抛错', async () => {
    await expect(renderMarkdown('')).resolves.toBeTypeOf('string');
  });
});
