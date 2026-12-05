import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/*
 * The seasonal touches (snow, greeting, logo spark) hang off <html data-season>, which the inline head script in
 * BaseLayout sets from the visitor's own date. This runs that exact script with a fixed date.
 */
const layout = readFileSync(new URL('../src/layouts/BaseLayout.astro', import.meta.url), 'utf8');
const headScript = layout.match(/<script is:inline>([\s\S]*?)<\/script>/)?.[1] ?? '';

function seasonOn(year: number, month: number, day: number): string | undefined {
  const RealDate = Date;
  const FakeDate = function () {
    return new RealDate(year, month - 1, day, 12);
  };
  const html = { dataset: {} as Record<string, string> };
  const storage = { getItem: () => null };
  new Function('Date', 'document', 'localStorage', headScript)(FakeDate, { documentElement: html }, storage);
  return html.dataset.season;
}

describe('seasonal switch in the BaseLayout head script', () => {
  it('is the script that also applies the saved theme', () => {
    expect(headScript).toContain('cv-theme');
    expect(headScript).toContain('dataset.season');
  });

  it('is on from 1 December to 6 January', () => {
    for (const [y, m, d] of [
      [2026, 12, 1],
      [2026, 12, 25],
      [2026, 12, 31],
      [2027, 1, 1],
      [2027, 1, 6],
    ] as const) {
      expect(seasonOn(y, m, d), `${d}/${m}/${y}`).toBe('winter');
    }
  });

  it('is off for the rest of the year', () => {
    for (const [y, m, d] of [
      [2026, 11, 30],
      [2027, 1, 7],
      [2027, 6, 15],
      [2027, 11, 30],
    ] as const) {
      expect(seasonOn(y, m, d), `${d}/${m}/${y}`).toBeUndefined();
    }
  });
});
