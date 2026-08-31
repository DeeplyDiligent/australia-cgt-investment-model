// Pure simulation engine — no DOM dependencies.
// Importable in both the browser (via <script type="module">) and Node (`npm test`).

import { assessMortgageTransaction } from './lenders/ing/adapter.js';

// ---------- CONSTANTS ----------
export const START_YEAR = 2026;
export const END_YEAR = 2049;
export const YEARS = Array.from({ length: END_YEAR - START_YEAR + 1 }, (_, i) => START_YEAR + i);

// Available surplus to invest (post-tax income - expenses) per year
export const AVAILABLE_TO_INVEST = {
  2026: 52350.00, 2027: 51432.45, 2028: 48784.72, 2029: 39071.75, 2030: 30666.13,
  2031: 14993.42, 2032: -5438.96, 2033: -8546.65, 2034: -1328.06, 2035: -1361.26,
  2036: 20366.15, 2037: 20219.26, 2038: 20052.29, 2039: 19175.09, 2040: 16828.52,
  2041: 18697.53, 2042: 28072.00, 2043: 25730.56, 2044: 27933.49, 2045: 37424.40,
  2046: 58023.41, 2047: 58634.20, 2048: 58378.49, 2049: 81013.28,
};

// Current state (2026 starting position)
export const INITIAL_STATE = {
  // Values from "Current State (2026 Feb)" snapshot supplied by user.
  cash: 180598.07,
  stocks: 52552 + 9956 + 16879.79 + 20086.5 + 1740, // MSFT, A200, HACK, VAP, TSLA
  ppor: { value: 1011000, loan: 740625.48 },
  investmentProperties: [],
};

export const DEFAULT_GLOBALS = {
  serviceabilityMode: 'hybrid-ing', // ING 36.2.2/config 118 plus conservative planning overlays
  grossIncome: 200000,          // primary earner pre-tax
  partnerGrossIncome: 67000,    // partner pre-tax (set to 0 for single)
  incomeGrowthPct: 2.5,         // annual wage/income uplift used for future borrowing capacity
  primaryIncomeCeasesYear: null,
  partnerIncomeCeasesYear: null,
  primaryZeroIncomeYears: [],
  partnerZeroIncomeYears: [],
  marginalTaxRate: 0.47,        // legacy fallback for old scenarios without ownership details
  primaryMarginalTaxRate: 0.47,
  partnerMarginalTaxRate: 0.30,
  currentYearSurplusFraction: 7/12, // only the remaining share of 2026 surplus is available from late May
  // Legacy single drift retained for backward compatibility with old shared links.
  categoryPriceBandDriftPct: 4.0,
  lowerBandDriftPct: 4.5,
  upperBandDriftPct: 5.5,
  cashReturnPct: 4.0,
  stockGrowthPct: 8.0,
  stockDividendPct: 2.5,
  stockDividendTaxRatePct: 17.0, // top marginal 47% less 30% franking credit assumption
  propertyGrowthPct: 4.0,
  propertyYieldPct: 4.0,
  rentGrowthPct: 4.5,
  interestRatePct: 6.3,
  nonInterestCostPct: 1.2,
  principalRepayPct: 1.5,
  stressBufferPct: 3.0,
  rentShadingPct: 80,
  livingExpensesAnnual: 64423,  // ING HEM-style living expense floor from the current calculator
  serviceabilityLoanTermYears: 30,
  includeNegativeGearingInServiceability: true, // ING config 118 defaults proposed/existing investment gearing on
  creditCardLimit: 10000,
  creditCardAssessmentRatePct: 3.8, // monthly repayment % of combined card limits
  hecsAnnual: 1695,
  primaryHasHelpDebt: false,
  primaryHelpBalance: 0,
  primaryHelpRepaymentAnnual: 0,
  partnerHasHelpDebt: true,
  partnerHelpBalance: 40000,
  partnerHelpRepaymentAnnual: 0,
  householdPostcode: '2762',
  defaultInvestmentPostcode: '2762',
  dependants: 0,
  discretionaryExpensesAnnual: 0,
  planningDtiCap: 6.0,
  planningMaxSecurityLvr: 0.80,
  investmentFundingStrategy: 'redraw', // repay PPOR, then redraw into a separately traced investment split
  purchaseTiming: 'end-year',
  enforceOngoingCashBuffer: true,
  temporaryCashBufferDipYears: [],
  development: {
    buildCost: 328000,
    valueAdded: 295200,
    annualRentAdded: 28600,
    annualCostsAdded: 5720,
    improvementGrowthPct: 2.0,
    minimumWaitYears: 2,
  },
  serviceabilityBufferAnnual: 0,
  minCashBuffer: 88000,         // cash reserve that cannot be used for new purchases
  cashBufferInflationPct: 0,
  dtiCap: 6.0,
  depositPct: 20,
  stampDutyPct: 5.5,
  propertyValuationFreezeYears: 1,
  ppor: {
    growthPct: 4.0,
    principalRepayPct: 3.0, // legacy fallback for old scenarios without repayment details
    loanRatePct: 5.95,
    repaymentMonthly: 4499,
    assessedRepaymentMonthly: 6883,
    remainingTermYears: 28,
    useCashAsOffset: true,
  },
};

export function investmentFundingSplit(investment, totalRequired) {
  const parts = fundingParts(totalRequired, investment);
  const source = parts.cashUsed === 0 ? 'equity' : parts.equityDraw === 0 ? 'cash' : 'mixed';
  return { source, ...parts };
}

// ---------- FORMATTERS ----------
export const fmt = (v) => (v == null || isNaN(v)) ? '—' : (v < 0 ? '-$' : '$') + Math.abs(Math.round(v)).toLocaleString();
export const fmtK = (v) => v == null ? '—' : '$' + (Math.round(v/1000)).toLocaleString() + 'k';
export const pct = (v) => (v*100).toFixed(1) + '%';

export function fundingCashPct(investment) {
  if (investment?.cashFundingPct != null) return Math.max(0, Math.min(100, Number(investment.cashFundingPct)));
  if (investment?.depositSource === 'equity') return 0;
  if (investment?.depositSource === 'mix' || investment?.depositSource === 'mixed') return 50;
  return 100;
}

export function fundingParts(totalFunding, investment) {
  const cashPct = fundingCashPct(investment) / 100;
  const cashUsed = totalFunding * cashPct;
  return { cashUsed, equityDraw: totalFunding - cashUsed, cashFundingPct: cashPct * 100 };
}

