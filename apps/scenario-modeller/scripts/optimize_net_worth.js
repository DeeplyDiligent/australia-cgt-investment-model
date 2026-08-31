import { DEFAULT_GLOBALS, END_YEAR, START_YEAR, simulate, allWarnings } from '../engine.js';
import { appendFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const BAD_WARNING = /Cash shortfall|Equity shortfall|Mortgage declined|Cash negative|Cash reserve breached/;
const OWNER_PRESETS = [50, 100, 0];

export function parseArgs(argv) {
  const out = {
    maxBuys: 6,
    minProperties: 0,
    beamWidth: 120,
    candidateLimit: 2400,
    actionsPerState: 1500,
    maxEvaluations: null,
    timeLimitMinutes: 25,
    exact: false,
    minPrice: 500000,
    maxPrice: 1600000,
    stepPrice: 100000,
    minStockAmount: 25000,
    maxStockAmount: 300000,
    stockStep: 25000,
    assetTypes: 'property,stock,development',
    fundingStepPct: 25,
    onePerYear: true,
    startYear: START_YEAR,
    endYear: END_YEAR,
    subtype: 'any',
    depositSource: 'any',
    depositPcts: '20,25,30',
    ownershipPcts: '50,100,0',
    propertyProfiles: 'balanced,land,yield',
    developmentWaitYears: '2,4,6',
    minCashBuffer: 88000,
    bestJson: null,
    bestJsonl: null,
    debug: false,
  };

  const valueKeys = {
    '--max-buys': 'maxBuys', '--min-properties': 'minProperties', '--beam': 'beamWidth', '--candidate-limit': 'candidateLimit',
    '--max-evaluations': 'maxEvaluations', '--time-limit-minutes': 'timeLimitMinutes',
    '--actions-per-state': 'actionsPerState',
    '--min-price': 'minPrice', '--max-price': 'maxPrice', '--step-price': 'stepPrice',
    '--min-stock-amount': 'minStockAmount', '--max-stock-amount': 'maxStockAmount', '--stock-step': 'stockStep',
    '--asset-types': 'assetTypes', '--funding-step-pct': 'fundingStepPct', '--start-year': 'startYear',
    '--end-year': 'endYear', '--subtype': 'subtype', '--deposit-source': 'depositSource',
    '--deposit-pcts': 'depositPcts', '--ownership-pcts': 'ownershipPcts',
    '--property-profiles': 'propertyProfiles', '--development-wait-years': 'developmentWaitYears',
    '--min-cash-buffer': 'minCashBuffer', '--best-json': 'bestJson', '--best-jsonl': 'bestJsonl',
  };
  const numericKeys = new Set(['maxBuys','minProperties','beamWidth','candidateLimit','actionsPerState','maxEvaluations','timeLimitMinutes','minPrice','maxPrice','stepPrice','minStockAmount','maxStockAmount','stockStep','fundingStepPct','startYear','endYear','minCashBuffer']);
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--one-per-year') out.onePerYear = true;
    else if (arg === '--allow-same-year') out.onePerYear = false;
    else if (arg === '--exact') out.exact = true;
    else if (arg === '--debug') out.debug = true;
    else if (valueKeys[arg]) {
      const key = valueKeys[arg];
      if (i + 1 >= argv.length) throw new Error(`${arg} requires a value`);
      out[key] = numericKeys.has(key) ? Number(argv[++i]) : argv[++i];
    } else throw new Error(`Unknown argument: ${arg}`);
  }
  validateConfig(out);
  return out;
}

function csvNumbers(text, label) {
  const values = String(text).split(',').map(value => Number(value.trim())).filter(Number.isFinite);
  if (!values.length) throw new Error(`${label} must contain at least one finite number`);
  return [...new Set(values)];
}

function csvStrings(text) {
  return [...new Set(String(text).split(',').map(value => value.trim()).filter(Boolean))];
}

