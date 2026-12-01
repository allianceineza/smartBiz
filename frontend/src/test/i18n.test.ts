import { describe, expect, it } from 'vitest';
import en from '../i18n/locales/en/translation.json';
import rw from '../i18n/locales/rw/translation.json';

function keys(obj: object, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([k, v]) =>
    typeof v === 'object' && v !== null ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  );
}

describe('translations (NFR-12: 100% coverage in both languages)', () => {
  it('has exactly the same keys in English and Kinyarwanda', () => {
    expect(keys(rw).sort()).toEqual(keys(en).sort());
  });

  it('has no empty Kinyarwanda strings', () => {
    const flat = (o: object): string[] =>
      Object.values(o).flatMap((v) => (typeof v === 'object' ? flat(v) : [v as string]));
    expect(flat(rw).filter((s) => s.trim() === '')).toEqual([]);
  });
});
