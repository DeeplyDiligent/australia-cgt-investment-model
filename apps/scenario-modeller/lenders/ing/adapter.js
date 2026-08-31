import { evaluateIngServiceability, ING_POLICY } from './serviceability.js';

const assessmentCache = new Map();
const MAX_CACHE_ENTRIES = 50000;

function clampShare(value) {
  return Math.max(0, Math.min(1, Number(value) || 0));
}

function ownershipFor(investment) {
  const primary = clampShare((investment?.primaryOwnershipPct ?? (investment?.owner === 'partner' ? 0 : investment?.owner === 'joint' ? 50 : 100)) / 100);
  return { primary, partner: 1 - primary };
}

function annualRent(property, globals) {
  if (property?.annualRent != null) return Number(property.annualRent) || 0;
  const value = property?.price ?? property?.value ?? 0;
  const yieldPct = property?.yieldPct ?? globals.propertyYieldPct ?? 0;
  return value * yieldPct / 100;
}

function annualPropertyExpenses(property, globals) {
  const valueBased = (property?.value ?? property?.price ?? 0) * (globals.nonInterestCostPct || 0) / 100;
  return (property?.annualExpenses ?? valueBased) + (property?.annualExpenseAdditions || 0);
}

function incomeFactor(globals, year) {
  return Math.pow(1 + (globals.incomeGrowthPct || 0) / 100, Math.max(0, year - 2026));
}

function applicantIncome(globals, key, ceasesYearKey, zeroYearsKey, year, factor) {
  if (Array.isArray(globals[zeroYearsKey]) && globals[zeroYearsKey].map(Number).includes(Number(year))) return 0;
  if (globals[ceasesYearKey] != null && year >= Number(globals[ceasesYearKey])) return 0;
  return (globals[key] || 0) * factor;
}

export function buildIngApplication({ globals, existingIps = [], ppor, mortgage, year = 2026 }) {
  const factor = incomeFactor(globals, year);
  const postcode = String(globals.householdPostcode || '2762').padStart(4, '0');
  const applicants = [
    {
      id: 'primary',
      incomeItems: [{ category: 'payg', annualAmount: applicantIncome(globals, 'grossIncome', 'primaryIncomeCeasesYear', 'primaryZeroIncomeYears', year, factor) }],
      hasHelpDebt: !!globals.primaryHasHelpDebt,
      helpBalance: globals.primaryHelpBalance || 0,
      declaredHelpRepaymentAnnual: globals.primaryHelpRepaymentAnnual || 0,
    },
  ];
  if ((globals.partnerGrossIncome || 0) > 0) {
    applicants.push({
      id: 'partner',
      incomeItems: [{ category: 'payg', annualAmount: applicantIncome(globals, 'partnerGrossIncome', 'partnerIncomeCeasesYear', 'partnerZeroIncomeYears', year, factor) }],
      hasHelpDebt: globals.partnerHasHelpDebt ?? ((globals.hecsAnnual || 0) > 0),
      helpBalance: globals.partnerHelpBalance || 0,
      declaredHelpRepaymentAnnual: globals.partnerHelpRepaymentAnnual ?? 0,
    });
  }

  const rentalProperties = existingIps.map(property => ({
    value: property.value ?? property.price ?? 0,
    postcode: String(property.postcode || globals.defaultInvestmentPostcode || postcode).padStart(4, '0'),
    annualRent: annualRent(property, globals),
    annualExpenses: annualPropertyExpenses(property, globals),
    ownership: ownershipFor(property),
  }));

  const liabilities = [];
  if ((ppor?.loan || 0) > 0) {
    liabilities.push({
      type: 'homeLoan',
      purpose: 'ownerOccupied',
      balance: ppor.loan,
      currentRate: (globals.ppor?.loanRatePct ?? globals.interestRatePct ?? 0) / 100,
      remainingMonths: Math.max(1, Math.round(((ppor.remainingTermYears ?? globals.ppor?.remainingTermYears ?? 30) - Math.max(0, year - 2026)) * 12)),
      ownership: applicants.length > 1 ? { primary: 0.5, partner: 0.5 } : { primary: 1 },
    });
  }
  for (const property of existingIps) {
    const facilities = property.loanFacilities?.length ? property.loanFacilities : [{
      id: `${property.id || 'property'}-aggregate`, balance: property.loan,
      interestPct: property.interestPct, remainingTermMonths: property.remainingTermMonths ?? 360,
      repaymentType: property.repaymentType || 'PI', ioMonths: property.ioMonths || 0,
      startYear: property.year || year,
    }];
    for (const facility of facilities) {
      if (!(facility.balance > 0)) continue;
      const elapsedMonths = Math.max(0, year - (facility.startYear || year)) * 12;
      liabilities.push({
        type: 'investmentLoan',
        purpose: 'investment',
        balance: facility.balance,
        currentRate: (facility.interestPct ?? property.interestPct ?? globals.interestRatePct ?? 0) / 100,
        remainingMonths: Math.max(1, Math.round((facility.remainingTermMonths ?? 360) - elapsedMonths)),
        repaymentType: facility.repaymentType || 'PI',
        ioMonths: Math.max(0, (facility.ioMonths || 0) - elapsedMonths),
        ownership: ownershipFor(property),
        includeNegativeGearing: property.includeNegativeGearing ?? globals.includeNegativeGearingInServiceability ?? true,
      });
    }
  }
  const cardLimit = globals.creditCardLimit || 0;
  if (cardLimit > 0) liabilities.push({ type: 'NonINGcc', limit: cardLimit });

  const proposedLoans = [];
  if (mortgage?.baseLoan > 0) {
    const isDevelopment = mortgage.kind === 'development';
    if (isDevelopment) {
      const targetIndex = existingIps.findIndex(property => property.id === mortgage.targetId);
      if (targetIndex >= 0) {
        const target = existingIps[targetIndex];
        rentalProperties[targetIndex] = {
          ...rentalProperties[targetIndex],
          value: mortgage.completedValue,
          annualRent: rentalProperties[targetIndex].annualRent + (mortgage.annualRentAdded || 0),
          annualExpenses: annualPropertyExpenses({
            ...target,
            value: mortgage.completedValue,
            annualExpenseAdditions: (target.annualExpenseAdditions || 0) + (mortgage.annualCostsAdded || 0),
          }, globals),
        };
      }
    }
    proposedLoans.push({
      id: `${mortgage.id || 'mortgage'}-${isDevelopment ? 'development' : 'property'}`,
      purpose: 'investment',
      securityValue: isDevelopment ? mortgage.completedValue : mortgage.price,
      existingSecuredBalance: isDevelopment ? (mortgage.existingSecuredBalance || 0) : 0,
      principal: mortgage.baseLoan,
      currentRate: (mortgage.interestPct ?? globals.interestRatePct ?? 0) / 100,
      revertRate: mortgage.revertRatePct ? mortgage.revertRatePct / 100 : 0,
      termMonths: Math.max(1, Math.round((mortgage.loanTermYears || globals.serviceabilityLoanTermYears || 30) * 12)),
      repaymentType: mortgage.repaymentType || 'PI',
      ioMonths: mortgage.ioMonths || 0,
      ownership: ownershipFor(mortgage),
      includeNegativeGearing: mortgage.includeNegativeGearing ?? globals.includeNegativeGearingInServiceability ?? true,
    });
    if (!isDevelopment) {
      rentalProperties.push({
        value: mortgage.price,
        postcode: String(mortgage.postcode || globals.defaultInvestmentPostcode || postcode).padStart(4, '0'),
        annualRent: mortgage.annualRent ?? mortgage.price * ((mortgage.yieldPct ?? globals.propertyYieldPct ?? 0) / 100),
        annualExpenses: mortgage.annualExpenses ?? mortgage.price * (globals.nonInterestCostPct || 0) / 100,
        ownership: ownershipFor(mortgage),
      });
    }
  }
  if (mortgage?.equityDraw > 0) {
    proposedLoans.push({
      id: `${mortgage.id || 'mortgage'}-equity`,
      purpose: 'investment',
      securityValue: ppor?.value || 0,
      existingSecuredBalance: ppor?.loan || 0,
      principal: mortgage.equityDraw,
      currentRate: (globals.ppor?.loanRatePct ?? globals.interestRatePct ?? 0) / 100,
      termMonths: Math.max(1, Math.round(((globals.ppor?.remainingTermYears || 30) - Math.max(0, year - 2026)) * 12)),
      repaymentType: 'PI',
      ownership: ownershipFor(mortgage),
      includeNegativeGearing: mortgage.includeNegativeGearing ?? globals.includeNegativeGearingInServiceability ?? true,
    });
  }

  return {
    assessmentDate: `${year}-12-31`,
    applicants,
    households: [{
      members: applicants.map((_, index) => index),
      postcode,
      dependants: globals.dependants || 0,
      declaredNonDiscretionaryMonthly: Math.max(0, (globals.livingExpensesAnnual || 0) / 12),
      declaredDiscretionaryMonthly: Math.max(0, (globals.discretionaryExpensesAnnual || 0) / 12),
    }],
    rentalProperties,
    liabilities,
    proposedLoans,
  };
}