export function validateConfig(cfg) {
  for (const key of ['maxBuys','minProperties','beamWidth','candidateLimit','actionsPerState','timeLimitMinutes','minPrice','maxPrice','stepPrice','minStockAmount','maxStockAmount','stockStep','fundingStepPct','startYear','endYear','minCashBuffer']) {
    if (!Number.isFinite(cfg[key])) throw new Error(`${key} must be finite`);
  }
  if (cfg.maxEvaluations != null && (!Number.isFinite(cfg.maxEvaluations) || cfg.maxEvaluations <= 0)) throw new Error('maxEvaluations must be positive');
  if (cfg.maxBuys < 0 || cfg.beamWidth <= 0 || cfg.candidateLimit <= 0 || cfg.actionsPerState <= 0 || cfg.timeLimitMinutes <= 0) throw new Error('search limits must be positive');
  if (cfg.minProperties < 0 || !Number.isInteger(cfg.minProperties) || cfg.minProperties > cfg.maxBuys) throw new Error('minProperties must be an integer between 0 and maxBuys');
  if (cfg.stepPrice <= 0 || cfg.stockStep <= 0 || cfg.fundingStepPct <= 0) throw new Error('grid steps must be positive');
  if (cfg.minPrice > cfg.maxPrice || cfg.minStockAmount > cfg.maxStockAmount || cfg.startYear > cfg.endYear) throw new Error('minimum cannot exceed maximum');
  if (cfg.startYear < START_YEAR || cfg.endYear > END_YEAR) throw new Error(`years must be inside ${START_YEAR}-${END_YEAR}`);
  const assets = csvStrings(cfg.assetTypes);
  if (!assets.length || assets.some(type => !['property','stock','development'].includes(type))) throw new Error('assetTypes may contain property, stock, development');
  const depositPcts = csvNumbers(cfg.depositPcts, 'depositPcts');
  if (depositPcts.some(value => value < 5 || value > 100)) throw new Error('depositPcts must be between 5 and 100');
  const ownershipPcts = csvNumbers(cfg.ownershipPcts, 'ownershipPcts');
  if (ownershipPcts.some(value => value < 0 || value > 100)) throw new Error('ownershipPcts must be between 0 and 100');
  const waits = csvNumbers(cfg.developmentWaitYears, 'developmentWaitYears');
  if (waits.some(value => value < 1)) throw new Error('development wait years must be positive');
  return cfg;
}

function range(min, max, step) {
  const values = [];
  for (let value = min; value <= max + 1e-9; value += step) values.push(Math.round(value * 1e6) / 1e6);
  return values;
}

function fundingPcts(cfg) {
  if (cfg.depositSource === 'cash') return [100];
  if (cfg.depositSource === 'equity') return [0];
  if (cfg.depositSource !== 'any') throw new Error('depositSource must be cash, equity, or any');
  const values = range(0, 100, cfg.fundingStepPct);
  if (!values.includes(100)) values.push(100);
  return values;
}

function sourceFromCashPct(cashFundingPct) {
  if (cashFundingPct <= 0) return 'equity';
  if (cashFundingPct >= 100) return 'cash';
  return 'mixed';
}

function ownerFromPct(primaryOwnershipPct) {
  if (primaryOwnershipPct === 0) return 'partner';
  if (primaryOwnershipPct === 50) return 'joint';
  if (primaryOwnershipPct === 100) return 'primary';
  return 'custom';
}

function propertyProfile(id, globals) {
  if (id === 'balanced') return { id, yieldPct: globals.propertyYieldPct, interestPct: globals.interestRatePct, growthMode: 'auto', developable: false };
  if (id === 'land') return { id, yieldPct: Math.max(0, globals.propertyYieldPct - 0.5), interestPct: globals.interestRatePct + 0.1, growthMode: 'auto', developable: true };
  if (id === 'yield') return { id, yieldPct: globals.propertyYieldPct + 1.0, interestPct: globals.interestRatePct + 0.2, growthMode: 'fixed', growthPct: Math.max(0, globals.propertyGrowthPct - 0.75), developable: false };
  throw new Error(`Unknown property profile: ${id}`);
}

