<p align="center">
  <img src=".github/banner.svg" alt="AU CGT MODEL" width="100%" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Python-Streamlit-FF4B4B?style=for-the-badge&logo=streamlit&logoColor=white" alt="" /> <img src="https://img.shields.io/badge/Browser-Scenario%20Modeller-f59e0b?style=for-the-badge" alt="" />
</p>

## Overview

Workspace containing two Australian investment and capital gains tax modelling applications: a Streamlit CGT policy comparison app and a browser-based investment scenario modeller.

## Features

- Interactive Streamlit app comparing Australian CGT policy scenarios.
- Browser-based investment scenario modeller with optimisation scripts and run artifacts.
- Supporting home loan interest sheets, extracted reference tables, and model documentation.

## Getting Started

```bash
# Run the Streamlit policy comparison app
cd apps/policy-comparison
streamlit run app.py
```

## Project Layout

- `apps/policy-comparison/` — Streamlit CGT policy comparison application
- `apps/scenario-modeller/` — Browser-based scenario modeller, scripts, and artifacts
- `data/` & `extracted/` — Reference datasets and extracted tables
- `docs/` & `home-loan-interest-sheet/` — Supporting notes and mortgage modelling

---

## Repository layout

```text
apps/
  policy-comparison/       Streamlit CGT policy comparison app
  scenario-modeller/       Browser-based investment scenario modeller
    artifacts/             Optimiser results and run logs
    scripts/               Optimisation utilities
    tests/                 Simulation engine tests
data/                      Reference data exports
docs/                      Analysis reports and supporting notes
```

Legacy copies for the Streamlit app are retained in
`apps/policy-comparison/backups/`.

## Policy comparison app

```powershell
Set-Location apps\policy-comparison
python -m pip install -r requirements.txt
python -m streamlit run app.py
```

The app is available at `http://localhost:8501`.

## Scenario modeller

**25 November 2026 parental leave update:** `apps/scenario-modeller/current-leave-plan.js` now applies the revised first-child leave schedule on top of the 31 October finance override without mutating the original workbook or historical snapshots: 11 May 2027 EDD, 2 April 2027 leave start, 32 weeks at half pay (11 May to 20 December 2027), 52 additional weeks off (21 December 2027 to 18 December 2028, including 110 Ria PPL weekdays from 21 December 2027 to 22 May 2028 and 20 Deep weekend PPL days from 27 May to 30 July 2028), two-day/week part-time return and childcare start on 19 December 2028, and full-time return on 14 May 2029. Compared with the prior 52-week/March 2028 budget, annual household surplus shifts by **+$923 in 2026**, **-$12,129 in 2027**, **-$1,077 in 2028** (lower Ria net income largely offset by ~$6.8k lower childcare), and **+$1,016 in 2029** (~$11.3k cumulative reduction across 2026–2029). `data/household-budget-current.json` and `data/family-leave-plan.json` are updated; historical optimisers and the 31 October three-path report remain frozen on their prior assumptions until rerun.

