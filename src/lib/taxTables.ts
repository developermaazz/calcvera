/**
 * Public reference tables: a country's tax-year figures as display rows, built only from its config in
 * src/countries/, so the tables always show the same figures the calculators use. The rows follow the way the
 * official source prints them (e.g. GOV.UK's "£12,571 to £50,270"); tests/taxTables.test.ts pins them to that.
 */
import type { CountryCode, CountryConfig, TaxBand } from '../countries/types';
import { requireFigure } from '../countries';
import { createFormatters } from './format';

export interface ReferenceTable {
  /** Optional H3 above this table (when a section has more than one). */
  heading?: string;
  columns: string[];
  rows: string[][];
}

export interface ReferenceSection {
  id: string;
  heading: string;
  /** One sentence before the first table. */
  intro: string;
  tables: ReferenceTable[];
  /** Short paragraphs after the tables. */
  notes: string[];
  sources: { name: string; url: string }[];
  /** Registry slug of the calculator that uses these figures. */
  calculator?: { slug: string; label: string };
}

/** Countries with a reference page, and its path. */
export const REFERENCE_PAGES: Partial<Record<CountryCode, string>> = {
  uk: '/uk/tax-rates-and-allowances/',
};

const GOV = 'https://www.gov.uk';

/** GOV.UK's yearly employer rates page, e.g. '2026/27' → .../rates-and-thresholds-for-employers-2026-to-2027. */
export function employerRatesUrl(taxYear: string): string {
  const m = /^(\d{4})\/(\d{2})$/.exec(taxYear);
  if (!m) throw new Error(`unexpected UK tax year ${taxYear}`);
  return `${GOV}/guidance/rates-and-thresholds-for-employers-${m[1]}-to-${Number(m[1]) + 1}`;
}

/** "1 for every 2" wording for a taper rate of 0.5; other rates aren't expected, so fail loudly. */
function perTwo(rate: number, name: string): string {
  if (rate !== 0.5) throw new Error(`${name}: expected a taper of £1 for every £2, got ${rate}`);
  return '£1 for every £2';
}

