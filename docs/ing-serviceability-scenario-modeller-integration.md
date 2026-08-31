# Integrating ING serviceability into the scenario modeller

## Implementation status — 16 August 2026

Implemented locally:

- clean versioned `ING-AU-36.2.2-live-118` policy and evaluator;
- scenario-to-ING adapter with separate property mortgage and PPOR/equity top-up facilities;
- transactional mortgage decisions for property and leveraged stock events;
- PPOR-only top-up allocation unless another security is explicitly modelled;
- IO-aware lender commitments and portfolio amortisation;
- user-supplied LMI/additional costs, with LMI required or explicitly waived above 80% LVR;
- ING plus conservative-planning mode as the default for new scenarios;
- legacy mode retained automatically for old saved/shared scenarios;
- per-investment lender results in the timeline;
- golden Ria/Deep parity, HEM, postcode, DTI/LVR, PMT, malformed-input and transaction-state tests;
- optimiser recognition of mortgage declines.

Known product-specific fixed/split/revert paths remain deliberately unexposed until dedicated parity fixtures are added. See [`../apps/scenario-modeller/lenders/ing/README.md`](../apps/scenario-modeller/lenders/ing/README.md).

## Decision

Use a **local, versioned reimplementation of the ING serviceability calculation** for every simulated mortgage or loan top-up. Do not call the live ING page during simulation and do not embed the minified WidgetWorks bundle directly.

The mortgage decision should be a **hybrid gate**:

```text
purchase_allowed =
    transaction_funding_passes
  AND security_lvr_passes
  AND ing_requested_loan_passes
  AND conservative_planning_overlays_pass
```

ING should replace the model's current approximate NSR calculation, but it should not replace cash, equity, transaction-cost, risk-buffer or long-horizon planning checks.

This should be a **layered hybrid, not one blended formula**. The ING layer must remain faithful enough to compare against recorded/live ING results. The planning layer must run afterward and report its own reasons. If ING logic and extra safeguards are mixed together internally, parity becomes impossible to prove and future ING policy updates become dangerous.

In practical terms, this is a clean, readable reimplementation—not a new lending model invented from scratch. ING's observed formulas, policy tables and golden outputs define the first layer; our own rules only fill clearly identified gaps in the second layer.

## Current implementation

The legacy `borrowingCapacity()` in `apps/scenario-modeller/engine.js` remains available only for old scenarios and historical comparison. New scenarios use `assessScenarioMortgage()` and the versioned ING evaluator for every proposed mortgage/top-up. The legacy function is a compact approximation:

```text
servicing surplus =
  household net PAYG income
  + flat-shaded rent
  - property-value-based rental costs
  - one annual HEM assumption
  - fixed card and HELP commitments
  - stressed existing repayments
```

It then converts the remaining annual amount into one 30-year stressed loan capacity. Purchases pass when total new debt is below both `dtiRoom` and `servRoom` (`engine.js:582-597`).

The test suite retains the older loose calibration for legacy mode and now adds direct plus adapter-level golden parity against the current Ria/Deep validation, along with policy boundaries and transaction rollback.

## Critical defects found and resolution

### 1. Interactive failed purchases mutated the portfolio — resolved

Mortgage events are now assessed before mutation and skipped by default on any funding, equity, lender or planning failure. `allowInfeasible: true` exists only for explicit accounting-mechanics tests. The optimiser also rejects any plan containing a skipped step rather than relying only on warning text.

### 2. Equity/security debt was collapsed incorrectly — resolved for supported paths

The IP-secured loan and PPOR/equity draw are now separate proposed facilities. Because the simulation currently posts top-ups to the PPOR loan, usable equity for this path is restricted to PPOR equity rather than silently pooling IP security. Explicit IP-secured top-up allocation remains a future extension.

- security and LVR,
- purpose,
- product/rate,
- remaining term,
- P&I or interest-only treatment,
- ownership and negative-gearing treatment.

Each supported security passes its own LVR and the planning layer retains the 80% top-up boundary.

### 3. Missing prospective yield could produce invalid calculations — resolved

The scenario adapter validates finite inputs and applies the configured property-yield fallback. Malformed numeric inputs fail explicitly instead of propagating `NaN`.

## What the ING evaluator adds

