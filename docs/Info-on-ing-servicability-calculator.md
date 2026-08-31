---
name: web-application-algorithm-analysis
description: Extract, trace, and document algorithms implemented by public browser applications, especially calculators embedded in iframes. Use when asked to identify loaded JavaScript, distinguish local computation from backend APIs, recover policy/config inputs, beautify production bundles, reconstruct formulas, or create a verified extraction artifact.
version: 1.0.0
metadata:
  hermes:
    tags: [web-analysis, javascript, reverse-engineering, calculators, browser, configuration]
---

# Web Application Algorithm Analysis

## Purpose

Analyze a publicly accessible web application as a running system and produce a grounded, reproducible account of its client-side algorithm. Treat the page, iframe, loaded resources, configuration endpoints, and observed network behavior as separate evidence layers.

This workflow is for legitimate inspection of publicly delivered client code. Do not bypass authentication, authorization, paywalls, access controls, or anti-circumvention mechanisms. Do not claim that an extracted public calculator exactly represents an institution's complete internal policy.

## Deliverable Standard

Produce working artifacts, not only a prose description:

1. Original downloaded bundles and configuration payloads.
2. Beautified versions that still parse.
3. A focused source excerpt with stable references back to the beautified file.
4. A reduced policy/config file containing algorithm-relevant fields.
5. A README explaining the calculation sequence, formulas, constants, evidence, limitations, URLs, snapshot time, and hashes.
6. Verification output proving JavaScript/JSON validity and expected constants.

## Workflow

### 1. Inspect the host page before downloading anything

Use the browser on the user-supplied URL and inspect:

- `document.scripts` for source URLs and inline code,
- all iframe `src`, `id`, `name`, and `title` values,
- the accessibility tree for calculator inputs/results,
- query parameters such as `configUrl`, client ID, build/version, or frame ID.

Do not assume the host page owns the calculator. Finance and insurance calculators are often third-party iframe applications; analyzing only the outer site's scripts misses the algorithm.

### 2. Navigate directly to the application frame

Open the calculator iframe directly when publicly accessible. Record:

- application/build version,
- client or tenant identifier,
- script and stylesheet bundles,
- configuration URL,
- framework indicators,
- whether source maps are advertised.

Use browser resource timing after startup to inventory what was actually loaded. Filter out obvious fonts and analytics only after preserving the complete list.

### 3. Determine local calculation vs backend calculation

Observe the resource/network list at startup and, where practical, while changing representative inputs.

Classify requests as:

- static application assets,
- policy/configuration data,
- calculation API calls,
- persistence/share endpoints,
- analytics/error telemetry.

A configuration GET plus local result updates is evidence of browser-side calculation. State this as an observation, not an absolute claim about every possible interaction, unless representative input changes were also monitored.

### 4. Download exact public artifacts

Save the original HTML, calculator bundles, and configuration payloads using their resolved absolute URLs. Preserve filenames and record the source URL and retrieval time.

Keep original and transformed files separate:

```text
extracted/<app>/
  README.md
  js/
    app.js
    app.pretty.js
    algorithm-focused-excerpts.js
  config/
    live.json
    live.pretty.json
    algorithm-policy-focused.json
```

Do not overwrite the original bundle during beautification.

### 5. Beautify and validate

Use a pinned formatter version for reproducibility, for example:

```bash
npx --yes prettier@<version> js/app.js --parser babel > js/app.pretty.js
npx --yes prettier@<version> config/live.json --parser json > config/live.pretty.json
node --check js/app.js
node --check js/app.pretty.js
python3 -m json.tool config/live.json >/dev/null
```

If no source map exists, say so. Do not invent original class/function names. Production bundles may retain useful method and model-property names even when local variables are minified.

### 6. Trace from orchestration outward

Find the top-level calculation entry point first, then follow its dependencies in execution order. High-value search terms include:

- `calculate`, `result`, `summary`, `success`, `unsuitable`,
- `serviceability`, `surplus`, `disposable`, `borrowingPower`,
- `income`, `tax`, `medicare`, `hecs`, `help`,
- `livingExpense`, `HEM`, `commitment`, `liability`,
- `sensitised`, `floorRate`, `buffer`, `repayment`,
- `DTI`, `debtToIncome`, `LVR`, `NSI`,
- `PV`, `PMT`, `periods`, `principal`.

Trace this general pipeline:

1. normalize inputs and frequencies,
2. shade/factor income by category,
3. calculate tax and statutory deductions,
4. floor living expenses against configured benchmarks,
5. sensitise existing liabilities,
6. sensitise proposed liabilities,
7. calculate monthly serviceable income,
8. convert payment capacity to principal with PV/PMT,
9. apply DTI/LVR/product/global constraints,
10. derive displayed summaries and pass/fail.

### 7. Separate generic engine code from client policy

Most white-label calculators split behavior between:

- generic JavaScript formulas and orchestration, and
- tenant-specific JSON tables, product definitions, factors, thresholds, labels, and feature flags.

Document both. A formula without the live policy constants is incomplete; a policy JSON without the consuming code can be misleading.

Resolve symbolic config references. For example, if a liability says `sensitisedRate: "assessmentRate"`, find the product/config object named `assessmentRate` and extract its numerical rate. Verify every headline constant programmatically against the full payload.

### 8. Build focused artifacts mechanically

Create focused source excerpts by copying exact line ranges from the beautified bundle and adding section headers containing the original line range. Do not manually retype production code.

Create the reduced policy file by parsing the original JSON and selecting whole relevant branches. Keep enough context to interpret symbolic IDs, including product/rate definitions and lookup tables.

The focused excerpt need not be standalone executable code, but label it clearly as excerpts. The original and beautified full bundles must parse independently.

### 9. Explain formulas without overstating simplifications

Present a high-level equation, then identify exceptions and constraints. Distinguish:

- displayed borrowing capacity from internal final/capped capacity,
- declared repayment from sensitised repayment,
- net-income serviceability from gross-income DTI,
- raw HEM/benchmark from adjusted or declared expense floors,
- simple variable-loan behavior from fixed, split, interest-only, or revert-rate handling.

If the UI maps a label to a surprising internal field, call it out explicitly and cite the relevant config path and code lines.

### 10. Verify and hash

Final verification should assert:

- original and beautified JavaScript parse,
- original and reduced JSON parse,
- required artifacts exist and are non-empty,
- key policy constants exactly match expected source records,
- source URLs and version are recorded.

Generate SHA-256 hashes after files are final. Copy hashes carefully into the README and recheck them; a transcription error defeats the integrity section.

## Common Pitfalls

1. **Inspecting only the outer page.** Always enumerate iframes and analyze the actual app frame.
2. **Treating current config as hard-coded JavaScript.** Keep formulas and tenant policy distinct.
3. **Assuming a backend API exists.** Use observed resource/network behavior.
4. **Inferring policy from UI labels alone.** Trace the configured display field to its model property.
5. **Losing originals while formatting.** Preserve byte-exact downloads separately.
6. **Presenting excerpts as runnable code.** Label them as excerpts unless dependencies are reconstructed.
7. **Ignoring symbolic products/rates.** Resolve IDs to the actual numerical records.
8. **Overclaiming institutional policy.** Public calculators are indicative, versioned snapshots.
9. **Skipping syntax/schema checks.** Validate both transformed code and reduced JSON.
10. **Hash transcription mistakes.** Recompute or mechanically verify the README hashes.

## Reference Notes

- `references/ing-widgetworks-serviceability.md` records a concrete WidgetWorks/ING calculator example, useful search anchors, config layout, and observed policy/formula mapping. Treat its values as a dated example and re-fetch live sources for future work.