export function ukReferenceSections(country: CountryConfig): ReferenceSection[] {
  const uk = country.uk;
  if (!uk) throw new Error('uk config missing');
  const f = createFormatters(country.locale, country.currency);
  const gbp = (v: number) => f.moneyWhole(v);
  const pct = (v: number) => f.percent(v * 100);

  // ---------- Income Tax ----------
  const allowance = requireFigure(country.incomeTax.allowance, 'incomeTax.allowance');
  const taperStart = requireFigure(uk.takeHomePay.personalAllowanceTaperStart, 'personalAllowanceTaperStart');
  const taperRate = requireFigure(uk.takeHomePay.personalAllowanceTaperRate, 'personalAllowanceTaperRate');
  const allowanceGoneAt = taperStart + allowance / taperRate;

  /** Gross income at which taxable income (income minus the tapered Personal Allowance) reaches `taxable`. */
  const grossAt = (taxable: number): number => {
    const full = taxable + allowance;
    if (full <= taperStart) return full;
    const inTaper = (taxable + allowance + taperStart * taperRate) / (1 + taperRate);
    return inTaper < allowanceGoneAt ? inTaper : taxable;
  };
  const taxRows = (bands: TaxBand[], names: string[]): string[][] => {
    if (bands.length !== names.length) throw new Error(`expected ${names.length} bands, got ${bands.length}`);
    return [
      [country.incomeTax.allowanceLabel, `Up to ${gbp(allowance)}`, pct(0)],
      ...bands.map((b, i) => [
        names[i]!,
        b.to === null ? `Over ${gbp(grossAt(b.from))}` : `${gbp(grossAt(b.from) + 1)} to ${gbp(grossAt(b.to))}`,
        pct(b.rate),
      ]),
    ];
  };
  const ruk = requireFigure(country.incomeTax.bands, 'incomeTax.bands');
  const scotland = requireFigure(uk.takeHomePay.scotlandBands, 'scotlandBands');

  // ---------- National Insurance ----------
  const ni = uk.takeHomePay.nationalInsurance;
  const pt = requireFigure(ni.primaryThreshold, 'ni.primaryThreshold');
  const uel = requireFigure(ni.upperEarningsLimit, 'ni.upperEarningsLimit');

  // ---------- Student loans ----------
  const plans: [string, keyof typeof uk.takeHomePay.studentLoans][] = [
    ['Plan 1', 'plan1'],
    ['Plan 2', 'plan2'],
    ['Plan 4', 'plan4'],
    ['Plan 5', 'plan5'],
    ['Postgraduate Loan', 'postgraduate'],
  ];

  // ---------- Pensions ----------
  const pe = uk.pensions;
  const annualAllowance = requireFigure(pe.annualAllowance, 'pensions.annualAllowance');
  const taperAdjusted = requireFigure(pe.taperAdjustedIncome, 'pensions.taperAdjustedIncome');
  const taperMinimum = requireFigure(pe.taperMinimum, 'pensions.taperMinimum');
  const nonEarnerGross = requireFigure(pe.nonEarnerGrossLimit, 'pensions.nonEarnerGrossLimit');
  const reliefRate = requireFigure(uk.takeHomePay.reliefAtSourceRate, 'reliefAtSourceRate');
  // The annual allowance falls £1 for every £2 of adjusted income over the limit (UkPensionConfig, engine).
  const minimumReachedAt = taperAdjusted + (annualAllowance - taperMinimum) * 2;

  // ---------- Savings ----------
  const sv = uk.savings;
  const psa = sv.personalSavingsAllowance;
  const startingRate = requireFigure(sv.startingRateLimit, 'savings.startingRateLimit');

  // ---------- Stamp Duty Land Tax ----------
  const sd = uk.stampDuty;
  const priceRows = (bands: TaxBand[]): string[][] =>
    bands.map((b, i) => [
      i === 0 ? `Up to ${gbp(b.to ?? 0)}` : b.to === null ? `Over ${gbp(b.from)}` : `${gbp(b.from + 1)} to ${gbp(b.to)}`,
      pct(b.rate),
    ]);
  const ftbMax = requireFigure(sd.firstTimeBuyerMaxPrice, 'stampDuty.firstTimeBuyerMaxPrice');
  const additional = requireFigure(sd.additionalPropertySurcharge, 'stampDuty.additionalPropertySurcharge');
  const additionalMin = requireFigure(sd.additionalPropertyMinPrice, 'stampDuty.additionalPropertyMinPrice');
  const nonResident = requireFigure(sd.nonResidentSurcharge, 'stampDuty.nonResidentSurcharge');
  const nonResidentMin = requireFigure(sd.nonResidentMinPrice, 'stampDuty.nonResidentMinPrice');
  const points = (v: number) => `${f.number(v * 100)} percentage points`;

  // ---------- Inheritance Tax ----------
  const iht = uk.inheritanceTax;
  const rnrb = requireFigure(iht.residenceNilRateBand, 'iht.residenceNilRateBand');
  const rnrbTaper = requireFigure(iht.taperThreshold, 'iht.taperThreshold');
  const rnrbTaperRate = requireFigure(iht.taperRate, 'iht.taperRate');

  // ---------- Redundancy ----------
  const rd = uk.redundancy;
  const capGb = requireFigure(rd.weeklyPayCap.greatBritain, 'redundancy.weeklyPayCap.greatBritain');
  const capNi = requireFigure(rd.weeklyPayCap.northernIreland, 'redundancy.weeklyPayCap.northernIreland');
  const maxYears = requireFigure(rd.maxYearsCounted, 'redundancy.maxYearsCounted');
  const ages = requireFigure(rd.ageBands, 'redundancy.ageBands');
  if (ages.length !== 3) throw new Error(`expected 3 redundancy age bands, got ${ages.length}`);
  const [young, middle, older] = ages as [(typeof ages)[0], (typeof ages)[0], (typeof ages)[0]];
  const maxWeeks = maxYears * Math.max(...ages.map((a) => a.weeksPerYear));
  const weeks = (w: number) => (w === 0.5 ? "half a week's pay" : w === 1 ? "a week's pay" : w === 1.5 ? "one and a half weeks' pay" : `${w} weeks' pay`);
  const effective = f.date(requireFigure(rd.effectiveFrom, 'redundancy.effectiveFrom'));

  return [
    {
      id: 'income-tax',
      heading: 'Income Tax in England, Wales and Northern Ireland',
      intro: `The bands below assume the standard ${gbp(allowance)} Personal Allowance.`,
      tables: [{ columns: ['Band', 'Taxable income', 'Tax rate'], rows: taxRows(ruk, ['Basic rate', 'Higher rate', 'Additional rate']) }],
      notes: [
        `Your Personal Allowance goes down by ${perTwo(taperRate, 'Personal Allowance taper')} of adjusted net income over ${gbp(taperStart)}, so it's zero once your income reaches ${gbp(allowanceGoneAt)}.`,
      ],
      sources: [{ name: 'GOV.UK, Income Tax rates and Personal Allowances', url: `${GOV}/income-tax-rates` }],
      calculator: { slug: 'take-home-pay-calculator', label: 'take-home pay calculator' },
    },
    {
      id: 'scottish-income-tax',
      heading: 'Income Tax in Scotland',
      intro: 'You pay Scottish Income Tax if you live in Scotland. It applies to wages, pensions and most other taxable income.',
      tables: [
        {
          columns: ['Band', 'Taxable income', 'Tax rate'],
          rows: taxRows(scotland, ['Starter rate', 'Basic rate', 'Intermediate rate', 'Higher rate', 'Advanced rate', 'Top rate']),
        },
      ],
      notes: ['Savings interest and dividends are taxed at the same rates as in the rest of the UK.'],
      sources: [{ name: 'GOV.UK, Scottish Income Tax', url: `${GOV}/scottish-income-tax` }],
      calculator: { slug: 'take-home-pay-calculator', label: 'take-home pay calculator' },
    },
    {
      id: 'national-insurance',
      heading: 'National Insurance for employees',
      intro: 'These are the Class 1 rates for most employees (category A), shown as yearly earnings.',
      tables: [
        {
          columns: ['Yearly earnings', 'Employee rate'],
          rows: [
            [`Up to ${gbp(pt)}`, pct(0)],
            [`${gbp(pt + 1)} to ${gbp(uel)}`, pct(requireFigure(ni.mainRate, 'ni.mainRate'))],
            [`Over ${gbp(uel)}`, pct(requireFigure(ni.upperRate, 'ni.upperRate'))],
          ],
        },
      ],
      notes: ['Your employer works it out each pay period, using the weekly or monthly equivalent of these thresholds.'],
      sources: [
        { name: 'GOV.UK, National Insurance rates and categories', url: `${GOV}/national-insurance-rates-letters` },
        { name: `GOV.UK, Rates and thresholds for employers ${country.taxYear}`, url: employerRatesUrl(country.taxYear) },
      ],
      calculator: { slug: 'take-home-pay-calculator', label: 'take-home pay calculator' },
    },
    {
      id: 'student-loans',
      heading: 'Student loan repayment thresholds',
      intro: 'You repay a share of your income above the yearly threshold for your plan, not of all your income.',
      tables: [
        {
          columns: ['Plan', 'Yearly threshold', 'Rate'],
          rows: plans.map(([name, code]) => {
            const plan = requireFigure(uk.takeHomePay.studentLoans[code], `studentLoans.${code}`);
            return [name, gbp(plan.threshold), pct(plan.rate)];
          }),
        },
      ],
      notes: [
        `With a Postgraduate Loan and another plan, you repay ${pct(requireFigure(uk.takeHomePay.studentLoans.postgraduate, 'studentLoans.postgraduate').rate)} of income over the Postgraduate Loan threshold and ${pct(requireFigure(uk.takeHomePay.studentLoans.plan1, 'studentLoans.plan1').rate)} over the lowest threshold of your other plans.`,
      ],
      sources: [
        { name: 'GOV.UK, Repaying your student loan: what you pay', url: `${GOV}/repaying-your-student-loan/what-you-pay` },
        { name: `GOV.UK, Rates and thresholds for employers ${country.taxYear}`, url: employerRatesUrl(country.taxYear) },
      ],
      calculator: { slug: 'student-loan-repayment-calculator', label: 'student loan repayment calculator' },
    },
    {
      id: 'pensions',
      heading: 'Pension allowances',
      intro: 'These limits apply to the total paid into your pensions in the tax year, including by your employer.',
      tables: [
        {
          columns: ['Allowance', 'Amount'],
          rows: [
            ['Annual allowance', gbp(annualAllowance)],
            ['Lowest tapered annual allowance', gbp(taperMinimum)],
            ['Money purchase annual allowance', gbp(requireFigure(pe.moneyPurchaseAnnualAllowance, 'pensions.moneyPurchaseAnnualAllowance'))],
            ['Most you can pay in with no earnings', `${gbp(nonEarnerGross * (1 - reliefRate))} (${gbp(nonEarnerGross)} with relief)`],
            ['Tax relief added at source', pct(reliefRate)],
          ],
        },
      ],
      notes: [
        `The annual allowance is tapered if your threshold income is over ${gbp(requireFigure(pe.taperThresholdIncome, 'pensions.taperThresholdIncome'))} and your adjusted income is over ${gbp(taperAdjusted)}. It falls by £1 for every £2 above ${gbp(taperAdjusted)}, down to ${gbp(taperMinimum)} at ${gbp(minimumReachedAt)}.`,
        'The money purchase annual allowance is the lower limit that applies once you flexibly access a pension, for example by taking cash from a pension pot.',
      ],
      sources: [
        { name: 'GOV.UK, Pension schemes rates and allowances', url: `${GOV}/government/publications/rates-and-allowances-pension-schemes/pension-schemes-rates` },
        { name: 'GOV.UK, Tax on your private pension: annual allowance', url: `${GOV}/tax-on-your-private-pension/annual-allowance` },
        { name: 'GOV.UK, Tax on your private pension: pension tax relief', url: `${GOV}/tax-on-your-private-pension/pension-tax-relief` },
      ],
      calculator: { slug: 'pension-tax-relief-calculator', label: 'pension tax relief calculator' },
    },
    {
      id: 'savings',
      heading: 'ISA and savings allowances',
      intro: 'ISA savings are tax-free. Outside an ISA, these allowances decide how much interest you can earn before tax.',
      tables: [
        {
          columns: ['Allowance', 'Amount'],
          rows: [
            ['ISA allowance', gbp(requireFigure(sv.isaAllowance, 'savings.isaAllowance'))],
            ['Personal Savings Allowance, basic rate', gbp(requireFigure(psa.basic, 'psa.basic'))],
            ['Personal Savings Allowance, higher rate', gbp(requireFigure(psa.higher, 'psa.higher'))],
            ['Personal Savings Allowance, additional rate', gbp(requireFigure(psa.additional, 'psa.additional'))],
            ['Starting rate for savings', `Up to ${gbp(startingRate)}`],
          ],
        },
      ],
      notes: [
        `Every £1 of other income above your Personal Allowance reduces the starting rate for savings by £1, so you get none of it once your other income reaches ${gbp(allowance + startingRate)}.`,
      ],
      sources: [
        { name: 'GOV.UK, Individual Savings Accounts', url: `${GOV}/individual-savings-accounts` },
        { name: 'GOV.UK, Tax on savings interest: how much is tax-free', url: `${GOV}/apply-tax-free-interest-on-savings/how-much-is-tax-free` },
      ],
      calculator: { slug: 'isa-savings-calculator', label: 'ISA savings calculator' },
    },
    {
      id: 'stamp-duty',
      heading: 'Stamp Duty Land Tax in England and Northern Ireland',
      intro: 'You pay each rate only on the part of the price that falls in its band.',
      tables: [
        { heading: 'Standard rates', columns: ['Part of the price', 'Rate'], rows: priceRows(requireFigure(sd.standardBands, 'stampDuty.standardBands')) },
        {
          heading: 'First-time buyers',
          columns: ['Part of the price', 'Rate'],
          rows: priceRows(requireFigure(sd.firstTimeBuyerBands, 'stampDuty.firstTimeBuyerBands')),
        },
      ],
      notes: [
        `First-time buyer relief can't be claimed if the price is over ${gbp(ftbMax)}; the standard rates apply instead.`,
        `If you already own a home, you usually pay ${points(additional)} on top of each rate when you buy another one for ${gbp(additionalMin)} or more. Buyers who aren't UK resident pay ${points(nonResident)} more, also from ${gbp(nonResidentMin)}.`,
      ],
      sources: [
        { name: 'GOV.UK, Stamp Duty Land Tax: residential property rates', url: `${GOV}/stamp-duty-land-tax/residential-property-rates` },
        { name: 'GOV.UK, Buying an additional residential property', url: `${GOV}/guidance/stamp-duty-land-tax-buying-an-additional-residential-property` },
        { name: 'GOV.UK, Rates for non-UK residents', url: `${GOV}/guidance/rates-of-stamp-duty-land-tax-for-non-uk-residents` },
      ],
      calculator: { slug: 'stamp-duty-calculator', label: 'stamp duty calculator' },
    },
    {
      id: 'inheritance-tax',
      heading: 'Inheritance Tax',
      intro: 'Inheritance Tax is charged on the part of an estate above the thresholds.',
      tables: [
        {
          columns: ['Threshold or rate', 'Amount'],
          rows: [
            ['Nil-rate band', gbp(requireFigure(iht.nilRateBand, 'iht.nilRateBand'))],
            ['Residence nil-rate band', gbp(rnrb)],
            ['Rate above the thresholds', pct(requireFigure(iht.standardRate, 'iht.standardRate'))],
            [
              `Rate if ${pct(requireFigure(iht.charityQualifyingShare, 'iht.charityQualifyingShare'))} or more goes to charity`,
              pct(requireFigure(iht.charityReducedRate, 'iht.charityReducedRate')),
            ],
          ],
        },
      ],
      notes: [
        `The residence nil-rate band applies when a home goes to your children or grandchildren. It goes down by ${perTwo(rnrbTaperRate, 'residence band taper')} of estate value over ${gbp(rnrbTaper)}, so it's gone at ${gbp(rnrbTaper + rnrb / rnrbTaperRate)}.`,
        "If you're married or in a civil partnership, any threshold you don't use can be added to your partner's threshold when you die.",
      ],
      sources: [
        { name: 'GOV.UK, Inheritance Tax', url: `${GOV}/inheritance-tax` },
        { name: 'GOV.UK, Inheritance Tax: residence nil-rate band', url: `${GOV}/guidance/inheritance-tax-residence-nil-rate-band` },
      ],
      calculator: { slug: 'inheritance-tax-calculator', label: 'inheritance tax calculator' },
    },
    {
      id: 'redundancy-pay',
      heading: 'Statutory redundancy pay',
      intro: `Employees are normally entitled after ${f.number(requireFigure(rd.minYearsService, 'redundancy.minYearsService'))} years or more with their current employer. Weekly pay is capped when the payment is worked out.`,
      tables: [
        {
          columns: ['Limit', 'Great Britain', 'Northern Ireland'],
          rows: [
            ['Weekly pay cap', gbp(capGb), gbp(capNi)],
            ['Most you can get', gbp(capGb * maxWeeks), gbp(capNi * maxWeeks)],
          ],
        },
      ],
      notes: [
        `For each full year of service, you get ${weeks(young.weeksPerYear)} for years when you were under ${middle.fromAge}, ${weeks(middle.weeksPerYear)} from ${middle.fromAge} to ${older.fromAge - 1}, and ${weeks(older.weeksPerYear)} from ${older.fromAge}. Up to ${maxYears} years count. The Great Britain cap applies to redundancies on or after ${effective}.`,
        `Statutory redundancy pay under ${gbp(requireFigure(rd.taxFreeLimit, 'redundancy.taxFreeLimit'))} is not taxable.`,
      ],
      sources: [
        { name: 'GOV.UK, Redundancy pay', url: `${GOV}/redundant-your-rights/redundancy-pay` },
        { name: 'nidirect, Redundancy pay', url: 'https://www.nidirect.gov.uk/articles/redundancy-pay' },
        { name: 'GOV.UK, Redundancy: tax and National Insurance', url: `${GOV}/redundancy-your-rights/tax-and-national-insurance` },
      ],
      calculator: { slug: 'redundancy-pay-calculator', label: 'redundancy pay calculator' },
    },
  ];
}
