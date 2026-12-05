import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { amount, guideTable } from '../helpers/guideTable';
import { requireFigure } from '../../src/countries';
import { uk } from '../../src/countries/uk';
import { calculateTakeHomePay, validateTakeHomePayInput, type TakeHomePayInput, type TakeHomePayParams } from '../../src/engines/takeHomePay';

/*
 * OUTSIDE CHECK (listentotaxman.com, 2026/27, 18 Oct 2026):
 *   £35,000: NI £1,794.40 (exact), tax £4,484.20 (ours £4,486). £60,000: NI £3,210.60 (exact), tax £11,428.40
 *   (ours £11,432). The tax gap is payroll using a £12,579 tax-free amount (1257L code) against the £12,570
 *   Personal Allowance; ours is the legal yearly tax. Scotland £35,000: £4,501.07 (exact).
 *   Plan 2 at £35,000: £505.35 (exact). Postgraduate at £35,000: £840 (exact).
 *
 * Hand checks with 2026/27 figures (GOV.UK income tax rates, Scottish income tax, HMRC employer rates):
 *   £35,000, rest of UK: tax 20% × 22,430 = £4,486; NI 8% × 22,430 = £1,794.40 → take-home £28,719.60
 *   £60,000: tax 7,540 + 40% × 9,730 = £11,432; NI 3,016 + 2% × 9,730 = £3,210.60
 *   £35,000 Scotland: 19% × 3,967 + 20% × 12,989 + 21% × 5,474 = £4,501.07
 * External cross-checks (GOV.UK "Estimate your Income Tax" or a payroll calculator such as
 */

const t = requireFigure(uk.uk, 'uk').takeHomePay;
const ni = t.nationalInsurance;
const sl = t.studentLoans;
const params: TakeHomePayParams = {
  personalAllowance: uk.incomeTax.allowance,
  taperStart: requireFigure(t.personalAllowanceTaperStart, 'taper'),
  taperRate: requireFigure(t.personalAllowanceTaperRate, 'taperRate'),
  bands: { rUK: uk.incomeTax.bands, scotland: requireFigure(t.scotlandBands, 'scotland') },
  ni: {
    primaryThreshold: requireFigure(ni.primaryThreshold, 'pt'),
    upperEarningsLimit: requireFigure(ni.upperEarningsLimit, 'uel'),
    mainRate: requireFigure(ni.mainRate, 'main'),
    upperRate: requireFigure(ni.upperRate, 'upper'),
  },
  studentLoans: {
    plan1: requireFigure(sl.plan1, 'p1'),
    plan2: requireFigure(sl.plan2, 'p2'),
    plan4: requireFigure(sl.plan4, 'p4'),
    plan5: requireFigure(sl.plan5, 'p5'),
    postgraduate: requireFigure(sl.postgraduate, 'pg'),
  },
  reliefAtSourceRate: requireFigure(t.reliefAtSourceRate, 'ras'),
};

const base: TakeHomePayInput = {
  grossSalary: 35_000,
  region: 'rUK',
  pensionPercent: 0,
  pensionMethod: 'salarySacrifice',
  undergraduatePlan: 'none',
  postgraduateLoan: false,
};
const run = (input: Partial<TakeHomePayInput>) => calculateTakeHomePay({ ...base, ...input }, params);

describe('calculateTakeHomePay', () => {
  it('£35,000 in England: tax £4,486, NI £1,794.40', () => {
    const r = run({});
    expect(r.incomeTax).toBeCloseTo(4_486, 6);
    expect(r.nationalInsurance).toBeCloseTo(1_794.4, 6);
    expect(r.takeHome).toBeCloseTo(28_719.6, 6);
  });

  it('£60,000: higher rate and 2% NI above the upper earnings limit', () => {
    const r = run({ grossSalary: 60_000 });
    expect(r.incomeTax).toBeCloseTo(11_432, 6);
    expect(r.nationalInsurance).toBeCloseTo(3_210.6, 6);
  });

  it('£110,000: Personal Allowance tapered to £7,570', () => {
    const r = run({ grossSalary: 110_000 });
    expect(r.personalAllowance).toBe(7_570);
    expect(r.incomeTax).toBeCloseTo(33_432, 6);
  });

  it('£130,000: no Personal Allowance and 45% above £125,140', () => {
    const r = run({ grossSalary: 130_000 });
    expect(r.personalAllowance).toBe(0);
    expect(r.incomeTax).toBeCloseTo(44_703, 6);
  });

  it('Scotland: £35,000 pays £4,501.07 and £60,000 pays £13,182.05', () => {
    expect(run({ region: 'scotland' }).incomeTax).toBeCloseTo(4_501.07, 2);
    expect(run({ region: 'scotland', grossSalary: 60_000 }).incomeTax).toBeCloseTo(13_182.05, 2);
  });

  it('student loans: Plan 2 and a Postgraduate Loan together', () => {
    expect(run({ undergraduatePlan: 'plan2' }).studentLoan).toBeCloseTo(505.35, 6);
    expect(run({ undergraduatePlan: 'plan2', postgraduateLoan: true }).studentLoan).toBeCloseTo(1_345.35, 6);
    expect(run({ grossSalary: 20_000, undergraduatePlan: 'plan5' }).studentLoan).toBe(0);
  });

  it('pension methods: salary sacrifice saves NI; net pay and relief at source match for a basic-rate taxpayer', () => {
    const ss = run({ pensionPercent: 5, pensionMethod: 'salarySacrifice' });
    const np = run({ pensionPercent: 5, pensionMethod: 'netPay' });
    const ras = run({ pensionPercent: 5, pensionMethod: 'reliefAtSource' });
    expect(ss.takeHome).toBeCloseTo(27_459.6, 6);
    expect(np.takeHome).toBeCloseTo(27_319.6, 6);
    expect(ras.takeHome).toBeCloseTo(27_319.6, 6);
    expect(ras.pensionFromPay).toBeCloseTo(1_400, 6);
    expect(ras.pensionTotal).toBeCloseTo(1_750, 6);
  });

  it('pension contributions restore the Personal Allowance at £110,000', () => {
    const r = run({ grossSalary: 110_000, pensionPercent: 10, pensionMethod: 'salarySacrifice' });
    expect(r.personalAllowance).toBe(12_570);
    expect(r.takeHome).toBeCloseTo(67_977.4, 6);
    expect(run({ grossSalary: 110_000, pensionPercent: 10, pensionMethod: 'reliefAtSource' }).incomeTax).toBeCloseTo(31_432, 6);
  });

  it('nothing is due below the Personal Allowance and primary threshold', () => {
    const r = run({ grossSalary: 12_000 });
    expect(r.incomeTax).toBe(0);
    expect(r.nationalInsurance).toBe(0);
    expect(r.takeHome).toBe(12_000);
  });

  it('validates salary and pension percentage', () => {
    expect(validateTakeHomePayInput({ ...base, grossSalary: Number.NaN, pensionPercent: 101 }).map((e) => e.field)).toEqual([
      'grossSalary',
      'pensionPercent',
    ]);
    expect(() => run({ grossSalary: -1 })).toThrow(RangeError);
  });
});