The refreshed live snapshot is WidgetWorks **36.2.2 / config 118**. Compared with the model approximation, it includes:

1. **Income categories and separate factors** for serviceability, HEM, HELP and DTI. PAYG is 100%; common variable income is 80%; rental income is postcode-dependent.
2. **Per-applicant tax and HELP calculations**, rather than one fixed household HELP amount.
3. **HEM lookup by household composition, dependants, income band and remote postcode**, floored against declared non-discretionary spending, with discretionary spending added.
4. **Detailed liability types**, including home/investment loans, lines of credit, personal/commercial debt and card types.
5. **Existing-loan assessment by balance, current rate, remaining term and IO status**.
6. **Proposed-loan product, current/revert/fixed rates, 3% buffer, 5.5% floor, IO treatment and principal-weighted term**.
7. **Rental postcode risk, 95%/85% income shading, a 20% rental-expense floor, ownership and a 50% rental-income cap rule**.
8. **Negative-gearing tax treatment** by liability/property ownership and policy setting.
9. **LVR-dependent DTI bands**: up to 8 at LVR <=80%, and up to 6 above 80% in the current public policy.
10. **Requested-loan PASS/FAIL and constrained maximum**, including DTI/LVR/product constraints.

The model currently uses a flat 80% rental factor, fixed annual HEM, fixed HELP payment, one generic mortgage stress formula, one global DTI cap, and no product or security-level LVR constraint (`engine.js:27-71`, `314-376`).

## Important result-field rule

Do not use ING's displayed `nsiMaxBp` as the approval limit. It is the initial surplus/PV capacity. Use:

- requested-loan suitability/PASS,
- internal constrained maximum,
- remaining capacity after DTI/LVR/product constraints.

The validated Ria and Deep case demonstrates why:

| Result | Value |
|---|---:|
| Requested loan | $396,000 |
| Displayed `nsiMaxBp` | $744,640 |
| Internal constrained maximum for the $440,000 security | $418,000 |
| Constrained headroom | $22,000 |
| Result | PASS |

The current model also passes this request, but its generic `servRoom` is not directly equivalent to either ING field. The property price, deposit and each security must be passed to the evaluator for every candidate.

## What ING still misses

The public calculator must not become the whole investment decision. Retain or add independent checks for:

### Transaction and liquidity

- deposit funding and protected cash reserve,
- actual state-based stamp duty rather than one flat percentage,
- conveyancing, inspections and other acquisition costs,
- lenders mortgage insurance and whether it is paid or capitalised,
- valuation shortfall,
- emergency liquidity after settlement.

### Security and credit policy

- acceptable security/location/property type and lender postcode restrictions,
- maximum exposure to one development, postcode or property type,
- borrower credit history, conduct and repayment history,
- employment stability, probation, documentation and income verification,
- age/retirement strategy, residency, entity/trust/guarantee policy,
- lender discretion and APRA high-DTI portfolio quotas.

The current ING config permitting DTI 8 at <=80% LVR does not guarantee an approval. Keep a configurable conservative portfolio guard, defaulting to **6x**, even when ING's public calculator permits more.

### Long-horizon planning

- actual after-tax property cash flow and vacancies,
- repairs, capital expenditure, strata, insurance, management and land tax,
- rate paths and refinancing risk rather than one point-in-time rate,
- income shocks and unemployment,
- future HEM, tax, HELP and credit-policy changes,
- changes to negative-gearing and CGT rules,
- lender concentration and the possibility that ING is not the eventual lender.

A 2026 ING snapshot should be labelled as a 2026 policy assumption when evaluating future years; it is not evidence of what ING will lend in 2035.

## Recommended architecture

### 1. Canonical application model

Add a lender-neutral structure separate from the wealth simulation:

```js
{
  assessmentDate,
  applicants: [{
    id, incomeItems: [{category, annualAmount}],
    helpBalance, declaredHelpRepayment
  }],
  households: [{members, postcode, dependants,
    declaredNonDiscretionaryMonthly,
    declaredDiscretionaryMonthly
  }],
  rentalProperties: [{
    value, postcode, annualRent, annualExpenses,
    ownership
  }],
  liabilities: [{
    type, balanceOrLimit, currentRate, remainingMonths,
    currentRepayment, repaymentType, ioMonths,
    ownership, includeNegativeGearing
  }],
  proposedLoans: [{
    purpose, securityValue, principal, product,
    currentRate, revertRate, termMonths,
    repaymentType, ioMonths, ownership
  }]
}
```

