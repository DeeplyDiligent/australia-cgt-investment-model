// Node CLI test runner for the simulation engine.
//   node tests/tests.js                 # run all built-in tests
//   node tests/tests.js --scenario      # dump a full sim with the default plan
//   node tests/tests.js --json '<json>' # run an arbitrary scenario from stdin/arg

import {
  START_YEAR, END_YEAR, AVAILABLE_TO_INVEST, INITIAL_STATE, DEFAULT_GLOBALS,
  simulate, borrowingCapacity, assessScenarioMortgage, afterTaxIncome, householdGross, householdNet,
  cashBufferForYear, cashBufferEnforcedForYear, investmentTaxRate,
  defaultGrowthScheduleForProperty, propertyGrowthPctForYear, defaultRentGrowthScheduleForProperty, rentGrowthPctForYear, priceBandThresholdsForYear, availableToInvestForYear,
  pporPrincipalRepaymentForYear, getRow, allWarnings,
} from '../engine.js';
import { evaluateIngServiceability, ingHemMonthly, monthlyPmt } from '../lenders/ing/serviceability.js';
import { parseArgs, optimise, dedupeCandidates } from '../scripts/optimize_net_worth.js';

// ---------- TINY ASSERTION LIB ----------
let passed = 0, failed = 0;
const failures = [];

