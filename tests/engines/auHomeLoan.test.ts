import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { calculateAuHomeLoan, validateAuHomeLoanInput, type AuHomeLoanInput, type LoanFrequency } from '../../src/engines/auHomeLoan';
import { createFormatters, formatDuration } from '../../src/lib/format';
import { amount, guideTable } from '../helpers/guideTable';

/*
 * OUTSIDE CHECK (calculator.net mortgage and amortization calculators, monthly, 20 Oct 2026), all exact:
 *   1. $600,000 at 5.8% over 30 years: $3,520.52 a month, interest $667,386.56
 *   2. $450,000 at 6.24% over 25 years: $2,965.73 a month, interest $439,719.36
 *   3. $800,000 at 5.5% over 30 years + $500 a month extra: $4,542.31 a month, 285 repayments, interest
 *      $632,291.75, interest saved $202,940.58
 */

const base: AuHomeLoanInput = { amount: 600_000, ratePercent: 5.8, termYears: 30, frequency: 'monthly', interestOnlyYears: 0, extraRepayment: 0, offsetBalance: 0 };
const run = (x: Partial<AuHomeLoanInput>) => calculateAuHomeLoan({ ...base, ...x });

describe('outside checks', () => {
  it('1: $600,000 at 5.8%', () => {
    const r = run({});
    expect(r.repayment).toBeCloseTo(3_520.52, 2);
    expect(r.totalInterest).toBeCloseTo(667_386.56, 2);
    expect(r.repayments).toBe(360);
    expect(r.years.at(-1)!.balance).toBe(0);
  });

  it('2: $450,000 at 6.24% over 25 years', () => {
    const r = run({ amount: 450_000, ratePercent: 6.24, termYears: 25 });
    expect(r.repayment).toBeCloseTo(2_965.73, 2);
    expect(r.totalInterest).toBeCloseTo(439_719.36, 2);
  });

  it('3: extra $500 a month', () => {
    const r = run({ amount: 800_000, ratePercent: 5.5, extraRepayment: 500 });
    expect(r.repayment).toBeCloseTo(4_542.31, 2);
    expect(r.repayments).toBe(285);
    expect(r.totalInterest).toBeCloseTo(632_291.75, 2);
    expect(r.interestSaved).toBeCloseTo(202_940.58, 2);
  });
});

describe('frequency, interest-only and offset', () => {
  it('fortnightly and weekly use the rate per period over the same term', () => {
    const f = run({ frequency: 'fortnightly' });
    const i = 0.058 / 26;
    expect(f.repayment).toBeCloseTo((600_000 * i) / (1 - Math.pow(1 + i, -780)), 8);
    expect(f.repayments).toBe(780);
    expect(run({ frequency: 'weekly' }).repayments).toBe(1_560);
  });

  it('half the monthly repayment every fortnight pays the loan off sooner', () => {
    const r = run({ frequency: 'halfMonthly' });
    expect(r.repayment).toBeCloseTo(3_520.52 / 2, 2);
    expect(r.payoffYears).toBeLessThan(27);
    expect(r.totalInterest).toBeLessThan(667_386.56);
  });

  it('interest-only period, then principal and interest over the rest of the term', () => {
    const r = run({ interestOnlyYears: 5 });
    expect(r.interestOnlyRepayment).toBeCloseTo(600_000 * (0.058 / 12), 8);
    const i = 0.058 / 12;
    expect(r.repayment).toBeCloseTo((600_000 * i) / (1 - Math.pow(1 + i, -300)), 8);
    expect(r.years[4]!.balance).toBeCloseTo(600_000, 6);
    expect(r.totalInterest).toBeGreaterThan(667_386.56);
  });

  it('an offset balance cuts interest; a full offset means no interest', () => {
    const r = run({ offsetBalance: 50_000 });
    expect(r.interestSaved).toBeGreaterThan(0);
    expect(r.payoffYears).toBeLessThan(30);
    expect(r.baseTotalInterest).toBeCloseTo(667_386.56, 2);
    expect(run({ offsetBalance: 600_000 }).totalInterest).toBe(0);
  });

  it('0% rate repays evenly; large values stay finite', () => {
    expect(run({ ratePercent: 0 }).repayment).toBeCloseTo(600_000 / 360, 8);
    const big = run({ amount: 100_000_000, ratePercent: 25, termYears: 40, frequency: 'weekly', extraRepayment: 1_000_000 });
    expect(Number.isFinite(big.totalInterest)).toBe(true);
    expect(big.years.at(-1)!.balance).toBe(0);
  });

  it('validation', () => {
    expect(validateAuHomeLoanInput({ ...base, amount: 0, ratePercent: 30, termYears: 41 }).map((e) => e.field)).toEqual(['amount', 'ratePercent', 'termYears']);
    expect(validateAuHomeLoanInput({ ...base, termYears: 5, interestOnlyYears: 5 }).map((e) => e.field)).toEqual(['interestOnlyYears']);
    expect(validateAuHomeLoanInput({ ...base, offsetBalance: -1 }).map((e) => e.field)).toEqual(['offsetBalance']);
    expect(validateAuHomeLoanInput(base)).toEqual([]);
  });
});

