import { describe, expect, it } from 'vitest';
import { caTaxParamsByProvince } from '../src/calculators/caTax';
import { rrspTfsaRates, type RrspTfsaFormInput } from '../src/calculators/rrspVsTfsa/model';
import { requireFigure } from '../src/countries';
import { ca } from '../src/countries/ca';
import type { TaxBand, UsFilingStatus } from '../src/countries/types';
import { us } from '../src/countries/us';
import { caIncomeTax } from '../src/engines/caIncomeTax';
import { calculateCaLandTransfer } from '../src/engines/caLandTransfer';
import { calculateCaTakeHome, type CaTakeHomeParams } from '../src/engines/caTakeHome';
import { calculatePaycheck, type PaycheckInput, type PaycheckParams } from '../src/engines/paycheck';
import { calculateRetirementMatch, matchForYear, type RetirementLimits } from '../src/engines/retirementMatch';
import { calculateRothIra, rothLimit, type RothInput, type RothParams } from '../src/engines/rothIra';
import { calculateRrspVsTfsa } from '../src/engines/rrspVsTfsa';
import { calculateSelfEmploymentTax, type SelfEmploymentTaxInput, type SelfEmploymentTaxParams } from '../src/engines/selfEmploymentTax';
import { taxOnBands } from '../src/engines/tax';

/*
 * The live 2027 figures in src/countries/us.ts and ca.ts, checked against numbers the official 2027 publications print
 * themselves (not just the inputs copied from them):
 *   US: Rev. Proc. 2026-35 (tax on each bracket threshold, section 3.01), Notice 2026-66, Publication 15 (2027) draft
 *       ($192,300 wage base; maximum Social Security tax $11,922.60), Publication 15-T (2027) draft Worksheet 1A.
 *   Canada: CRA T4127 January 2027 (constants K and KP in Table 8.1, maximum CPP and EI contributions in tables 8.3–8.7),
 *       Montréal's 2027 example (tests/engines/caLandTransfer.test.ts).
 * Then the worked examples in the 2027 US and Canadian guides, from the same engines and figures.
 * The engines' outside checks against 2026 calculators run on the frozen 2026 figures in tests/fixtures/taxYear2026.ts.
 */

const cents = (x: number) => Math.round(x * 100) / 100;

const u = requireFigure(us.us, 'us');
const statuses: UsFilingStatus[] = ['single', 'marriedJoint', 'marriedSeparate', 'headOfHousehold'];

const pay = u.payroll;
const P: PaycheckParams = {
  bands: Object.fromEntries(statuses.map((s) => [s, requireFigure(u.federalTax[s].bands, s)])) as PaycheckParams['bands'],
  standardDeduction: Object.fromEntries(statuses.map((s) => [s, requireFigure(u.federalTax[s].standardDeduction, s)])) as PaycheckParams['standardDeduction'],
  withholdingAdjustment: { marriedJoint: requireFigure(pay.withholdingAdjustment.marriedJoint, 'a'), other: requireFigure(pay.withholdingAdjustment.other, 'b') },
  socialSecurityRate: requireFigure(pay.socialSecurityRate, 'c'),
  socialSecurityWageBase: requireFigure(u.selfEmployment.socialSecurityWageBase, 'd'),
  medicareRate: requireFigure(pay.medicareRate, 'e'),
  additionalMedicareRate: requireFigure(pay.additionalMedicareRate, 'f'),
  additionalMedicareThreshold: requireFigure(pay.additionalMedicareWithholdingThreshold, 'g'),
};
const job: PaycheckInput = {
  payType: 'salary',
  annualSalary: 65_000,
  hourlyRate: 0,
  hoursPerWeek: 40,
  frequency: 'biweekly',
  status: 'single',
  multipleJobs: false,
  dependentsCredit: 0,
  otherIncome: 0,
  deductions: 0,
  extraWithholding: 0,
  retirementPercent: 0,
  pretaxBenefits: 0,
  stateTaxPercent: 0,
};

