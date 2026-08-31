import { ING_POLICY } from './policy-36.2.2-config-118.js';

const MONTHS_PER_YEAR = 12;
const WEEKS_PER_YEAR = 52;
const EPSILON = 1e-9;

function finite(value, label, { min = 0, optional = false } = {}) {
  if (optional && (value == null || value === '')) return 0;
  const number = Number(value);
  if (!Number.isFinite(number) || number < min) throw new Error(`${label} must be a finite number >= ${min}`);
  return number;
}

export function monthlyPmt(principal, annualRate, months) {
  const p = finite(principal, 'principal');
  const n = Math.max(1, Math.round(finite(months, 'months', { min: 1 })));
  const rate = finite(annualRate, 'annualRate') / MONTHS_PER_YEAR;
  if (rate === 0) return p / n;
  const factor = Math.pow(1 + rate, n);
  return p * rate * factor / (factor - 1);
}

export function principalFromMonthlyPmt(payment, annualRate, months) {
  const amount = finite(payment, 'payment');
  const n = Math.max(1, Math.round(finite(months, 'months', { min: 1 })));
  const rate = finite(annualRate, 'annualRate') / MONTHS_PER_YEAR;
  if (rate === 0) return amount * n;
  return amount * (1 - Math.pow(1 + rate, -n)) / rate;
}

function incomePolicy(category) {
  return ING_POLICY.incomeCategories[category] || ING_POLICY.incomeCategories.OTHER_TAXABLE;
}

export function ingIncomeTax(annualTaxableIncome) {
  const income = Math.max(0, finite(annualTaxableIncome, 'annualTaxableIncome'));
  const band = ING_POLICY.paygConfig.rates.find(item => income <= item.max) || ING_POLICY.paygConfig.rates.at(-1);
  const tax = band.coeffB + Math.max(0, income - band.min) * band.coeffA / 100;
  const medicare = ING_POLICY.medicare.medicareLevyBands[0].pct * income;
  return tax + medicare;
}

export function ingHelpRepayment(annualAssessableIncome, hasHelpDebt, declaredAnnual = 0) {
  if (!hasHelpDebt) return 0;
  const income = Math.max(0, finite(annualAssessableIncome, 'annualAssessableIncome'));
  const band = [...ING_POLICY.hecs.ratesMarginal].reverse().find(item => income >= item.from) || ING_POLICY.hecs.ratesMarginal[0];
  const calculated = band.base + Math.max(0, income - band.from) * parseFloat(band.rate) / 100;
  return Math.max(calculated, finite(declaredAnnual, 'declaredAnnual', { optional: true }));
}

function isRemotePostcode(postcode) {
  const value = String(postcode || '').padStart(4, '0');
  return ING_POLICY.livingExpense.postcodeRegionalMappings
    .some(mapping => mapping.regionalMappingId === 'remote' && mapping.postcodes.includes(value));
}

export function ingHemMonthly({ annualHemIncome, applicantCount, dependants = 0, postcode }) {
  const regionId = isRemotePostcode(postcode) ? 'Australia (remote)' : 'Australia (non-remote)';
  const region = ING_POLICY.livingExpense.regionExpenses.find(item => item.id === regionId);
  const income = finite(annualHemIncome, 'annualHemIncome');
  const band = region.incomeRangesAligned.find(item => income < item.to) || region.incomeRangesAligned.at(-1);
  const kind = applicantCount > 1 ? 'joint' : 'single';
  const values = band[kind];
  const childCount = Math.max(0, Math.floor(finite(dependants, 'dependants')));
  let weekly;
  if (childCount < values.length) weekly = values[childCount];
  else {
    const extra = band[`${kind}Extra`];
    weekly = values.at(-1) + Math.max(0, childCount - values.length + 1) * Math.max(0, extra);
  }
  return weekly * WEEKS_PER_YEAR / MONTHS_PER_YEAR;
}

function sharesForApplicants(ownership, applicants) {
  if (!ownership) return applicants.map(() => 1 / Math.max(1, applicants.length));
  return applicants.map((applicant, index) => {
    if (Array.isArray(ownership)) {
      const item = ownership.find(entry => entry.applicantId === applicant.id || entry.applicantIndex === index);
      return item ? Number(item.share ?? item.ownership ?? 0) : 0;
    }
    return Number(ownership[applicant.id] ?? ownership[index] ?? 0);
  });
}

function rentalFactor(postcode) {
  return ING_POLICY.rentalHighRiskPostcodes.includes(String(postcode || '').padStart(4, '0')) ? 0.85 : 0.95;
}

