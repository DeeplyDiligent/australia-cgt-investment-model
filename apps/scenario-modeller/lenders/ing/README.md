# ING serviceability module

Pure JavaScript implementation of the ING Broker public calculator policy snapshot used by the scenario modeller.

## Policy identity

- Calculator build: **36.2.2**
- Config: **live/118**
- Policy ID: `ING-AU-36.2.2-live-118`
- Source config SHA-256: `16c064983397f85081e6e5c12277750d5f5994c63582002ababf7f3f249ae977`
- Snapshot refreshed: **16 August 2026**

## Files

- `policy-36.2.2-config-118.js` — selected verified policy values and tables.
- `serviceability.js` — readable formulas with no DOM or network dependency.
- `adapter.js` — maps scenario state to applicants, households, rentals, existing liabilities and separate proposed facilities.

The minified WidgetWorks production bundle is not imported by the scenario modeller.

## Implemented policy paths

- category-specific income factors;
- FY2026–27 income tax and 2% Medicare levy;
- marginal HELP repayment;
- 2025 Q4 HEM by household, income band, dependants and remote postcode;
- low/high-risk rental postcode shading;
- 20% rental-expense floor and application rental-income cap;
- negative-gearing interest deduction by ownership when enabled;
- home/investment loan assessment at the greater of current rate + 3% and 5.5%;
- ING, other-financial-institution and company card factors;
- remaining-term and simple interest-only assessment;
- multiple proposed facilities and principal-weighted assessment rate/term;
- LVR-dependent DTI bands;
- requested-loan PASS/DECLINE, NSI capacity and constrained maximum.

## Golden parity

The checked-in test suite reproduces the validated Ria and Deep case:

- PASS;
- proposed commitment: `$3,326.8937904391055/month`;
- remaining disposable income: approximately `$2,929.09/month`;
- DTI: `3.9891082`;
- NSI capacity: `$744,640`;
- constrained maximum: `$418,000`.

## Deliberate safeguards outside ING

`adapter.js` adds a separately reported conservative planning DTI cap and requires an LMI amount or explicit waiver above 80% property LVR. The simulation transaction gate separately checks cash reserve and PPOR-secured usable equity. These do not alter the ING result object.

## Known boundaries

The scenario UI currently creates variable-rate P&I or simple IO facilities. The module does not claim exact parity for every product-specific fixed/split/revert-rate combination present in the production bundle. Those paths must be added with dedicated live fixtures before being exposed.

The public calculator also does not decide whether an investment plan is prudent. The modeller records user-supplied LMI and extra acquisition costs but does not estimate premiums. It also does not fully model valuation shortfall, state-specific duty, security acceptability, credit conduct, employment verification, lender concentration, future policy changes, vacancies, capital works or income shocks. Those remain separate planning or application-stage checks.

## Refresh process

When the live WidgetWorks manifest, bundle or config hash changes:

1. refresh `extracted/ing-serviceability/`;
2. compare policy branches and formulas;
3. update the versioned policy module rather than silently replacing values;
4. add or update golden fixtures;
5. retain the old policy module for reproducible historical scenarios.

The downloaded code/config may be copyrighted. This clean implementation is for local analysis; review terms and licensing before redistribution or productisation.