const se = u.selfEmployment;
const seParams = (s: UsFilingStatus): SelfEmploymentTaxParams => ({
  bands: requireFigure(u.federalTax[s].bands, 'bands'),
  standardDeduction: requireFigure(u.federalTax[s].standardDeduction, 'std'),
  netEarningsFactor: requireFigure(se.netEarningsFactor, 'factor'),
  socialSecurityRate: requireFigure(se.socialSecurityRate, 'ss'),
  medicareRate: requireFigure(se.medicareRate, 'med'),
  socialSecurityWageBase: requireFigure(se.socialSecurityWageBase, 'base'),
  additionalMedicareRate: requireFigure(se.additionalMedicareRate, 'addl'),
  additionalMedicareThreshold: requireFigure(se.additionalMedicareThreshold[s], 'addlThreshold'),
  deductibleShare: requireFigure(se.deductibleShare, 'half'),
  minimumNetEarnings: requireFigure(se.minimumNetEarnings, 'min'),
  qbi: {
    rate: requireFigure(u.qbi.rate, 'qbi'),
    minimumDeduction: requireFigure(u.qbi.minimumDeduction, 'qbiMin'),
    minimumQbi: requireFigure(u.qbi.minimumQbi, 'qbiMinQbi'),
    threshold: requireFigure(u.qbi.threshold[s], 'qbiThreshold'),
    phaseInEnd: requireFigure(u.qbi.phaseInEnd[s], 'qbiEnd'),
  },
});
const seBase: SelfEmploymentTaxInput = { netSelfEmployment: 60_000, filingStatus: 'single', wages: 0, otherIncome: 0, deduction: 'standard', itemizedAmount: 0, taxWithheld: 0 };

const ret = u.retirement;
const limits: RetirementLimits = {
  deferralLimit: requireFigure(ret.deferralLimit, 'def'),
  catchUp: requireFigure(ret.catchUp, 'cu'),
  catchUpAge60to63: requireFigure(ret.catchUpAge60to63, 'cu6063'),
  annualAdditionsLimit: requireFigure(ret.annualAdditionsLimit, 'add'),
  compensationLimit: requireFigure(ret.compensationLimit, 'comp'),
};

const rc = u.rothIra;
const RP: RothParams = {
  contributionLimit: requireFigure(rc.contributionLimit, 'a'),
  catchUp: requireFigure(rc.catchUp, 'b'),
  catchUpAge: requireFigure(rc.catchUpAge, 'c'),
  phaseOut: {
    single: { start: requireFigure(rc.phaseOut.single.start, 'd'), width: requireFigure(rc.phaseOut.single.width, 'e') },
    marriedJoint: { start: requireFigure(rc.phaseOut.marriedJoint.start, 'f'), width: requireFigure(rc.phaseOut.marriedJoint.width, 'g') },
    marriedSeparate: { start: requireFigure(rc.phaseOut.marriedSeparate.start, 'h'), width: requireFigure(rc.phaseOut.marriedSeparate.width, 'i') },
  },
  roundTo: requireFigure(rc.roundTo, 'j'),
  reducedMinimum: requireFigure(rc.reducedMinimum, 'k'),
};

