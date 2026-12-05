import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { calculatorsFor } from '../src/calculators/registry';
import { LAUNCHED_COUNTRIES } from '../src/countries';

/**
 * Every calculator page uses its own share image, public/og/<country>/<slug>.png, drawn from its guide's H1 by
 * scripts/brand/make-brand-svgs.py and rasterised by scripts/brand/build-icons.mjs. If one of these tests fails,
 * run both scripts (python first, then node) and commit the new PNGs and og-manifest.json.
 */
const root = new URL('../', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('scripts/brand/og-manifest.json', root), 'utf8')) as Record<string, string>;
const pages = LAUNCHED_COUNTRIES.flatMap((c) => calculatorsFor(c.code).map((calc) => `${c.code}/${calc.slug}`));

const h1 = (page: string) => {
  const text = readFileSync(new URL(`src/content/guides/${page}.md`, root), 'utf8');
  const value = /^h1:\s*(.+?)\s*$/m.exec(text)?.[1] ?? '';
  return /^(['"]).*\1$/.test(value) ? value.slice(1, -1) : value;
};

/** Width and height from a PNG's IHDR chunk. */
const pngSize = (file: URL) => {
  const b = readFileSync(file);
  expect(b.subarray(1, 4).toString('latin1')).toBe('PNG');
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
};

describe('calculator share images', () => {
  it('exist for every live calculator page at 1200×630', () => {
    expect(pages.length).toBeGreaterThan(40);
    for (const page of pages) {
      const file = new URL(`public/og/${page}.png`, root);
      expect(existsSync(file), `public/og/${page}.png is missing: rebuild the share images`).toBe(true);
      expect(pngSize(file), page).toEqual([1200, 630]);
    }
  });

  it("were drawn from each guide's current H1", () => {
    for (const page of pages) {
      expect(manifest[page], `${page}: H1 changed since its share image was built; rebuild it`).toBe(h1(page));
    }
  });

  it('has no image without a live page', () => {
    const live = new Set(pages);
    for (const country of readdirSync(new URL('public/og/', root))) {
      for (const file of readdirSync(new URL(`public/og/${country}/`, root))) {
        expect(live.has(`${country}/${file.replace(/\.png$/, '')}`), `public/og/${country}/${file}`).toBe(true);
      }
    }
  });
});
