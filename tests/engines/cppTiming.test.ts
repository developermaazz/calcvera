import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { requireFigure } from '../../src/countries';
import { ca } from '../../src/countries/ca';
import { buildCppView } from '../../src/calculators/cppTiming/model';
import { calculateCppTiming, cppAdjustment, validateCppTimingInput, type CppTimingInput } from '../../src/engines/cppTiming';
import { guideTable } from '../helpers/guideTable';

/*
 * OUTSIDE CHECK (canada.ca "When to start your retirement pension", read 20 Oct 2026): payments decrease 0.6% a
 * month before 65, "a maximum reduction of 36% if you start at age 60", and increase 0.7% a month, "up to 42% at
 * age 70". Both limits are tested below.
 *
 * Hand check, $1,000 a month at 65:
 *   at 60: $640; at 70: $1,420. Break-even 70 vs 65: 1,420 (x − 70) = 1,000 (x − 65) → x = (99,400 − 65,000) ÷ 420 = 81.905
 *   Break-even 60 vs 65: 640 (x − 60) = 1,000 (x − 65) → x = (65,000 − 38,400) ÷ 360 = 73.889
 */

const p = requireFigure(ca.ca, 'ca').cpp;
const base: CppTimingInput = { pensionAt65: 1_000, startAge: 65, lifeExpectancy: 87 };
const run = (x: Partial<CppTimingInput>) => calculateCppTiming({ ...base, ...x }, p);

describe('CPP start age', () => {
  it('canada.ca limits: −36% at 60, +42% at 70', () => {
    expect(cppAdjustment(60, p)).toBeCloseTo(-0.36, 10);
    expect(cppAdjustment(70, p)).toBeCloseTo(0.42, 10);
    expect(cppAdjustment(65, p)).toBe(0);
    expect(cppAdjustment(63, p)).toBeCloseTo(-0.144, 10);
  });

  it('monthly amounts and totals', () => {
    expect(run({ startAge: 60 }).monthly).toBeCloseTo(640, 8);
    const r = run({ startAge: 70 });
    expect(r.monthly).toBeCloseTo(1_420, 8);
    expect(r.yearly).toBeCloseTo(17_040, 8);
    expect(r.totalByLifeExpectancy).toBeCloseTo(1_420 * 17 * 12, 6);
    expect(r.totalAt65ByLifeExpectancy).toBeCloseTo(1_000 * 22 * 12, 6);
  });

  it('break-even ages', () => {
    expect(run({ startAge: 70 }).breakEvenVs65).toBeCloseTo(81.905, 3);
    expect(run({ startAge: 60 }).breakEvenVs65).toBeCloseTo(73.889, 3);
    expect(run({}).breakEvenVs65).toBeNull();
  });

  it('table covers 60 to 70; no payments after the comparison age', () => {
    const r = run({ lifeExpectancy: 68 });
    expect(r.rows.map((x) => x.age)).toEqual([60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70]);
    expect(r.rows.at(-1)!.totalByLifeExpectancy).toBe(0);
  });

  it('validation', () => {
    expect(validateCppTimingInput({ pensionAt65: 2_000, startAge: 59, lifeExpectancy: 60 }, p).map((e) => e.field)).toEqual(['pensionAt65', 'startAge', 'lifeExpectancy']);
    expect(validateCppTimingInput({ ...base, startAge: 65.5 }, p).map((e) => e.field)).toEqual(['startAge']);
    expect(validateCppTimingInput(base, p)).toEqual([]);
  });

  it('maximum pension is accepted', () => {
    expect(run({ pensionAt65: p.maxMonthlyAt65, startAge: 70 }).monthly).toBeCloseTo(1_507.65 * 1.42, 6);
  });
});

