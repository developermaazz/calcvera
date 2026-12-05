import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { calculatorsFor } from '../src/calculators/registry';
import { COUNTRIES } from '../src/countries';
import { REFERENCE_PAGES, employerRatesUrl, ukReferenceSections } from '../src/lib/taxTables';

/**
 * The UK reference page (/uk/tax-rates-and-allowances/) builds every row from uk.ts. These expectations are the
 * figures exactly as the official pages print them, read on 5 December 2026: GOV.UK income-tax-rates,
 * scottish-income-tax, national-insurance-rates-letters, rates-and-thresholds-for-employers-2026-to-2027,
 * apply-tax-free-interest-on-savings, individual-savings-accounts, pension-schemes-rates, stamp-duty-land-tax,
 * inheritance-tax, redundant-your-rights/redundancy-pay and nidirect redundancy-pay. When uk.ts moves to a new
 * tax year these fail on purpose: re-read the official pages and update them together.
 */
const sections = ukReferenceSections(COUNTRIES.uk!);
const section = (id: string) => {
  const s = sections.find((x) => x.id === id);
  if (!s) throw new Error(`no section ${id}`);
  return s;
};
const rows = (id: string, table = 0) => section(id).tables[table]!.rows;
const notes = (id: string) => section(id).notes.join(' ');