export function assessMortgageTransaction({ globals, existingIps = [], ppor, mortgage, year = 2026 }) {
  const application = buildIngApplication({ globals, existingIps, ppor, mortgage, year });
  const conservativeDtiCap = Number(globals.planningDtiCap ?? globals.dtiCap ?? 6);
  const cacheKey = JSON.stringify([ING_POLICY.id, conservativeDtiCap, mortgage.lmiAmount || 0, mortgage.lmiWaived === true, application]);
  const cached = assessmentCache.get(cacheKey);
  if (cached) return cached;
  const lender = evaluateIngServiceability(application);
  const conservativeDtiPass = lender.dti <= conservativeDtiCap + 1e-9;
  const securityLvrPass = lender.proposedLoans.every(item => item.lvr <= ING_POLICY.serviceability.productMaxLvr + 1e-9);
  const propertyLvr = mortgage.price > 0 ? (mortgage.baseLoan || 0) / mortgage.price : 0;
  const lmiCostIncluded = propertyLvr <= 0.80 + 1e-9 || (mortgage.lmiAmount || 0) > 0 || mortgage.lmiWaived === true;
  const planningReasons = [];
  if (!conservativeDtiPass) planningReasons.push('conservative-dti');
  if (!securityLvrPass) planningReasons.push('security-lvr');
  if (!lmiCostIncluded) planningReasons.push('lmi-not-included');
  if (mortgage.kind === 'development') {
    const completedLvr = mortgage.completedValue > 0
      ? ((mortgage.existingSecuredBalance || 0) + (mortgage.baseLoan || 0)) / mortgage.completedValue
      : Infinity;
    if (completedLvr > Number(globals.planningMaxSecurityLvr ?? 0.80) + 1e-9) planningReasons.push('development-lvr');
  }
  const result = {
    policyId: lender.policyId,
    pass: lender.pass && planningReasons.length === 0,
    lender,
    planning: { conservativeDtiCap, conservativeDtiPass, securityLvrPass, propertyLvr, lmiCostIncluded, reasons: planningReasons },
    application,
  };
  if (assessmentCache.size >= MAX_CACHE_ENTRIES) assessmentCache.clear();
  assessmentCache.set(cacheKey, result);
  return result;
}