describe('guide figures (src/content/guides/uk/take-home-pay-calculator.md, student loan table)', () => {
  it('£35,000 in England with no pension, for each plan', () => {
    const none = { grossSalary: 35_000, region: 'rUK' as const, pensionPercent: 0, postgraduateLoan: false };
    const rows: [Partial<TakeHomePayInput>, number, number][] = [
      [{ undergraduatePlan: 'none' }, 0, 2_393.3],
      [{ undergraduatePlan: 'plan1' }, 729, 2_332.55],
      [{ undergraduatePlan: 'plan2' }, 505.35, 2_351.19],
      [{ undergraduatePlan: 'plan5' }, 900, 2_318.3],
      [{ undergraduatePlan: 'plan2', postgraduateLoan: true }, 1_345.35, 2_281.19],
      [{ undergraduatePlan: 'plan4' }, 108.45, 2_384.26],
    ];
    for (const [plan, repaid, monthly] of rows) {
      const r = run({ ...none, ...plan });
      expect(r.studentLoan, JSON.stringify(plan)).toBeCloseTo(repaid, 2);
      expect(r.takeHome / 12, JSON.stringify(plan)).toBeCloseTo(monthly, 2);
    }
  });
});

describe('guide figures (UK take-home guide, tax on a £1,000 bonus)', () => {
  const BONUS = 1_000;
  /** What a bonus adds to tax and NI, and what's left, from the engine run with and without it. */
  const bonusEffect = (salary: number) => {
    const before = run({ grossSalary: salary });
    const after = run({ grossSalary: salary + BONUS });
    return {
      tax: after.incomeTax - before.incomeTax,
      ni: after.nationalInsurance - before.nationalInsurance,
      keep: after.takeHome - before.takeHome,
    };
  };
  const guide = (path: string) => readFileSync(new URL(`../../src/content/guides/${path}.md`, import.meta.url), 'utf8');

  it('every cell of the bonus table matches the engine', () => {
    const rows = guideTable('uk/take-home-pay-calculator', '## Tax on a bonus');
    expect(rows.map((r) => r[0])).toEqual(['£35,000', '£60,000', '£110,000', '£130,000']);
    for (const [salary, tax, ni, keep] of rows) {
      const e = bonusEffect(amount(salary!));
      expect(amount(tax!), `${salary} tax`).toBeCloseTo(e.tax, 2);
      expect(amount(ni!), `${salary} NI`).toBeCloseTo(e.ni, 2);
      expect(amount(keep!), `${salary} keep`).toBeCloseTo(e.keep, 2);
      expect(e.tax + e.ni + e.keep, `${salary} adds up`).toBeCloseTo(BONUS, 2);
    }
  });

  it('the table uses salaries where a one-month bonus costs the same NI as the yearly figure', () => {
    // NI is worked out per pay period (GOV.UK: 8% from £1,048 to £4,189 a month, 2% above). For these rows the
    // month's pay with the bonus stays under the monthly upper limit, or the salary is already over it, so the
    // payslip shows the same NI as the yearly calculation. Annual limit / 12 is within £1 of the monthly figure.
    const monthlyUel = requireFigure(ni.upperEarningsLimit, 'uel') / 12;
    for (const [salary] of guideTable('uk/take-home-pay-calculator', '## Tax on a bonus')) {
      const monthly = amount(salary!) / 12;
      expect(monthly + BONUS < monthlyUel - 1 || monthly > monthlyUel + 1, salary).toBe(true);
    }
  });

  it('the FAQ and the pension guide quote the same figures', () => {
    const at35 = bonusEffect(35_000);
    const at110 = bonusEffect(110_000);
    const at60 = bonusEffect(60_000);
    const faq = guide('uk/take-home-pay-calculator').match(/q: How much tax will I pay on a bonus\?\r?\n\s+a: (.+)/)?.[1] ?? '';
    for (const figure of [at35.keep, at35.tax, at35.ni, at110.keep]) expect(faq).toContain(`£${figure.toFixed(0)}`);
    expect(guide('uk/pension-tax-relief-calculator')).toContain(`leaves you £${at60.keep.toFixed(0)} after tax`);
  });
});
