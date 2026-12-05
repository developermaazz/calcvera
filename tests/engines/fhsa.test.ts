import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { COUNTRIES, requireFigure } from '../../src/countries';
import { caTaxParamsByProvince } from '../../src/calculators/caTax';
import { createFormatters } from '../../src/lib/format';
import { amount, guideTable, guideTableHeader } from '../helpers/guideTable';
// 2026 figures: the outside checks in this file were verified against 2026 sources (2027 checks: tests/taxYear2027.test.ts).
// The guide-figure tests at the end use the live config instead.
import { ca2026 as ca } from '../fixtures/taxYear2026';
import type { CaProvinceCode } from '../../src/countries/types';
import { caIncomeTax, type CaTaxParams } from '../../src/engines/caIncomeTax';
import { calculateFhsa, validateFhsaInput, type FhsaInput, type FhsaParams } from '../../src/engines/fhsa';

/*
 * OUTSIDE CHECK (18 Oct 2026): calculator.net investment calculator, $8,000 a year at the start of each
 *   year, 5 years, 5% → $46,415.30 (exact). TaxTips.ca 2026 combined marginal rates: Ontario $80,000 = 29.65%
 *   (our refund rate exactly); Quebec $80,000 = 36.12% (ours 36.12%).
 *
 * Hand-checked values (2026 CRA brackets and T4127 basic personal amounts):
 *   Ontario, $80,000: federal 14% × 58,523 + 20.5% × 21,477 − 14% × 16,452 = 10,292.73
 *                     Ontario 5.05% × 53,891 + 9.15% × 26,109 − 5.05% × 12,989 = 4,454.52
 *   An $8,000 deduction at $80,000 in Ontario saves 20.5% + 9.15% = 29.65% → $2,372.
 *   $8,000 a year at 5% for 5 years, contributed at the start of each year → $46,415.30.
 */

const c = requireFigure(ca.ca, 'ca');
const fhsa: FhsaParams = {
  annualLimit: requireFigure(c.fhsa.annualLimit, 'annual'),
  lifetimeLimit: requireFigure(c.fhsa.lifetimeLimit, 'lifetime'),
  maxCarryForward: requireFigure(c.fhsa.maxCarryForward, 'carry'),
  maxParticipationYears: requireFigure(c.fhsa.maxParticipationYears, 'years'),
};

function taxParams(code: CaProvinceCode): CaTaxParams {
  const prov = c.provinces.find((p) => p.code === code)!;
  return {
    federalBands: ca.incomeTax.bands,
    federalBpa: ca.incomeTax.allowance,
    federalBpaPhaseOut: { start: 181_440, end: 258_482, minimum: requireFigure(c.extras.basicPersonalAmountMinimum, 'bpaMin') },
    provinceBands: requireFigure(prov.bands, 'bands'),
    provinceBpa: requireFigure(prov.basicPersonalAmount, 'bpa'),
    provinceBpaPhaseOut: prov.basicPersonalAmountPhaseOut,
    quebecAbatement: code === 'QC' ? requireFigure(c.extras.quebecAbatement, 'qc') : 0,
    ontarioSurtax:
      code === 'ON'
        ? {
            firstThreshold: requireFigure(c.extras.ontarioSurtax.firstThreshold, 's1'),
            firstRate: requireFigure(c.extras.ontarioSurtax.firstRate, 'r1'),
            secondThreshold: requireFigure(c.extras.ontarioSurtax.secondThreshold, 's2'),
            secondRate: requireFigure(c.extras.ontarioSurtax.secondRate, 'r2'),
          }
        : undefined,
  };
}

const base: FhsaInput = {
  startBalance: 0,
  contributionsSoFar: 0,
  annualContribution: 8_000,
  years: 5,
  returnPercent: 5,
  carryForward: 0,
};

describe('caIncomeTax', () => {
  it('Ontario, $80,000', () => {
    const t = caIncomeTax(80_000, taxParams('ON'));
    expect(t.federal).toBeCloseTo(10_292.73, 2);
    expect(t.provincial).toBeCloseTo(4_454.52, 2);
  });

  it('Ontario surtax applies on high incomes', () => {
    const withSurtax = caIncomeTax(200_000, taxParams('ON')).provincial;
    const withoutSurtax = caIncomeTax(200_000, { ...taxParams('ON'), ontarioSurtax: undefined }).provincial;
    expect(withSurtax).toBeGreaterThan(withoutSurtax * 1.2);
  });

  it('Quebec residents get the 16.5% federal abatement', () => {
    const qc = caIncomeTax(80_000, taxParams('QC'));
    const fedOnly = caIncomeTax(80_000, { ...taxParams('QC'), quebecAbatement: 0 }).federal;
    expect(qc.federal).toBeCloseTo(fedOnly * (1 - 0.165), 6);
  });

  it('no tax below the basic personal amounts', () => {
    expect(caIncomeTax(10_000, taxParams('AB')).total).toBe(0);
  });
});