function tracedRedrawAmount(globals, ppor, cashUsed) {
  if (globals.investmentFundingStrategy !== 'redraw') return 0;
  if ((ppor?.loan || 0) <= 0) return 0;
  return Math.max(0, Math.min(cashUsed || 0, ppor.loan || 0));
}
// ---------- TAX ----------
// ATO 2024-25 brackets + Medicare.
export function afterTaxIncome(gross) {
  const brackets = [[18200,0],[45000,0.16],[135000,0.30],[190000,0.37],[Infinity,0.45]];
  let tax = 0, lower = 0;
  for (const [upper, rate] of brackets) {
    const slice = Math.max(0, Math.min(gross, upper) - lower);
    tax += slice * rate; lower = upper;
    if (gross <= upper) break;
  }
  return gross - tax - gross*0.02;
}

// Household helpers: treat primary + partner separately so tax brackets apply individually.
export function incomeFactorForYear(g, year = START_YEAR) {
  const growth = (g.incomeGrowthPct ?? 0) / 100;
  return Math.pow(1 + growth, Math.max(0, year - START_YEAR));
}
function includesYear(years, year) {
  return Array.isArray(years) && years.map(Number).includes(Number(year));
}
export function primaryGrossIncomeForYear(g, year = START_YEAR) {
  if (includesYear(g.primaryZeroIncomeYears, year) || (g.primaryIncomeCeasesYear != null && year >= Number(g.primaryIncomeCeasesYear))) return 0;
  return (g.grossIncome || 0) * incomeFactorForYear(g, year);
}
export function partnerGrossIncomeForYear(g, year = START_YEAR) {
  if (includesYear(g.partnerZeroIncomeYears, year) || (g.partnerIncomeCeasesYear != null && year >= Number(g.partnerIncomeCeasesYear))) return 0;
  return (g.partnerGrossIncome || 0) * incomeFactorForYear(g, year);
}
export function householdGross(g, year = START_YEAR) {
  return primaryGrossIncomeForYear(g, year) + partnerGrossIncomeForYear(g, year);
}
export function householdNet(g, year = START_YEAR) {
  return afterTaxIncome(primaryGrossIncomeForYear(g, year)) + afterTaxIncome(partnerGrossIncomeForYear(g, year));
}

export function cashBufferForYear(globals, year = START_YEAR) {
  const base = Math.max(0, Number(globals.minCashBuffer) || 0);
  const inflation = (Number(globals.cashBufferInflationPct) || 0) / 100;
  return base * Math.pow(1 + inflation, Math.max(0, year - START_YEAR));
}

export function cashBufferEnforcedForYear(globals, year = START_YEAR) {
  return globals.enforceOngoingCashBuffer !== false && !includesYear(globals.temporaryCashBufferDipYears, year);
}

export function growthSchedulePhase(years, pct) {
  return { years, pct };
}

export function priceBandThresholdsForYear(year, globals = DEFAULT_GLOBALS) {
  const lowerDrift = (globals.lowerBandDriftPct ?? globals.categoryPriceBandDriftPct ?? globals.propertyGrowthPct ?? 0) / 100;
  const upperDrift = (globals.upperBandDriftPct ?? globals.categoryPriceBandDriftPct ?? globals.propertyGrowthPct ?? 0) / 100;
  const years = Math.max(0, year - START_YEAR);
  const lowerFactor = Math.pow(1 + lowerDrift, years);
  const upperFactor = Math.pow(1 + upperDrift, years);
  return {
    lower: 600000 * lowerFactor,
    upper: 800000 * upperFactor,
    lowerFactor,
    upperFactor,
  };
}

export function defaultGrowthScheduleForProperty(subtype, price, year = START_YEAR, globals = DEFAULT_GLOBALS) {
  // Auto categories are set using purchase-year equivalent price bands indexed from 2026.
  // Once a property qualifies for a bucket at purchase time, it keeps that growth schedule.
  const bands = priceBandThresholdsForYear(year, globals);
  // Auto categories are determined from the purchase-time price/asset profile and then held constant.
  // A property that qualifies for a stronger growth bucket today keeps that bucket as it appreciates.
  if (subtype === 'new') {
    if (price < bands.lower) return [growthSchedulePhase(null, 2.0)];
    if (price <= bands.upper) return [growthSchedulePhase(5, 3.0), growthSchedulePhase(5, 4.25), growthSchedulePhase(null, 4.75)];
    return [growthSchedulePhase(5, 3.75), growthSchedulePhase(5, 4.75), growthSchedulePhase(null, 5.25)];
  }

  if (price < bands.lower) return [growthSchedulePhase(null, 3.5)];
  if (price <= bands.upper) return [growthSchedulePhase(5, 4.25), growthSchedulePhase(5, 4.75), growthSchedulePhase(null, 5.0)];
  return [growthSchedulePhase(5, 4.75), growthSchedulePhase(5, 5.0), growthSchedulePhase(null, 5.25)];
}

export function ownershipPrimaryPct(investment) {
  if (investment?.primaryOwnershipPct != null) return Math.max(0, Math.min(100, Number(investment.primaryOwnershipPct)));
  if (investment?.owner === 'partner') return 0;
  if (investment?.owner === 'joint') return 50;
  return 100;
}

export function investmentTaxRate(investment, globals = DEFAULT_GLOBALS, year = START_YEAR) {
  const primaryRate = primaryGrossIncomeForYear(globals, year) <= 0
    ? 0
    : globals.primaryMarginalTaxRate ?? globals.marginalTaxRate ?? 0;
  const partnerRate = partnerGrossIncomeForYear(globals, year) <= 0
    ? 0
    : globals.partnerMarginalTaxRate ?? globals.marginalTaxRate ?? 0;
  const primaryShare = ownershipPrimaryPct(investment) / 100;
  return primaryShare * primaryRate + (1 - primaryShare) * partnerRate;
}

function scaleDeductibleDebtLots(lots, maxTotal) {
  const total = lots.reduce((sum, lot) => sum + lot.amount, 0);
  if (total <= 0 || total <= maxTotal) return lots.filter(lot => lot.amount > 0);
  const scale = Math.max(0, maxTotal) / total;
  return lots.map(lot => ({ ...lot, amount: lot.amount * scale })).filter(lot => lot.amount > 0);
}