describe('guide figures (Canadian CPP guide)', () => {
  // Compared with what the calculator itself displays (buildCppView), so the guide matches the page.
  const guide = 'ca/cpp-calculator';
  const text = readFileSync(new URL(`../../src/content/guides/${guide}.md`, import.meta.url), 'utf8');
  const page = { ...p, locale: 'en-CA', currency: 'CAD' };
  const view = (pensionAt65: number, startAge: number, lifeExpectancy = 87) => buildCppView({ pensionAt65, startAge, lifeExpectancy }, page).view!;
  const breakEven = (startAge: number) => run({ startAge }).breakEvenVs65!;
  const yearsMonths = (years: number) => `${Math.floor(years)} years ${Math.round((years - Math.floor(years)) * 12)} months`;
  /** The calculator's own table of start ages, as [age, change, monthly, yearly, total] cells. */
  const calcRows = (pensionAt65: number) =>
    [...view(pensionAt65, 65).ageRows.matchAll(/<tr[^>]*><th scope="row">(\d+)<\/th>(.*?)<\/tr>/g)].map(([, age = '', cells = '']) => [
      age,
      ...[...cells.matchAll(/<td>(.*?)<\/td>/g)].map((m) => m[1] ?? ''),
    ]);

  it('example table matches the calculator table', () => {
    const shown = ['60', '63', '65', '68', '70'];
    expect(guideTable(guide, '## Example: $858.34 a month at 65')).toEqual(calcRows(858.34).filter((r) => shown.includes(r[0]!)));
  });

  it('break-even table matches the calculator for any pension', () => {
    const rows = guideTable(guide, '## CPP break-even age for every start age');
    for (const pension of [500, 858.34, p.maxMonthlyAt65]) {
      const expected = [60, 61, 62, 63, 64, 66, 67, 68, 69, 70].map((a) => {
        const v = view(pension, a);
        return [String(a), v.monthlySub.replace(' compared with starting at 65', ''), v.breakEven.replace(/^Age /, '')];
      });
      expect(rows, `pension ${pension}`).toEqual(expected);
    }
  });

  it('break-even gaps and the reason given', () => {
    const early = 12 * p.earlyReductionPerMonth;
    const late = 12 * p.lateIncreasePerMonth;
    expect(text).toContain(`a start at 65 catches up about ${yearsMonths(breakEven(60) - 60)} after you begin`);
    expect(text).toContain(`you catch up with 65 about ${yearsMonths(breakEven(70) - 70)} after you begin`);
    for (const a of [61, 62, 63, 64]) expect(breakEven(a) - a).toBeCloseTo(breakEven(60) - 60, 10);
    for (const a of [66, 67, 68, 69]) expect(breakEven(a) - a).toBeCloseTo(breakEven(70) - 70, 10);
    expect(text).toContain(`cuts every payment by ${Math.round(early * 1000) / 10}% of your pension at 65`);
    expect(text).toContain(`After about ${(1 / early).toFixed(1)} years of payments (1 ÷ ${early.toFixed(3)})`);
    expect(text).toContain(`every payment is ${Math.round(late * 1000) / 10}% higher`);
    expect(text).toContain(`after about ${(1 / late).toFixed(1)} years (1 ÷ ${late.toFixed(3)})`);
  });

  it('FAQ figures', () => {
    expect(text).toContain(`starting at 60 gives ${view(858.34, 60).monthly} a month`);
    expect(text).toContain(`becomes ${view(858.34, 70).monthly} a month at 70`);
    expect(text).toContain(`starting at 70 catches up at about ${yearsMonths(breakEven(70))}, and starting at 60 falls behind at about ${yearsMonths(breakEven(60))}`);
    expect(text).toContain(`maximum pension of ${view(p.maxMonthlyAt65, 65).monthly} at 65, starting at 70 gives ${view(p.maxMonthlyAt65, 70).monthly} a month`);
    // Starting at 70 against 60: totals cross at the same age for any pension.
    const crossing = (pension: number) => {
      const m = (a: number) => calculateCppTiming({ pensionAt65: pension, startAge: a, lifeExpectancy: 87 }, p).monthly;
      return (m(70) * 70 - m(60) * 60) / (m(70) - m(60));
    };
    expect(crossing(500)).toBeCloseTo(crossing(858.34), 10);
    expect(text).toContain(`At about ${yearsMonths(crossing(858.34))}, whatever your pension`);
    expect(text).toContain(`by age 79 starting at 70 has paid ${view(858.34, 70, 79).total} and starting at 60 ${view(858.34, 60, 79).total}`);
  });
});
