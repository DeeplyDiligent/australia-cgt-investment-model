# ING Broker serviceability calculator — extracted client algorithm

Live snapshot refreshed **2026-08-16T09:04:08+10:00** from:

- Host page: <https://broker.ing.com.au/serviceability-calculator.html>
- Widget scout manifest: <https://calcs.widgetworks.com.au/s/bijepedo/live.json>
- Embedded app: `wiwo-borrowing-power` **36.2.2**, client `svcing`
- Live policy config: <https://calcs.widgetworks.com.au/c/bijepedo/live/118>

The 16 August refresh confirmed that the production calculator JavaScript bundles and policy config remain byte-for-byte identical to the 24 July extraction. The refresh adds the exact current host HTML, scout manifest, iframe HTML and stylesheet so the full public delivery chain is preserved.

## What was found

The ING page embeds a WidgetWorks calculator in a cross-origin iframe. The serviceability calculation is performed in the browser by `svcing-index.js`, using the separately downloaded ING policy configuration. Browser resource inspection showed no calculation API call: after startup, the only non-static requests observed were the policy-config GET and analytics/error telemetry.

This is production, bundled JavaScript with minified internal symbol names and no published source map. The beautified file preserves those names; the focused excerpt groups the relevant modules and records their original beautified line ranges.

## Files

| File | Purpose |
|---|---|
| `host/ing-serviceability-calculator.html` | Exact current ING host page HTML |
| `host/widget-scout-live.json` | Live manifest resolving calculator build and config URL |
| `host/widget-calculator-frame.html` | Exact embedded calculator iframe HTML |
| `css/svcing-index.css` | Original production calculator stylesheet |
| `js/svcing-index.js` | Original production calculator bundle |
| `js/svcing-index.pretty.js` | Prettier-formatted full bundle |
| `js/serviceability-focused-excerpts.js` | Algorithm-focused excerpts: income, tax, HEM, liabilities, DTI, rates, PV/PMT and pass/fail |
| `js/chunk-vendors.js` | Original third-party/vendor bundle |
| `js/00-raven-analytics.js` | Original analytics/error bundle |
| `config/live-118.json` | Original current ING policy/config payload |
| `config/live-118.pretty.json` | Formatted full policy/config payload |
| `config/serviceability-policy-focused.json` | Reduced policy payload containing the fields used by serviceability |

## Algorithm overview

### 1. Normalize and shade income

All income is annualized. Each income category has independent factors for:

- serviceability (`factor`),
- HEM income-band selection (`hemFactor`),
- HELP/HECS (`hecsFactor`), and
- DTI (`dtiFactor`).

Examples in the current config:

- PAYG: **100%**.
- Bonus/overtime/commission/allowances: **80%**.
- Car allowance: **80%**.
- Investments/dividends: **80%**.
- Low-risk postcode rent: **95%**.
- High-risk postcode rent: **85%**.
- Several government-benefit and overseas-income categories: **0%** for serviceability/DTI.

Rental income is also subject to an application-level cap and rental expenses are floored. Current rental parameters impose a **20% expense floor** and warn above a **6% gross yield**. The code can also include negative-gearing tax deductions.

### 2. Calculate tax and HELP/HECS

Tax uses the configured FY2026–27 resident bands:

- $0–$18,200: 0%
- $18,200–$45,000: 15%
- $45,000–$135,000: 30% plus $4,020
- $135,000–$190,000: 37% plus $31,020
- above $190,000: 45% plus $51,370

The config applies a flat **2% Medicare levy** band. HELP/HECS is enabled with the configured marginal 2025–26 schedule when the applicant checks the HELP/HECS option.

The monthly income used by the serviceability calculation is the factor-adjusted net income after tax, Medicare, HELP/HECS and applicable deductions.

### 3. Floor living expenses to HEM

The current policy uses **2025 Q4 HEM**, with separate weekly tables for:

- single vs joint households,
- 0–4 dependants (with configured handling for additional dependants),
- gross household-income bands, and
- remote vs non-remote postcodes.

For each household, the relevant logic is effectively:

```text
non_discretionary_living = max(adjusted_HEM, declared_non_discretionary)
living_expense_sensitised = non_discretionary_living + declared_discretionary
```

The postcode selects remote/non-remote HEM. Linear interpolation is disabled, so a configured income-band lookup is used.

### 4. Sensitise existing commitments

Existing loan repayments are recalculated from balance, remaining term and a sensitised rate. For residential debt the key current settings are:

```text
assessment_rate = max(customer_rate + 3.00%, 5.50%)
```

Business debt uses:

```text
assessment_rate = max(customer_rate + 1.50%, 7.50%)
```

Credit-card monthly commitments are based on limits:

- ING card: **5.0% of limit**, minimum **$100/month**.
- Other financial institution card: **3.8% of limit**.
- Company card: **2.5% of limit**.

The generic fallback settings also contain a 3% factor and $25 minimum, but the visible ING calculator uses the configured card liability types above.

### 5. Sensitise proposed loans

Each proposed loan is recalculated as principal-and-interest at its sensitised rate. The rate-selection code considers customer/product/revert rates, the floor and buffer. The current settings include:

- residential floor: **5.50%**,
- residential buffer: **3.00%**,
- proposed-loan rate strategy: **blend**,
- servicing term: principal-weighted average term across proposed loans,
- interest-only periods removed from the amortising serviceability term.

For a simple variable loan this is broadly the higher of the applicable product/customer rate plus buffer and the assessment floor. Fixed/split/IO loans follow the bundle's more detailed first-rate/revert/blended-rate rules.