function deductibleDebtTaxBenefit(lots, loanRate, deductibleInterestBase, globals, year) {
  const total = lots.reduce((sum, lot) => sum + lot.amount, 0);
  if (total <= 0 || deductibleInterestBase <= 0) return 0;
  return lots.reduce((sum, lot) => {
    const interest = deductibleInterestBase * (lot.amount / total) * loanRate;
    const taxRate = lot.primaryOwnershipPct == null
      ? lot.taxRate
      : investmentTaxRate({ primaryOwnershipPct: lot.primaryOwnershipPct }, globals, year);
    return sum + interest * taxRate;
  }, 0);
}

function addDeductibleDebtLot(lots, amount, investment, globals) {
  if (!amount || amount <= 0) return lots;
  return [...lots, { amount, primaryOwnershipPct: ownershipPrimaryPct(investment) }];
}

export function defaultRentGrowthScheduleForProperty(subtype, globals = DEFAULT_GLOBALS) {
  const averageRentGrowth = globals.rentGrowthPct ?? 4.5;
  if (subtype === 'new') {
    return [growthSchedulePhase(2, Math.max(0, averageRentGrowth - 1.5)), growthSchedulePhase(3, Math.max(0, averageRentGrowth - 0.5)), growthSchedulePhase(null, averageRentGrowth)];
  }
  return [growthSchedulePhase(null, averageRentGrowth)];
}

export function normalizeGrowthSchedule(schedule, fallbackPct = null) {
  if (Array.isArray(schedule) && schedule.length) {
    return schedule.map((phase, idx) => ({
      years: phase?.years == null ? null : Number(phase.years),
      pct: Number(phase?.pct ?? fallbackPct ?? 0),
      id: phase?.id ?? `phase-${idx}`,
    }));
  }
  return [growthSchedulePhase(null, fallbackPct ?? 0)];
}

export function growthPctForHeldYears(schedule, yearsHeld) {
  let remainingYears = Math.max(1, yearsHeld);
  const phases = normalizeGrowthSchedule(schedule);

  for (const phase of phases) {
    const span = phase.years == null ? Infinity : phase.years;
    if (remainingYears <= span) return phase.pct;
    remainingYears -= span;
  }

  return phases[phases.length - 1]?.pct ?? 0;
}

export function propertyGrowthSchedule(property, globals) {
  const mode = property?.growthMode || (property?.growthSchedule?.length ? 'phased' : (property?.growthPct != null ? 'fixed' : 'auto'));
  if (mode === 'phased' && property?.growthSchedule?.length) {
    return normalizeGrowthSchedule(property.growthSchedule, property.growthPct ?? globals.propertyGrowthPct);
  }
  if (mode === 'fixed') return normalizeGrowthSchedule(null, property.growthPct ?? globals.propertyGrowthPct);
  return defaultGrowthScheduleForProperty(
    property?.subtype || 'established',
    property?.price ?? property?.value ?? 0,
    property?.year ?? START_YEAR,
    globals,
  );
}

export function propertyGrowthPctForYear(property, globals, year) {
  const heldYears = year - property.year;
  const freezeYears = globals.propertyValuationFreezeYears || 0;
  if (heldYears > 0 && heldYears <= freezeYears) return 0;
  const schedule = propertyGrowthSchedule(property, globals);
  return growthPctForHeldYears(schedule, Math.max(0, heldYears - freezeYears));
}

export function rentGrowthSchedule(property, globals) {
  if (property?.rentGrowthSchedule?.length) return normalizeGrowthSchedule(property.rentGrowthSchedule, globals.rentGrowthPct);
  if (property?.rentGrowthPct != null) return normalizeGrowthSchedule(null, property.rentGrowthPct);
  return defaultRentGrowthScheduleForProperty(property?.subtype || 'established', globals);
}

export function rentGrowthPctForYear(property, globals, year) {
  return growthPctForHeldYears(rentGrowthSchedule(property, globals), year - property.year);
}

export function annualRentForProperty(property, globals) {
  return property.annualRent ?? ((property.price ?? property.value ?? 0) * ((property.yieldPct ?? globals.propertyYieldPct) / 100));
}

export function annualPropertyExpenses(property, globals) {
  const valueBased = (property.value ?? property.price ?? 0) * ((globals.nonInterestCostPct || 0) / 100);
  return (property.annualExpenses ?? valueBased) + (property.annualExpenseAdditions || 0);
}

export function growthScheduleSummary(schedule) {
  return normalizeGrowthSchedule(schedule)
    .map((phase, idx) => {
      const label = phase.years == null ? 'thereafter' : idx === 0 ? `yrs 1-${phase.years}` : idx === 1 ? `yrs 6-${5 + phase.years}` : `${phase.years} yrs`;
      return `${label}: ${phase.pct.toFixed(1)}%`;
    })
    .join(' · ');
}

export function availableToInvestForYear(globals, year) {
  const base = AVAILABLE_TO_INVEST[year] || 0;
  const factor = incomeFactorForYear(globals, year);
  const baselineNetIncome = afterTaxIncome((globals.grossIncome || 0) * factor) + afterTaxIncome((globals.partnerGrossIncome || 0) * factor);
  const actualNetIncome = householdNet(globals, year);
  const adjusted = base - (baselineNetIncome - actualNetIncome);
  if (year !== START_YEAR) return adjusted;
  return adjusted * (globals.currentYearSurplusFraction ?? 1);
}

export function pporPrincipalRepaymentForYear(globals, ppor, cashOffset = 0) {
  const cfg = globals.ppor || {};
  if (cfg.repaymentMonthly != null && cfg.loanRatePct != null) {
    const annualRepayment = cfg.repaymentMonthly * 12;
    const offset = cfg.useCashAsOffset === false ? 0 : Math.max(0, cashOffset || 0);
    const interest = Math.max(0, (ppor.loan || 0) - offset) * ((cfg.loanRatePct || 0) / 100);
    return Math.max(0, Math.min(ppor.loan || 0, annualRepayment - interest));
  }
  return (ppor.originalLoan || ppor.loan || 0) * ((cfg.principalRepayPct || 0) / 100);
}

export function usablePporEquityForYear(ppor, globals = DEFAULT_GLOBALS, year = START_YEAR) {
  const inFreeze = (year - START_YEAR) < (globals.propertyValuationFreezeYears || 0);
  const assessedValue = inFreeze ? INITIAL_STATE.ppor.value : (ppor?.value || 0);
  const assessedLoan = inFreeze ? Math.max(ppor?.loan || 0, INITIAL_STATE.ppor.loan) : (ppor?.loan || 0);
  return Math.max(0, 0.8 * assessedValue - assessedLoan);
}

