import { describe, it, expect } from 'vitest';
import { makeSlug, calcReadingTime } from '../../backend/src/utils/helpers.js';

describe('makeSlug', () => {
  it('生成「小写短横线 + 时间戳后缀」的唯一 slug', () => {
    expect(makeSlug('Hello World')).toMatch(/^hello-world-[a-z0-9]+$/);
  });

  it('中文标题会退化为时间戳后缀而不报错', () => {
    expect(makeSlug('星途博客')).toMatch(/^-[a-z0-9]+$/);
  });
});

describe('calcReadingTime', () => {
  it('至少返回 1 分钟', () => {
    expect(calcReadingTime('<p>短文本</p>')).toBe(1);
  });

  it('忽略 HTML 标签，按 400 字/分钟向上取整', () => {
    const text = `<p>${'a'.repeat(401)}</p>`;
    expect(calcReadingTime(text)).toBe(2);
  });
});
