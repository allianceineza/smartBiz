import { describe, expect, it } from 'vitest';
import { formatDate, formatRWF } from '../utils/format';

describe('formatting', () => {
  it('formats RWF amounts without decimals', () => {
    expect(formatRWF(11600)).toBe('11,600 RWF');
    expect(formatRWF('325000.00')).toBe('325,000 RWF');
  });
  it('formats dates as day/month/year', () => {
    expect(formatDate(new Date(2026, 11, 1))).toBe('01/12/2026');
  });
});
