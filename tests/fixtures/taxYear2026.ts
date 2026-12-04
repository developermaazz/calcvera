import { ca } from '../../src/countries/ca';
import { us } from '../../src/countries/us';
import type { CountryConfig, TaxBand } from '../../src/countries/types';

/*
 * Frozen 2026 figures, copied from src/countries/us.ts and ca.ts before the 2027 update (sources in git history,
 * commit 621a4ce). The outside checks in the engine tests were verified against 2026 sources (IRS Pub 15-T 2026,
 * TaxTips.ca 2026, IRS worksheets), so they keep running on these figures and keep proving the engines. The live
 * 2027 figures are checked against the official 2027 tables in tests/taxYear2027.test.ts.
 * Two provinces are corrected to CRA's 2026 figures: Manitoba's thresholds are $47,000 and $100,000 (T4032MB January 2026),
 * and Newfoundland and Labrador's basic personal amount is $13,094 from 1 January 2026 (T4127 January 2027, What's new).
 */

const SINGLE_BANDS: TaxBand[] = [
  { from: 0, to: 12_400, rate: 0.1 },
  { from: 12_400, to: 50_400, rate: 0.12 },
  { from: 50_400, to: 105_700, rate: 0.22 },
  { from: 105_700, to: 201_775, rate: 0.24 },
  { from: 201_775, to: 256_225, rate: 0.32 },
  { from: 256_225, to: 640_600, rate: 0.35 },
  { from: 640_600, to: null, rate: 0.37 },
];

const usFigures = us.us!;
export const us2026: CountryConfig = {
  ...us,
  taxYear: '2026',
  incomeTax: { ...us.incomeTax, allowance: 16_100, bands: SINGLE_BANDS },
  us: {
    ...usFigures,
    federalTax: {
      single: { standardDeduction: 16_100, bands: SINGLE_BANDS },
      marriedJoint: {
        standardDeduction: 32_200,
        bands: [
          { from: 0, to: 24_800, rate: 0.1 },
          { from: 24_800, to: 100_800, rate: 0.12 },
          { from: 100_800, to: 211_400, rate: 0.22 },
          { from: 211_400, to: 403_550, rate: 0.24 },
          { from: 403_550, to: 512_450, rate: 0.32 },
          { from: 512_450, to: 768_700, rate: 0.35 },
          { from: 768_700, to: null, rate: 0.37 },
        ],
      },
      marriedSeparate: {
        standardDeduction: 16_100,
        bands: [
          { from: 0, to: 12_400, rate: 0.1 },
          { from: 12_400, to: 50_400, rate: 0.12 },
          { from: 50_400, to: 105_700, rate: 0.22 },
          { from: 105_700, to: 201_775, rate: 0.24 },
          { from: 201_775, to: 256_225, rate: 0.32 },
          { from: 256_225, to: 384_350, rate: 0.35 },
          { from: 384_350, to: null, rate: 0.37 },
        ],
      },
      headOfHousehold: {
        standardDeduction: 24_150,
        bands: [
          { from: 0, to: 17_700, rate: 0.1 },
          { from: 17_700, to: 67_450, rate: 0.12 },
          { from: 67_450, to: 105_700, rate: 0.22 },
          { from: 105_700, to: 201_750, rate: 0.24 },
          { from: 201_750, to: 256_200, rate: 0.32 },
          { from: 256_200, to: 640_600, rate: 0.35 },
          { from: 640_600, to: null, rate: 0.37 },
        ],
      },
    },
    rothIra: {
      contributionLimit: 7_500,
      catchUp: 1_100,
      catchUpAge: 50,
      phaseOut: {
        single: { start: 153_000, width: 15_000 },
        marriedJoint: { start: 242_000, width: 10_000 },
        marriedSeparate: { start: 0, width: 10_000 },
      },
      roundTo: 10,
      reducedMinimum: 200,
    },
    selfEmployment: {
      netEarningsFactor: 0.9235,
      socialSecurityRate: 0.124,
      medicareRate: 0.029,
      socialSecurityWageBase: 184_500,
      additionalMedicareRate: 0.009,
      additionalMedicareThreshold: { single: 200_000, marriedJoint: 250_000, marriedSeparate: 125_000, headOfHousehold: 200_000 },
      deductibleShare: 0.5,
      minimumNetEarnings: 400,
    },
    estimatedTaxDueDates: ['2026-04-15', '2026-06-15', '2026-09-15', '2027-01-15'],
    qbi: {
      rate: 0.2,
      minimumDeduction: 400,
      minimumQbi: 1_000,
      threshold: { single: 201_750, marriedJoint: 403_500, marriedSeparate: 201_775, headOfHousehold: 201_750 },
      phaseInEnd: { single: 276_750, marriedJoint: 553_500, marriedSeparate: 276_775, headOfHousehold: 276_750 },
    },
    retirement: {
      deferralLimit: 24_500,
      catchUp: 8_000,
      catchUpAge60to63: 11_250,
      annualAdditionsLimit: 72_000,
      compensationLimit: 360_000,
    },
  },
};