describe('US 2027', () => {
  it('tax on each bracket threshold matches Rev. Proc. 2026-35, section 3.01', () => {
    // [taxable income, "The Tax Is"] at the top of each bracket from 10% to 35%.
    const printed: Record<UsFilingStatus, [number, number][]> = {
      marriedJoint: [[25_600, 2_560], [104_050, 11_974], [218_250, 37_098], [416_650, 84_714], [529_100, 120_698], [793_650, 213_290.5]],
      headOfHousehold: [[18_250, 1_825], [69_650, 7_993], [109_100, 16_672], [208_300, 40_480], [264_550, 58_480], [661_350, 197_360]],
      single: [[12_800, 1_280], [52_025, 5_987], [109_125, 18_549], [208_325, 42_357], [264_550, 60_349], [661_375, 199_237.75]],
      marriedSeparate: [[12_800, 1_280], [52_025, 5_987], [109_125, 18_549], [208_325, 42_357], [264_550, 60_349], [396_825, 106_645.25]],
    };
    for (const s of statuses) {
      const bands = requireFigure(u.federalTax[s].bands, s);
      for (const [income, tax] of printed[s]) expect(taxOnBands(income, bands)).toBeCloseTo(tax, 6);
    }
    expect(statuses.map((s) => u.federalTax[s].standardDeduction)).toEqual([16_600, 33_200, 16_600, 24_925]);
  });

  it('paycheck: $65,000 single, biweekly (Pub 15-T 2027 Worksheet 1A)', () => {
    // Adjusted annual wage 65,000 − 8,600 = 56,400. The single schedule's 0% band ends at 16,600 − 8,600 = 8,000 and the
    // 10% band at 8,000 + 12,800 = 20,800, so 1,280 + 12% × (56,400 − 20,800) = 5,552 a year.
    const r = calculatePaycheck(job, P);
    expect(r.annual.federalIncomeTax).toBeCloseTo(5_552, 8);
    expect(r.perPaycheck.federalIncomeTax).toBeCloseTo(5_552 / 26, 10);
    expect(r.perPaycheck.socialSecurity).toBeCloseTo(155, 10);
  });

  it('Social Security stops at the $192,300 wage base (maximum $11,922.60, Pub 15 2027 draft)', () => {
    const r = calculatePaycheck({ ...job, annualSalary: 250_000 }, P);
    expect(r.annual.socialSecurity).toBeCloseTo(11_922.6, 6);
  });

  it('self-employment tax: 12.4% stops at $192,300; the minimum QBI deduction is $415 from $1,030 of QBI', () => {
    // Net earnings 250,000 × 92.35% = 230,875: 12.4% × 192,300 + 2.9% × 230,875 = 23,845.20 + 6,695.375.
    expect(calculateSelfEmploymentTax({ ...seBase, netSelfEmployment: 250_000 }, seParams('single')).selfEmploymentTax).toBeCloseTo(30_540.575, 6);
    // $1,500 of profit and $20,000 of other income: QBI is about $1,394, and 20% of it is under $415.
    expect(calculateSelfEmploymentTax({ ...seBase, netSelfEmployment: 1_500, otherIncome: 20_000 }, seParams('single')).qbiDeduction).toBe(415);
    expect(u.estimatedTaxDueDates).toEqual(['2027-04-15', '2027-06-15', '2027-09-15', '2028-01-18']);
  });

  it('401(k) limits (Notice 2026-66)', () => {
    expect(matchForYear(300_000, 20, 50, 6, 45, limits).employee).toBe(25_500);
    expect(matchForYear(300_000, 20, 50, 6, 55, limits).employee).toBe(34_000);
    // Age 61: 25,500 + 11,750; a 100% match on 5% of pay capped at $375,000.
    const y = matchForYear(400_000, 10, 100, 5, 61, limits);
    expect(y.employee).toBe(37_250);
    expect(y.match).toBe(18_750);
    expect(matchForYear(375_000, 10, 200, 10, 40, limits).match).toBe(75_000 - 25_500);
  });

  it('Roth IRA limit and phase-out (Notice 2026-66)', () => {
    expect(rothLimit(35, 'single', 158_000, 200_000, RP).allowed).toBe(7_500);
    expect(rothLimit(35, 'single', 165_500, 200_000, RP).allowed).toBe(3_750);
    expect(rothLimit(35, 'headOfHousehold', 173_000, 200_000, RP).allowed).toBe(0);
    expect(rothLimit(55, 'marriedJoint', 255_000, 300_000, RP).allowed).toBe(4_300);
    expect(rothLimit(35, 'marriedJoint', 260_000, 300_000, RP).allowed).toBe(0);
  });
});