The simulation state must retain current rate, remaining contractual term, repayment type and ownership for every mortgage. It does not currently retain enough information to reproduce ING after the first purchase.

### 2. Versioned ING policy module

Create a pure module such as:

```text
apps/scenario-modeller/lenders/ing/
  policy-36.2.2-config-118.js
  serviceability.js
  adapter.js
  tests/
```

Reimplement formulas in readable code and load only the required policy tables. Do not import the production Angular bundle. Record source build/config/hash and show it in the UI.

### 3. Hybrid assessment result

Return structured results rather than only two capacities:

```js
{
  lender: {
    policyVersion,
    pass,
    reasons,
    assessedIncome,
    hem,
    existingCommitments,
    proposedCommitments,
    remainingDisposableIncome,
    dti,
    lvrBySecurity,
    nsiCapacity,
    constrainedMaximum
  },
  planning: {
    cashAfterSettlement,
    reservePass,
    equityPass,
    conservativeDtiPass,
    stressedCashflowPass,
    costsIncluded,
    warnings
  },
  pass
}
```

### 4. Transactional mortgage events

For each property or equity-draw event:

1. Build the application from the pre-purchase state.
2. Add each proposed facility separately.
3. Run ING assessment.
4. Run planning overlays.
5. Mutate cash, debt and property state only if the combined result passes.
6. Store the complete assessment on the investment step for auditability.

For maximum purchasable price, binary-search candidate prices by rerunning the full assessment. Cache results by a stable hash because the optimiser performs many repeated evaluations.

### 5. Operating modes

Expose three explicit modes:

- **Conservative hybrid (default):** ING policy plus stricter planning overlays.
- **ING snapshot only:** useful for parity diagnostics, not recommended for planning.
- **Legacy approximation:** retained temporarily for comparing old saved scenarios.

Never silently change old shared scenarios from legacy to ING semantics; version the scenario schema and migration.

## Validation plan

Minimum golden tests:

1. Ria and Deep saved case reproduces PASS, $3,326.8938 assessed repayment, $2,929.0944 remaining disposable income, 3.9891082 DTI, $744,640 NSI capacity and $418,000 constrained maximum.
2. Historical $520,000 case reproduces FAIL and the recorded result within rounding.
3. DTI boundary tests for <=80% and >80% LVR.
4. HEM tests by income band, dependants and remote postcode.
5. Low-risk versus high-risk rental postcode and 20% expense floor.
6. ING, non-ING and company card assessment factors.
7. HELP marginal repayment and the current exclusion of HELP balance from DTI.
8. Existing P&I, IO, fixed/revert and short-remaining-term loans.
9. Separate IP loan and PPOR equity/top-up facilities.
10. Failed assessment leaves simulation state unchanged.
11. Missing values fail validation rather than producing `NaN`.
12. Snapshot/config hash change triggers an explicit policy-update warning.

## Live website use

The public calculator performs calculations in the browser and exposes no calculation API. Therefore:

- **Do not** automate the live page for optimiser evaluations.
- **Do not** fetch live policy silently during a reproducible scenario run.
- Use the local evaluator for simulation.
- Refresh and parity-test the policy snapshot deliberately when ING changes its manifest/config hash.
- Before an actual application, rerun the shortlisted exact case against the current public calculator and then confirm with a broker/credit assessment.

## Implementation order

1. Make failed mortgage events transactional and strict in all UI/simulation paths.
2. Introduce canonical applicant, household, liability, rental and proposed-loan data.
3. Implement tax, HELP, income factors, HEM and existing commitments.
4. Implement proposed-loan rates/terms, DTI/LVR bands and requested-loan PASS/FAIL.
5. Add planning overlays for costs, LMI, reserve, conservative DTI and cash-flow stress.
6. Add golden parity fixtures and policy-version UI.
7. Switch the default from legacy approximation to conservative hybrid only after parity tests pass.

## Redistribution caution

The downloaded WidgetWorks bundle and configuration may be copyrighted and are versioned public delivery artifacts. A readable local reimplementation is technically preferable, but redistribution or productisation should receive a terms/licensing review. This document is not legal advice.