**31 October 2026, current decision (prior 52-week leave basis, not yet rerun):** [Three paths around the baby](docs/three-family-investment-paths-2026-10-31.md), recorded in `data/family-strategy-options-20261031.json`. New targets are $60k emergency and $160k purchase fund, approximately $34.3k more savings. Current reset keeps the funds in offset with the revised reserve; no purchase, trade or bank transfer is authorised. A $600k April/May property is cash-tight and fails the conservative leave-period loan check. [Open all calculator cases](http://192.168.1.168:8765/three-paths-20261031.html). The earlier $100k target and result files below are historical comparisons.

**31 October 2026 finance update:** [Confirmed 6.2% home rate, $4,734 next mortgage payment and 6.55% default investment rate](docs/finance-update-2026-10-31.md). The reduced emergency budget is now **$7,859/month**. Updated $50k single-income runway is about **13 months with planned baby/leave**, or **21 months with Ria full time and pre-baby expenses**. Current budgets are derived with a finance override; original workbooks and frozen comparisons are preserved. Use **Load current family budget / reset** for new defaults.

**29 October 2026, original emergency drawdown, superseded by the payment update above:** [Only Deep loses income, current $50k Emergency Fund](docs/single-income-emergency-runway-2026-10-29.md). Reduced-spending runway is about 13 months with the planned baby/leave, versus 21–22 months with Ria full time and pre-baby expenses. Deposit is not spent; baby setup is funded separately. [Open calculation](http://192.168.1.168:8765/single-income-runway-20261029.html). This does not change the main calculator's hypothetical $100k emergency target.

**28 October 2026, historical rate assumptions, not rerun:** [Property versus shares with a $100k emergency fund](docs/property-versus-shares-2026-10-28.md). The current calculator protects $100k emergency cash plus $41,268 of other earmarks, refreshes Up cash/home-loan balances and projects only the remaining 2026 period. A nominal $700k property's first passing year-end is 2029 in the tested grid, but lending headroom and rate stress are weak. Cash-funded property and ETFs have similar modelled retained wealth. [Open comparison](http://192.168.1.168:8765/property-shares-20261028.html). Old saved scenarios remain unchanged. House/share valuations, card limits and lender policy still need confirmation. No bank transfer was made.

**ETF update:** [diversified distributions and owner-specific tax](docs/etf-dividend-tax-model-2026-09-30.md) now replaces the active family's flat17% shortcut. [Updated calculator](http://192.168.1.168:8765/etf-dividends.html). No new optimiser search has run under it; saved solver URLs remain frozen on their earlier assumptions.

**Updated 30 September 2026:** facility-level P&I cash payments are corrected and the workbook expense/leave/CCS/car revision is imported. See [the completed revision](docs/expense-and-loan-revision-2026-09-30.md). Earlier optimisation results/snapshots have not been rerun and remain historical, not recommendations.

```powershell
Set-Location apps\scenario-modeller
npm run serve
```

Open `http://localhost:8765/scenario_modeller.html`.

Run its simulation tests with:

```powershell
npm test
```

The calculator now applies the **31 October finance override** to the imported `family-budget-2026-09-30` source: [updated expenses and corrected loans](docs/expense-and-loan-revision-2026-09-30.md), source-note 52-week absence and March 2028 return, explicit CCS and car packaging, FY tax/HELP, first baby in May 2027 and second in 2031. Existing saved scenarios remain unchanged; use **Load current family budget / reset** to switch. The generic optimiser below also uses the new budget. Historical forced-2027 and ten-action commands retain their old assumptions; their saved results have not been rerun.

Latest liquidity-policy run: [sales, same-year funding and faster annual search](docs/liquid-optimizer-sales-2026-10-01.md), **$7.976m best found in9.9minutes**, 23 annual ETF buys and no properties/sales selected. Sales/CGT and same-year bundles are enabled/tested. Not globally certified; only$0.26 minimum reserve margin and rate stresses fail. [Exact saved plan](http://192.168.1.168:8765/liquid-best.html). Old links remain preserved.

Previous ETF-tax run: [owner-specific ETF tax result](docs/optimizer-etf-owner-tax-2026-09-30.md), **$7.843m best found**, one modelled$700k property in2029 plus ETF purchases. Completed heuristic in34.6minutes; minimum reserve margin$1,647 and higher-rate stresses fail. [Exact result](http://192.168.1.168:8765/etf-best.html). Older URLs remain preserved.

Previous rate run (flat dividend tax): [6.2% home/equity rerun](docs/optimizer-rate6p2-2026-09-30.md), $8.461m best found, zero properties, completed heuristic in25.7minutes under40-minute cap. [Exact6.2% LAN result](http://192.168.1.168:8765/rate62-best.html). The prior5.95% URL remains unchanged.

Previous corrected run: [used Sealion7 at40k odometer and no-travel result, 30 September](docs/used-sealion-rerun-2026-09-30.md): $8.304m best found, zero properties; 25-minute timed search, fails +1-point rate stress. [Exact LAN result](http://192.168.1.168:8765/used-car-best.html).

Historical baseline run: [unrestricted property-count result, 9 September 2026](docs/optimizer-family-unrestricted-2026-09-09.md). Best found: no investment properties, $6.421m retained-asset net worth; the fixed plan fails +1 percentage-point rate stress. Open `family-unrestricted-plan.html` through the scenario-modeller server for the saved plan.

Separate what-if: [no travel in 2027–2034, resuming 2035](docs/optimizer-no-travel-2027-2034-2026-09-09.md). The best found is $7.502m with no properties; it fails +1 percentage-point rate stress. Keeping the prior investment schedule with the travel pause gives $6.745m and passes that stress. The baseline workbook/defaults and frozen LAN snapshot remain unchanged.

Run the optimiser with:

```powershell
npm run optimize
```