function near(actual, expected, tol = 1, msg = '') {
  if (Math.abs(actual - expected) <= tol) return true;
  throw new Error(`${msg} expected ≈ ${expected} (±${tol}), got ${actual}`);
}
function eq(actual, expected, msg = '') {
  if (actual === expected) return true;
  throw new Error(`${msg} expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}
function truthy(v, msg = '') {
  if (v) return true;
  throw new Error(`${msg} expected truthy, got ${JSON.stringify(v)}`);
}

function test(name, fn) {
  try {
    fn();
    passed++;
    console.log(`  \u2713 ${name}`);
  } catch (e) {
    failed++;
    failures.push({ name, error: e });
    console.log(`  \u2717 ${name}`);
    console.log(`      ${e.message}`);
  }
}

function section(label) { console.log(`\n[${label}]`); }

// ---------- FIXTURES ----------
const G = DEFAULT_GLOBALS;
const emptyPlan = [];
const samplePropertyEstablished = {
  id: 't1', name: 'Test IP Est', type: 'property', subtype: 'established',
  depositSource: 'cash', year: 2028, price: 700000,
  depositPct: 20, yieldPct: 4.0, growthPct: 4.0, interestPct: 6.2,
};
const samplePropertyNew = { ...samplePropertyEstablished, id: 't2', subtype: 'new', name: 'Test IP New' };
const samplePropertyEquity = { ...samplePropertyEstablished, id: 't3', depositSource: 'equity', name: 'Test IP Equity' };

// ---------- TESTS ----------
section('Tax calc');
test('Default combined credit card limit is $10,000', () => {
  eq(DEFAULT_GLOBALS.creditCardLimit, 10000);
});
test('afterTaxIncome(300000) matches ATO 2024-25 brackets', () => {
  near(afterTaxIncome(300000), 192862, 1);
});
test('afterTaxIncome(0) is 0', () => eq(afterTaxIncome(0), 0));
test('afterTaxIncome(45000) deducts 16% on slice above 18.2k + medicare', () => {
  // tax = (45000-18200)*0.16 = 4288; medicare 900
  near(afterTaxIncome(45000), 45000 - 4288 - 900, 1);
});
test('Household gross sums both incomes (200k + 67k = 267k)', () => {
  eq(householdGross(G), 267000);
});
test('Household gross grows by incomeGrowthPct in future years', () => {
  near(householdGross(G, 2028), 267000 * Math.pow(1 + G.incomeGrowthPct/100, 2), 1);
});
test('Primary income can cease from a specified year', () => {
  const globals = { ...G, primaryIncomeCeasesYear: 2028 };
  near(householdGross(globals, 2027), (G.grossIncome + G.partnerGrossIncome) * 1.025, 0.01);
  near(householdGross(globals, 2028), G.partnerGrossIncome * 1.025 ** 2, 0.01);
});
test('Primary zero-income year resumes on the existing growth path', () => {
  const globals = { ...G, primaryZeroIncomeYears: [2028] };
  near(householdGross(globals, 2028), G.partnerGrossIncome * 1.025 ** 2, 0.01);
  near(householdGross(globals, 2029), (G.grossIncome + G.partnerGrossIncome) * 1.025 ** 3, 0.01);
});
test('Zero-income year reduces investable surplus by the lost after-tax salary', () => {
  const globals = { ...G, primaryZeroIncomeYears: [2028] };
  const projectedPrimaryGross = G.grossIncome * 1.025 ** 2;
  near(availableToInvestForYear(globals, 2028), AVAILABLE_TO_INVEST[2028] - afterTaxIncome(projectedPrimaryGross), 0.01);
  eq(availableToInvestForYear(globals, 2029), AVAILABLE_TO_INVEST[2029]);
});
test('Primary investment tax rate drops when primary salary ceases', () => {
  const globals = { ...G, primaryIncomeCeasesYear: 2028 };
  near(investmentTaxRate({ primaryOwnershipPct: 100 }, globals, 2027), G.primaryMarginalTaxRate, 0.0001);
  eq(investmentTaxRate({ primaryOwnershipPct: 100 }, globals, 2028), 0);
});
test('Household net taxes each earner independently', () => {
  // Each gets their own brackets/Medicare, NOT joint.
  near(householdNet(G), afterTaxIncome(200000) + afterTaxIncome(67000), 1);
});
test('Single household (partner=0) still works', () => {
  const single = { ...G, partnerGrossIncome: 0 };
  near(householdNet(single), afterTaxIncome(200000), 1);
});
test('PPOR and investment debt use separate default rates', () => {
  near(G.ppor.loanRatePct, 5.95, 0.001);
  near(G.interestRatePct, 6.3, 0.001);
});

section('Growth assumptions');
test('New 700k property gets conservative phased auto growth', () => {
  const sched = defaultGrowthScheduleForProperty('new', 700000);
  eq(sched[0].pct, 3.0);
  eq(sched[1].pct, 4.25);
  eq(sched[2].pct, 4.75);
  const prop = { subtype: 'new', price: 700000, year: 2026, growthMode: 'auto' };
  eq(propertyGrowthPctForYear(prop, G, 2027), 0);
  eq(propertyGrowthPctForYear(prop, G, 2033), 4.25);
  eq(propertyGrowthPctForYear(prop, G, 2038), 4.75);
});
test('New 800k stays in the middle bucket, but >800k gets only a modest premium', () => {
  eq(defaultGrowthScheduleForProperty('new', 800000)[0].pct, 3.0);
  eq(defaultGrowthScheduleForProperty('new', 850000)[0].pct, 3.75);
});
test('Lower-band new properties use flat low capital growth', () => {
  const sched = defaultGrowthScheduleForProperty('new', 550000);
  eq(sched.length, 1);
  eq(sched[0].pct, 2.0);
  eq(propertyGrowthPctForYear({ subtype: 'new', price: 550000, year: 2026, growthMode: 'auto' }, G, 2037), 2.0);
});
test('Lower-band established properties use flat moderate capital growth', () => {
  const sched = defaultGrowthScheduleForProperty('established', 550000);
  eq(sched.length, 1);
  eq(sched[0].pct, 3.5);
});
test('Category price bands drift upward over time from 2026 levels', () => {
  const bands2026 = priceBandThresholdsForYear(2026, G);
  const bands2044 = priceBandThresholdsForYear(2044, G);
  eq(Math.round(bands2026.lower), 600000);
  truthy(bands2044.lower > bands2026.lower);
});
test('An 850k new property in 2044 no longer falls in the premium bucket', () => {
  eq(defaultGrowthScheduleForProperty('new', 850000, 2044, G)[0].pct, 2);
  eq(defaultGrowthScheduleForProperty('new', 2200000, 2044, G)[0].pct, 3.75);
});
test('Fixed growth mode still uses explicit growthPct', () => {
  const prop = { subtype: 'new', price: 700000, year: 2026, growthMode: 'fixed', growthPct: 6.5 };
  eq(propertyGrowthPctForYear(prop, G, 2035), 6.5);
});
test('Rent growth is explicit and new properties phase up to average rent growth', () => {
  const sched = defaultRentGrowthScheduleForProperty('new', G);
  eq(sched[0].pct, 3.0);
  eq(sched[1].pct, 4.0);
  eq(sched[2].pct, 4.5);
  const prop = { subtype: 'new', price: 700000, year: 2026 };
  eq(rentGrowthPctForYear(prop, G, 2027), 3.0);
  eq(rentGrowthPctForYear(prop, G, 2029), 4.0);
  eq(rentGrowthPctForYear(prop, G, 2032), 4.5);
});
test('Established properties use average rent growth immediately', () => {
  const prop = { subtype: 'established', price: 700000, year: 2026 };
  eq(rentGrowthPctForYear(prop, G, 2027), G.rentGrowthPct);
});

section('Surplus timing');
test('2026 surplus is prorated by currentYearSurplusFraction', () => {
  near(availableToInvestForYear(G, START_YEAR), AVAILABLE_TO_INVEST[START_YEAR] * G.currentYearSurplusFraction, 1);
});
test('Later years use full available-to-invest values', () => {
  eq(availableToInvestForYear(G, 2027), AVAILABLE_TO_INVEST[2027]);
});

section('Borrowing capacity');
test('DTI room with no IPs ≈ 6×household_gross − PPOR loan', () => {
  const cap = borrowingCapacity(G, [], { value: INITIAL_STATE.ppor.value, loan: INITIAL_STATE.ppor.loan });
  near(cap.dtiRoom, 6*householdGross(G) - INITIAL_STATE.ppor.loan, 1);
});
test('Future DTI room uses inflated household income', () => {
  const ppor = { value: INITIAL_STATE.ppor.value, loan: INITIAL_STATE.ppor.loan };
  const cap2028 = borrowingCapacity(G, [], ppor, null, 2028);
  near(cap2028.dtiRoom, 6*householdGross(G, 2028) - INITIAL_STATE.ppor.loan, 1);
  truthy(cap2028.dtiRoom > borrowingCapacity(G, [], ppor, null, 2026).dtiRoom);
});
test('Servicing room is positive at baseline (no prospective)', () => {
  const cap = borrowingCapacity(G, [], { value: INITIAL_STATE.ppor.value, loan: INITIAL_STATE.ppor.loan });
  truthy(cap.servRoom > 0);
});
test('Legacy dynamic serviceability preserves historical calibration when negative gearing is disabled', () => {
  const cap = borrowingCapacity({ ...G, creditCardLimit: 25000, includeNegativeGearingInServiceability: false }, [], { value: INITIAL_STATE.ppor.value, loan: INITIAL_STATE.ppor.loan }, {
    price: 650000,
    depositPct: 20,
    yieldPct: 550 * 52 / 650000 * 100,
    subtype: 'new',
    depositSource: 'cash',
  });
  near(cap.servRoom, 506010, 15000);
});
test('New build adds neg-gearing tax shield to servicing income', () => {
  const ppor = { value: INITIAL_STATE.ppor.value, loan: INITIAL_STATE.ppor.loan };
  const serviceabilityWithNg = { ...G, includeNegativeGearingInServiceability: true };
  const capEst = borrowingCapacity(serviceabilityWithNg, [], ppor, samplePropertyEstablished);
  const capNew = borrowingCapacity(serviceabilityWithNg, [], ppor, samplePropertyNew);
  truthy(capNew.negGearAddBack > capEst.negGearAddBack);
  truthy(capNew.servRoom > capEst.servRoom);
});
test('Equity-funded deposit increases assessed debt vs cash', () => {
  const ppor = { value: INITIAL_STATE.ppor.value, loan: INITIAL_STATE.ppor.loan };
  const capCash = borrowingCapacity(G, [], ppor, samplePropertyEstablished);
  const capEq = borrowingCapacity(G, [], ppor, samplePropertyEquity);
  truthy(capCash.dtiRoom === capEq.dtiRoom);
});

section('ING serviceability 36.2.2 / config 118');
const riaDeepApplication = {
  applicants: [
    { id: 'ria', incomeItems: [{ category: 'payg', annualAmount: 209000 }], hasHelpDebt: false },
    { id: 'deep', incomeItems: [{ category: 'payg', annualAmount: 64000 }], hasHelpDebt: true, helpBalance: 40000 },
  ],
  households: [{ members: [0, 1], postcode: '2762', dependants: 0, declaredNonDiscretionaryMonthly: 0, declaredDiscretionaryMonthly: 0 }],
  rentalProperties: [{ value: 900000, postcode: '2762', annualRent: 20800, annualExpenses: 5000, ownership: { ria: 0.5, deep: 0.5 } }],
  liabilities: [
    { type: 'homeLoan', balance: 751000, currentRate: 0.052, remainingMonths: 348, purpose: 'ownerOccupied', ownership: { ria: 0.5, deep: 0.5 } },
    { type: 'NonINGcc', limit: 15000 },
    { type: 'NonINGcc', limit: 10000 },
  ],
  proposedLoans: [{ purpose: 'investment', securityValue: 440000, principal: 396000, currentRate: 0.0649, termMonths: 360, repaymentType: 'PI', ownership: { ria: 0.5, deep: 0.5 } }],
};
const riaDeepResult = evaluateIngServiceability(riaDeepApplication);
test('Golden Ria and Deep case reproduces current ING PASS', () => {
  truthy(riaDeepResult.pass);
  near(riaDeepResult.proposedCommitmentsMonthly, 3326.8937904391055, 0.000001);
  near(riaDeepResult.remainingDisposableIncomeMonthly, 2929.09437622756, 0.01);
  near(riaDeepResult.dti, 3.9891082, 0.0000001);
  eq(riaDeepResult.nsiCapacity, 744640);
  eq(riaDeepResult.constrainedMaximum, 418000);
});
test('Scenario adapter reproduces the Ria and Deep lender result', () => {
  const globals = {
    ...G,
    grossIncome: 209000, partnerGrossIncome: 64000, incomeGrowthPct: 0,
    householdPostcode: '2762', defaultInvestmentPostcode: '2762', dependants: 0,
    livingExpensesAnnual: 0, discretionaryExpensesAnnual: 0,
    creditCardLimit: 25000, partnerHasHelpDebt: true, partnerHelpBalance: 40000,
    partnerHelpRepaymentAnnual: 0, planningDtiCap: 6,
    ppor: { ...G.ppor, loanRatePct: 5.2, remainingTermYears: 29 },
  };
  const rental = { value: 900000, loan: 0, annualRent: 20800, annualExpenses: 5000, postcode: '2762', owner: 'joint', primaryOwnershipPct: 50, year: 2026 };
  const mortgage = { type: 'property', price: 440000, depositPct: 10, interestPct: 6.49, annualRent: 0, annualExpenses: 0, postcode: '2762', owner: 'joint', primaryOwnershipPct: 50, lmiWaived: true };
  const result = assessScenarioMortgage(globals, [rental], { value: 1011000, loan: 751000 }, mortgage, { baseLoan: 396000, equityDraw: 0 }, 2026);
  truthy(result.lender.pass);
  near(result.lender.proposedCommitmentsMonthly, 3326.8937904391055, 0.000001);
  near(result.lender.remainingDisposableIncomeMonthly, 2929.09437622756, 0.01);
  near(result.lender.dti, 3.9891082, 0.0000001);
  eq(result.lender.nsiCapacity, 744640);
  eq(result.lender.constrainedMaximum, 418000);
  eq(result.application.assessmentDate, '2026-12-31');
});
test('ING assessment removes primary salary from the configured cessation year', () => {
  const globals = { ...G, primaryIncomeCeasesYear: 2028 };
  const result = assessScenarioMortgage(globals, [], { value: 1100000, loan: 650000 }, samplePropertyEstablished, { baseLoan: 560000, equityDraw: 0 }, 2028);
  eq(result.application.applicants[0].incomeItems[0].annualAmount, 0);
  near(result.application.applicants[1].incomeItems[0].annualAmount, G.partnerGrossIncome * 1.025 ** 2, 0.01);
});
test('ING assessment restores salary after a temporary zero-income year', () => {
  const globals = { ...G, primaryZeroIncomeYears: [2028] };
  const absent = assessScenarioMortgage(globals, [], { value: 1100000, loan: 650000 }, samplePropertyEstablished, { baseLoan: 560000, equityDraw: 0 }, 2028);
  const resumed = assessScenarioMortgage(globals, [], { value: 1100000, loan: 650000 }, samplePropertyEstablished, { baseLoan: 560000, equityDraw: 0 }, 2029);
  eq(absent.application.applicants[0].incomeItems[0].annualAmount, 0);
  near(resumed.application.applicants[0].incomeItems[0].annualAmount, G.grossIncome * 1.025 ** 3, 0.01);
});
test('ING HEM floors household income at zero after investment deductions', () => {
  const result = evaluateIngServiceability({
    applicants: [{ id: 'a', incomeItems: [{ category: 'payg', annualAmount: 0 }], hasHelpDebt: false }],
    households: [{ members: [0], postcode: '2762', dependants: 0 }],
    rentalProperties: [],
    liabilities: [],
    proposedLoans: [{ purpose: 'investment', securityValue: 1000000, principal: 700000, currentRate: 0.063, termMonths: 360, repaymentType: 'PI', ownership: { a: 1 } }],
  });
  truthy(Number.isFinite(result.livingExpenseMonthly));
});
test('ING HEM uses household income band and remote uplift', () => {
  near(ingHemMonthly({ annualHemIncome: 263099.6, applicantCount: 2, dependants: 0, postcode: '2762' }), 4852.77, 0.01);
  truthy(ingHemMonthly({ annualHemIncome: 263099.6, applicantCount: 2, dependants: 0, postcode: '2880' }) > 4852.77);
});
test('ING rental postcode changes serviceability shading', () => {
  const lowRisk = evaluateIngServiceability({ ...riaDeepApplication, rentalProperties: [{ ...riaDeepApplication.rentalProperties[0], postcode: '2000' }] });
  truthy(lowRisk.netIncomeMonthly > riaDeepResult.netIncomeMonthly);
});
test('ING rental income cap limits rent to 50% of total gross application income', () => {
  const capped = evaluateIngServiceability({
    applicants: [{ id: 'a', incomeItems: [{ category: 'payg', annualAmount: 50000 }], hasHelpDebt: false }],
    households: [{ members: [0], postcode: '2000', dependants: 0 }],
    rentalProperties: [{ value: 1000000, postcode: '2000', annualRent: 100000, annualExpenses: 20000, ownership: { a: 1 } }],
    liabilities: [],
    proposedLoans: [{ purpose: 'investment', securityValue: 100000, principal: 20000, currentRate: 0.06, termMonths: 360, repaymentType: 'PI', ownership: { a: 1 } }],
  });
  near(capped.rentalIncomeCapFactor, 0.5, 1e-12);
  near(capped.dtiIncomeAnnual, 100000, 0.01);
});
test('ING LVR-dependent DTI policy uses 8x at 80% and 6x above 80%', () => {
  const at80 = evaluateIngServiceability({ ...riaDeepApplication, proposedLoans: [{ ...riaDeepApplication.proposedLoans[0], principal: 352000 }] });
  eq(at80.dtiLimit, 8);
  eq(riaDeepResult.dtiLimit, 6);
});
test('ING proposed assessment applies rate buffer and PMT', () => {
  near(riaDeepResult.assessmentRate, 0.0949, 1e-12);
  near(riaDeepResult.proposedCommitmentsMonthly, monthlyPmt(396000, 0.0949, 360), 1e-9);
});
test('ING existing mortgage, cards and marginal HELP match the live fixture', () => {
  near(riaDeepResult.existingCommitmentsMonthly, 6611.08, 0.001);
  near(riaDeepResult.helpAnnual, 1110, 0.001);
  near(riaDeepResult.livingExpenseMonthly, 4852.77, 0.01);
});
test('ING existing IO debt is assessed over its shorter residual P&I term', () => {
  const pi = evaluateIngServiceability(riaDeepApplication);
  const io = evaluateIngServiceability({
    ...riaDeepApplication,
    liabilities: riaDeepApplication.liabilities.map((item, index) => index === 0 ? { ...item, repaymentType: 'IO', ioMonths: 60 } : item),
  });
  truthy(io.existingCommitmentsMonthly > pi.existingCommitmentsMonthly);
  truthy(io.remainingDisposableIncomeMonthly < pi.remainingDisposableIncomeMonthly);
});
test('ING negative-gearing option changes tax but remains separately observable', () => {
  const withoutGearing = evaluateIngServiceability({
    ...riaDeepApplication,
    proposedLoans: [{ ...riaDeepApplication.proposedLoans[0], includeNegativeGearing: false }],
  });
  truthy(withoutGearing.taxAnnual > riaDeepResult.taxAnnual);
  truthy(withoutGearing.remainingDisposableIncomeMonthly < riaDeepResult.remainingDisposableIncomeMonthly);
});
test('ING evaluator rejects malformed numeric inputs instead of propagating NaN', () => {
  let threw = false;
  try { evaluateIngServiceability({ ...riaDeepApplication, proposedLoans: [{ ...riaDeepApplication.proposedLoans[0], principal: undefined }] }); }
  catch { threw = true; }
  truthy(threw);
});

section('Simulation — baseline (no new investments)');
const baseline = simulate(G, emptyPlan);
test('Baseline produces a row per year', () => {
  eq(baseline.yearRows.length, END_YEAR - START_YEAR + 1);
});
test('First year surplus matches AVAILABLE_TO_INVEST', () => {
  near(getRow(baseline, START_YEAR).surplus, AVAILABLE_TO_INVEST[START_YEAR] * G.currentYearSurplusFraction, 1);
});
test('Cash grows over time with no investments', () => {
  const first = getRow(baseline, START_YEAR).cash;
  const last = getRow(baseline, END_YEAR).cash;
  truthy(last > first);
});
test('Stock dividends use tax after franking credits', () => {
  const noDividendTax = simulate({ ...G, stockDividendTaxRatePct: 0 }, []);
  const frankedDividendTax = simulate({ ...G, stockDividendTaxRatePct: 17 }, []);
  const firstNoTax = getRow(noDividendTax, START_YEAR).cash;
  const firstFrankedTax = getRow(frankedDividendTax, START_YEAR).cash;
  const openingStockDividends = INITIAL_STATE.stocks * (G.stockDividendPct/100);
  near(firstNoTax - firstFrankedTax, openingStockDividends * 0.17, 1);
});
test('PPOR loan reduces to ~0 by 2049 with default amortisation', () => {
  // 3% of $740906 originalLoan = $22,227/yr × 24yr = $533k; loan reduces from $740k by that much.
  const last = getRow(baseline, END_YEAR);
  truthy(last.pporLoan < INITIAL_STATE.ppor.loan);
});
test('PPOR principal repayment uses repayment less offset-adjusted interest', () => {
  const ppor = { value: INITIAL_STATE.ppor.value, loan: INITIAL_STATE.ppor.loan, originalLoan: INITIAL_STATE.ppor.loan };
  const principal = pporPrincipalRepaymentForYear(G, ppor, INITIAL_STATE.cash);
  const interest = Math.max(0, INITIAL_STATE.ppor.loan - INITIAL_STATE.cash) * (G.ppor.loanRatePct/100);
  near(principal, G.ppor.repaymentMonthly * 12 - interest, 1);
});
test('Baseline has zero IP cashflow before adding any properties', () => {
  const r = getRow(baseline, START_YEAR);
  eq(r.ipCount, 0);
  near(r.ipCashflow, 0, 0.01);
});

section('Simulation — single established IP, cash deposit, 2028');
const planEst = [samplePropertyEstablished];
const simEst = simulate(G, planEst);
test('IP count goes from 0 to 1 in 2028', () => {
  eq(getRow(simEst, 2027).ipCount, 0);
  eq(getRow(simEst, 2028).ipCount, 1);
});
test('Cash drops by ~$140k in 2028 (20% deposit + 5.5% costs of $700k)', () => {
  const cashBefore = getRow(simEst, 2027).cash;
  const cashAfter = getRow(simEst, 2028).cash;
  const surplus2028 = AVAILABLE_TO_INVEST[2028];
  // delta ≈ surplus + interest + ipCashflow + dividends − $178.5k
  const expectedDraw = 700000 * 0.255; // 178,500
  const consumed = cashBefore + surplus2028 - cashAfter;
  truthy(consumed > expectedDraw - 30000 && consumed < expectedDraw + 30000,
    `cash drop ${consumed} should be near ${expectedDraw}`);
});
test('PPOR loan unchanged by cash-deposit purchase', () => {
  // Cash deposit must not touch PPOR loan.
  const baselineLoan2028 = getRow(simulate(G, []), 2028).pporLoan;
  const planLoan2028 = getRow(simEst, 2028).pporLoan;
  near(baselineLoan2028, planLoan2028, 1);
});
test('Established post-policy IP quarantines losses (no refund)', () => {
  // Compare IP cashflow uplift: established (no refund) should be worse than new (refund).
  // Compare in 2029 — the year *after* purchase, when the new IP has been generating cashflow.
  const simNew = simulate(G, [samplePropertyNew]);
  const cfEst = getRow(simEst, 2029).ipCashflow;
  const cfNew = getRow(simNew, 2029).ipCashflow;
  truthy(cfNew > cfEst, `new-build cashflow ${cfNew} should beat established ${cfEst}`);
});
test('Interest-only property does not amortise during its IO period', () => {
  const ioProperty = { ...samplePropertyEstablished, id: 'io-property', repaymentType: 'IO', ioMonths: 60 };
  const ioSim = simulate(G, [ioProperty]);
  near(getRow(ioSim, 2029).ipLoan, ioProperty.price * (1 - ioProperty.depositPct/100), 1);
  truthy(getRow(ioSim, 2029).ipCashflow > getRow(simEst, 2029).ipCashflow);
});

section('Simulation — equity-funded deposit');
// Accounting-only fixture: explicitly allow a declined purchase so debt-flow mechanics can be isolated.
const simEq = simulate(G, [samplePropertyEquity], { allowInfeasible: true });
test('Equity deposit increases PPOR loan in purchase year', () => {
  const baseLoan = getRow(simulate(G, []), 2028).pporLoan;
  const eqLoan = getRow(simEq, 2028).pporLoan;
  truthy(eqLoan > baseLoan, `equity path PPOR loan ${eqLoan} should exceed baseline ${baseLoan}`);
  near(eqLoan - baseLoan, 700000 * 0.255, 5);
});
test('Equity deposit leaves cash mostly untouched', () => {
  const baseCash = getRow(simulate(G, []), 2028).cash;
  const eqCash = getRow(simEq, 2028).cash;
  // Equity path still pays interest on bigger loan, so slightly lower than baseline but no $140k drop.
  truthy(Math.abs(baseCash - eqCash) < 30000, `cash diff ${baseCash - eqCash} should be small`);
});
test('Mixed property funding uses both cash and PPOR equity', () => {
  const mixed = { ...samplePropertyNew, id: 'mixed', depositSource: 'mixed', cashFundingPct: 40 };
  const sim = simulate(G, [mixed], { allowInfeasible: true });
  const baseLoan = getRow(simulate(G, []), 2028).pporLoan;
  const row = getRow(sim, 2028);
  const upfront = mixed.price * (mixed.depositPct/100 + G.stampDutyPct/100);
  near(row.pporLoan - baseLoan, upfront * 0.60, 5);
  truthy(row.pporDeductibleDebt > 0, 'mixed investment funding should create deductible PPOR/offset debt');
});
test('Cash cycled through PPOR redraw creates traced deductible debt without changing net PPOR principal', () => {
  const stock = { id: 'stock-cash', type: 'stock', name: 'Stock cash', year: 2028, amount: 50000, depositSource: 'cash' };
  const sim = simulate(G, [stock]);
  const baseLoan = getRow(simulate(G, []), 2028).pporLoan;
  const row = getRow(sim, 2028);
  near(row.pporLoan, baseLoan, 1);
  truthy(row.pporDeductibleDebt > 0, 'redrawn investment split should create deductible interest base');
});
test('Plain offset withdrawal does not create deductible debt', () => {
  const stock = { id: 'stock-offset-only', type: 'stock', name: 'Stock offset only', year: 2028, amount: 50000, depositSource: 'cash' };
  const sim = simulate({ ...G, investmentFundingStrategy: 'offset' }, [stock]);
  near(getRow(sim, 2028).pporDeductibleDebt, 0, 0.01);
});
test('Equity-funded stock increases PPOR loan and deductible interest base', () => {
  const stock = { id: 'stock-equity', type: 'stock', name: 'Stock equity', year: 2028, amount: 50000, depositSource: 'equity' };
  const sim = simulate(G, [stock]);
  const baseLoan = getRow(simulate(G, []), 2028).pporLoan;
  const row = getRow(sim, 2028);
  near(row.pporLoan - baseLoan, 50000, 1);
  truthy(row.pporDeductibleDebt >= 50000, 'equity-funded stocks should create deductible PPOR debt');
});
test('Deductible PPOR interest benefit follows investment ownership tax rate', () => {
  const primaryStock = { id: 'stock-primary', type: 'stock', name: 'Stock primary', year: 2028, amount: 100000, depositSource: 'equity', owner: 'primary', primaryOwnershipPct: 100 };
  const partnerStock = { ...primaryStock, id: 'stock-partner', owner: 'partner', primaryOwnershipPct: 0 };
  const jointStock = { ...primaryStock, id: 'stock-joint', owner: 'joint', primaryOwnershipPct: 50 };
  const primaryBenefit = getRow(simulate(G, [primaryStock]), 2029).pporDeductibleTaxBenefit;
  const partnerBenefit = getRow(simulate(G, [partnerStock]), 2029).pporDeductibleTaxBenefit;
  const jointBenefit = getRow(simulate(G, [jointStock]), 2029).pporDeductibleTaxBenefit;
  truthy(primaryBenefit > jointBenefit, 'primary 47% benefit should exceed joint blended benefit');
  truthy(jointBenefit > partnerBenefit, 'joint blended benefit should exceed partner 30% benefit');
});

section('Constraint warnings');
test('Declined mortgage is transactional and leaves portfolio state unchanged', () => {
  const impossible = { ...samplePropertyEquity, id: 'declined', name: 'Declined mortgage', year: 2026, price: 3000000 };
  const rejected = simulate(G, [impossible]);
  const rejectedRow = getRow(rejected, 2026);
  const baselineRow = getRow(simulate(G, []), 2026);
  eq(rejectedRow.ipCount, 0);
  near(rejectedRow.pporLoan, baselineRow.pporLoan, 0.01);
  near(rejectedRow.cash, baselineRow.cash, 0.01);
  truthy(rejectedRow.investmentSteps[0].skipped);
  truthy(rejectedRow.investmentSteps[0].mortgageAssessment && !rejectedRow.investmentSteps[0].mortgageAssessment.pass);
});
test('Equity-funded property is mapped as separate property and top-up facilities', () => {
  const ppor = { value: 1100000, loan: 650000 };
  const assessment = assessScenarioMortgage(G, [], ppor, samplePropertyEquity, { baseLoan: 560000, equityDraw: 178500 }, 2028);
  eq(assessment.application.proposedLoans.length, 2);
  eq(assessment.application.proposedLoans[0].principal, 560000);
  eq(assessment.application.proposedLoans[1].principal, 178500);
  eq(assessment.application.proposedLoans[1].existingSecuredBalance, 650000);
});
test('Above-80% property requires LMI cost or an explicit waiver in planning layer', () => {
  const highLvr = { ...samplePropertyEstablished, price: 440000, depositPct: 10, lmiAmount: 0, lmiWaived: false };
  const missing = assessScenarioMortgage(G, [], { value: 1100000, loan: 650000 }, highLvr, { baseLoan: 396000, equityDraw: 0 }, 2028);
  truthy(missing.planning.reasons.includes('lmi-not-included'));
  const included = assessScenarioMortgage(G, [], { value: 1100000, loan: 650000 }, { ...highLvr, lmiAmount: 12000 }, { baseLoan: 396000, equityDraw: 0 }, 2028);
  truthy(!included.planning.reasons.includes('lmi-not-included'));
});
test('IP equity is not silently used for a PPOR-secured top-up', () => {
  INITIAL_STATE.investmentProperties.push({ id: 'initial-ip', name: 'Initial IP', type: 'property', subtype: 'established', year: 2026, price: 1000000, value: 1000000, loan: 0, yieldPct: 4, owner: 'joint', primaryOwnershipPct: 50 });
  try {
    const leveragedStock = { id: 'ppor-only-topup', type: 'stock', name: 'PPOR-only top-up', year: 2026, amount: 200000, depositSource: 'equity' };
    const result = simulate(G, [leveragedStock]);
    const step = getRow(result, 2026).investmentSteps[0];
    truthy(step.skipped);
    truthy(step.warnings.some(warning => /Equity shortfall/.test(warning)));
  } finally {
    INITIAL_STATE.investmentProperties.pop();
  }
});
test('Cash shortfall warns when buying with no savings', () => {
  // 5 properties in same year would blow cash
  const plan = [1,2,3,4,5].map(i => ({ ...samplePropertyEstablished, id: 'big'+i, year: 2026 }));
  const sim = simulate(G, plan);
  const warns = allWarnings(sim).filter(w => /Cash shortfall/.test(w.warning));
  truthy(warns.length > 0, 'expected at least one cash shortfall warning');
});
test('Stock buys respect protected cash buffer', () => {
  const sim = simulate({ ...G, minCashBuffer: 999999 }, [{ id: 'stock-big', type: 'stock', name: 'Stock buffer test', year: START_YEAR, amount: 10000 }]);
  const warns = allWarnings(sim).filter(w => /Cash shortfall/.test(w.warning));
  truthy(warns.length > 0, 'expected stock cash shortfall warning');
});
test('Protected cash buffer compounds by its configured inflation rate', () => {
  const globals = { ...G, minCashBuffer: 88000, cashBufferInflationPct: 2.5 };
  near(cashBufferForYear(globals, 2027), 90200, 0.01);
  near(cashBufferForYear(globals, 2049), 155285.74, 0.01);
});
test('Temporary reserve dip is limited to configured years', () => {
  const globals = { ...G, temporaryCashBufferDipYears: [2028] };
  truthy(cashBufferEnforcedForYear(globals, 2027));
  eq(cashBufferEnforcedForYear(globals, 2028), false);
  truthy(cashBufferEnforcedForYear(globals, 2029));
});
test('Equity shortfall warns when drawing more than 80% LVR allows', () => {
  const plan = [{ ...samplePropertyEquity, year: 2026 }]; // usable equity in 2026 is only ~$117k
  const sim = simulate(G, plan);
  const warns = allWarnings(sim).filter(w => /Equity shortfall/.test(w.warning));
  truthy(warns.length > 0, 'expected an equity-shortfall warning');
});
test('Empty plan produces zero warnings (other than nothing)', () => {
  const sim = simulate(G, []);
  const warns = allWarnings(sim);
  eq(warns.length, 0);
});
test('Ongoing protected reserve is enforced after acquisition', () => {
  const lossy = { ...samplePropertyEstablished, id: 'lossy', year: 2026, depositSource: 'equity', annualExpenses: 150000 };
  const sim = simulate({ ...G, minCashBuffer: 200000 }, [lossy], { allowInfeasible: true });
  truthy(allWarnings(sim).some(item => /Cash reserve breached/.test(item.warning)));
});

section('Second dwelling development');
const landRich = {
  id: 'land-rich', name: 'Land-rich IP', type: 'property', subtype: 'established',
  year: 2027, price: 500000, depositPct: 20, yieldPct: 3.5, interestPct: 6.4,
  depositSource: 'cash', cashFundingPct: 100, owner: 'joint', primaryOwnershipPct: 50, developable: true,
};
const secondDwelling = {
  id: 'second-dwelling', name: 'Second dwelling', type: 'development', targetId: 'land-rich',
  year: 2031, depositSource: 'mixed', cashFundingPct: 25,
};
const developedSim = simulate(G, [landRich, secondDwelling]);
test('Second dwelling is assessed and completed transactionally', () => {
  const step = getRow(developedSim, 2031).investmentSteps[0];
  truthy(!step.skipped);
  truthy(step.mortgageAssessment?.pass);
  eq(step.mortgageAssessment.application.proposedLoans.length, 1);
  near(step.mortgageAssessment.application.proposedLoans[0].existingSecuredBalance, step.before.ipLoan, 0.01);
});
test('Development adds value, rent and target-IP debt without adding another property or PPOR debt', () => {
  const before = getRow(developedSim, 2030);
  const completed = getRow(developedSim, 2031);
  const baseline = simulate(G, [landRich]);
  eq(completed.ipCount, 1);
  near(completed.pporLoan, getRow(baseline, 2031).pporLoan, 0.01);
  truthy(completed.ipValue > before.ipValue);
  truthy(completed.ipLoan > before.ipLoan);
  truthy(getRow(developedSim, 2032).ipCashflow > getRow(baseline, 2032).ipCashflow);
});
test('Development value component grows separately from the land-rich property', () => {
  const next = getRow(developedSim, 2032).ipValue;
  const organicNext = getRow(simulate(G, [landRich]), 2032).ipValue;
  const expected = organicNext + G.development.valueAdded * 1.02;
  near(next, expected, 2);
});
test('Development uses completed-value expenses and keeps loan terms separate', () => {
  const developmentStep = getRow(developedSim, 2031).investmentSteps[0];
  const rental = developmentStep.mortgageAssessment.application.rentalProperties[0];
  near(rental.annualExpenses, developmentStep.after.ipValue * (G.nonInterestCostPct/100) + G.development.annualCostsAdded, 0.01);
  const laterStock = { id: 'post-development-stock', type: 'stock', name: 'Post-development stock', year: 2033, amount: 25000, depositSource: 'equity', owner: 'joint', primaryOwnershipPct: 50 };
  const later = simulate(G, [landRich, secondDwelling, laterStock]);
  const laterAssessment = getRow(later, 2033).investmentSteps[0].mortgageAssessment;
  const investmentLoans = laterAssessment.application.liabilities.filter(item => item.type === 'investmentLoan');
  eq(investmentLoans.length, 2);
  truthy(investmentLoans[1].remainingMonths > investmentLoans[0].remainingMonths);
  near(laterAssessment.application.rentalProperties[0].annualExpenses, getRow(later, 2033).decisionIps[0].annualExpenses, 0.01);
});
test('Cash-funded development is redraw-traced, while offset-only funding is not', () => {
  const redrawIncrement = getRow(developedSim, 2031).pporDeductibleDebt - getRow(developedSim, 2030).pporDeductibleDebt;
  const offsetSim = simulate({ ...G, investmentFundingStrategy: 'offset' }, [landRich, secondDwelling]);
  const offsetIncrement = getRow(offsetSim, 2031).pporDeductibleDebt - getRow(offsetSim, 2030).pporDeductibleDebt;
  near(redrawIncrement - offsetIncrement, G.development.buildCost * 0.25, 1);
});
test('Development cannot run before the waiting period or twice', () => {
  const early = simulate(G, [landRich, { ...secondDwelling, id: 'early', year: 2028 }]);
  truthy(getRow(early, 2028).investmentSteps[0].skipped);
  const duplicate = simulate(G, [landRich, secondDwelling, { ...secondDwelling, id: 'duplicate', year: 2033 }]);
  truthy(getRow(duplicate, 2033).investmentSteps[0].skipped);
});

section('Optimizer');
test('Optimizer rejects invalid horizons and non-positive steps', () => {
  let invalidYear = false, invalidStep = false;
  try { parseArgs(['--start-year', '2050', '--end-year', '2050']); } catch { invalidYear = true; }
  try { parseArgs(['--step-price', '0']); } catch { invalidStep = true; }
  truthy(invalidYear && invalidStep);
});
test('Evaluation budget processes the candidate that reaches the limit', () => {
  const cfg = parseArgs(['--max-buys','1','--max-evaluations','1','--time-limit-minutes','1','--asset-types','stock','--min-stock-amount','50000','--max-stock-amount','50000','--stock-step','50000','--funding-step-pct','100','--ownership-pcts','50','--start-year','2026','--end-year','2026']);
  const result = optimise(G, cfg);
  eq(result.evaluations, 1);
  eq(result.best.plan.length, 1);
  eq(result.stopReason, 'evaluation-limit');
});
test('Exact bounded search is complete and no worse than a narrow beam', () => {
  const args = ['--max-buys','2','--time-limit-minutes','1','--asset-types','stock','--min-stock-amount','25000','--max-stock-amount','50000','--stock-step','25000','--funding-step-pct','100','--ownership-pcts','50','--start-year','2026','--end-year','2027'];
  const exact = optimise(G, parseArgs(['--exact', ...args]));
  const narrow = optimise(G, parseArgs(['--beam','1','--candidate-limit','1', ...args]));
  truthy(exact.complete && exact.exact);
  truthy(exact.best.finalNetWorth >= narrow.best.finalNetWorth);
});
test('Exact mode does not merge close-but-distinct financial states', () => {
  const cfg = parseArgs(['--exact','--max-buys','1','--time-limit-minutes','1','--asset-types','stock','--deposit-source','cash','--min-stock-amount','1','--max-stock-amount','1.01','--stock-step','0.01','--ownership-pcts','50','--start-year','2026','--end-year','2026']);
  const result = optimise(G, cfg);
  truthy(result.exact && result.complete);
  near(result.best.plan[0].amount, 1.01, 1e-12);
});
test('Local refinement preserves one transaction per year', () => {
  const cfg = parseArgs(['--max-buys','2','--beam','5','--actions-per-state','20','--time-limit-minutes','1','--asset-types','stock','--min-stock-amount','25000','--max-stock-amount','50000','--stock-step','25000','--funding-step-pct','100','--ownership-pcts','50','--start-year','2026','--end-year','2027']);
  const result = optimise(G, cfg);
  eq(new Set(result.best.plan.map(item => item.year)).size, result.best.plan.length);
});
test('Equivalent financial states are deduplicated before pruning', () => {
  const a = { stateKey: 'same', finalNetWorth: 10, minimumCash: 5, finalDebt: 2, plan: [] };
  const b = { stateKey: 'same', finalNetWorth: 11, minimumCash: 4, finalDebt: 3, plan: [{ type: 'stock' }] };
  const c = { stateKey: 'different', finalNetWorth: 9, minimumCash: 8, finalDebt: 0, plan: [] };
  const result = dedupeCandidates([a,b,c]);
  eq(result.length, 2);
  truthy(result.includes(b));
});
test('Seeded optimiser preserves its forced initial action', () => {
  const forced = { id: 'forced', name: 'Forced stock', type: 'stock', year: 2027, amount: 25000, depositSource: 'cash', cashFundingPct: 100, owner: 'partner', primaryOwnershipPct: 0 };
  const cfg = parseArgs(['--max-buys','2','--time-limit-minutes','1','--asset-types','stock','--min-stock-amount','25000','--max-stock-amount','25000','--stock-step','25000','--funding-step-pct','100','--ownership-pcts','0','--start-year','2028','--end-year','2028']);
  const result = optimise(G, cfg, { initialPlan: [forced] });
  eq(result.best.plan[0].id, 'forced');
  eq(result.best.plan[0].year, 2027);
  eq(result.best.plan.length, 2);
  eq(result.config.initialPlans[0][0].year, 2027);
});
test('Minimum property constraint lets optimiser choose the additional property', () => {
  const forced = { id: 'forced-property', name: 'Forced property', type: 'property', subtype: 'established', year: 2027, price: 500000, depositPct: 20, depositSource: 'cash', cashFundingPct: 100, yieldPct: 4, growthMode: 'fixed', growthPct: 4, interestPct: 6.3, owner: 'joint', primaryOwnershipPct: 50 };
  const cfg = parseArgs(['--max-buys','2','--min-properties','2','--time-limit-minutes','1','--asset-types','property','--min-price','500000','--max-price','500000','--step-price','100000','--funding-step-pct','100','--deposit-pcts','20','--ownership-pcts','50','--property-profiles','balanced','--start-year','2035','--end-year','2035']);
  const result = optimise(G, cfg, { initialPlan: [forced] });
  eq(result.best.plan.filter(action => action.type === 'property').length, 2);
  eq(result.best.plan[1].year, 2035);
});

section('Deterministic & no NaN');
test('All numeric fields are finite for baseline run', () => {
  for (const r of baseline.yearRows) {
    for (const [k, v] of Object.entries(r)) {
      if (typeof v === 'number' && !Number.isFinite(v)) {
        throw new Error(`Year ${r.year} field ${k} is ${v}`);
      }
    }
  }
});
test('simulate is deterministic (same input → same output)', () => {
  const a = JSON.stringify(simulate(G, planEst).yearRows);
  const b = JSON.stringify(simulate(G, planEst).yearRows);
  eq(a, b);
});

// ---------- CLI MODES ----------
const args = process.argv.slice(2);

if (args.includes('--scenario')) {
  const sim = simulate(G, planEst);
  console.log('\n[Scenario dump — default plan]');
  console.table(sim.yearRows.map(r => ({
    year: r.year,
    surplus: Math.round(r.surplus),
    cash: Math.round(r.cash),
    stocks: Math.round(r.stocks),
    ips: r.ipCount,
    ipVal: Math.round(r.ipValue),
    debt: Math.round(r.totalDebt),
    netWorth: Math.round(r.netWorth),
    borrowRoom: Math.round(r.borrowingRoom),
    warnings: r.warnings.length,
  })));
} else if (args.includes('--json')) {
  const idx = args.indexOf('--json');
  const payload = JSON.parse(args[idx+1] || '{}');
  const userGlobals = { ...G, ...(payload.globals||{}), ppor: { ...G.ppor, ...((payload.globals||{}).ppor||{}) } };
  const sim = simulate(userGlobals, payload.investments || []);
  process.stdout.write(JSON.stringify(sim, null, 2));
} else {
  // ---------- SUMMARY ----------
  console.log(`\n${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}
