import { DEFAULT_GLOBALS } from '../engine.js';
import { evaluatePlan, optimise, parseArgs } from './optimize_net_worth.js';

const cfg = parseArgs([
  '--max-buys', '6',
  '--beam', '160',
  '--candidate-limit', '3200',
  '--actions-per-state', '1200',
  '--time-limit-minutes', '20',
  '--asset-types', 'property,stock,development',
  '--min-price', '500000',
  '--max-price', '1800000',
  '--step-price', '100000',
  '--min-stock-amount', '25000',
  '--max-stock-amount', '400000',
  '--stock-step', '25000',
  '--funding-step-pct', '25',
  '--start-year', '2028',
  '--end-year', '2047',
  '--deposit-pcts', '20,25,30',
  '--ownership-pcts', '50,100,0',
  '--property-profiles', 'balanced,land,yield',
  '--development-wait-years', '2,4,6',
  '--min-cash-buffer', '88000',
  '--best-json', 'artifacts/optimizer_forced_2027_property_latest.json',
  '--best-jsonl', 'artifacts/optimizer_forced_2027_property_progress.jsonl',
  '--debug',
]);

cfg.scenarioName = 'Forced $700k property in 2027; Ria has no salary in 2028';
cfg.forcedProperty = {
  year: 2027,
  requestedTiming: 'beginning-of-year',
  annualModelTiming: 'end-year',
  openingFundingPrecheck: true,
  price: 700000,
  annualRent: 650 * 52,
  growthPct: 5,
  growthMode: 'fixed',
};
cfg.incomeChange = { primaryApplicant: 'Ria', zeroIncomeYears: [2028], resumesWithNormalGrowth: 2029 };
cfg.cashBuffer = { baseYear: 2026, baseAmount: 88000, inflationPct: 2.5 };
cfg.temporaryCashBufferDip = { allowedYears: [2028], fullBufferRestoredFrom: 2029 };
cfg.mortgageAssessment = 'hybrid-ing';

const globals = {
  ...DEFAULT_GLOBALS,
  serviceabilityMode: 'hybrid-ing',
  minCashBuffer: 88000,
  cashBufferInflationPct: 2.5,
  creditCardLimit: 10000,
  primaryIncomeCeasesYear: null,
  primaryZeroIncomeYears: [2028],
  temporaryCashBufferDipYears: [2028],
};

const ownerPresets = [
  { owner: 'partner', primaryOwnershipPct: 0 },
  { owner: 'joint', primaryOwnershipPct: 50 },
  { owner: 'primary', primaryOwnershipPct: 100 },
];
// At the opening of 2027, the 50/50 structure fits both the inflation-adjusted
// cash reserve and available PPOR equity. The annual engine settles actions at
// year-end, so this precheck prevents it from selecting funding that only
// becomes feasible after receiving the rest of 2027's surplus and PPOR growth.
const fundingPresets = [50];
const initialPlans = fundingPresets.flatMap(cashFundingPct => ownerPresets.map(ownership => [{
  id: `forced-2027-property-${cashFundingPct}-${ownership.primaryOwnershipPct}`,
  name: 'Forced 2027 $700k property at $650/week and 5% growth',
  type: 'property',
  subtype: 'established',
  year: 2027,
  price: 700000,
  depositPct: 20,
  depositSource: 'mixed',
  cashFundingPct,
  annualRent: 650 * 52,
  yieldPct: (650 * 52 / 700000) * 100,
  rentGrowthPct: 4.5,
  growthMode: 'fixed',
  growthPct: 5,
  interestPct: 6.3,
  postcode: globals.defaultInvestmentPostcode,
  developable: false,
  ...ownership,
}]));

const result = optimise(globals, cfg, { initialPlans });
const audited = evaluatePlan(globals, result.best.plan);
const final = audited.sim.yearRows.at(-1);
const forced = result.best.plan[0];
console.log(JSON.stringify({
  scenarioName: cfg.scenarioName,
  evaluations: result.evaluations,
  elapsedSeconds: result.elapsedSeconds,
  complete: result.complete,
  exact: result.exact,
  stopReason: result.stopReason,
  finalNetWorth: Math.round(final.netWorth),
  finalDebt: Math.round(final.totalDebt),
  finalCash: Math.round(final.cash),
  minimumCash: Math.round(Math.min(...audited.sim.yearRows.map(row => row.cash))),
  forcedPropertySelection: {
    cashFundingPct: forced.cashFundingPct,
    primaryOwnershipPct: forced.primaryOwnershipPct,
    annualRent: forced.annualRent,
    growthPct: forced.growthPct,
  },
  plan: result.best.plan,
  scenarioUrl: result.url,
}, null, 2));