describe('guide figures (src/content/guides/us/paycheck-calculator.md)', () => {
  const run = (x: Partial<PaycheckInput>) => calculatePaycheck({ ...job, retirementPercent: 5, pretaxBenefits: 75, ...x }, P);

  it('the example and its variations', () => {
    const r = run({});
    expect(cents(r.perPaycheck.federalIncomeTax)).toBe(189.54);
    expect(cents(r.perPaycheck.socialSecurity)).toBe(150.35);
    expect(cents(r.perPaycheck.medicare)).toBe(35.16);
    expect(cents(r.perPaycheck.takeHome)).toBe(1_924.95);
    expect(cents(r.annual.takeHome)).toBe(50_048.68);
    expect(cents(r.annual.federalIncomeTax)).toBe(4_928);
    const mfj = run({ status: 'marriedJoint' });
    expect([cents(mfj.perPaycheck.federalIncomeTax), cents(mfj.perPaycheck.takeHome)]).toEqual([103.08, 2_011.41]);
    const hoh = run({ status: 'headOfHousehold' });
    expect([cents(hoh.perPaycheck.federalIncomeTax), cents(hoh.perPaycheck.takeHome)]).toEqual([146.92, 1_967.56]);
    const step2 = run({ multipleJobs: true });
    expect([cents(step2.perPaycheck.federalIncomeTax), cents(step2.perPaycheck.takeHome)]).toEqual([330.8, 1_783.69]);
    expect(cents(run({ dependentsCredit: 2_200 }).perPaycheck.federalIncomeTax)).toBe(104.92);
    const state = run({ stateTaxPercent: 5 });
    expect([cents(state.perPaycheck.stateTax), cents(state.perPaycheck.takeHome)]).toEqual([115, 1_809.95]);
    expect(cents(r.perPaycheck.takeHome - run({ retirementPercent: 10 }).perPaycheck.takeHome)).toBe(110);
  });
});

describe('guide figures (src/content/guides/us/quarterly-estimated-tax-calculator.md)', () => {
  it('$60,000 of freelance profit, and a side business with wages', () => {
    const r = calculateSelfEmploymentTax(seBase, seParams('single'));
    expect(cents(r.selfEmploymentTax)).toBe(8_477.73);
    expect(cents(r.deductibleSeTax)).toBe(4_238.87);
    expect(cents(r.adjustedGrossIncome)).toBe(55_761.14);
    expect(cents(r.qbiDeduction)).toBe(7_832.23);
    expect(cents(r.taxableIncome)).toBe(31_328.91);
    expect(cents(r.incomeTax)).toBe(3_503.47);
    expect(cents(r.totalTax)).toBe(11_981.2);
    expect(cents(r.quarterlyPayment)).toBe(2_995.3);
    const side = calculateSelfEmploymentTax({ ...seBase, netSelfEmployment: 30_000, wages: 40_000, taxWithheld: 3_000 }, seParams('single'));
    expect([cents(side.totalTax), cents(side.quarterlyPayment)]).toEqual([9_467.4, 1_616.85]);
  });
});

describe('guide figures (src/content/guides/us/roth-ira-calculator.md)', () => {
  const base: RothInput = { age: 30, retirementAge: 65, currentBalance: 5_000, plannedContribution: 7_500, status: 'single', magi: 75_000, compensation: 75_000, returnPercent: 7 };
  const run = (x: Partial<RothInput>) => calculateRothIra({ ...base, ...x }, RP);

  it('balances by starting age and return, and the $165,000 limit', () => {
    const r = run({});
    expect([Math.round(r.balance), Math.round(r.growth), r.totalContributions]).toEqual([1_123_016, 855_516, 262_500]);
    expect([Math.round(run({ age: 20 }).balance), Math.round(run({ age: 20 }).growth)]).toEqual([2_316_051, 1_973_551]);
    expect([Math.round(run({ age: 40 }).balance), Math.round(run({ age: 40 }).growth)]).toEqual([516_538, 324_038]);
    expect(Math.round(run({ returnPercent: 5 }).balance)).toBe(720_369);
    expect(rothLimit(30, 'single', 165_000, 165_000, RP).allowed).toBe(4_000);
    expect(rothLimit(50, 'single', 165_000, 165_000, RP).allowed).toBe(4_590);
    expect(Math.round(run({ magi: 165_000, compensation: 165_000 }).balance)).toBe(639_150);
  });
});

describe('guide figures (src/content/guides/us/401k-match-calculator.md)', () => {
  it('$75,000 with a 50% match up to 6%', () => {
    const at = (contributionPercent: number) =>
      calculateRetirementMatch(
        { salary: 75_000, contributionPercent, matchRatePercent: 50, matchCapPercent: 6, age: 35, currentBalance: 20_000, retirementAge: 65, returnPercent: 7, salaryGrowthPercent: 3 },
        limits,
      );
    expect(at(4).missedMatch).toBe(750);
    expect(Math.round(at(4).balance)).toBe(754_043);
    expect(Math.round(at(6).balance)).toBe(1_054_942);
  });
});