export function usableIpEquityForYear(properties, year, globals = DEFAULT_GLOBALS) {
  return properties
    .filter(property => year >= property.year)
    .reduce((sum, property) => sum + Math.max(0, 0.8 * property.value - property.loan), 0);
}

function annualRepaymentFactor(rate, years) {
  if (rate <= 0) return years > 0 ? 1 / years : 1;
  const payments = Math.max(1, years * 12);
  const monthlyRate = rate / 12;
  return (monthlyRate * Math.pow(1 + monthlyRate, payments)) / (Math.pow(1 + monthlyRate, payments) - 1) * 12;
}

// Lender-style NSR serviceability:
//   surplus = netIncome + shadedRent + negGearingAddBack − HEM − stressedPayments
//   must be ≥ 0. Solve for the new loan that drives surplus to 0.
export function borrowingCapacity(g, existingIps, ppor, prospective = null, year = START_YEAR) {
  const totalIpLoan = existingIps.reduce((s,p)=>s+p.loan,0);
  const pporDebt = (ppor?.loan ?? INITIAL_STATE.ppor.loan);
  const totalDebt = pporDebt + totalIpLoan;

  // Incremental debt the bank will assess. For equity-funded deposits the deposit + upfront costs
  // also become new debt (drawn against PPOR), so it's not just the IP-secured loan.
  let prospLoan = 0;
  if (prospective) {
    prospLoan = prospective.price * (1 - prospective.depositPct/100);
    const depositAndCosts = prospective.price * (prospective.depositPct/100) + prospective.price * (g.stampDutyPct/100);
    prospLoan += investmentFundingSplit(prospective, depositAndCosts).equityDraw;
  }
  const grossIncome = householdGross(g, year);
  const netIncome = householdNet(g, year);
  const dtiRoom = Math.max(0, g.dtiCap * grossIncome - totalDebt);

  const stressRate = (g.interestRatePct + g.stressBufferPct) / 100;
  const pporStressRate = ((g.ppor?.loanRatePct ?? g.interestRatePct) + g.stressBufferPct) / 100;
  const holdingRate = g.nonInterestCostPct / 100;
  const interestRate = g.interestRatePct / 100;

  const existingRent = existingIps.reduce((s,p)=>s + annualRentForProperty(p, g),0);
  const prospectiveRent = prospective ? prospective.price * (prospective.yieldPct/100) : 0;
  const existingRentalExpenses = existingIps.reduce((s,p)=>s + (p.value || p.price || 0) * holdingRate, 0);
  const prospectiveRentalExpenses = prospective ? prospective.price * holdingRate : 0;
  const shadedRent = (g.rentShadingPct/100) * (existingRent + prospectiveRent);
  const assessedRentalExpenses = existingRentalExpenses + prospectiveRentalExpenses;
  const netRentalIncome = shadedRent - assessedRentalExpenses;

  // Optional negative-gearing tax add-back. Default is off because the ING calculator example
  // anchors current capacity without relying on negative gearing relief.
  let negGearAddBack = 0;
  if (g.includeNegativeGearingInServiceability) {
    for (const p of existingIps) {
      const negGearAllowed = (p.subtype === 'new') || p.grandfathered;
      if (!negGearAllowed) continue;
      const rent = annualRentForProperty(p, g);
      const loss = p.loan*interestRate + p.value*holdingRate - rent;
      if (loss > 0) negGearAddBack += loss * investmentTaxRate(p, g, year);
    }
    if (prospective && prospective.subtype === 'new') {
      const loss = prospLoan*interestRate + prospective.price*holdingRate - prospectiveRent;
      if (loss > 0) negGearAddBack += loss * investmentTaxRate(prospective, g, year);
    }
  }

  const loanTermYears = g.serviceabilityLoanTermYears || 30;
  const newDebtRepaymentFactor = annualRepaymentFactor(stressRate, loanTermYears);
  const pporRepaymentFactor = g.ppor?.assessedRepaymentMonthly
    ? (g.ppor.assessedRepaymentMonthly * 12) / INITIAL_STATE.ppor.loan
    : annualRepaymentFactor(pporStressRate, g.ppor?.remainingTermYears || loanTermYears);
  const existingDebtRepaymentFactor = annualRepaymentFactor(stressRate, loanTermYears);
  const stressedExisting = pporDebt * pporRepaymentFactor + totalIpLoan * existingDebtRepaymentFactor;
  const creditCardCommitment = (g.creditCardLimit || 0) * ((g.creditCardAssessmentRatePct || 0) / 100) * 12;
  const otherCommitments = creditCardCommitment + (g.hecsAnnual || 0) + (g.serviceabilityBufferAnnual || 0);
  const availableForNewDebt = netIncome + netRentalIncome + negGearAddBack - g.livingExpensesAnnual - otherCommitments - stressedExisting;
  const servRoom = Math.max(0, availableForNewDebt / newDebtRepaymentFactor);

  return { dtiRoom, servRoom, grossIncome, netIncome, shadedRent, assessedRentalExpenses, netRentalIncome, negGearAddBack, stressedExisting, creditCardCommitment, otherCommitments, hem: g.livingExpensesAnnual };
}

export function assessScenarioMortgage(g, existingIps, ppor, investment, funding, year = START_YEAR) {
  const mortgage = {
    ...investment,
    baseLoan: funding.baseLoan || 0,
    equityDraw: funding.equityDraw || 0,
    price: investment.price || funding.securityValue || 0,
    completedValue: funding.completedValue || investment.completedValue,
    existingSecuredBalance: funding.existingSecuredBalance || investment.existingSecuredBalance || 0,
    interestPct: investment.interestPct ?? g.interestRatePct,
    yieldPct: investment.yieldPct ?? g.propertyYieldPct,
  };
  if (g.serviceabilityMode === 'legacy') {
    const cap = borrowingCapacity(g, existingIps, ppor, investment.type === 'property' ? mortgage : null, year);
    const totalNewDebt = mortgage.baseLoan + mortgage.equityDraw;
    const reasons = [];
    if (totalNewDebt > cap.dtiRoom) reasons.push('dti');
    if (totalNewDebt > cap.servRoom) reasons.push('insufficient-surplus');
    const existingDebt = (ppor?.loan || 0) + existingIps.reduce((sum, property) => sum + (property.loan || 0), 0);
    return {
      policyId: 'legacy-approximation',
      pass: reasons.length === 0,
      lender: {
        pass: reasons.length === 0,
        reasons,
        dtiCapacity: cap.dtiRoom,
        nsiCapacity: cap.servRoom,
        lvrCapacity: Number.POSITIVE_INFINITY,
        constrainedMaximum: Math.min(cap.dtiRoom, cap.servRoom),
        dtiIncomeAnnual: cap.grossIncome,
        ongoingDebt: existingDebt,
      },
      planning: { conservativeDtiCap: g.dtiCap, conservativeDtiPass: totalNewDebt <= cap.dtiRoom, securityLvrPass: true, lmiCostIncluded: true, reasons: [] },
    };
  }
  return assessMortgageTransaction({ globals: g, existingIps, ppor, mortgage, year });
}