function makeProperty(index, year, price, globals, subtype, cashFundingPct, depositPct, primaryOwnershipPct, profileId) {
  const profile = propertyProfile(profileId, globals);
  return {
    id: `opt-${index}`, type: 'property', subtype,
    depositSource: sourceFromCashPct(cashFundingPct), cashFundingPct,
    name: `OPT ${profileId} ${year} @ ${price.toLocaleString()}`,
    year, price, depositPct, yieldPct: profile.yieldPct,
    growthMode: profile.growthMode, growthPct: profile.growthPct,
    interestPct: profile.interestPct,
    postcode: globals.defaultInvestmentPostcode || globals.householdPostcode,
    owner: ownerFromPct(primaryOwnershipPct), primaryOwnershipPct,
    developable: profile.developable, profileId,
  };
}

function makeStock(index, year, amount, cashFundingPct, primaryOwnershipPct) {
  return {
    id: `opt-${index}`, type: 'stock', name: `OPT stock ${year} @ ${amount.toLocaleString()}`,
    year, amount, depositSource: sourceFromCashPct(cashFundingPct), cashFundingPct,
    owner: ownerFromPct(primaryOwnershipPct), primaryOwnershipPct,
  };
}

function makeDevelopment(index, year, target, cashFundingPct, waitYears, globals) {
  return {
    id: `opt-${index}`, type: 'development', targetId: target.id,
    name: `Second dwelling on ${target.name}`,
    year, cashFundingPct, depositSource: sourceFromCashPct(cashFundingPct),
    minimumWaitYears: waitYears,
    buildCost: globals.development.buildCost,
    valueAdded: globals.development.valueAdded,
    annualRentAdded: globals.development.annualRentAdded,
    annualCostsAdded: globals.development.annualCostsAdded,
    improvementGrowthPct: globals.development.improvementGrowthPct,
    interestPct: globals.interestRatePct,
  };
}

function publicAction(action) {
  const common = { type: action.type, year: action.year, depositSource: action.depositSource, cashFundingPct: action.cashFundingPct };
  if (action.type === 'stock') return { ...common, amount: action.amount, owner: action.owner, primaryOwnershipPct: action.primaryOwnershipPct };
  if (action.type === 'development') return { ...common, targetId: action.targetId, buildCost: action.buildCost, valueAdded: action.valueAdded, annualRentAdded: action.annualRentAdded, minimumWaitYears: action.minimumWaitYears };
  return {
    ...common,
    price: action.price,
    subtype: action.subtype,
    depositPct: action.depositPct,
    yieldPct: action.yieldPct,
    annualRent: action.annualRent,
    rentGrowthPct: action.rentGrowthPct,
    growthMode: action.growthMode,
    growthPct: action.growthPct,
    growthSchedule: action.growthSchedule,
    interestPct: action.interestPct,
    owner: action.owner,
    primaryOwnershipPct: action.primaryOwnershipPct,
    profileId: action.profileId,
    developable: action.developable,
  };
}

function actionKey(action) {
  return JSON.stringify(publicAction(action));
}

function normalizedPlan(plan) {
  return plan.map(publicAction).sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
}

function planSignature(plan) {
  return JSON.stringify(plan.map(publicAction));
}

function stateFingerprint(plan, sim) {
  const rows = sim.yearRows.map(row => [row.year, row.cash, row.stocks, row.pporLoan, row.ipValue, row.ipLoan, row.ipCount, row.pporDeductibleDebt, row.pporDeductibleTaxBenefit]);
  const structures = plan.filter(action => action.type !== 'stock').map(publicAction).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));
  const ownershipLots = [...new Set(plan.map(action => `${action.type}:${action.primaryOwnershipPct ?? 'inherit'}`))].sort();
  return JSON.stringify([rows, structures, ownershipLots]);
}

