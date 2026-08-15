# ING serviceability calculator results

This document tracks point-in-time results from ING's public Broker serviceability calculator. It is not pre-approval, an offer of credit, or a substitute for ING's full credit assessment.

## Current validated scenario — 16 August 2026

The saved `Ria_and_Deep.bp` case was loaded into the current public calculator (**WidgetWorks 36.2.2, config 118**) and its core arithmetic was independently reproduced.

**Indicative result: PASS** for a **$396,000** 30-year principal-and-interest investor loan on a **$440,000** property.

| Measure | Current result |
|---|---:|
| Current product rate after import | 6.49% |
| ING assessment rate | 9.49% |
| Assessed proposed repayment | $3,326.89/month |
| Net surplus before proposed loan | $6,255.99/month |
| Remaining disposable income | **$2,929.09/month** |
| Debt-to-income ratio | **3.99×** |
| Proposed LVR | **90%** |
| UI “Maximum borrowing capacity” | $744,640 |
| Internal constrained maximum for this property scenario | **$418,000** |
| Headroom above the requested loan | **$22,000** |

### Interpretation and cautions

- The UI's **$744,640** is the initial net-surplus/PV capacity, not the amount available for this property scenario. DTI/LVR/product constraints reduce the internal maximum to **$418,000**.
- The file stored a December 2025 rate of **5.84%**. The live calculator refreshed it to **6.49%**, then applied the 3% serviceability buffer.
- Declared household living expenses are **$0**, so ING substituted its **$4,852.77/month HEM floor**. The case should be rerun if actual spending is higher.
- The 90% LVR means lenders mortgage insurance applies and may affect total cost.
- The calculator includes a **$92.50/month** HELP repayment, but its current policy excludes the **$40,000 HELP balance** from DTI.
- Eight independent checks covering PMT, PV, DTI, LVR, surplus and constrained headroom all passed.

Detailed inputs, formulas, hashes and reproducibility evidence are in [`../extracted/ing-serviceability/validation/Ria_and_Deep-validation.md`](../extracted/ing-serviceability/validation/Ria_and_Deep-validation.md). The extracted calculator algorithm and policy snapshot are documented in [`../extracted/ing-serviceability/README.md`](../extracted/ing-serviceability/README.md).

## Historical calculator output — earlier scenario

The raw output below records an older, different scenario: a **$520,000** proposed loan on a **$650,000** property, with different income, rent, home-loan and interest-rate assumptions. It produced an indicative **FAIL** and should not be compared directly with the current validated case.

You are at the top of the page
Application purpose

Residential Home Loan
Application name
Ria and Deep
Save file or load existing
Number of applicants






Applicant 1 Details
Applicant name
Ria
Relationship

Couple with applicant 2
Applicant 2 Details
Applicant name
Deep
Relationship

Couple with applicant 1
New loans for this application
The calculation does not include fees or stamp duty which may apply. Use the stamp duty calculator to estimate these costs.

Proposed loan 1
Property value(s)
$
650,000
Loan amount
$
520,000
Transaction type


Select Refinance if cross collateralised
Loan purpose


Loan type

Mortgage Simplifier Investor
Interest rate
6.19
6.19%
p.a.
%
Loan term
30 years
Repayment type


 

Include for negative gearing?
Indicative monthly repayments
$3,182
per month
Variable Interest Rate
6.19% p.a.
Salary and other incomes
Applicant 1
$221,023 gross/yr
PAYG Income (before tax)
$
143,100
How often?

Annually

HELP/HECS debt?
Income type

Car allowance (taxable)
Income amount
$
15,000
How often?

Annually
Before tax
Income type

Variable income - bonus, overtime, commission or allowances
Income amount
$
48,623
How often?

Annually
Before tax
Applicant 2
$78,300 gross/yr
PAYG Income (before tax)
$
64,000
How often?

Annually

HELP/HECS debt?
What is the HELP/HECS repayment?
$
0
How often is the HECS repayment paid?

Annually
Remaining HELP/HECS amount
$
40,000
Rental properties
Type

New rental property
Property address
Property 1
Postcode
2762
Property value
$
650,000
Total property rental income
$
550
How often?

Weekly
Total property rental expenses
$
5,000
How often?

Annually
Ownership (100%)
Applicant 1
50
50%
%
Applicant 2
50
50%
%
 
Business income
Living expenses
Applicant 1 & 2
Dependants

No dependants
Future residential postcode
2762
Enter the expenses as


Amount	Monthly amount
Mandatory living expenses
$
0
Frequency

Monthly
$0.00
Non-mandatory expenses
$
0
Frequency

Monthly
$0.00
Other expenses
$
0
Frequency

Monthly
$0.00
Mortgages, other loans and other deductions
Home Loan
Loan type

Home Loan
Remaining principal or limit
$
740,625
Remaining term
30 years
Current repayment
$
4,618
How often?

Monthly
Interest rate
5.95
5.95%
%
 

Interest only?
Ownership (100%)
Applicant 1
50
50%
%
Applicant 2
50
50%
%
 
Investment loans and other debts
Please note, the revert interest rate is to be entered for existing ING loans (Variable IO / Fixed IO or P & I).

Credit card limits
Other Financial Institution Credit Card
Card type

Other Financial Institution Credit Card
Limit
$
15,000
Other Financial Institution Credit Card
Card type

Other Financial Institution Credit Card
Limit
$
10,000
Income
$16,868.81 / month
Total gross PAYG income
$17,258.33
Total other income
$4,241.53
Total rental income
$2,025.83
Total tax paid
$6,515.64
Total HELP/HECS repayment
$141.25
Commitments
$12,727.89 / month
Living expenses
$5,368.61
Total rental expenses
$476.67
Existing loan commitments
$6,882.61
Indicative result: FAIL
Net surplus income - Excluding Total proposed loan commitments
$4,141
month
Total proposed loan commitments
$4,255
month
Remaining disposable income
-$114
Maximum borrowing capacity
$506,010
Debt to income ratio
4.30
Indicative result: FAIL
Net surplus income - Excluding Total proposed loan commitments
$4,141 month
Total proposed loan commitments
$4,255 month
Maximum borrowing capacity
$506,010
Debt to income ratio
4.30
Things you should know
This results of this calculator are an indication only of what the potential applicant may be able to borrow and their ability to service a loan based on the information provided by the applicant. The results do not represent pre-approval or an offer of credit. The applicant’s servicing assessment and approved loan amount may be different when they complete a full application and we capture all details relevant to our credit approval criteria. Fees and conditions apply. The calculation does not include fees or stamp duty that may apply to the applicant. Our credit approval criteria and the basis upon which we assess the applicant’s ability to service a loan may change at any time.

The comparison rate is based on a loan amount of $150,000 over a loan term of 25 years. WARNING: This comparison rate is true only for the example given and may not include all fees and charges. Different terms, fees or other loan amounts might result in a different comparison rate. Before acting on this calculation the applicant should seek professional advice.

Calculator assumptions
Estimated repayments are rounded up to the nearest dollar.
Each year has 12 equally sized months, 26 fortnights and 52 weeks. In reality, many loans accrue on a daily basis leading to a varying number of days' interest dependent on the number of days in the particular month.
The repayments are based on monthly contractual repayments and are adjusted to produce the appropriate weekly or fortnightly amount.
ING Bank (Australia) Limited ABN 24 000 893 292, AFSL and Australian Credit Licence 229823