### 6. Net serviceable income

From `calculateServiceableIncome`:

```text
serviceable_income_base = max(
    factor_adjusted_net_income_monthly
  - total_sensitised_monthly_expenses
  - construction_loan_buffer,
  0
)

net_serviceable_income_monthly =
    debt_serviceability_adjustment(
      max(serviceable_income_base - 0.08333333, 0)
    )
```

Current `incomeServiceabilityFactor`, debt-servicing ratio and savings-capacity-buffer factor are all **1**, so those generic framework adjustments are effectively neutral. The `0.08333333` configured amount is approximately eight cents per month.

`total_sensitised_monthly_expenses` includes sensitised living expenses, existing credit-card and loan commitments, and rental expenses. Proposed-loan repayments are handled separately for the displayed surplus/pass test.

### 7. Convert surplus payment to borrowing capacity

The generic maximum is the present value of the available monthly payment at the effective monthly assessment rate over the serviceability term:

```text
capacity_from_surplus = floor(
  PV(effective_monthly_assessment_rate,
     servicing_periods,
     -net_serviceable_income_monthly)
)
```

The final borrowing maximum is then constrained by applicable DTI/LVR results, the configured $10,000,000 global maximum, optional product limits, rounding and capitalised fees.

The result panel's **“Maximum borrowing capacity”** is configured to display `nsiMaxBp`, the initial surplus/PV capacity, while the internal final maximum can additionally be restricted by DTI/LVR. This distinction matters when reproducing the UI exactly.

### 8. DTI/LVR restrictions

DTI is based on factor-adjusted **gross** annual income:

```text
DTI = (ongoing balance debts + proposed principal) / adjusted gross annual income
```

HELP/HECS balances are currently excluded from DTI. The configured effective ceilings are:

- LVR ≤ 80%: maximum DTI **8**.
- LVR > 80%: maximum DTI **6**.

The DTI module calculates candidate capacity for each DTI/LVR policy band and selects the largest valid candidate. Invalid high-DTI bands carry a very large required monthly-surplus amount, making them fail the servicing test.

### 9. Indicative PASS/FAIL

The displayed monthly values are derived as:

```text
net_surplus_excluding_proposed = serviceable_income_base
proposed_commitment = total_proposed_loan_sensitised_monthly
remaining_disposable_income =
    net_surplus_excluding_proposed - proposed_commitment
```

The result is unsuitable/failing when the available surplus, after the DTI-band surplus requirement, is less than the proposed sensitised repayment, or when a proposed loan calculation is invalid:

```text
fail = (
  net_surplus_excluding_proposed - dti_surplus_requirement
    < proposed_commitment
) OR proposed_loan_invalid
```

For a valid ordinary DTI/LVR band, the current DTI surplus requirement is `0.08333333` per month. DTI/LVR-invalid bands use `9,999,999`, ensuring failure.

## Key source locations

Line numbers refer to `js/svcing-index.pretty.js`:

- Calculation orchestration: **22064–22172**
- Final borrowing maximum and constraints: **22304–22415**
- HEM lookup: **22435–22515**
- HELP/HECS: **22524 onward**
- DTI/LVR candidate algorithm: **23065–23263**
- Living-expense floor and total expenses: **23310–23491**
- Existing commitment repayment calculations: **23521 onward**
- Income/tax/factors: **23950 onward**
- Assessment-rate selection: **24725–24875**
- PV/PMT and weighted term: **24887–24974**
- Serviceable income: **25596–25643**
- Summary values and suitability test: **21155–21219**

## Integrity hashes

```text
ac4ed24eaffe872b35d31636f9d6b1ec4f54de260295b869d448f9897254befd  host/ing-serviceability-calculator.html
184715ee6cf4a03752c49f972aceb5c0090206a8f9b9942fdd3108d79244b46e  host/widget-scout-live.json
fb81792c9fda79eacb6ff8bac9882d57c0213a97274fcc3509f4e706a51cea07  host/widget-calculator-frame.html
b2e06a83a06051d39b04e65de34e0ce2b5bdec71b411988641ad538e08e00c0d  css/svcing-index.css
a6ee659a8d855fcb8d00a0cda26b5a3fe9aa57a45d93e553f3cba0b96c894efa  js/svcing-index.js
196ca658b54077a35c873218b7c0126e5cc5f6b86cb98e3b2ed1c37544c820c9  js/svcing-index.pretty.js
6f6ac4accd2b72b72140e1eacdeb3ed22a1d51ebb620751f3856290d6091727c  js/chunk-vendors.js
fb3adcc0f2350fe06ec20a3e7c9af3a6b3f1b48f4cb5f30b556f20c0e498bcee  js/00-raven-analytics.js
39e64efc1f74d4bb4a4c24882da57ffd8592a54e3423e179451a1e53ad64c948  js/serviceability-focused-excerpts.js
16c064983397f85081e6e5c12277750d5f5994c63582002ababf7f3f249ae977  config/live-118.json
b87896d3ab9f4f6448627860bbe176f7424246411a111116b8fd784b0c8f88bf  config/live-118.pretty.json
77036a0f6e279fd1faeb99d5dd0a7faede5c1705ee8bcecd14774d7a0c0e3c11  config/serviceability-policy-focused.json
```

## Important limitations

- This is a point-in-time extraction of a public calculator, not a statement of ING credit policy beyond what the calculator currently exposes.
- WidgetWorks/ING may update the live config without changing the outer ING page.
- The production code and configuration may be copyrighted; review applicable terms before redistribution or incorporation into another product.
- The calculator itself says its result is indicative and may differ from a full credit assessment.