export function evaluatePlan(globals, plan) {
  const sim = simulate(globals, plan);
  const warnings = allWarnings(sim).filter(item => BAD_WARNING.test(item.warning));
  const steps = sim.yearRows.flatMap(row => row.investmentSteps || []);
  const skippedInvestments = steps.filter(step => step.skipped);
  const finalRow = sim.yearRows.at(-1);
  const minimumCash = Math.min(...sim.yearRows.map(row => row.cash));
  const lenderHeadroom = steps.reduce((minimum, step) => {
    const lender = step.mortgageAssessment?.lender;
    if (!lender || lender.constrainedMaximum == null) return minimum;
    const requested = lender.proposedDebt || 0;
    return Math.min(minimum, lender.constrainedMaximum - requested);
  }, Number.POSITIVE_INFINITY);
  return {
    feasible: warnings.length === 0 && skippedInvestments.length === 0,
    warnings, skippedInvestments, sim,
    finalNetWorth: finalRow.netWorth,
    finalDebt: finalRow.totalDebt,
    finalCash: finalRow.cash,
    finalIpCount: finalRow.ipCount,
    minimumCash,
    lenderHeadroom: Number.isFinite(lenderHeadroom) ? lenderHeadroom : 1e12,
    stateKey: stateFingerprint(plan, sim),
  };
}

function candidateFrom(plan, result, lastYear, lastActionKey) {
  return { plan, lastYear, lastActionKey, finalNetWorth: result.finalNetWorth, finalDebt: result.finalDebt, finalCash: result.finalCash, finalIpCount: result.finalIpCount, minimumCash: result.minimumCash, lenderHeadroom: result.lenderHeadroom, stateKey: `${result.stateKey}|next:${lastYear}` };
}

function candidateBetter(a, b) {
  if (!b) return true;
  if (a.finalNetWorth !== b.finalNetWorth) return a.finalNetWorth > b.finalNetWorth;
  if (a.minimumCash !== b.minimumCash) return a.minimumCash > b.minimumCash;
  if (a.finalDebt !== b.finalDebt) return a.finalDebt < b.finalDebt;
  return planSignature(a.plan) < planSignature(b.plan);
}

function candidateMeetsRequirements(candidate, cfg) {
  return candidate.plan.filter(action => action.type === 'property').length >= cfg.minProperties;
}

function cohortKey(candidate) {
  const propertyCount = candidate.plan.filter(action => action.type === 'property').length;
  const developmentCount = candidate.plan.filter(action => action.type === 'development').length;
  return `${candidate.plan.length}|${candidate.lastYear}|${propertyCount}|${developmentCount}`;
}

function resourceCell(candidate) {
  return `${cohortKey(candidate)}|${Math.round(candidate.finalCash/25000)}|${Math.round(candidate.finalDebt/50000)}|${Math.round(candidate.minimumCash/25000)}|${Math.round(candidate.lenderHeadroom/50000)}`;
}

export function dedupeCandidates(candidates) {
  const byState = new Map();
  for (const candidate of candidates) {
    const existing = byState.get(candidate.stateKey);
    if (candidateBetter(candidate, existing)) byState.set(candidate.stateKey, candidate);
  }
  return [...byState.values()];
}