describe('UK reference tables match the official pages (2026/27)', () => {
  it('Income Tax, England, Wales and Northern Ireland (GOV.UK income-tax-rates)', () => {
    expect(rows('income-tax')).toEqual([
      ['Personal Allowance', 'Up to £12,570', '0%'],
      ['Basic rate', '£12,571 to £50,270', '20%'],
      ['Higher rate', '£50,271 to £125,140', '40%'],
      ['Additional rate', 'Over £125,140', '45%'],
    ]);
    expect(notes('income-tax')).toContain('£1 for every £2 of adjusted net income over £100,000');
    expect(notes('income-tax')).toContain('zero once your income reaches £125,140');
  });

  it('Scottish Income Tax (GOV.UK scottish-income-tax)', () => {
    expect(rows('scottish-income-tax')).toEqual([
      ['Personal Allowance', 'Up to £12,570', '0%'],
      ['Starter rate', '£12,571 to £16,537', '19%'],
      ['Basic rate', '£16,538 to £29,526', '20%'],
      ['Intermediate rate', '£29,527 to £43,662', '21%'],
      ['Higher rate', '£43,663 to £75,000', '42%'],
      ['Advanced rate', '£75,001 to £125,140', '45%'],
      ['Top rate', 'Over £125,140', '48%'],
    ]);
  });

  it('National Insurance, category A (primary threshold £12,570, UEL £50,270; 8% and 2%)', () => {
    expect(rows('national-insurance')).toEqual([
      ['Up to £12,570', '0%'],
      ['£12,571 to £50,270', '8%'],
      ['Over £50,270', '2%'],
    ]);
  });

  it('student loan thresholds and rates (employer rates page)', () => {
    expect(rows('student-loans')).toEqual([
      ['Plan 1', '£26,900', '9%'],
      ['Plan 2', '£29,385', '9%'],
      ['Plan 4', '£33,795', '9%'],
      ['Plan 5', '£25,000', '9%'],
      ['Postgraduate Loan', '£21,000', '6%'],
    ]);
    expect(notes('student-loans')).toContain('6% of income over the Postgraduate Loan threshold and 9% over the lowest threshold');
  });

  it('pension allowances (pension schemes rates; £2,880 with no earnings)', () => {
    expect(rows('pensions')).toEqual([
      ['Annual allowance', '£60,000'],
      ['Lowest tapered annual allowance', '£10,000'],
      ['Money purchase annual allowance', '£10,000'],
      ['Most you can pay in with no earnings', '£2,880 (£3,600 with relief)'],
      ['Tax relief added at source', '20%'],
    ]);
    // £260,000 + 2 × (£60,000 − £10,000): where the taper reaches the minimum.
    expect(notes('pensions')).toContain('threshold income is over £200,000 and your adjusted income is over £260,000');
    expect(notes('pensions')).toContain('down to £10,000 at £360,000');
  });

  it('ISA and savings allowances; the starting rate is gone at £17,570 of other income', () => {
    expect(rows('savings')).toEqual([
      ['ISA allowance', '£20,000'],
      ['Personal Savings Allowance, basic rate', '£1,000'],
      ['Personal Savings Allowance, higher rate', '£500'],
      ['Personal Savings Allowance, additional rate', '£0'],
      ['Starting rate for savings', 'Up to £5,000'],
    ]);
    // GOV.UK: the starting rate applies "if your other taxable income ... is less than £17,570".
    expect(notes('savings')).toContain('once your other income reaches £17,570');
  });

  it('Stamp Duty Land Tax, standard and first-time buyer rates, and surcharges', () => {
    expect(rows('stamp-duty', 0)).toEqual([
      ['Up to £125,000', '0%'],
      ['£125,001 to £250,000', '2%'],
      ['£250,001 to £925,000', '5%'],
      ['£925,001 to £1,500,000', '10%'],
      ['Over £1,500,000', '12%'],
    ]);
    expect(rows('stamp-duty', 1)).toEqual([
      ['Up to £300,000', '0%'],
      ['£300,001 to £500,000', '5%'],
    ]);
    expect(notes('stamp-duty')).toContain('over £500,000');
    expect(notes('stamp-duty')).toContain('5 percentage points on top of each rate when you buy another one for £40,000 or more');
    expect(notes('stamp-duty')).toContain('2 percentage points more, also from £40,000');
  });

  it('Inheritance Tax thresholds and rates; the residence band is gone at £2,350,000', () => {
    expect(rows('inheritance-tax')).toEqual([
      ['Nil-rate band', '£325,000'],
      ['Residence nil-rate band', '£175,000'],
      ['Rate above the thresholds', '40%'],
      ['Rate if 10% or more goes to charity', '36%'],
    ]);
    expect(notes('inheritance-tax')).toContain('£1 for every £2 of estate value over £2,000,000, so it\'s gone at £2,350,000');
  });

  it('statutory redundancy pay: the maximums GOV.UK and nidirect print (£22,530 and £23,490)', () => {
    expect(rows('redundancy-pay')).toEqual([
      ['Weekly pay cap', '£751', '£783'],
      ['Most you can get', '£22,530', '£23,490'],
    ]);
    expect(notes('redundancy-pay')).toContain(
      "half a week's pay for years when you were under 22, a week's pay from 22 to 40, and one and a half weeks' pay from 41. Up to 20 years count.",
    );
    expect(notes('redundancy-pay')).toContain('on or after 6 April 2026');
    expect(notes('redundancy-pay')).toContain('under £30,000 is not taxable');
    expect(section('redundancy-pay').intro).toContain('2 years or more');
  });
});

describe('UK reference page', () => {
  it('links only to official sources and live UK calculators', () => {
    const live = new Set(calculatorsFor('uk').map((c) => c.slug));
    for (const s of sections) {
      expect(s.sources.length, s.id).toBeGreaterThan(0);
      for (const src of s.sources) expect(src.url, s.id).toMatch(/^https:\/\/www\.(gov\.uk|nidirect\.gov\.uk)\//);
      if (s.calculator) expect(live.has(s.calculator.slug), `${s.id}: ${s.calculator.slug}`).toBe(true);
    }
    expect(new Set(sections.map((s) => s.id)).size).toBe(sections.length);
  });

  it('names the employer rates page for the config tax year', () => {
    expect(employerRatesUrl(COUNTRIES.uk!.taxYear)).toBe('https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027');
    expect(() => employerRatesUrl('2026')).toThrow();
  });

  it('has a page file at the listed path', () => {
    expect(REFERENCE_PAGES.uk).toBe('/uk/tax-rates-and-allowances/');
    expect(existsSync(new URL('../src/pages/uk/tax-rates-and-allowances.astro', import.meta.url))).toBe(true);
  });
});