function assessedRate(loan) {
  const floor = ING_POLICY.rates.hlAssessmentRate;
  const buffer = ING_POLICY.rates.hlinterestRateBuffer;
  const current = finite(loan.currentRate, 'loan.currentRate');
  const revert = finite(loan.revertRate, 'loan.revertRate', { optional: true });
  return Math.max(floor, current + buffer, revert ? revert + buffer : 0);
}

function loanAssessmentMonths(loan) {
  const term = Math.max(1, Math.round(finite(loan.termMonths ?? loan.remainingMonths ?? 360, 'loan.termMonths', { min: 1 })));
  const io = loan.repaymentType === 'IO' ? Math.max(0, Math.round(finite(loan.ioMonths, 'loan.ioMonths', { optional: true }))) : 0;
  return Math.max(1, term - io);
}

function assessExistingLiability(liability) {
  const type = liability.type || 'homeLoan';
  const balance = finite(liability.balance ?? liability.limit, `liability.${type}.balance`);
  if (['INGcc', 'NonINGcc', 'companyCC'].includes(type)) {
    const factor = type === 'INGcc' ? ING_POLICY.rates.INGccAssessmentRate
      : type === 'companyCC' ? ING_POLICY.rates.companyCCAssessmentRate
      : ING_POLICY.rates.ccAssessmentRate;
    const minimum = type === 'INGcc' && balance > 0 ? 100 : 0;
    return { commitmentMonthly: Math.max(minimum, balance * factor), ongoingDebt: balance, assessedRate: 0 };
  }
  const currentRate = finite(liability.currentRate, `liability.${type}.currentRate`, { optional: true });
  const remainingMonths = Math.max(1, Math.round(finite(liability.remainingMonths ?? 360, `liability.${type}.remainingMonths`, { min: 1 })));
  const ioMonths = liability.repaymentType === 'IO' ? Math.max(0, Math.round(finite(liability.ioMonths, `liability.${type}.ioMonths`, { optional: true }))) : 0;
  const assessmentMonths = Math.max(1, remainingMonths - ioMonths);
  if (type === 'other') {
    return { commitmentMonthly: finite(liability.currentRepaymentMonthly, 'liability.currentRepaymentMonthly'), ongoingDebt: balance, assessedRate: 0 };
  }
  const rate = Math.max(ING_POLICY.rates.hlAssessmentRate, currentRate + ING_POLICY.rates.hlinterestRateBuffer);
  const commitmentMonthly = Math.round(monthlyPmt(balance, rate, assessmentMonths) * 100) / 100;
  return { commitmentMonthly, ongoingDebt: balance, assessedRate: rate };
}

function proposedSecurityLvr(loan) {
  const value = finite(loan.securityValue, 'proposedLoan.securityValue', { min: EPSILON });
  const existing = finite(loan.existingSecuredBalance, 'proposedLoan.existingSecuredBalance', { optional: true });
  return (existing + finite(loan.principal, 'proposedLoan.principal')) / value;
}

function dtiLimitForLvr(lvr) {
  const candidates = ING_POLICY.dti.items.filter(entry =>
    entry.surplusIncomeServiceabilityAmt < 1
    && lvr > entry.minLvr - EPSILON
    && lvr <= entry.maxLvr + EPSILON
  );
  return candidates.length ? Math.max(...candidates.map(entry => entry.maxDti)) : 0;
}

function weightedProposedTerms(items) {
  const principal = items.reduce((sum, item) => sum + item.principal, 0);
  if (principal <= 0) return { rate: ING_POLICY.rates.hlAssessmentRate, months: 360 };
  return {
    rate: items.reduce((sum, item) => sum + item.principal * item.assessedRate, 0) / principal,
    months: Math.max(1, Math.round(items.reduce((sum, item) => sum + item.principal * item.months, 0) / principal)),
  };
}