function diverseSelect(candidates, limit) {
  const unique = dedupeCandidates(candidates);
  if (unique.length <= limit) return unique.sort((a,b)=>b.finalNetWorth-a.finalNetWorth);
  const byCell = new Map();
  for (const candidate of unique) {
    const key = resourceCell(candidate);
    if (candidateBetter(candidate, byCell.get(key))) byCell.set(key, candidate);
  }
  const cells = [...byCell.values()];
  const selected = new Map();
  const add = candidate => selected.set(candidate.stateKey, candidate);
  const quota = Math.max(1, Math.floor(limit * 0.55));
  [...cells].sort((a,b)=>b.finalNetWorth-a.finalNetWorth).slice(0,quota).forEach(add);
  [...cells].sort((a,b)=>b.minimumCash-a.minimumCash || b.finalNetWorth-a.finalNetWorth).slice(0,Math.ceil(limit*.15)).forEach(add);
  [...cells].sort((a,b)=>a.finalDebt-b.finalDebt || b.finalNetWorth-a.finalNetWorth).slice(0,Math.ceil(limit*.10)).forEach(add);
  [...cells].sort((a,b)=>b.lenderHeadroom-a.lenderHeadroom || b.finalNetWorth-a.finalNetWorth).slice(0,Math.ceil(limit*.10)).forEach(add);
  const cohorts = new Map();
  for (const candidate of cells.sort((a,b)=>b.finalNetWorth-a.finalNetWorth)) {
    const key = cohortKey(candidate);
    if (!cohorts.has(key)) cohorts.set(key, []);
    cohorts.get(key).push(candidate);
  }
  const queues = [...cohorts.values()];
  let index = 0;
  while (selected.size < limit && queues.some(queue=>queue.length)) {
    const queue = queues[index++ % queues.length];
    if (queue.length) add(queue.shift());
  }
  return [...selected.values()].sort((a,b)=>b.finalNetWorth-a.finalNetWorth).slice(0,limit);
}

function developmentTargets(plan) {
  const developed = new Set(plan.filter(action=>action.type==='development').map(action=>action.targetId));
  return plan.filter(action=>action.type==='property' && action.developable && !developed.has(action.id));
}

function* actionsForState(state, globals, cfg, dimensions) {
  const nextIndex = state.plan.length + 1;
  for (const year of dimensions.years) {
    if (year < state.lastYear) continue;
    if (dimensions.assets.has('stock')) {
      for (const amount of dimensions.stockAmounts) for (const funding of dimensions.funding) for (const owner of dimensions.owners) {
        const action = makeStock(nextIndex, year, amount, funding, owner);
        yield action;
      }
    }
    if (dimensions.assets.has('property')) {
      for (const price of dimensions.prices) for (const subtype of dimensions.subtypes) for (const profileId of dimensions.profiles) {
        if (profileId === 'land' && subtype !== 'established') continue;
        for (const funding of dimensions.funding) for (const deposit of dimensions.deposits) for (const owner of dimensions.owners) {
          const action = makeProperty(nextIndex, year, price, globals, subtype, funding, deposit, owner, profileId);
          yield action;
        }
      }
    }
    if (dimensions.assets.has('development')) {
      for (const target of developmentTargets(state.plan)) for (const wait of dimensions.developmentWaits) {
        if (year < target.year + wait) continue;
        for (const funding of dimensions.funding) {
          const action = makeDevelopment(nextIndex, year, target, funding, wait, globals);
          yield action;
        }
      }
    }
  }
}

function hashUnit(text) {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index++) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) / 4294967296;
}

function estimatedActionCount(state, cfg, dimensions) {
  const eligibleYears = dimensions.years.filter(year => year >= state.lastYear).length;
  const stockPerYear = dimensions.assets.has('stock')
    ? dimensions.stockAmounts.length * dimensions.funding.length * dimensions.owners.length : 0;
  const profileSubtypePairs = dimensions.profiles.reduce((sum, profile) =>
    sum + dimensions.subtypes.filter(subtype => profile !== 'land' || subtype === 'established').length, 0);
  const propertyPerYear = dimensions.assets.has('property')
    ? dimensions.prices.length * profileSubtypePairs * dimensions.funding.length * dimensions.deposits.length * dimensions.owners.length : 0;
  return Math.max(1, eligibleYears * (stockPerYear + propertyPerYear));
}

