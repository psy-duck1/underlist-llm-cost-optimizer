# Automated tests

Run every test with `npm test`. Run an individual file with `npm exec -- tsx --test test/engine.test.ts` and substitute the corresponding filename. GitHub Actions also runs lint, TypeScript, tests and the production build.

| File | Test |
| --- | --- |
| test/engine.test.ts | Baseline includes input and output price. |
| test/engine.test.ts | Long rates apply to the full request once the threshold is crossed. |
| test/engine.test.ts | Frontier candidates reach tier 3 and route no traffic to a small model. |
| test/engine.test.ts | Routing uses the 70/30 mix and claims no overlapping switch. |
| test/engine.test.ts | Stacked pricing discounts the batch cohort first and reconciles the exact cache and batch deltas. |
| test/engine.test.ts | Unpublished combinations stay disjoint and cache is rounded down to a block boundary. |
| test/engine.test.ts | Below-minimum prefixes and efficient workloads claim zero extra savings. |
| test/engine.test.ts | Models with inadequate output windows are excluded. |
| test/engine.test.ts | Multi-line savings and the 20% commitment reconcile to spend. |
| test/engine.test.ts | Additional fields, unsupported models, out-of-range shares, and context overflow are rejected. |
| test/intake.test.ts | Valid rows preserve inferred markers. |
| test/intake.test.ts | Missing, unknown, and duplicate inferred markers are rejected. |
| test/intake.test.ts | Invalid usage, models, and token limits are rejected. |
| test/intake.test.ts | Mocked provider call uses strict JSON, bounded output, one attempt, disabled storage, and a timeout. |
| test/intake.test.ts | Refusals, incomplete output and malformed JSON fall back. |
| test/server.test.ts | Byte limits enforce even without Content-Length. |
| test/server.test.ts | Rate keys ignore X-Forwarded-For and use the trusted Cloudflare IP. |
| test/server.test.ts | PNG dimensions match metadata and different savings produce different bytes. |
| test/server.test.ts | Resend request uses the expected report URL, email recipient, and idempotency key. |