export function evaluateIngServiceability(application, policy = ING_POLICY) {
  if (policy.id !== ING_POLICY.id) throw new Error(`Unsupported ING policy ${policy.id}`);
  const applicants = application.applicants || [];
  if (!applicants.length) throw new Error('At least one applicant is required');
  const households = application.households?.length ? application.households : [{ members: applicants.map((_, i) => i), postcode: application.postcode, dependants: 0 }];
  const rentals = application.rentalProperties || [];
  const liabilities = application.liabilities || [];
  const proposedLoans = application.proposedLoans || [];

  const applicantResults = applicants.map((applicant, index) => {
    let grossPayg = 0, grossOther = 0, serviceOther = 0, serviceTaxableOther = 0, serviceUntaxedOther = 0, hemOther = 0, helpOther = 0, dtiOther = 0;
    for (const item of applicant.incomeItems || []) {
      const amount = finite(item.annualAmount, `applicant[${index}].income`);
      const category = item.category || 'payg';
      const config = incomePolicy(category);
      if (category === 'payg') grossPayg += amount;
      else {
        grossOther += amount;
        serviceOther += amount * config.factor;
        if (config.taxed) serviceTaxableOther += amount * config.factor;
        else serviceUntaxedOther += amount * config.factor;
        hemOther += amount * config.hemFactor;
        helpOther += amount * config.hecsFactor;
        dtiOther += amount * config.dtiFactor;
      }
    }
    return { applicant, index, grossPayg, grossOther, serviceOther, serviceTaxableOther, serviceUntaxedOther, hemOther, helpOther, dtiOther, serviceRent: 0, grossRent: 0, hemRent: 0, interestDeduction: 0 };
  });

  let rentalExpenseAnnual = 0;
  for (const rental of rentals) {
    const rent = finite(rental.annualRent, 'rental.annualRent');
    const expense = Math.max(finite(rental.annualExpenses, 'rental.annualExpenses', { optional: true }), rent * 0.20);
    const factor = rentalFactor(rental.postcode);
    rentalExpenseAnnual += expense;
    const shares = sharesForApplicants(rental.ownership, applicants);
    applicantResults.forEach((result, index) => {
      result.serviceRent += rent * factor * shares[index];
      result.grossRent += rent * shares[index];
      result.hemRent += (rent - expense) * shares[index];
    });
  }

  const allInvestmentLoans = [
    ...liabilities.filter(item => item.purpose === 'investment'),
    ...proposedLoans.filter(item => item.purpose === 'investment'),
  ];
  for (const loan of allInvestmentLoans) {
    if (loan.includeNegativeGearing === false) continue;
    const interest = finite(loan.balance ?? loan.principal, 'investmentLoan.balance') * finite(loan.currentRate, 'investmentLoan.currentRate');
    const shares = sharesForApplicants(loan.ownership, applicants);
    applicantResults.forEach((result, index) => { result.interestDeduction += interest * shares[index]; });
  }

  const nonRentalGross = applicantResults.reduce((sum, item) => sum + item.grossPayg + item.grossOther, 0);
  const rentalIncomeBeforeCap = applicantResults.reduce((sum, item) => sum + item.grossRent, 0);
  const rentalShareCap = policy.serviceability.rentalIncomeCap;
  const cap = rentalShareCap >= 1 ? Infinity : nonRentalGross * rentalShareCap / Math.max(EPSILON, 1 - rentalShareCap);
  const rentCapFactor = rentalIncomeBeforeCap > 0 ? Math.min(1, cap / rentalIncomeBeforeCap) : 1;

  let netIncomeAnnual = 0, hemIncomeAnnual = 0, dtiIncomeAnnual = 0, helpAnnual = 0, taxAnnual = 0;
  for (const result of applicantResults) {
    const serviceRent = result.serviceRent * rentCapFactor;
    const taxableFactored = Math.max(0, result.grossPayg + result.serviceTaxableOther + serviceRent - result.interestDeduction);
    const tax = ingIncomeTax(taxableFactored);
    const helpIncome = result.grossPayg + result.helpOther + result.grossRent;
    const help = ingHelpRepayment(helpIncome, !!result.applicant.hasHelpDebt, result.applicant.declaredHelpRepaymentAnnual || 0);
    result.taxAnnual = tax;
    result.helpAnnual = help;
    result.serviceIncomeAnnual = result.grossPayg + result.serviceTaxableOther + result.serviceUntaxedOther + serviceRent - tax - help;
    result.hemIncomeAnnual = result.grossPayg + result.hemOther + result.hemRent - result.interestDeduction;
    result.dtiIncomeAnnual = result.grossPayg + result.dtiOther + result.grossRent * rentCapFactor;
    netIncomeAnnual += result.serviceIncomeAnnual;
    hemIncomeAnnual += result.hemIncomeAnnual;
    dtiIncomeAnnual += result.dtiIncomeAnnual;
    helpAnnual += help;
    taxAnnual += tax;
  }

  let livingExpenseMonthly = 0;
  for (const household of households) {
    const members = household.members?.length ? household.members : applicants.map((_, i) => i);
    const memberHemIncome = Math.max(0, members.reduce((sum, index) => sum + (applicantResults[index]?.hemIncomeAnnual || 0), 0));
    const hem = ingHemMonthly({ annualHemIncome: memberHemIncome, applicantCount: members.length, dependants: household.dependants || 0, postcode: household.postcode });
    const declaredNonDiscretionary = finite(household.declaredNonDiscretionaryMonthly, 'household.declaredNonDiscretionaryMonthly', { optional: true });
    const discretionary = finite(household.declaredDiscretionaryMonthly, 'household.declaredDiscretionaryMonthly', { optional: true });
    livingExpenseMonthly += Math.max(hem, declaredNonDiscretionary) + discretionary;
  }

  const existing = liabilities.map(assessExistingLiability);
  const existingCommitmentsMonthly = existing.reduce((sum, item) => sum + item.commitmentMonthly, 0);
  const ongoingDebt = existing.reduce((sum, item) => sum + item.ongoingDebt, 0);
  const proposed = proposedLoans.map(loan => {
    const principal = finite(loan.principal, 'proposedLoan.principal');
    const rate = assessedRate(loan);
    const months = loanAssessmentMonths(loan);
    return { loan, principal, assessedRate: rate, months, repaymentMonthly: monthlyPmt(principal, rate, months), lvr: proposedSecurityLvr(loan) };
  });
  const proposedCommitmentsMonthly = proposed.reduce((sum, item) => sum + item.repaymentMonthly, 0);
  const proposedDebt = proposed.reduce((sum, item) => sum + item.principal, 0);
  const maxLvr = proposed.length ? Math.max(...proposed.map(item => item.lvr)) : 0;
  const totalProposedSecurityValue = proposed.reduce((sum, item) => sum + item.loan.securityValue, 0);
  const proposedLvr = totalProposedSecurityValue > 0 ? proposedDebt / totalProposedSecurityValue : 0;
  const weighted = weightedProposedTerms(proposed);

  const netIncomeMonthly = netIncomeAnnual / MONTHS_PER_YEAR;
  const rentalExpenseMonthly = rentalExpenseAnnual / MONTHS_PER_YEAR;
  const commitmentsBeforeProposedMonthly = livingExpenseMonthly + rentalExpenseMonthly + existingCommitmentsMonthly;
  const surplusBeforeProposedMonthly = Math.max(0, netIncomeMonthly - commitmentsBeforeProposedMonthly);
  const remainingDisposableIncomeMonthly = surplusBeforeProposedMonthly - proposedCommitmentsMonthly;
  const nsiPayment = Math.max(0, surplusBeforeProposedMonthly - policy.serviceability.incomeServiceabilityAmount);
  const nsiCapacity = Math.floor(principalFromMonthlyPmt(nsiPayment, weighted.rate, weighted.months));
  const totalDebt = ongoingDebt + proposedDebt;
  const dti = dtiIncomeAnnual > 0 ? totalDebt / dtiIncomeAnnual : Infinity;
  const dtiLimit = dtiLimitForLvr(proposedLvr);
  const dtiCapacity = Math.max(0, dtiLimit * dtiIncomeAnnual - ongoingDebt);
  const lvrCapacity = proposed.reduce((sum, item) => sum + Math.max(0, policy.serviceability.productMaxLvr * item.loan.securityValue - finite(item.loan.existingSecuredBalance, 'existingSecuredBalance', { optional: true })), 0);
  const constrainedMaximum = Math.floor(Math.min(nsiCapacity, dtiCapacity, lvrCapacity || policy.serviceability.maximumLoanAmount, policy.serviceability.maximumLoanAmount));

  const reasons = [];
  if (remainingDisposableIncomeMonthly + EPSILON < policy.serviceability.incomeServiceabilityAmount) reasons.push('insufficient-surplus');
  if (!(dti <= dtiLimit + EPSILON)) reasons.push('dti');
  if (proposed.some(item => item.lvr > policy.serviceability.productMaxLvr + EPSILON)) reasons.push('product-lvr');
  if (proposed.some(item => item.principal < policy.serviceability.minimumLoanAmount)) reasons.push('minimum-loan');
  if (proposedDebt > policy.serviceability.maximumLoanAmount) reasons.push('maximum-loan');

  return {
    policyId: policy.id,
    pass: reasons.length === 0,
    reasons,
    applicantResults,
    netIncomeMonthly,
    taxAnnual,
    helpAnnual,
    livingExpenseMonthly,
    rentalExpenseMonthly,
    rentalIncomeCapFactor: rentCapFactor,
    existingCommitmentsMonthly,
    commitmentsBeforeProposedMonthly,
    surplusBeforeProposedMonthly,
    proposedCommitmentsMonthly,
    remainingDisposableIncomeMonthly,
    ongoingDebt,
    proposedDebt,
    totalDebt,
    dtiIncomeAnnual,
    dti,
    dtiLimit,
    maxLvr,
    proposedLvr,
    assessmentRate: weighted.rate,
    assessmentMonths: weighted.months,
    nsiCapacity,
    dtiCapacity,
    lvrCapacity,
    constrainedMaximum,
    proposedLoans: proposed,
  };
}

export { ING_POLICY };