const c = requireFigure(ca.ca, 'ca');
const byProv = caTaxParamsByProvince(ca);
const { ontarioHealthPremium, ...payroll } = c.payroll;
const caParams = (code: string): CaTakeHomeParams => ({ tax: byProv[code]!, payroll, ontarioHealthPremium: code === 'ON' ? ontarioHealthPremium : undefined });
const takeHome = (code: string, income: number, rrspDeduction = 0) => calculateCaTakeHome({ income, rrspDeduction }, caParams(code));

describe('Canada 2027 (CRA T4127 January 2027)', () => {
  it('every federal and provincial bracket gives the constant K or KP printed in Table 8.1', () => {
    const printed: Record<string, number[]> = {
      federal: [0, 3_903, 10_508, 16_092, 26_701],
      AB: [0, 1_248, 4_395, 6_283, 8_801, 12_577],
      BC: [0, 1_058, 3_878, 5_948, 9_332, 13_331, 23_156],
      MB: [0, 917, 5_567],
      NB: [0, 2_470, 4_618, 11_579],
      NL: [0, 2_677, 3_877, 7_173, 11_787, 14_734, 17_681, 23_576],
      NS: [0, 1_976, 3_080, 3_917, 9_608],
      NT: [0, 1_468, 5_384, 8_655],
      NU: [0, 1_718, 4_008, 8_662],
      ON: [0, 2_256, 4_468, 5_968, 8_168],
      PE: [0, 1_347, 3_407, 4_497, 6_464, 8_464],
      SK: [0, 1_119, 4_316],
      YT: [0, 1_561, 3_843, 7_380, 18_380],
    };
    // K for a bracket = the previous K + (this rate − the previous rate) × the bracket's lower threshold. Rates are
    // counted in basis points so that halves (Manitoba: 5,566.5) round the way CRA's do.
    const bp = (rate: number) => Math.round(rate * 10_000);
    const constants = (bands: TaxBand[]) => {
      let k = 0;
      return bands.map((b, i) => Math.round((k += i === 0 ? 0 : ((bp(b.rate) - bp(bands[i - 1]!.rate)) * b.from) / 10_000)));
    };
    expect(constants(ca.incomeTax.bands)).toEqual(printed.federal);
    for (const p of c.provinces.filter((x) => x.code !== 'QC')) expect([p.code, constants(requireFigure(p.bands, p.code))]).toEqual([p.code, printed[p.code]]);
  });

  it('CPP and EI maximums match tables 8.3–8.7, with the base CPP rate cut to 4.75%', () => {
    const r = takeHome('ON', 200_000);
    expect(r.cppBase).toBeCloseTo(3_477, 6);
    expect(r.cppEnhanced).toBeCloseTo(732, 6);
    expect(r.cpp2).toBeCloseTo(428, 6);
    expect(r.ei).toBeCloseTo(1_161.12, 6);
  });

  it('basic personal amounts, Ontario surtax and registered plan limits', () => {
    expect(ca.incomeTax.allowance).toBe(16_879);
    expect(c.extras.basicPersonalAmountMinimum).toBe(15_214);
    expect(c.extras.ontarioSurtax).toMatchObject({ firstThreshold: 5_940, secondThreshold: 7_603 });
    expect(c.registered).toMatchObject({ tfsaLimit: 7_500, rrspDollarLimit: 35_390 });
  });
});

