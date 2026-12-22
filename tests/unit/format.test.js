import { describe, it, expect } from 'vitest';
import { formatDate } from '../../src/utils/format.js';

describe('formatDate', () => {
  it('保持 YYYY-MM-DD 格式不变', () => {
    expect(formatDate('2025-06-15')).toBe('2025-06-15');
  });

  it('对空值返回占位而非抛错', () => {
    expect(() => formatDate(null)).not.toThrow();
  });
});