const caFigures = ca.ca!;
export const ca2026: CountryConfig = {
  ...ca,
  taxYear: '2026',
  incomeTax: {
    ...ca.incomeTax,
    allowance: 16_452,
    bands: [
      { from: 0, to: 58_523, rate: 0.14 },
      { from: 58_523, to: 117_045, rate: 0.205 },
      { from: 117_045, to: 181_440, rate: 0.26 },
      { from: 181_440, to: 258_482, rate: 0.29 },
      { from: 258_482, to: null, rate: 0.33 },
    ],
  },
  ca: {
    ...caFigures,
    payroll: {
      cpp: { basicExemption: 3_500, ympe: 74_600, yampe: 85_000, baseRate: 0.0495, firstAdditionalRate: 0.01, secondAdditionalRate: 0.04 },
      ei: { maxInsurableEarnings: 68_900, rate: 0.0163 },
      canadaEmploymentAmount: 1_501,
      ontarioHealthPremium: [
        { from: 20_000, base: 0, rate: 0.06, cap: 300 },
        { from: 36_000, base: 300, rate: 0.06, cap: 450 },
        { from: 48_000, base: 450, rate: 0.25, cap: 600 },
        { from: 72_000, base: 600, rate: 0.25, cap: 750 },
        { from: 200_000, base: 750, rate: 0.25, cap: 900 },
      ],
    },
    registered: {
      tfsaLimit: 7_000,
      rrspDollarLimit: 33_810,
      rrspIncomeRate: 0.18,
    },
    landTransfer: {
      ...caFigures.landTransfer,
      quebec: {
        year: '2026',
        bands: [
          { from: 0, to: 62_900, rate: 0.005 },
          { from: 62_900, to: 315_000, rate: 0.01 },
          { from: 315_000, to: null, rate: 0.015 },
        ],
      },
      montreal: {
        year: '2026',
        bands: [
          { from: 0, to: 62_900, rate: 0.005 },
          { from: 62_900, to: 315_000, rate: 0.01 },
          { from: 315_000, to: 552_300, rate: 0.015 },
          { from: 552_300, to: 1_104_700, rate: 0.02 },
          { from: 1_104_700, to: 2_136_500, rate: 0.025 },
          { from: 2_136_500, to: 3_113_000, rate: 0.035 },
          { from: 3_113_000, to: null, rate: 0.04 },
        ],
      },
    },
    provinces: [
      {
        code: 'AB',
        name: 'Alberta',
        basicPersonalAmount: 22_769,
        bands: [
          { from: 0, to: 61_200, rate: 0.08 },
          { from: 61_200, to: 154_259, rate: 0.1 },
          { from: 154_259, to: 185_111, rate: 0.12 },
          { from: 185_111, to: 246_813, rate: 0.13 },
          { from: 246_813, to: 370_220, rate: 0.14 },
          { from: 370_220, to: null, rate: 0.15 },
        ],
      },
      {
        code: 'BC',
        name: 'British Columbia',
        basicPersonalAmount: 13_216,
        bands: [
          { from: 0, to: 50_363, rate: 0.056 },
          { from: 50_363, to: 100_728, rate: 0.077 },
          { from: 100_728, to: 115_648, rate: 0.105 },
          { from: 115_648, to: 140_430, rate: 0.1229 },
          { from: 140_430, to: 190_405, rate: 0.147 },
          { from: 190_405, to: 265_545, rate: 0.168 },
          { from: 265_545, to: null, rate: 0.205 },
        ],
      },
      {
        code: 'MB',
        name: 'Manitoba',
        basicPersonalAmount: 15_780,
        basicPersonalAmountPhaseOut: { start: 200_000, end: 400_000, minimum: 0 },
        bands: [
          { from: 0, to: 47_000, rate: 0.108 },
          { from: 47_000, to: 100_000, rate: 0.1275 },
          { from: 100_000, to: null, rate: 0.174 },
        ],
      },
      {
        code: 'NB',
        name: 'New Brunswick',
        basicPersonalAmount: 13_664,
        bands: [
          { from: 0, to: 52_333, rate: 0.094 },
          { from: 52_333, to: 104_666, rate: 0.14 },
          { from: 104_666, to: 193_861, rate: 0.16 },
          { from: 193_861, to: null, rate: 0.195 },
        ],
      },
      {
        code: 'NL',
        name: 'Newfoundland and Labrador',
        basicPersonalAmount: 13_094,
        bands: [
          { from: 0, to: 44_678, rate: 0.087 },
          { from: 44_678, to: 89_354, rate: 0.145 },
          { from: 89_354, to: 159_528, rate: 0.158 },
          { from: 159_528, to: 223_340, rate: 0.178 },
          { from: 223_340, to: 285_319, rate: 0.198 },
          { from: 285_319, to: 570_638, rate: 0.208 },
          { from: 570_638, to: 1_141_275, rate: 0.213 },
          { from: 1_141_275, to: null, rate: 0.218 },
        ],
      },
      {
        code: 'NS',
        name: 'Nova Scotia',
        basicPersonalAmount: 11_932,
        bands: [
          { from: 0, to: 30_995, rate: 0.0879 },
          { from: 30_995, to: 61_991, rate: 0.1495 },
          { from: 61_991, to: 97_417, rate: 0.1667 },
          { from: 97_417, to: 157_124, rate: 0.175 },
          { from: 157_124, to: null, rate: 0.21 },
        ],
      },
      {
        code: 'NT',
        name: 'Northwest Territories',
        basicPersonalAmount: 18_198,
        bands: [
          { from: 0, to: 53_003, rate: 0.059 },
          { from: 53_003, to: 106_009, rate: 0.086 },
          { from: 106_009, to: 172_346, rate: 0.122 },
          { from: 172_346, to: null, rate: 0.1405 },
        ],
      },
      {
        code: 'NU',
        name: 'Nunavut',
        basicPersonalAmount: 19_659,
        bands: [
          { from: 0, to: 55_801, rate: 0.04 },
          { from: 55_801, to: 111_602, rate: 0.07 },
          { from: 111_602, to: 181_439, rate: 0.09 },
          { from: 181_439, to: null, rate: 0.115 },
        ],
      },
      {
        code: 'ON',
        name: 'Ontario',
        basicPersonalAmount: 12_989,
        bands: [
          { from: 0, to: 53_891, rate: 0.0505 },
          { from: 53_891, to: 107_785, rate: 0.0915 },
          { from: 107_785, to: 150_000, rate: 0.1116 },
          { from: 150_000, to: 220_000, rate: 0.1216 },
          { from: 220_000, to: null, rate: 0.1316 },
        ],
      },
      {
        code: 'PE',
        name: 'Prince Edward Island',
        basicPersonalAmount: 15_000,
        bands: [
          { from: 0, to: 33_928, rate: 0.095 },
          { from: 33_928, to: 65_820, rate: 0.1347 },
          { from: 65_820, to: 106_890, rate: 0.166 },
          { from: 106_890, to: 142_520, rate: 0.1762 },
          { from: 142_520, to: 200_000, rate: 0.19 },
          { from: 200_000, to: null, rate: 0.2 },
        ],
      },
      {
        code: 'QC',
        name: 'Quebec',
        basicPersonalAmount: 18_952,
        bands: [
          { from: 0, to: 54_345, rate: 0.14 },
          { from: 54_345, to: 108_680, rate: 0.19 },
          { from: 108_680, to: 132_245, rate: 0.24 },
          { from: 132_245, to: null, rate: 0.2575 },
        ],
      },
      {
        code: 'SK',
        name: 'Saskatchewan',
        basicPersonalAmount: 20_381,
        bands: [
          { from: 0, to: 54_532, rate: 0.105 },
          { from: 54_532, to: 155_805, rate: 0.125 },
          { from: 155_805, to: null, rate: 0.145 },
        ],
      },
      {
        code: 'YT',
        name: 'Yukon',
        basicPersonalAmount: 16_452,
        basicPersonalAmountPhaseOut: { start: 181_440, end: 258_482, minimum: 14_829 },
        bands: [
          { from: 0, to: 58_523, rate: 0.064 },
          { from: 58_523, to: 117_045, rate: 0.09 },
          { from: 117_045, to: 181_440, rate: 0.109 },
          { from: 181_440, to: 500_000, rate: 0.128 },
          { from: 500_000, to: null, rate: 0.15 },
        ],
      },
    ],
    extras: {
      basicPersonalAmountMinimum: 14_829,
      quebecAbatement: 0.165,
      ontarioSurtax: { firstThreshold: 5_818, firstRate: 0.2, secondThreshold: 7_446, secondRate: 0.36 },
    },
  },
};