describe('guide figures (src/content/guides/ca/income-tax-calculator.md)', () => {
  it('$80,000 in Ontario and other provinces', () => {
    const r = takeHome('ON', 80_000);
    expect([r.cppBase + r.cppEnhanced, r.cpp2, cents(r.ei)]).toEqual([4_209, 132, 1_161.12]);
    expect([r.taxableIncome, r.cppEnhanced + r.cpp2]).toEqual([79_136, 864]);
    expect([cents(r.federalTax), cents(r.provincialTax), cents(r.incomeTax)]).toEqual([9_092.02, 4_831.1, 13_923.12]);
    expect([cents(r.cppTotal + r.ei), cents(r.takeHome), cents(r.takeHome / 12)]).toEqual([5_502.12, 60_574.76, 5_047.9]);
    expect([cents(r.marginalRate), cents(r.averageRate)]).toEqual([29.65, 17.4]);
    const row = (code: string) => {
      const x = takeHome(code, 80_000);
      return [cents(x.provincialTax), cents(x.incomeTax), cents(x.takeHome)];
    };
    expect(row('BC')).toEqual([4_036.02, 13_128.04, 61_369.84]);
    expect(row('AB')).toEqual([4_436.07, 13_528.09, 60_969.79]);
    expect(row('MB')).toEqual([6_968.18, 16_060.21, 58_437.67]);
    expect(row('NS')).toEqual([8_619.04, 17_711.06, 56_786.82]);
    expect([50_000, 100_000, 150_000].map((i) => cents(takeHome('ON', i).takeHome))).toEqual([40_295.15, 74_436.53, 104_881.87]);
    expect(cents(r.incomeTax - takeHome('ON', 80_000, 10_000).incomeTax)).toBe(3_115);
  });
});

describe('guide figures (src/content/guides/ca/rrsp-vs-tfsa-calculator.md)', () => {
  const compare = (province: string, income: number, retirementIncome: number, contribution = 5_000) => {
    const input = { province, income, retirementIncome, contribution, years: 25, returnPercent: 6 } as RrspTfsaFormInput;
    const rates = rrspTfsaRates(input, caParams(province));
    const r = calculateRrspVsTfsa({ contribution, years: 25, returnPercent: 6, rateNow: rates.now, rateLater: rates.later });
    return { now: cents(rates.now * 100), later: cents(rates.later * 100), r };
  };

  it('the Ontario example and the table', () => {
    const on = compare('ON', 80_000, 50_000);
    expect([on.now, on.later, cents(on.r.refund)]).toEqual([29.65, 19.05, 1_482.5]);
    expect([cents(on.r.rrspValue), cents(on.r.rrspAfterTax), cents(on.r.tfsaDeposit), cents(on.r.tfsaValue)]).toEqual([290_781.91, 235_387.96, 3_517.5, 204_565.08]);
    expect(cents(on.r.difference)).toBe(30_822.88);
    const low = compare('ON', 50_000, 50_000);
    expect([low.now, cents(low.r.difference)]).toEqual([22.05, 8_723.46]);
    expect(compare('ON', 80_000, 90_000).r.winner).toBe('same');
    const high = compare('ON', 120_000, 50_000, 10_000);
    expect([high.now, high.later, cents(high.r.difference)]).toEqual([34.64, 19.05, 90_643.39]);
    const bc = compare('BC', 80_000, 50_000);
    expect([bc.now, bc.later, cents(bc.r.difference)]).toEqual([28.2, 19.6, 25_007.24]);
  });
});

describe('guide figures (src/content/guides/ca/fhsa-calculator.md)', () => {
  it('refund per $8,000 by province', () => {
    const refund = (code: string, income: number) => cents(caIncomeTax(income, byProv[code]!).total - caIncomeTax(income - 8_000, byProv[code]!).total);
    expect(refund('BC', 60_000)).toBe(1_736);
    expect(refund('ON', 80_000)).toBe(2_372);
    expect(refund('AB', 120_000)).toBe(2_440);
    // Quebec's provincial figures are still 2026's (see src/countries/ca.ts).
    expect(refund('QC', 80_000)).toBe(2_889.4);
  });
});

describe('guide figures (src/content/guides/ca/land-transfer-tax-calculator.md)', () => {
  it('Quebec and Montréal on $700,000', () => {
    const run = (inCity: boolean) =>
      calculateCaLandTransfer({ province: 'QC', price: 700_000, assessedValue: 0, firstTimeBuyer: false, newBuild: false, inCity, municipalRatePercent: 1.5 }, c.landTransfer).total;
    expect(run(false)).toBeCloseTo(8_565, 6);
    expect(run(true)).toBeCloseTo(9_303.5, 6);
  });
});