function* sampledActionsForState(state, globals, cfg, dimensions) {
  if (cfg.exact) {
    yield* actionsForState(state, globals, cfg, dimensions);
    return;
  }
  const estimated = estimatedActionCount(state, cfg, dimensions);
  const samplingRate = Math.min(1, cfg.actionsPerState / estimated);
  const seed = planSignature(state.plan);
  for (const action of actionsForState(state, globals, cfg, dimensions)) {
    // Development is sparse and strategically distinct, so never sample it away.
    if (action.type === 'development' || hashUnit(`${seed}|${actionKey(action)}`) < samplingRate) yield action;
  }
}

function dimensionsFromConfig(cfg) {
  return {
    years: range(cfg.startYear,cfg.endYear,1), prices: range(cfg.minPrice,cfg.maxPrice,cfg.stepPrice),
    stockAmounts: range(cfg.minStockAmount,cfg.maxStockAmount,cfg.stockStep),
    assets: new Set(csvStrings(cfg.assetTypes)), funding: fundingPcts(cfg),
    deposits: csvNumbers(cfg.depositPcts,'depositPcts'), owners: csvNumbers(cfg.ownershipPcts,'ownershipPcts'),
    profiles: csvStrings(cfg.propertyProfiles), developmentWaits: csvNumbers(cfg.developmentWaitYears,'developmentWaitYears'),
    subtypes: cfg.subtype === 'any' ? ['new','established'] : [cfg.subtype],
  };
}

function base64UrlEncode(text) {
  return Buffer.from(text,'utf8').toString('base64').replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/g,'');
}
function scenarioPayload(globals,plan){return {globals,investments:plan,tab:'borrow'};}
function scenarioUrl(globals,plan){return `http://localhost:8765/scenario_modeller.html?v=6&scenario=${base64UrlEncode(JSON.stringify(scenarioPayload(globals,plan)))}`;}
function publicPlan(plan){return plan.map(publicAction);}
function bestSummary(best){return {additionalInvestments:best.plan.length,finalNetWorth:Math.round(best.finalNetWorth),finalDebt:Math.round(best.finalDebt),finalCash:Math.round(best.finalCash),minimumCash:Math.round(best.minimumCash),finalIpCount:best.finalIpCount,plan:publicPlan(best.plan)};}
function writeProgress(cfg,payload){if(cfg.bestJson)writeFileSync(cfg.bestJson,JSON.stringify(payload,null,2));}
function appendProgress(cfg,payload){if(cfg.bestJsonl)appendFileSync(cfg.bestJsonl,`${JSON.stringify(payload)}\n`);}

function localMutations(plan, cfg, lockedActionCount = 0) {
  const output = [];
  const ownerChoices = csvNumbers(cfg.ownershipPcts,'ownershipPcts');
  const depositChoices = csvNumbers(cfg.depositPcts,'depositPcts');
  for (let index=lockedActionCount; index<plan.length; index++) {
    const action = plan[index];
    const variants = [];
    for (const delta of [-1,1]) {
      const year = action.year + delta;
      if (year>=cfg.startYear && year<=cfg.endYear) variants.push({...action,year});
    }
    if (action.type==='property') {
      for(const delta of [-cfg.stepPrice/2,cfg.stepPrice/2]){const price=action.price+delta;if(price>=cfg.minPrice&&price<=cfg.maxPrice)variants.push({...action,price});}
      depositChoices.forEach(depositPct=>variants.push({...action,depositPct}));
      ownerChoices.forEach(primaryOwnershipPct=>variants.push({...action,primaryOwnershipPct,owner:ownerFromPct(primaryOwnershipPct)}));
    } else if(action.type==='stock') {
      for(const delta of [-cfg.stockStep/2,cfg.stockStep/2]){const amount=action.amount+delta;if(amount>=cfg.minStockAmount&&amount<=cfg.maxStockAmount)variants.push({...action,amount});}
      ownerChoices.forEach(primaryOwnershipPct=>variants.push({...action,primaryOwnershipPct,owner:ownerFromPct(primaryOwnershipPct)}));
    }
    for(const delta of [-cfg.fundingStepPct/2,cfg.fundingStepPct/2]){const pct=Math.max(0,Math.min(100,action.cashFundingPct+delta));variants.push({...action,cashFundingPct:pct,depositSource:sourceFromCashPct(pct)});}
    for(const variant of variants){
      const next=plan.map((item,i)=>i===index?variant:item);
      next.sort((a,b)=>a.year-b.year||actionKey(a).localeCompare(actionKey(b)));
      if(cfg.onePerYear && new Set(next.map(item=>item.year)).size !== next.length) continue;
      output.push(next);
    }
  }
  return output;
}

