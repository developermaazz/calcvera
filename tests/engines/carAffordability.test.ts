import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { calculateCarAffordability, validateCarAffordabilityInput, type CarAffordabilityInput } from '../../src/engines/carAffordability';
import { maxPrincipalForPayment, monthlyPayment } from '../../src/engines/loan';
import { createFormatters } from '../../src/lib/format';
import { amount, guideTable, guideTableHeader } from '../helpers/guideTable';

/*
 * OUTSIDE CHECK (calculator.net auto loan calculator, run forward from our answer, 18 Oct 2026), all exact:
 *   1. $29,010.37 car → $500.00/month, $25,250.99 loan, $1,440.62 tax, $4,749.00 interest
 *   2. 72 months: $32,855.87 car → $500.00/month, $29,327.22 loan   3. 0% APR: $36,000 car → $500.00, $30,000 loan
 *
 * Expected values from an independent script (scratch reference: discounted-payment sum, then solving
 * price × 1.06 − 0.06 × trade-in = cash available).
 * External cross-check: a $500/month payment at 7% over 60 months supports about $25,251 of loan
 * (enter $25,251 / 7% / 60 months in any loan calculator: payment ≈ $500.00).
 */

const base: CarAffordabilityInput = {
  monthlyBudget: 500,
  downPayment: 3_000,
  tradeInValue: 5_000,
  tradeInOwed: 2_000,
  aprPercent: 7,
  termMonths: 60,
  salesTaxPercent: 6,
  fees: 800,
  taxAfterTradeIn: true,
};

describe('maxPrincipalForPayment', () => {
  it('is the exact inverse of monthlyPayment', () => {
    const loan = maxPrincipalForPayment(500, 7, 60);
    expect(loan).toBeCloseTo(25_251, 0);
    expect(monthlyPayment(loan, 7, 60)).toBeCloseTo(500, 8);
  });

  it('is payment × months at 0% APR', () => {
    expect(maxPrincipalForPayment(400, 0, 48)).toBe(19_200);
  });
});

describe('calculateCarAffordability', () => {
  it('finds the maximum price with tax charged after the trade-in', () => {
    const r = calculateCarAffordability(base);
    expect(r.loanAmount).toBeCloseTo(25_251, 0);
    expect(r.maxPrice).toBeCloseTo(29_010.37, 1);
    expect(r.salesTax).toBeCloseTo(1_440.62, 1);
    expect(r.tradeInEquity).toBe(3_000);
    expect(r.totalInterest).toBeCloseTo(4_749, 0);
    expect(r.affordable).toBe(true);
  });

  it('allows a lower price when tax is charged on the full price', () => {
    const r = calculateCarAffordability({ ...base, taxAfterTradeIn: false });
    expect(r.maxPrice).toBeCloseTo(28_727.36, 1);
    expect(r.salesTax).toBeCloseTo(r.maxPrice * 0.06, 8);
  });

  it('adds up: price + tax + fees = loan + down payment + equity', () => {
    const r = calculateCarAffordability(base);
    expect(r.maxPrice + r.salesTax + base.fees).toBeCloseTo(r.loanAmount + base.downPayment + r.tradeInEquity, 6);
    expect(r.totalCost).toBeCloseTo(base.monthlyBudget * base.termMonths + base.downPayment + r.tradeInEquity, 6);
  });

  it('negative equity lowers the price you can afford', () => {
    const r = calculateCarAffordability({ ...base, tradeInOwed: 8_000 });
    expect(r.tradeInEquity).toBe(-3_000);
    expect(r.maxPrice).toBeLessThan(calculateCarAffordability(base).maxPrice - 5_000);
  });

  it('0% APR: the loan is budget × months with no interest', () => {
    const r = calculateCarAffordability({ ...base, aprPercent: 0, salesTaxPercent: 0, fees: 0 });
    expect(r.loanAmount).toBe(30_000);
    expect(r.totalInterest).toBe(0);
    expect(r.maxPrice).toBe(36_000);
  });

  it('flags a budget that cannot cover fees and negative equity', () => {
    const r = calculateCarAffordability({ ...base, monthlyBudget: 10, downPayment: 0, tradeInOwed: 20_000 });
    expect(r.affordable).toBe(false);
    expect(r.maxPrice).toBe(0);
    expect(r.salesTax).toBe(0);
  });

  it('validates every field', () => {
    const fields = validateCarAffordabilityInput({
      ...base,
      monthlyBudget: 0,
      downPayment: -1,
      aprPercent: 101,
      termMonths: 60.5,
      salesTaxPercent: 30,
    }).map((e) => e.field);
    expect(fields).toEqual(['monthlyBudget', 'downPayment', 'aprPercent', 'termMonths', 'salesTaxPercent']);
  });
});

