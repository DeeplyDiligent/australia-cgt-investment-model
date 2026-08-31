# Scenario modeller optimiser

## What it optimises

The optimiser maximises projected **2049 net worth while retaining the assets**:

```text
cash + stocks + PPOR value - PPOR debt + investment-property value - investment-property debt
```

It does not assume liquidation and does not deduct terminal CGT or sale costs. A future objective may optimise retirement cash flow (rent and dividends) while retaining assets.

## Search method

The search is an anytime bounded search:

1. Generate choices across the configured year, price, stock amount, deposit, funding, ownership and property-profile grids.
2. Deterministically sample across the complete grid for each retained state, rather than evaluating one early slice of the Cartesian product.
3. Always include every eligible second-dwelling development action.
4. Simulate every sampled plan through the same transaction and ING serviceability gates as the UI.
5. Reject skipped investments, mortgage failures, equity failures and any annual breach of the protected cash reserve.
6. Deduplicate equivalent simulated financial states **before** pruning.
7. Retain a diverse resource frontier across net worth, cash, debt, minimum cash and lender headroom, rather than terminal net worth alone.
8. Locally refine the best plans using half-steps for year, price, stock amount, deposit, funding and ownership.
9. Stop at the configured deadline or evaluation budget and return the best answer already found.

The result says `exact: true` only when `--exact` exhausts a bounded grid. Normal runs are deliberately labelled as the best result found, not a proof of the global optimum.

## Default choices searched

- Property prices: $500,000–$1,600,000 in $100,000 steps.
- Stock purchases: $25,000–$300,000 in $25,000 steps.
- Deposit: 20%, 25%, 30%.
- Ownership: joint 50/50 first, plus 100/0 and 0/100.
- Cash funding: 0%, 25%, 50%, 75%, 100%.
- Property types: new and established.
- Linked profiles:
  - `balanced`: default yield, rate and automatic capital-growth schedule;
  - `land`: 0.5% lower initial yield, 0.1% higher rate, automatic land/property growth and second-dwelling eligibility;
  - `yield`: 1.0% higher initial yield, 0.2% higher rate and 0.75% lower fixed capital growth.
- Second-dwelling waits: two, four and six years.

Linked profiles prevent an unrealistic combination of the best yield, cheapest interest rate and strongest growth in one candidate.

## Second-dwelling assumptions

The annual model treats construction as an end-of-year completion/refinance event:

- project cost: $328,000;
- completed valuation uplift: $295,200;
- added rent: $28,600 per year ($550/week);
- added operating costs: $5,720 per year;
- structure growth: 2% nominal;
- original land/property continues its existing growth schedule;
- rent and operating cash flow begin the following year;
- target-IP debt increases, not PPOR debt;
- one property remains one property (`ipCount` does not increase);
- post-completion target LVR must be no more than 80%;
- the proposed facility must pass ING and the conservative planning DTI gate.

These are planning assumptions, not a site feasibility assessment. Council controls, zoning, utilities, access, fire/flood constraints, subdivision, construction overruns and valuation risk need property-specific due diligence.

## Redraw assumption

The default `investmentFundingStrategy` is `redraw`:

1. cash is paid into the PPOR loan;
2. the same amount is redrawn into a separately traced investment-purpose split;
3. net PPOR principal is unchanged for that cash-funded amount;
4. the investment split is treated as deductible subject to actual tax/legal implementation.

Selecting `offset` instead withdraws cash without creating a deductible debt lot.

## Timing and reserve

- Purchases and developments settle at year-end.
- They do not receive purchase-year rent, growth or dividends.
- ING assessments use December 31 of the simulated year.
- The protected cash reserve is enforced both at settlement and every year afterward.

## Running

Representative broad run:

```bash
npm run optimize -- \
  --max-buys 6 \
  --beam 160 \
  --actions-per-state 2000 \
  --time-limit-minutes 20 \
  --asset-types property,stock,development \
  --deposit-pcts 20,25,30 \
  --ownership-pcts 50,100,0 \
  --property-profiles balanced,land,yield \
  --best-json artifacts/optimizer_ing_expanded_latest.json
```

Use `--exact` only on a deliberately small grid. All range values, years and steps are validated; invalid or non-positive steps fail immediately.

## Constrained-run settings

- `cashBufferInflationPct` compounds the protected reserve from its 2026 base amount. The forced-2027 scenario uses $88,000 and 2.5% annual inflation.
- `primaryZeroIncomeYears` and `partnerZeroIncomeYears` model temporary unpaid leave. They reduce household cash flow and lender income in those years, then restore the normal growth path afterward.
- `temporaryCashBufferDipYears` permits an end-of-year reserve shortfall only in named years. Transaction funding still checks the full inflation-adjusted reserve, and enforcement resumes automatically afterward.
- Use `hybrid-ing`, the ING 36.2.2/config 118 mortgage assessment plus the model's planning safeguards, for decision scenarios.
- The default combined credit card limit is $10,000.
- `npm run optimize:forced-2027` reproduces the constrained run with a $700,000 property in 2027, $650 weekly starting rent, 5% fixed growth, and no salary for Ria during 2028 only.
- `--min-properties N` requires the returned plan to contain at least `N` property purchases without fixing their timing or structure.
- `npm run optimize:10-actions` and `npm run optimize:10-actions:two-properties` reproduce the matched up-to-10-action comparison.

## Interest-rate stress reminder

After selecting a candidate, rerun it with higher PPOR, investment and construction rates. Split-loan lenders may charge more than the default rates. A redraw strategy may avoid changing banks, but product rules, tax tracing and redraw availability must be confirmed before implementation.