export function optimise(globals, cfg, options = {}) {
  validateConfig(cfg);
  const suppliedPlans = options.initialPlans || [options.initialPlan || []];
  const initialPlans = suppliedPlans.map(plan => [...plan].sort((a,b)=>a.year-b.year||actionKey(a).localeCompare(actionKey(b))));
  if (!initialPlans.length) throw new Error('initialPlans cannot be empty');
  const lockedActionCount = initialPlans[0].length;
  if (initialPlans.some(plan => plan.length !== lockedActionCount)) throw new Error('all initialPlans must have the same number of actions');
  if (lockedActionCount > cfg.maxBuys) throw new Error('initialPlan cannot contain more actions than maxBuys');
  if (cfg.onePerYear && initialPlans.some(plan => new Set(plan.map(item=>item.year)).size !== plan.length)) throw new Error('initialPlan violates one-per-year');
  const dimensions = dimensionsFromConfig(cfg);
  const started = performance.now();
  const deadline = started + cfg.timeLimitMinutes*60000;
  let states = [];
  const rejectedInitialPlans = [];
  for (const plan of initialPlans) {
    const result = evaluatePlan(globals,plan);
    if (!result.feasible) {
      rejectedInitialPlans.push({ plan: publicPlan(plan), warnings: result.warnings });
      continue;
    }
    const nextYear = plan.length
      ? Math.max(cfg.startYear, Math.max(...plan.map(item=>item.year)) + (cfg.onePerYear ? 1 : 0))
      : cfg.startYear;
    states.push(candidateFrom(plan,result,nextYear,''));
  }
  if (!states.length) throw new Error(`all initial plans are infeasible: ${rejectedInitialPlans.flatMap(item=>item.warnings.map(warning=>warning.warning)).join('; ') || 'investment skipped'}`);
  let best=states.filter(candidate=>candidateMeetsRequirements(candidate,cfg)).reduce((winner,candidate)=>candidateBetter(candidate,winner)?candidate:winner,null), evaluations=0, stoppedEarly=false, stopReason='search-exhausted', complete=true;
  const seenPlans=new Set(initialPlans.map(planSignature));
  const shallowestStateDepth = new Map(states.map(state=>[state.stateKey,lockedActionCount]));
  const outputConfig = { ...cfg, initialPlans: initialPlans.map(publicPlan), rejectedInitialPlans };
  if(cfg.bestJsonl)writeFileSync(cfg.bestJsonl,'');

  const shouldStop=()=>{
    if(cfg.maxEvaluations!=null&&evaluations>=cfg.maxEvaluations){stopReason='evaluation-limit';return true;}
    if(performance.now()>=deadline){stopReason='time-limit';return true;}
    return false;
  };
  const recordBest=(depth,kind='new-best')=>{
    if(!best)return;
    const event={kind,depth,evaluations,foundAt:new Date().toISOString(),elapsedSeconds:(performance.now()-started)/1000,complete:false,exact:false,exactRequested:cfg.exact,stopReason:null,config:outputConfig,globals,best:bestSummary(best),scenario:scenarioPayload(globals,best.plan),scenarioUrl:scenarioUrl(globals,best.plan)};
    appendProgress(cfg,event);writeProgress(cfg,event);
  };
  recordBest(0,'initial');

  for(let depth=lockedActionCount+1;depth<=cfg.maxBuys;depth++){
    const generated=[];
    for(const state of states){
      for(const action of sampledActionsForState(state,globals,cfg,dimensions)){
        if(shouldStop()){stoppedEarly=true;complete=false;break;}
        const plan=[...state.plan,action];
        const signature=planSignature(plan);
        if(seenPlans.has(signature))continue;
        seenPlans.add(signature);
        const result=evaluatePlan(globals,plan);evaluations++;
        if(!result.feasible)continue;
        const key=actionKey(action);
        const candidate=candidateFrom(plan,result,cfg.onePerYear?action.year+1:action.year,cfg.onePerYear?'':key);
        if(!cfg.exact){
          const priorDepth = shallowestStateDepth.get(candidate.stateKey);
          if(priorDepth != null && priorDepth <= plan.length) continue;
          shallowestStateDepth.set(candidate.stateKey, plan.length);
        }
        generated.push(candidate);
        if(candidateMeetsRequirements(candidate,cfg)&&candidateBetter(candidate,best)){best=candidate;recordBest(depth);}
      }
      if(stoppedEarly)break;
    }
    if(!generated.length)break;
    const unique=cfg.exact?generated:dedupeCandidates(generated);
    states=cfg.exact?unique:diverseSelect(unique,Math.min(cfg.beamWidth,cfg.candidateLimit));
    if(cfg.debug)console.error(`depth ${depth}: generated ${generated.length}, unique ${unique.length}, retained ${states.length}, evaluations ${evaluations}`);
    if(stoppedEarly)break;
  }

  // Anytime local refinement uses otherwise-idle budget and smaller half-steps around the best plans.
  if(!cfg.exact&&!shouldStop()){
    let seeds=diverseSelect([...(best?[best]:[]),...states],Math.min(20,states.length+(best?1:0)));
    for(let round=0;round<3&&!shouldStop();round++){
      const improved=[];
      for(const seed of seeds){for(const plan of localMutations(seed.plan,cfg,lockedActionCount)){
        if(shouldStop()){stoppedEarly=true;complete=false;break;}
        const signature=planSignature(plan);if(seenPlans.has(signature))continue;seenPlans.add(signature);
        const result=evaluatePlan(globals,plan);evaluations++;if(!result.feasible)continue;
        const candidate=candidateFrom(plan,result,seed.lastYear,seed.lastActionKey);improved.push(candidate);
        if(candidateMeetsRequirements(candidate,cfg)&&candidateBetter(candidate,best)){best=candidate;recordBest(best.plan.length,'refinement');}
      }if(stoppedEarly)break;}
      if(!improved.length)break;seeds=diverseSelect(improved,Math.min(20,improved.length));
    }
  }

  if(stoppedEarly)complete=false;
  if(!best)throw new Error(`no feasible plan met minProperties=${cfg.minProperties}`);
  const elapsedSeconds=(performance.now()-started)/1000;
  const payload={updatedAt:new Date().toISOString(),evaluations,elapsedSeconds,complete,exact:cfg.exact&&complete,stopReason:complete?'search-exhausted':stopReason,config:outputConfig,globals,best:bestSummary(best),scenario:scenarioPayload(globals,best.plan),scenarioUrl:scenarioUrl(globals,best.plan)};
  writeProgress(cfg,payload);
  return {best,evaluations,elapsedSeconds,complete,exact:cfg.exact&&complete,stopReason:payload.stopReason,config:outputConfig,url:payload.scenarioUrl};
}

function main(){
  try{
    const cfg=parseArgs(process.argv.slice(2));
    const globals={...DEFAULT_GLOBALS,minCashBuffer:cfg.minCashBuffer};
    const result=optimise(globals,cfg);
    console.log(JSON.stringify({config:result.config,evaluations:result.evaluations,elapsedSeconds:result.elapsedSeconds,complete:result.complete,exact:result.exact,stopReason:result.stopReason,best:bestSummary(result.best),scenarioUrl:result.url},null,2));
  }catch(error){console.error(`Optimizer error: ${error.message}`);process.exitCode=1;}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main();