// ---------- SIMULATION ----------
export function simulate(globals, investments, opts = {}) {
  const g = globals;
  const yearRows = [];
  let cash = INITIAL_STATE.cash;
  let stockBalance = INITIAL_STATE.stocks;
  let ppor = { value: INITIAL_STATE.ppor.value, loan: INITIAL_STATE.ppor.loan, originalLoan: INITIAL_STATE.ppor.loan };
  let deductiblePporDebtLots = [];

  const ips = INITIAL_STATE.investmentProperties.map(p => ({
    ...p, value: p.value ?? p.price, organicValue: p.organicValue ?? p.value ?? p.price,
    improvementValue: p.improvementValue || 0, originalLoan: p.originalLoan ?? p.loan, carriedLoss: p.carriedLoss || 0,
  }));

  const byYear = {};
  for (const inv of investments) (byYear[inv.year] ||= []).push(inv);

  let totalInvestedShortfall = 0;

  const snapshotForYear = (year) => {
    const activeIps = ips.filter(property => year >= property.year);
    const ipValue = activeIps.reduce((sum, property) => sum + property.value, 0);
    const ipLoan = activeIps.reduce((sum, property) => sum + property.loan, 0);
    const ipEquity = ipValue - ipLoan;
    const pporEquity = ppor.value - ppor.loan;
    const usablePporEquity = usablePporEquityForYear(ppor, g, year);
    const usableIpEquity = usableIpEquityForYear(activeIps, year, g);
    const totalDebt = ppor.loan + ipLoan;
    const netWorth = cash + stockBalance + pporEquity + ipEquity;
    return {
      cash,
      stocks: stockBalance,
      pporValue: ppor.value,
      pporLoan: ppor.loan,
      pporEquity,
      ipValue,
      ipLoan,
      ipEquity,
      totalDebt,
      netWorth,
      protectedCashBuffer: cashBufferForYear(g, year),
      usableEquity: usablePporEquity + usableIpEquity,
    };
  };

  for (const year of YEARS) {
    const yearLog = { year, events: [], warnings: [] };
    const investmentSteps = [];
    const surplus = availableToInvestForYear(g, year);
    cash += surplus;

    // Cash interest on opening balance. If cash is in the PPOR offset, it saves home-loan
    // interest instead of earning separate interest.
    const cashOpening = cash - surplus;
    const cashInterest = g.ppor?.useCashAsOffset ? 0 : cashOpening * (g.cashReturnPct/100);
    const cashInterestTax = cashInterest * g.marginalTaxRate;
    cash += cashInterest - cashInterestTax;

    // PPOR: grow + amortise (P&I assumed paid from expenses budget)
    const pporGrowthPct = (year - START_YEAR) < (g.propertyValuationFreezeYears || 0) ? 0 : g.ppor.growthPct;
    ppor.value *= (1 + pporGrowthPct/100);
    const offsetForMortgage = g.ppor?.useCashAsOffset === false ? 0 : Math.max(0, cash);
    const pporLoanRate = (g.ppor?.loanRatePct ?? g.interestRatePct ?? 0) / 100;
    const deductiblePporDebt = deductiblePporDebtLots.reduce((sum, lot) => sum + lot.amount, 0);
    const deductibleInterestBase = Math.min(Math.max(0, deductiblePporDebt), Math.max(0, ppor.loan - offsetForMortgage));
    const deductiblePporInterest = deductibleInterestBase * pporLoanRate;
    const deductiblePporTaxBenefit = deductibleDebtTaxBenefit(deductiblePporDebtLots, pporLoanRate, deductibleInterestBase, g, year);
    const pporPay = pporPrincipalRepaymentForYear(g, ppor, cash);
    ppor.loan = Math.max(0, ppor.loan - pporPay);
    deductiblePporDebtLots = scaleDeductibleDebtLots(deductiblePporDebtLots, ppor.loan);
    cash += deductiblePporTaxBenefit;

    // Existing IPs
    let ipNetCashflow = 0;
    for (const ip of ips) {
      if (year < ip.year) continue;
      if (year > ip.year) {
        if (ip.developed) {
          ip.organicValue *= (1 + propertyGrowthPctForYear(ip, g, year)/100);
          ip.improvementValue *= (1 + (ip.improvementGrowthPct ?? g.development?.improvementGrowthPct ?? 2)/100);
          ip.value = ip.organicValue + ip.improvementValue;
        } else {
          ip.value *= (1 + propertyGrowthPctForYear(ip, g, year)/100);
          ip.organicValue = ip.value;
        }
      }
      if (year > ip.year) ip.annualRent = annualRentForProperty(ip, g) * (1 + rentGrowthPctForYear(ip, g, year)/100);
      const rent = annualRentForProperty(ip, g);
      let interest = 0;
      let principal = 0;
      if (ip.loanFacilities?.length) {
        for (const facility of ip.loanFacilities) {
          const facilityRate = (facility.interestPct ?? ip.interestPct ?? g.interestRatePct) / 100;
          interest += facility.balance * facilityRate;
          const heldMonths = Math.max(0, year - (facility.startYear ?? ip.year)) * 12;
          const inInterestOnlyPeriod = facility.repaymentType === 'IO' && heldMonths < (facility.ioMonths || 0);
          const facilityPrincipal = inInterestOnlyPeriod ? 0 : facility.originalLoan * (g.principalRepayPct/100);
          principal += Math.min(facility.balance, facilityPrincipal);
          facility.balance = Math.max(0, facility.balance - facilityPrincipal);
        }
        ip.loan = ip.loanFacilities.reduce((sum, facility) => sum + facility.balance, 0);
      } else {
        const interestRate = (ip.interestPct ?? g.interestRatePct)/100;
        interest = ip.loan * interestRate;
        const heldMonths = Math.max(0, year - ip.year) * 12;
        const inInterestOnlyPeriod = ip.repaymentType === 'IO' && heldMonths < (ip.ioMonths || 0);
        principal = Math.min(ip.loan, inInterestOnlyPeriod ? 0 : ip.originalLoan * (g.principalRepayPct/100));
        ip.loan = Math.max(0, ip.loan - principal);
      }
      const holding = annualPropertyExpenses(ip, g);
      const taxable = rent - interest - holding;
      const negGearAllowed = (ip.subtype === 'new') || ip.grandfathered;
      let tax;
      if (taxable >= 0) {
        const offset = Math.min(ip.carriedLoss || 0, taxable);
        const netTaxable = taxable - offset;
        ip.carriedLoss = (ip.carriedLoss || 0) - offset;
        tax = netTaxable * investmentTaxRate(ip, g, year);
      } else if (negGearAllowed) {
        tax = taxable * investmentTaxRate(ip, g, year); // refund (negative tax)
      } else {
        ip.carriedLoss = (ip.carriedLoss || 0) + (-taxable);
        tax = 0;
      }
      const cashflow = rent - interest - holding - principal - tax;
      ipNetCashflow += cashflow;
    }
    cash += ipNetCashflow;

    // Stocks: total return less dividends (paid as cash); price-only growth on stock balance.
    const stockGrowth = stockBalance * (g.stockGrowthPct/100);
    const dividends = stockBalance * (g.stockDividendPct/100);
    const divTax = dividends * ((g.stockDividendTaxRatePct ?? (g.marginalTaxRate * 100)) / 100);
    stockBalance += stockGrowth;
    cash += dividends - divTax;
    stockBalance -= dividends;
    stockBalance = Math.max(0, stockBalance);

    // Snapshot pre-purchase state so the UI can evaluate "what could I buy this year"
    // using the same lender logic as actual feasibility checks.
    const decisionCash = cash;
    const decisionPpor = { value: ppor.value, loan: ppor.loan, deductibleDebt: deductiblePporDebtLots.reduce((sum, lot) => sum + lot.amount, 0) };
    const decisionIps = ips.filter(p=>year>=p.year).map(p => ({
      id: p.id,
      loan: p.loan,
      value: p.value,
      yieldPct: p.yieldPct,
      annualRent: annualRentForProperty(p, g),
      annualExpenses: annualPropertyExpenses(p, g),
      interestPct: p.interestPct,
      postcode: p.postcode,
      remainingTermMonths: p.remainingTermMonths,
      repaymentType: p.repaymentType,
      ioMonths: p.ioMonths,
      includeNegativeGearing: p.includeNegativeGearing,
      loanFacilities: p.loanFacilities?.map(facility => ({ ...facility })),
      year: p.year,
      subtype: p.subtype,
      owner: p.owner,
      primaryOwnershipPct: ownershipPrimaryPct(p),
      grandfathered: p.grandfathered,
      developable: p.developable,
      developed: p.developed,
    }));

    // Process scheduled investments
    for (const inv of (byYear[year] || [])) {
      const before = snapshotForYear(year);
      const warningStart = yearLog.warnings.length;
      if (inv.type === 'stock') {
        const amt = inv.amount;
        const minCashBuffer = cashBufferForYear(g, year);
        const { source, cashUsed, equityDraw } = investmentFundingSplit(inv, amt);
        const pporUsable = usablePporEquityForYear(ppor, g, year);
        const usableEquity = pporUsable; // Equity draws are currently modelled only as PPOR-secured top-ups.
        let ok = true;
        if ((cash - cashUsed) < minCashBuffer) {
          const usableNow = Math.max(0, cash - minCashBuffer);
          yearLog.warnings.push(`Cash shortfall: need ${fmt(amt)} for ${inv.name}, usable ${fmt(usableNow)} after buffer ${fmt(minCashBuffer)}`);
          ok = false;
        }
        if (equityDraw > usableEquity) {
          yearLog.warnings.push(`Equity shortfall for ${inv.name}: need ${fmt(equityDraw)}, usable ${fmt(usableEquity)}`);
          ok = false;
        }
        const mortgageAssessment = equityDraw > 0
          ? assessScenarioMortgage(g, ips.filter(p=>year>=p.year), ppor, inv, { baseLoan: 0, equityDraw }, year)
          : null;
        if (mortgageAssessment && !mortgageAssessment.pass) {
          const reasons = [...mortgageAssessment.lender.reasons, ...mortgageAssessment.planning.reasons];
          yearLog.warnings.push(`Mortgage declined for ${inv.name}: ${reasons.join(', ') || 'policy constraints'}`);
          ok = false;
        }
        if (!ok && opts.allowInfeasible !== true) {
          investmentSteps.push({
            id: inv.id,
            year,
            type: inv.type,
            name: inv.name,
            investment: { amount: amt, source },
            funding: { cashUsed, equityDraw, totalRequired: amt },
            before,
            after: snapshotForYear(year),
            mortgageAssessment,
            warnings: yearLog.warnings.slice(warningStart),
            skipped: true,
          });
          continue;
        }

        cash -= cashUsed;
        ppor.loan += equityDraw;
        deductiblePporDebtLots = addDeductibleDebtLot(deductiblePporDebtLots, equityDraw + tracedRedrawAmount(g, ppor, cashUsed), inv, g);
        deductiblePporDebtLots = scaleDeductibleDebtLots(deductiblePporDebtLots, ppor.loan);
        stockBalance += amt;
        yearLog.events.push(`Buy stocks ${fmt(amt)} (${source}${cashUsed && equityDraw ? `: ${fmt(cashUsed)} cash, ${fmt(equityDraw)} equity` : ''})`);
        investmentSteps.push({
          id: inv.id,
          year,
          type: inv.type,
          name: inv.name,
          investment: { amount: amt, source },
          funding: { cashUsed, equityDraw, totalRequired: amt },
          before,
          after: snapshotForYear(year),
          mortgageAssessment,
          warnings: yearLog.warnings.slice(warningStart),
          skipped: false,
        });
      } else if (inv.type === 'development') {
        const target = ips.find(property => property.id === inv.targetId && year >= property.year);
        const minimumWaitYears = inv.minimumWaitYears ?? g.development?.minimumWaitYears ?? 2;
        const buildCost = inv.buildCost ?? g.development?.buildCost ?? 328000;
        const valueAdded = inv.valueAdded ?? g.development?.valueAdded ?? 295200;
        const annualRentAdded = inv.annualRentAdded ?? g.development?.annualRentAdded ?? 28600;
        const annualCostsAdded = inv.annualCostsAdded ?? g.development?.annualCostsAdded ?? 5720;
        const { cashUsed, equityDraw: developmentLoan } = investmentFundingSplit(inv, buildCost);
        const minCashBuffer = cashBufferForYear(g, year);
        let ok = true;
        let mortgageAssessment = null;
        if (!target || !target.developable || target.developed || year - target.year < minimumWaitYears) {
          yearLog.warnings.push(`Development unavailable for ${inv.name}: eligible land-rich property and wait period required`);
          ok = false;
        }
        if ((cash - cashUsed) < minCashBuffer) {
          yearLog.warnings.push(`Cash shortfall: need ${fmt(cashUsed)} for ${inv.name}, usable ${fmt(Math.max(0, cash - minCashBuffer))} after buffer ${fmt(minCashBuffer)}`);
          ok = false;
        }
        if (target) {
          const completedValue = target.value + valueAdded;
          const development = {
            ...inv,
            kind: 'development',
            price: completedValue,
            completedValue,
            existingSecuredBalance: target.loan,
            valueAdded,
            annualRentAdded,
            annualCostsAdded,
            interestPct: inv.interestPct ?? target.interestPct ?? g.interestRatePct,
            owner: target.owner,
            primaryOwnershipPct: target.primaryOwnershipPct,
            lmiWaived: true,
          };
          mortgageAssessment = developmentLoan > 0
            ? assessScenarioMortgage(g, ips.filter(p=>year>=p.year), ppor, development, {
                baseLoan: developmentLoan,
                equityDraw: 0,
                securityValue: completedValue,
                completedValue,
                existingSecuredBalance: target.loan,
              }, year)
            : null;
          if (mortgageAssessment && !mortgageAssessment.pass) {
            const reasons = [...mortgageAssessment.lender.reasons, ...mortgageAssessment.planning.reasons];
            yearLog.warnings.push(`Mortgage declined for ${inv.name}: ${reasons.join(', ') || 'policy constraints'}`);
            ok = false;
          }
        }
        if (!ok && opts.allowInfeasible !== true) {
          investmentSteps.push({
            id: inv.id, year, type: inv.type, name: inv.name,
            investment: { targetId: inv.targetId, buildCost, valueAdded, annualRentAdded },
            funding: { cashUsed, developmentLoan, totalRequired: buildCost },
            before, after: snapshotForYear(year), mortgageAssessment,
            warnings: yearLog.warnings.slice(warningStart), skipped: true,
          });
          continue;
        }
        cash -= cashUsed;
        deductiblePporDebtLots = addDeductibleDebtLot(
          deductiblePporDebtLots,
          tracedRedrawAmount(g, ppor, cashUsed),
          target || inv,
          g,
        );
        deductiblePporDebtLots = scaleDeductibleDebtLots(deductiblePporDebtLots, ppor.loan);
        if (target) {
          const priorValue = target.value;
          target.organicValue = target.organicValue ?? priorValue;
          target.loan += developmentLoan;
          target.originalLoan += developmentLoan;
          if (!target.loanFacilities?.length) {
            target.loanFacilities = [{
              id: `${target.id}-original`, balance: target.loan - developmentLoan,
              originalLoan: target.originalLoan - developmentLoan,
              interestPct: target.interestPct ?? g.interestRatePct,
              remainingTermMonths: target.remainingTermMonths ?? 360,
              repaymentType: target.repaymentType || 'PI', ioMonths: target.ioMonths || 0,
              startYear: target.year,
            }];
          }
          if (developmentLoan > 0) target.loanFacilities.push({
            id: `${inv.id}-facility`, balance: developmentLoan, originalLoan: developmentLoan,
            interestPct: inv.interestPct ?? target.interestPct ?? g.interestRatePct,
            remainingTermMonths: Math.max(1, Math.round((inv.loanTermYears || g.serviceabilityLoanTermYears || 30) * 12)),
            repaymentType: inv.repaymentType || 'PI', ioMonths: inv.ioMonths || 0,
            startYear: year,
          });
          target.improvementValue = (target.improvementValue || 0) + valueAdded;
          target.improvementGrowthPct = inv.improvementGrowthPct ?? g.development?.improvementGrowthPct ?? 2;
          target.value = target.organicValue + target.improvementValue;
          target.annualRent = annualRentForProperty(target, g) + annualRentAdded;
          target.annualExpenseAdditions = (target.annualExpenseAdditions || 0) + annualCostsAdded;
          target.developed = true;
          target.developmentYear = year;
        }
        yearLog.events.push(`Build second dwelling on ${target?.name || inv.targetId}: cost ${fmt(buildCost)}, value added ${fmt(valueAdded)}, rent added ${fmt(annualRentAdded)}/yr`);
        investmentSteps.push({
          id: inv.id, year, type: inv.type, name: inv.name,
          investment: { targetId: inv.targetId, buildCost, valueAdded, annualRentAdded },
          funding: { cashUsed, developmentLoan, totalRequired: buildCost },
          before, after: snapshotForYear(year), mortgageAssessment,
          warnings: yearLog.warnings.slice(warningStart), skipped: false,
        });
      } else if (inv.type === 'property') {
        const deposit = inv.price * (inv.depositPct/100);
        const upfront = inv.price * (g.stampDutyPct/100) + (inv.additionalPurchaseCosts || 0) + (inv.lmiAmount || 0);
        const baseLoan = inv.price - deposit;
        const depositAndCosts = deposit + upfront;
        const depositSource = inv.depositSource || 'cash';

        const pporUsable = usablePporEquityForYear(ppor, g, year);
        const usableEquity = pporUsable; // Equity draws are currently modelled only as PPOR-secured top-ups.

        const { cashUsed, equityDraw } = investmentFundingSplit(inv, depositAndCosts);
        const totalNewDebt = baseLoan + equityDraw;

        const mortgageAssessment = assessScenarioMortgage(
          g,
          ips.filter(p=>year>=p.year),
          ppor,
          inv,
          { baseLoan, equityDraw },
          year,
        );
        let ok = true;
        const minCashBuffer = cashBufferForYear(g, year);
        if ((cash - cashUsed) < minCashBuffer) {
          const usableNow = Math.max(0, cash - minCashBuffer);
          yearLog.warnings.push(`Cash shortfall: need ${fmt(cashUsed)} for ${inv.name}, usable ${fmt(usableNow)} after buffer ${fmt(minCashBuffer)}`); ok = false;
        }
        if (equityDraw > usableEquity) {
          yearLog.warnings.push(`Equity shortfall for ${inv.name}: need ${fmt(equityDraw)}, usable ${fmt(usableEquity)}`); ok = false;
        }
        if (!mortgageAssessment.pass) {
          const reasons = [...mortgageAssessment.lender.reasons, ...mortgageAssessment.planning.reasons];
          yearLog.warnings.push(`Mortgage declined for ${inv.name}: ${reasons.join(', ') || 'policy constraints'}`);
          ok = false;
        }
        if (!ok && opts.allowInfeasible !== true) {
          investmentSteps.push({
            id: inv.id,
            year,
            type: inv.type,
            subtype: inv.subtype || 'established',
            name: inv.name,
            investment: { price: inv.price, depositPct: inv.depositPct, source: depositSource },
            funding: { deposit, upfront, baseLoan, cashUsed, equityDraw, totalRequired: depositAndCosts, totalNewDebt },
            before,
            after: snapshotForYear(year),
            mortgageAssessment,
            warnings: yearLog.warnings.slice(warningStart),
            skipped: true,
          });
          continue;
        }

        cash -= cashUsed;
        ppor.loan += equityDraw;
        deductiblePporDebtLots = addDeductibleDebtLot(deductiblePporDebtLots, equityDraw + tracedRedrawAmount(g, ppor, cashUsed), inv, g);
        deductiblePporDebtLots = scaleDeductibleDebtLots(deductiblePporDebtLots, ppor.loan);
        ips.push({
          id: inv.id, name: inv.name, year, price: inv.price, value: inv.price, organicValue: inv.price, improvementValue: 0,
          loan: baseLoan, originalLoan: baseLoan,
          loanFacilities: baseLoan > 0 ? [{
            id: `${inv.id}-property`, balance: baseLoan, originalLoan: baseLoan,
            interestPct: inv.interestPct ?? g.interestRatePct,
            remainingTermMonths: Math.max(1, Math.round((inv.loanTermYears || g.serviceabilityLoanTermYears || 30) * 12)),
            repaymentType: inv.repaymentType || 'PI', ioMonths: inv.ioMonths || 0,
            startYear: year,
          }] : [],
          yieldPct: inv.yieldPct, annualRent: annualRentForProperty(inv, g), rentGrowthPct: inv.rentGrowthPct,
          annualExpenses: inv.annualExpenses,
          annualExpenseAdditions: 0,
          rentGrowthSchedule: rentGrowthSchedule(inv, g), growthPct: inv.growthPct,
          growthMode: inv.growthMode || (inv.growthSchedule?.length ? 'phased' : (inv.growthPct != null ? 'fixed' : 'auto')),
          growthSchedule: propertyGrowthSchedule(inv, g),
          interestPct: inv.interestPct ?? g.interestRatePct,
          postcode: inv.postcode || g.defaultInvestmentPostcode || g.householdPostcode,
          remainingTermMonths: Math.max(1, Math.round((inv.loanTermYears || g.serviceabilityLoanTermYears || 30) * 12)),
          repaymentType: inv.repaymentType || 'PI',
          ioMonths: inv.ioMonths || 0,
          includeNegativeGearing: inv.includeNegativeGearing ?? g.includeNegativeGearingInServiceability ?? true,
          subtype: inv.subtype || 'established',
          owner: inv.owner || 'primary',
          primaryOwnershipPct: ownershipPrimaryPct(inv),
          grandfathered: false,
          carriedLoss: 0,
          depositSource,
          cashUsed,
          equityDraw,
          developable: !!inv.developable,
          developed: false,
        });
        yearLog.events.push(`Buy property ${inv.name} ${fmt(inv.price)} (loan ${fmt(baseLoan)}${cashUsed?`, cash ${fmt(cashUsed)}`:''}${equityDraw?`, equity draw ${fmt(equityDraw)}`:''})`);
        investmentSteps.push({
          id: inv.id,
          year,
          type: inv.type,
          subtype: inv.subtype || 'established',
          name: inv.name,
          investment: { price: inv.price, depositPct: inv.depositPct, source: depositSource },
          funding: { deposit, upfront, baseLoan, cashUsed, equityDraw, totalRequired: depositAndCosts, totalNewDebt },
          before,
          after: snapshotForYear(year),
          mortgageAssessment,
          warnings: yearLog.warnings.slice(warningStart),
          skipped: false,
        });
      }
    }

    if (cash < 0) {
      yearLog.warnings.push(`Cash negative: ${fmt(cash)}`);
      totalInvestedShortfall += -cash;
    }
    const protectedCashBuffer = cashBufferForYear(g, year);
    if (cashBufferEnforcedForYear(g, year) && cash >= 0 && cash < protectedCashBuffer) {
      yearLog.warnings.push(`Cash reserve breached: ${fmt(cash)} < protected buffer ${fmt(protectedCashBuffer)}`);
    }

    const totalIpValue = ips.filter(p=>year>=p.year).reduce((s,p)=>s+p.value,0);
    const totalIpLoan = ips.filter(p=>year>=p.year).reduce((s,p)=>s+p.loan,0);
    const netWorth = cash + stockBalance + ppor.value - ppor.loan + totalIpValue - totalIpLoan;
    const totalDebt = ppor.loan + totalIpLoan;
    const capNow = borrowingCapacity(g, ips.filter(p=>year>=p.year), ppor, null, year);
    yearRows.push({
      year, surplus,
      cash, stocks: stockBalance,
      pporValue: ppor.value, pporLoan: ppor.loan,
      pporDeductibleDebt: deductiblePporDebtLots.reduce((sum, lot) => sum + lot.amount, 0),
      pporDeductibleInterest: deductiblePporInterest,
      pporDeductibleTaxBenefit: deductiblePporTaxBenefit,
      ipValue: totalIpValue, ipLoan: totalIpLoan,
      ipCount: ips.filter(p=>year>=p.year).length,
      ipCashflow: ipNetCashflow,
      netWorth, totalDebt, protectedCashBuffer,
      dtiUsed: totalDebt / householdGross(g, year),
      borrowingRoom: Math.min(capNow.dtiRoom, capNow.servRoom),
      decisionCash,
      decisionPpor,
      decisionIps,
      investmentSteps,
      events: yearLog.events,
      warnings: yearLog.warnings,
    });
  }
  return { yearRows, totalInvestedShortfall };
}

// ---------- HELPERS ----------
export function getRow(sim, year) { return sim.yearRows.find(r => r.year === year); }
export function allWarnings(sim) {
  return sim.yearRows.flatMap(r => r.warnings.map(w => ({ year: r.year, warning: w })));
}