describe('guide figures (Australian home loan guide)', () => {
  const guide = 'au/home-loan-repayment-calculator';
  const text = readFileSync(new URL(`../../src/content/guides/${guide}.md`, import.meta.url), 'utf8');
  const f = createFormatters('en-AU', 'AUD');
  const payoff = (years: number) => formatDuration(Math.round(years * 12));

  it('example table matches the engine', () => {
    const frequencies: Record<string, LoanFrequency> = {
      Monthly: 'monthly',
      Fortnightly: 'fortnightly',
      Weekly: 'weekly',
      'Half the monthly, fortnightly': 'halfMonthly',
    };
    const rows = guideTable(guide, '## Example: $600,000 at 5.8% over 30 years');
    expect(rows.map((r) => r[0])).toEqual(Object.keys(frequencies));
    for (const [label = '', ...cells] of rows) {
      const r = run({ frequency: frequencies[label] });
      expect(cells, label).toEqual([f.money(r.repayment), payoff(r.payoffYears), f.money(r.totalInterest)]);
    }
  });

  it('offset, extra repayment, rate and interest-only figures in the example', () => {
    const offset = run({ offsetBalance: 50_000 });
    const extra = run({ extraRepayment: 200 });
    const io = run({ interestOnlyYears: 5 });
    expect(text).toContain(`$50,000 in an offset saves **${f.money(offset.interestSaved)}** and clears the loan in ${payoff(offset.payoffYears)}.`);
    expect(text).toContain(`an extra $200 a month saves ${f.money(extra.interestSaved)} and clears it in ${payoff(extra.payoffYears)}.`);
    expect(text).toContain(`at 5.5% the monthly repayment is ${f.money(run({ ratePercent: 5.5 }).repayment)}, and at 6.5% it's ${f.money(run({ ratePercent: 6.5 }).repayment)}.`);
    expect(text).toContain(
      `you'd pay ${f.moneyWhole(io.interestOnlyRepayment)} a month at first, then ${f.money(io.repayment)} a month for the remaining 25 years. Total interest rises to ${f.money(io.totalInterest)}.`,
    );
  });

  it('FAQ figures match the engine', () => {
    const example = run({});
    const half = run({ frequency: 'halfMonthly' });
    const offset = run({ offsetBalance: 50_000 });
    const extra = run({ extraRepayment: 200 });
    const cut = (r: typeof example) => formatDuration(Math.round((r.basePayoffYears - r.payoffYears) * 12));
    expect(text).toContain(
      `repayments are ${f.money(example.repayment)} a month, ${f.money(run({ frequency: 'fortnightly' }).repayment)} a fortnight or ${f.money(run({ frequency: 'weekly' }).repayment)} a week. Total interest over 30 years is ${f.money(example.totalInterest)}`,
    );
    expect(text).toContain(`cuts the loan to ${payoff(half.payoffYears)} and saves ${f.money(example.totalInterest - half.totalInterest)} in interest.`);
    expect(text).toContain(`saves ${f.money(offset.interestSaved)} in interest and cuts ${cut(offset)} off a 30-year loan`);
    expect(text).toContain(`saves ${f.money(extra.interestSaved)} and clears the loan ${cut(extra)} sooner.`);
  });

  it('repayments on common loan amounts match the engine', () => {
    const rows = guideTable(guide, '## Repayments on common loan amounts');
    expect(rows.map((r) => amount(r[0] ?? ''))).toEqual([400_000, 500_000, 600_000, 750_000, 1_000_000]);
    for (const [loan = '', ...cells] of rows) {
      const a = amount(loan);
      expect(cells, loan).toEqual([f.money(run({ amount: a }).repayment), f.money(run({ amount: a, frequency: 'fortnightly' }).repayment)]);
    }
    // Each extra $100,000: the difference between the $600,000 and $500,000 rows as displayed.
    const step = amount(f.money(run({ amount: 600_000 }).repayment)) - amount(f.money(run({ amount: 500_000 }).repayment));
    expect(text).toContain(`Each extra $100,000 borrowed adds ${f.money(step)} to the monthly repayment.`);
  });

  it('higher-rate table and text match the engine', () => {
    const rows = guideTable(guide, '## If interest rates were higher');
    const rates = rows.map((r) => Number.parseFloat(r[0] ?? ''));
    expect(rates).toEqual([5.8, 6.8, 7.8, 8.8]);
    const shown = rates.map((rate) => f.money(run({ ratePercent: rate }).repayment));
    rows.forEach(([label = '', repayment, extraCell], i) => {
      expect(repayment, label).toBe(shown[i]);
      expect(extraCell, label).toBe(i === 0 ? '—' : f.money(amount(shown[i]!) - amount(shown[0]!)));
    });
    const threePoints = amount(shown[3]!) - amount(shown[0]!);
    expect(text).toContain(
      `Three points more adds ${f.money(threePoints)} a month, or ${f.money(threePoints * 12)} a year, and total interest rises from ${f.money(run({}).totalInterest)} to ${f.money(run({ ratePercent: 8.8 }).totalInterest)}.`,
    );
  });
});
