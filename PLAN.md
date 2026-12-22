# Underlist build plan

Underlist helps an engineering lead turn a recurring LLM bill into a list of changes worth testing. A visitor can start with the sample, fill out the manual worksheet, or paste a description. The form shows which fields the intake model inferred and requires the visitor to calculate explicitly after review.

## How it looks

The home page pairs a large editorial headline with a compact cost statement built from the same example used in the calculator. The worksheet sits directly below, with a short explanation alongside it. Use ink, evergreen, paper white, a ruled ledger, and tabular amounts. Keep each workload in an editable fieldset and stack the worksheet at narrow widths.

Reports open with current and estimated monthly spend and annual savings. Follow with the contribution of each lever, the order of operations, and a line-by-line ledger with three alternatives where eligible. The share link and email form come after the numbers. High-savings reports offer a Meterline call and small-savings reports offer a price-drop signup.

## How it works

1. Verify list, caching, and batch rates from official pages. Assign quality tiers by task type with sources and document missing rates or model coverage.
2. Build a shared, deterministic calculator. Compare retaining the current model, swapping a full workload, and routing a conditional easy share. Apply caching and batch to separate groups of requests. Show committed capacity as a separate add-on.
3. Build the worksheet and report view. Persist numeric inputs locally, make inference visible and editable, and use a real sample for the empty state.
4. Validate server requests, store a redacted report snapshot in D1, and render public report metadata and a share image. Store lead contact data separately and send the report link with Resend.
5. Exercise the main flow on desktop and mobile. Test calculator arithmetic, capability limits, intake validation, rate limits, spend reservation, report privacy, and email retries. Run Lighthouse against the deployed build.
6. Package the exact root Markdown files, CI workflow, screenshots, and video. Publish a public repo and reviewer-accessible deployment once credentials and access are available.

## Six-day evidence

The brief requires real calendar history and three real customer conversations. Use the first day for the baseline, the second for intake, the third for report and lead flows, the fourth for conversations and revisions, the fifth for regression checks and deployment, and the sixth for the final walkthrough and submission review. Record what actually happened each day.
