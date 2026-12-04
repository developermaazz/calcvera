import type { CountryConfig, TaxBand } from './types';

// VERIFY: https://www.irs.gov/pub/irs-drop/rp-26-35.pdf, Rev. Proc. 2026-35 section 3.15(1) (2027). Checked 4 Dec 2026.
const SINGLE_STANDARD_DEDUCTION = 16_600;

// VERIFY: https://www.irs.gov/pub/irs-drop/rp-26-35.pdf, Rev. Proc. 2026-35 section 3.01 Table 3, unmarried individuals (2027). Checked 4 Dec 2026.
const SINGLE_BANDS: TaxBand[] = [
  { from: 0, to: 12_800, rate: 0.1 },
  { from: 12_800, to: 52_025, rate: 0.12 },
  { from: 52_025, to: 109_125, rate: 0.22 },
  { from: 109_125, to: 208_325, rate: 0.24 },
  { from: 208_325, to: 264_550, rate: 0.32 },
  { from: 264_550, to: 661_375, rate: 0.35 },
  { from: 661_375, to: null, rate: 0.37 },
];

export const us: CountryConfig = {
  code: 'us',
  name: 'United States',
  shortName: 'US',
  adjective: 'US',
  hreflang: 'en-us',
  locale: 'en-US',
  currency: 'USD',
  currencySymbol: '$',
  taxYear: '2027',
  launched: true,
  detect: {
    timezones: [
      'America/New_York',
      'America/Detroit',
      'America/Kentucky/Louisville',
      'America/Kentucky/Monticello',
      'America/Indiana/Indianapolis',
      'America/Chicago',
      'America/Menominee',
      'America/North_Dakota/Center',
      'America/Denver',
      'America/Boise',
      'America/Phoenix',
      'America/Los_Angeles',
      'America/Anchorage',
      'America/Juneau',
      'America/Sitka',
      'America/Nome',
      'Pacific/Honolulu',
      'America/Puerto_Rico',
    ],
    languages: ['en-US'],
  },
  incomeTax: {
    label: 'Federal income tax, single filer',
    allowance: SINGLE_STANDARD_DEDUCTION,
    allowanceLabel: 'Standard deduction',
    bands: SINGLE_BANDS,
  },
  defaults: {
    loan: { amount: 20_000, aprPercent: 7.5, termYears: 5 },
    creditCard: { balance: 5_000, aprPercent: 21.99, monthlyPayment: 200, targetMonths: 24 },
    // Rate near Freddie Mac’s weekly 30-year average (7.24% on 29 Oct 2026, https://www.freddiemac.com/pmms).
    usMortgage: { homePrice: 400_000, downPayment: 40_000, ratePercent: 7.25, termYears: 30, propertyTaxPercent: 1.1, insurancePerYear: 1_800, pmiPercent: 0.5 },
    heloc: { balance: 50_000, ratePercent: 8, drawYears: 10, repayYears: 20, homeValue: 400_000, mortgageBalance: 250_000, maxCltvPercent: 85 },
    rothIra: { age: 30, retirementAge: 65, currentBalance: 5_000, plannedContribution: 7_500, magi: 75_000, returnPercent: 7 },
    paycheck: { annualSalary: 65_000, hourlyRate: 25, hoursPerWeek: 40, retirementPercent: 5, pretaxBenefits: 75 },
    rentVsBuy: {
      homePrice: 350_000,
      depositPercent: 20,
      mortgageRatePercent: 6.5,
      termYears: 30,
      closingCostsPercent: 3,
      propertyTaxPercent: 1.1,
      insurancePerYear: 1_800,
      maintenancePercent: 1,
      feesPerMonth: 0,
      sellingCostsPercent: 6,
      homeGrowthPercent: 3,
      monthlyRent: 2_000,
      rentGrowthPercent: 3,
      investReturnPercent: 5,
      years: 10,
    },
    compoundInterest: { initialDeposit: 10_000, monthlyDeposit: 200, annualRatePercent: 5, years: 20 },
    savingsGoal: { goal: 20_000, currentSavings: 2_000, ratePercent: 4, years: 3, monthlyDeposit: 400 },
    debtSnowball: {
      debts: [
        { name: 'Medical bill', balance: 900, aprPercent: 0, minimumPayment: 50 },
        { name: 'Store card', balance: 1_800, aprPercent: 29.99, minimumPayment: 55 },
        { name: 'Credit card', balance: 4_500, aprPercent: 24.99, minimumPayment: 120 },
        { name: 'Car loan', balance: 9_000, aprPercent: 7.9, minimumPayment: 285 },
      ],
      extraMonthly: 200,
    },
    personalLoanPayoff: { balance: 12_000, aprPercent: 11.5, monthlyPayment: 350, extraMonthly: 100 },
    autoRefinance: { balance: 18_000, currentAprPercent: 9.9, remainingMonths: 48, newAprPercent: 6.4, newTermMonths: 48, fees: 300 },
    retirementMatch: {
      salary: 75_000,
      contributionPercent: 4,
      matchRatePercent: 50,
      matchCapPercent: 6,
      age: 35,
      currentBalance: 20_000,
      retirementAge: 65,
      returnPercent: 7,
      salaryGrowthPercent: 3,
    },
    usedCarLoan: {
      price: 22_000,
      downPayment: 2_000,
      tradeInValue: 4_000,
      tradeInOwed: 1_500,
      salesTaxPercent: 6,
      fees: 600,
      aprPercent: 9.5,
      termMonths: 60,
    },
  },
  us: {
    federalTax: {
      single: { standardDeduction: SINGLE_STANDARD_DEDUCTION, bands: SINGLE_BANDS },
      // VERIFY: https://www.irs.gov/pub/irs-drop/rp-26-35.pdf, section 3.01 Table 1 and section 3.15(1) (2027). Checked 4 Dec 2026.
      marriedJoint: {
        standardDeduction: 33_200,
        bands: [
          { from: 0, to: 25_600, rate: 0.1 },
          { from: 25_600, to: 104_050, rate: 0.12 },
          { from: 104_050, to: 218_250, rate: 0.22 },
          { from: 218_250, to: 416_650, rate: 0.24 },
          { from: 416_650, to: 529_100, rate: 0.32 },
          { from: 529_100, to: 793_650, rate: 0.35 },
          { from: 793_650, to: null, rate: 0.37 },
        ],
      },
      // VERIFY: https://www.irs.gov/pub/irs-drop/rp-26-35.pdf, section 3.01 Table 4 and section 3.15(1) (2027). Checked 4 Dec 2026.
      marriedSeparate: {
        standardDeduction: 16_600,
        bands: [
          { from: 0, to: 12_800, rate: 0.1 },
          { from: 12_800, to: 52_025, rate: 0.12 },
          { from: 52_025, to: 109_125, rate: 0.22 },
          { from: 109_125, to: 208_325, rate: 0.24 },
          { from: 208_325, to: 264_550, rate: 0.32 },
          { from: 264_550, to: 396_825, rate: 0.35 },
          { from: 396_825, to: null, rate: 0.37 },
        ],
      },
      // VERIFY: https://www.irs.gov/pub/irs-drop/rp-26-35.pdf, section 3.01 Table 2 and section 3.15(1) (2027). Checked 4 Dec 2026.
      headOfHousehold: {
        standardDeduction: 24_925,
        bands: [
          { from: 0, to: 18_250, rate: 0.1 },
          { from: 18_250, to: 69_650, rate: 0.12 },
          { from: 69_650, to: 109_100, rate: 0.22 },
          { from: 109_100, to: 208_300, rate: 0.24 },
          { from: 208_300, to: 264_550, rate: 0.32 },
          { from: 264_550, to: 661_350, rate: 0.35 },
          { from: 661_350, to: null, rate: 0.37 },
        ],
      },
    },
    rothIra: {
      // VERIFY: https://www.irs.gov/pub/irs-drop/n-26-66.pdf, Notice 2026-66 (2027: $7,500 limit, $1,100 catch-up at 50+, both unchanged). Checked 4 Dec 2026.
      contributionLimit: 7_500,
      catchUp: 1_100,
      catchUpAge: 50,
      // VERIFY: same notice (Roth phase-out 2027: $158,000–$173,000 single/head of household; $250,000–$260,000 joint; $0–$10,000 married filing separately). Checked 4 Dec 2026.
      phaseOut: {
        single: { start: 158_000, width: 15_000 },
        marriedJoint: { start: 250_000, width: 10_000 },
        marriedSeparate: { start: 0, width: 10_000 },
      },
      // VERIFY: https://www.irs.gov/publications/p590a, Worksheet 2-2 line 8 (round up to the nearest $10; at least $200). Checked 20 Oct 2026.
      roundTo: 10,
      reducedMinimum: 200,
    },
    payroll: {
      // VERIFY: https://www.irs.gov/pub/irs-dft/p15t--dft.pdf, Publication 15-T (2027) early release draft of 9 Nov 2026, Worksheet 1A line 1g
      // ($12,900 married filing jointly, $8,600 otherwise; unchanged from 2026). Checked 4 Dec 2026.
      withholdingAdjustment: { marriedJoint: 12_900, other: 8_600 },
      // VERIFY: https://www.irs.gov/taxtopics/tc751 (employee 6.2% Social Security, 1.45% Medicare; 0.9% Additional Medicare on wages over $200,000 without regard to filing status). Checked 20 Oct 2026.
      socialSecurityRate: 0.062,
      medicareRate: 0.0145,
      additionalMedicareRate: 0.009,
      additionalMedicareWithholdingThreshold: 200_000,
    },
    selfEmployment: {
      // VERIFY: https://www.irs.gov/pub/irs-pdf/f1040sse.pdf, line 4a (92.35%). Checked 16 Oct 2026.
      netEarningsFactor: 0.9235,
      // VERIFY: https://www.irs.gov/businesses/small-businesses-self-employed/self-employment-tax-social-security-and-medicare-taxes (12.4%). Checked 16 Oct 2026.
      socialSecurityRate: 0.124,
      // VERIFY: same IRS page (2.9%). Checked 16 Oct 2026.
      medicareRate: 0.029,
      // VERIFY: https://www.irs.gov/pub/irs-dft/p15--dft.pdf, Publication 15 (2027) draft ("wage base limit is $192,300"); also
      // https://www.ssa.gov/oact/cola/cbb.html (2027). Checked 4 Dec 2026.
      socialSecurityWageBase: 192_300,
      // VERIFY: https://www.irs.gov/taxtopics/tc560 (0.9%). Checked 16 Oct 2026.
      additionalMedicareRate: 0.009,
      // VERIFY: https://www.irs.gov/taxtopics/tc560 (not indexed). Checked 16 Oct 2026.
      additionalMedicareThreshold: { single: 200_000, marriedJoint: 250_000, marriedSeparate: 125_000, headOfHousehold: 200_000 },
      // VERIFY: https://www.irs.gov/pub/irs-pdf/f1040sse.pdf, line 13 (50%). Checked 16 Oct 2026.
      deductibleShare: 0.5,
      // VERIFY: https://www.irs.gov/pub/irs-pdf/i1040sse.pdf, "Who Must File" ($400). Checked 16 Oct 2026.
      minimumNetEarnings: 400,
    },
    // VERIFY: https://www.irs.gov/pub/irs-dft/p509--dft.pdf, Publication 509 (2027) draft: April 15, June 15 and September 15 are the
    // first three installment dates for 2027. The fourth is normally January 15, 2028, a Saturday; Monday January 17, 2028 is
    // Martin Luther King Jr. Day, so under Pub 509's "Saturday, Sunday, or legal holiday" rule it moves to Tuesday January 18.
    // Recheck all four against the 2027 Form 1040-ES (https://www.irs.gov/pub/irs-pdf/f1040es.pdf) once it's published. Checked 4 Dec 2026.
    estimatedTaxDueDates: ['2027-04-15', '2027-06-15', '2027-09-15', '2028-01-18'],
    qbi: {
      // VERIFY: https://www.irs.gov/newsroom/qualified-business-income-deduction (20%). Checked 16 Oct 2026.
      rate: 0.2,
      // VERIFY: https://www.irs.gov/pub/irs-drop/rp-26-35.pdf, section 3.28(2) ($415 minimum deduction, $1,030 QBI, 2027). Checked 4 Dec 2026.
      minimumDeduction: 415,
      minimumQbi: 1_030,
      // VERIFY: https://www.irs.gov/pub/irs-drop/rp-26-35.pdf, section 3.28(1) (2027). Checked 4 Dec 2026.
      threshold: { single: 208_300, marriedJoint: 416_600, marriedSeparate: 208_325, headOfHousehold: 208_300 },
      phaseInEnd: { single: 283_300, marriedJoint: 566_600, marriedSeparate: 283_325, headOfHousehold: 283_300 },
    },
    retirement: {
      // VERIFY: https://www.irs.gov/pub/irs-drop/n-26-66.pdf (Notice 2026-66, 2027) and
      // https://www.irs.gov/newsroom/401k-limit-increases-to-25500-for-2027-ira-limit-remains-7500 (IR-2026-136). Checked 4 Dec 2026.
      deferralLimit: 25_500,
      catchUp: 8_500,
      catchUpAge60to63: 11_750,
      annualAdditionsLimit: 75_000,
      compensationLimit: 375_000,
    },
    // VERIFY: https://selling-guide.fanniemae.com/sel/b3-6-02/debt-income-ratios (B3-6-02, 04/02/2025). Checked 16 Oct 2026.
    // CFPB notes limits vary by lender and loan type: https://www.consumerfinance.gov/ask-cfpb/what-is-a-debt-to-income-ratio-en-1791/
    dtiReferences: [
      { backEndMax: 0.36, label: 'Fannie Mae’s standard maximum for manually underwritten mortgages' },
      { backEndMax: 0.45, label: 'Fannie Mae’s manual maximum for borrowers who meet its credit score and cash reserve requirements' },
      { backEndMax: 0.5, label: 'Fannie Mae’s maximum for mortgages approved through its automated system' },
    ],
    // VERIFY: https://www.consumerfinance.gov/ask-cfpb/what-is-private-mortgage-insurance-en-122/ (under 20% down) and
    // https://www.consumerfinance.gov/ask-cfpb/when-can-i-remove-private-mortgage-insurance-pmi-from-my-loan-en-202/
    // (request at 80%, automatic at 78% of original value, or the month after the loan’s midpoint). Checked 3 Nov 2026.
    mortgage: { pmiAboveLtv: 0.8, pmiRequestLtv: 0.8, pmiAutoEndLtv: 0.78 },
  },
};