describe('guide figures (US car affordability guide)', () => {
  // Compared as the calculator displays them. Differences quoted in the text are between figures as displayed,
  // so a reader can check the subtraction.
  const fmt = createFormatters('en-US', 'USD');
  const guide = 'us/car-affordability-calculator';
  const text = readFileSync(new URL(`../../src/content/guides/${guide}.md`, import.meta.url), 'utf8');
  const run = (change: Partial<CarAffordabilityInput> = {}) => calculateCarAffordability({ ...base, ...change });
  const price = (monthlyBudget: number, termMonths: number) => Math.round(run({ monthlyBudget, termMonths }).maxPrice);
  const interest = (monthlyBudget: number, termMonths: number) => Math.round(run({ monthlyBudget, termMonths }).totalInterest * 100) / 100;

  it('worked example table', () => {
    const r = run();
    expect(guideTable(guide, '## Example: $500 a month over 60 months')).toEqual([
      ['Loan amount', fmt.money(r.loanAmount)],
      ['Car price you can afford', fmt.moneyWhole(r.maxPrice)],
      ['Sales tax', fmt.money(r.salesTax)],
      ['Total interest', fmt.money(r.totalInterest)],
    ]);
  });

  it('example variations and FAQ figures in the text', () => {
    const nine = Math.round(run({ aprPercent: 9 }).maxPrice);
    expect(text).toContain(`rises to ${fmt.moneyWhole(price(500, 72))}, but interest climbs to ${fmt.money(interest(500, 72))}`);
    expect(text).toContain(`falls to ${fmt.moneyWhole(nine)}`);
    expect(text).toContain(`costs about ${fmt.moneyWhole(Math.round((price(500, 60) - nine) / 100) * 100)} of car`);
    expect(text).toContain(`by about ${fmt.moneyWhole(price(500, 72) - price(500, 60))} but adds ${fmt.moneyWhole(interest(500, 72) - interest(500, 60))} in interest`);
    expect(text).toContain(`from ${fmt.moneyWhole(price(500, 60))} to ${fmt.moneyWhole(run({ taxAfterTradeIn: false }).maxPrice)}`);
  });

  it('price grid by budget and term matches the engine', () => {
    const heading = '## Car prices by monthly budget and loan term';
    expect(guideTableHeader(guide, heading)).toEqual(['Monthly budget', '48 months', '60 months', '72 months']);
    const rows = guideTable(guide, heading);
    expect(rows.map((r) => amount(r[0] ?? ''))).toEqual([300, 400, 500, 600, 700]);
    for (const [budget = '', ...cells] of rows) {
      expect(cells, budget).toEqual([48, 60, 72].map((m) => fmt.moneyWhole(price(amount(budget), m))));
    }
    expect(text).toContain(`adds about ${fmt.moneyWhole(price(500, 60) - price(400, 60))} of car over 60 months`);
    expect(text).toContain(`from ${fmt.moneyWhole(price(400, 60))} to ${fmt.moneyWhole(price(500, 60))}`);
    expect(text).toContain(`adds ${fmt.moneyWhole(price(400, 72) - price(400, 48))} of car and ${fmt.money(interest(400, 72) - interest(400, 48))} of interest`);
  });

  it('loan disclosure table (Regulation Z § 1026.18) matches the example', () => {
    const r = run();
    const rows = guideTable(guide, '## The example on a loan disclosure');
    expect(rows.map((row) => /^\*\*(.+?):\*\*/.exec(row[0] ?? '')?.[1])).toEqual(['Amount financed', 'Finance charge', 'Annual percentage rate', 'Total of payments', 'Total sale price']);
    expect(rows.map((row) => row[1])).toEqual([
      fmt.money(r.loanAmount),
      fmt.money(r.totalInterest),
      `${base.aprPercent}%`,
      fmt.money(base.monthlyBudget * base.termMonths),
      fmt.money(r.totalCost),
    ]);
    // Total sale price = cash price + amounts financed outside the finance charge (tax, fees) + finance charge,
    // which is the calculator's total cost.
    expect(r.maxPrice + r.salesTax + base.fees + r.totalInterest).toBeCloseTo(r.totalCost, 6);
  });
});
