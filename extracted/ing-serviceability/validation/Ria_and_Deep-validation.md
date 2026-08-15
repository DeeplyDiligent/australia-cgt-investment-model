# ING serviceability validation — Ria and Deep

Validated **2026-08-16T08:47:16+10:00** by loading `Ria_and_Deep.bp` into the current public ING Broker serviceability calculator and independently checking its core arithmetic.

## Verdict

**Indicative result: PASS** for the proposed **$396,000** investor loan on a **$440,000** property.

The result is internally arithmetically consistent, but it has limited headroom and depends on important assumptions listed below.

## Current result

| Measure | Result |
|---|---:|
| Net assessed income | $18,136.50/month |
| Commitments before proposed loan | $11,880.52/month |
| Net surplus before proposed loan | $6,255.99/month |
| Proposed repayment at current 6.49% rate | $2,500.39/month (UI rounds to $2,501) |
| Proposed repayment at 9.49% assessment rate | $3,326.89/month (UI rounds to $3,327) |
| Remaining disposable income after assessed repayment | **$2,929.09/month** |
| Displayed “Maximum borrowing capacity” | **$744,640** |
| Internal constrained maximum for this scenario | **$418,000** |
| Headroom above requested $396,000 | **$22,000** |
| DTI | **3.9891×** (UI: 3.99) |
| Proposed LVR | **90%** |

## Inputs confirmed after import

- PAYG income: Ria **$209,000/year**; Deep **$64,000/year**.
- HELP debt: Deep **$40,000**; Ria **$0**.
- Existing home loan: **$751,000**, 5.20%, 348 months remaining.
- Credit-card limits: **$15,000 + $10,000**.
- Household: couple, no dependants, postcode **2762**.
- Declared household living expenses: **$0/month**.
- Rental property: value **$900,000**, rent **$400/week**, expenses **$5,000/year**.
- Proposed loan: **$396,000**, property value **$440,000**, 30-year P&I, Mortgage Simplifier Investor.

## Independent validation

All eight checks passed:

1. `PMT($396,000, 6.49%, 360)` = **$2,500.3856/month**.
2. `PMT($396,000, 9.49%, 360)` = **$3,326.8938/month**.
3. DTI = `($776,000 ongoing debt + $396,000 proposed) / $293,800 gross DTI income` = **3.9891082**.
4. Surplus before proposed = `$18,136.5048 − $11,880.5167` = **$6,255.9882/month**.
5. Remaining disposable = `$6,255.9882 − $3,326.8938` = **$2,929.0944/month**.
6. PV of the serviceable monthly amount at 9.49% over 360 months floors to **$744,640**.
7. LVR = `$396,000 / $440,000` = **90%**.
8. Constrained scenario headroom = `$418,000 − $396,000` = **$22,000**.

## Important interpretation

### The two capacity figures are not equivalent

The UI’s **$744,640** is the initial net-surplus/PV serviceability capacity. The calculator’s internal constrained result for the current property scenario is **$418,000**, leaving only **$22,000** above the requested loan. Do not treat $744,640 as additional borrowing available on top of this application.

### The saved interest rate changed

The file was exported under widget **35.9.5/100** on 3 December 2025 and stored a proposed rate of **5.84%**. When imported into current widget **36.2.2/config 118**, the product rate refreshed to **6.49%**. ING then used **9.49%** for assessment (current rate + 3%).

### Expense assumption needs confirmation

The file declares **zero household living expenses**. ING substitutes its HEM floor of **$4,852.77/month**, which is included in this result. If actual mandatory plus discretionary spending is higher, the higher actual figure should be entered and the case rerun.

### Other cautions

- At 90% LVR, the calculator states that **lenders mortgage insurance will apply** and affect the overall cost.
- The current policy includes **$92.50/month** for HELP but excludes the **$40,000 HELP balance** from DTI.
- Rental income is shaded for servicing; $20,800 gross annual rent contributes $17,680 assessed annual rent.
- This is an indicative public-calculator result—not pre-approval, an offer of credit, or confirmation of ING’s full credit assessment.

## Reproducibility

```text
Input SHA-256:  6a562418df6855f45b05d5afe1009938048fd3ccb1c7816de9a24d10ebab09f3
Config SHA-256: 16c064983397f85081e6e5c12277750d5f5994c63582002ababf7f3f249ae977
Bundle SHA-256: a6ee659a8d855fcb8d00a0cda26b5a3fe9aa57a45d93e553f3cba0b96c894efa
```

The current live config hash exactly matched the previously downloaded `config/live-118.json` artifact.