describe('calculateFhsa', () => {
  const ontarioRefund = (contribution: number) =>
    caIncomeTax(80_000, taxParams('ON')).total - caIncomeTax(80_000 - contribution, taxParams('ON')).total;

  it('$8,000 a year for 5 years at 5% reaches the $40,000 lifetime limit', () => {
    const r = calculateFhsa(base, fhsa, () => 0);
    expect(r.totalContributions).toBe(40_000);
    expect(r.balance).toBeCloseTo(46_415.3, 2);
    expect(r.growth).toBeCloseTo(6_415.3, 2);
    expect(r.lifetimeLimitHitYear).toBeNull();
  });

  it('refunds: $8,000 at $80,000 in Ontario saves $2,372 a year', () => {
    expect(ontarioRefund(8_000)).toBeCloseTo(2_372, 2);
    expect(calculateFhsa(base, fhsa, ontarioRefund).totalRefunds).toBeCloseTo(5 * 2_372, 2);
  });

  it('warns and caps when the plan exceeds the annual room', () => {
    const r = calculateFhsa({ ...base, annualContribution: 10_000, years: 2 }, fhsa, () => 0);
    expect(r.annualLimitHitYear).toBe(1);
    expect(r.rows[0]?.contribution).toBe(8_000);
  });

  it('carry-forward adds to the first year’s room', () => {
    const r = calculateFhsa({ ...base, annualContribution: 16_000, carryForward: 8_000, years: 1 }, fhsa, () => 0);
    expect(r.rows[0]?.room).toBe(16_000);
    expect(r.rows[0]?.contribution).toBe(16_000);
    expect(r.annualLimitHitYear).toBeNull();
  });

  it('unused room carries into the next year (up to $8,000)', () => {
    const r = calculateFhsa({ ...base, annualContribution: 3_000, years: 2 }, fhsa, () => 0);
    expect(r.rows[1]?.room).toBe(13_000);
  });

  it('stops at the lifetime limit and warns', () => {
    const r = calculateFhsa({ ...base, startBalance: 30_000, contributionsSoFar: 30_000, years: 3 }, fhsa, () => 0);
    expect(r.totalContributions).toBe(10_000);
    expect(r.lifetimeLimitHitYear).toBe(2);
  });

  it('0% return: balance equals contributions', () => {
    expect(calculateFhsa({ ...base, returnPercent: 0 }, fhsa, () => 0).balance).toBe(40_000);
  });

  it('validates years, carry-forward and contributions so far', () => {
    const fields = validateFhsaInput({ ...base, years: 16, carryForward: 9_000, contributionsSoFar: 50_000 }, fhsa).map((e) => e.field);
    expect(fields).toEqual(['contributionsSoFar', 'years', 'carryForward']);
  });
});

describe('guide figures (Canadian FHSA guide, refunds by province)', () => {
  // Guide tables show the current tax year, so they're checked against the live config and the same
  // per-province tax figures the calculator page uses, not the hand-checked figures above.
  const live = COUNTRIES.ca!;
  const provinces = requireFigure(live.ca, 'ca').provinces;
  const tax = caTaxParamsByProvince(live);
  const fmt = createFormatters('en-CA', 'CAD');
  const guide = 'ca/fhsa-calculator';
  const heading = '## FHSA tax refunds by province';
  const code = (name: string) => provinces.find((p) => p.name === name)?.code ?? '';
  const refund = (name: string, income: number) => caIncomeTax(income, tax[code(name)]!).total - caIncomeTax(income - 8_000, tax[code(name)]!).total;

  it('names the live tax year', () => {
    const text = readFileSync(new URL(`../../src/content/guides/${guide}.md`, import.meta.url), 'utf8');
    expect(text).toContain(`an $8,000 contribution saves for ${live.taxYear} in each province`);
  });

  it('province table lists every province and territory and matches the engine', () => {
    const incomes = guideTableHeader(guide, heading).slice(1).map(amount);
    expect(incomes).toEqual([50_000, 80_000]);
    const rows = guideTable(guide, heading);
    expect(rows.map((r) => r[0])).toEqual(provinces.map((p) => p.name).sort((a, b) => a.localeCompare(b)));
    for (const [name = '', ...cells] of rows) {
      expect(cells, name).toEqual(incomes.map((i) => fmt.money(refund(name, i))));
    }
  });

  it('lowest and highest refunds in the text', () => {
    const range = (income: number) => {
      const sorted = provinces.map((p) => ({ name: p.name, refund: fmt.money(refund(p.name, income)) })).sort((a, b) => amount(a.refund) - amount(b.refund));
      return [sorted[0]!.name, sorted[0]!.refund, sorted.at(-1)!.name, sorted.at(-1)!.refund];
    };
    expect(range(50_000)).toEqual(['Nunavut', '$1,440.00', 'Nova Scotia', '$2,316.00']);
    expect(range(80_000)).toEqual(['Nunavut', '$2,200.00', 'Nova Scotia', '$2,973.60']);
    expect(range(120_000)).toEqual(['Nunavut', '$2,309.94', 'Quebec', '$3,289.40']);
  });

  it('example table and FAQ refunds match the engine', () => {
    for (const [label = '', cell] of guideTable(guide, 'The same plan gives different refunds elsewhere:')) {
      const [name = '', incomeText = ''] = label.split(', ');
      expect(cell, label).toBe(fmt.money(refund(name, amount(incomeText))));
    }
    expect([fmt.moneyWhole(refund('Ontario', 80_000)), fmt.moneyWhole(refund('Quebec', 80_000))]).toEqual(['$2,372', '$2,889']);
  });
});
