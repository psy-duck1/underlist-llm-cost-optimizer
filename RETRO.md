# Build retrospective

These notes describe the first implementation session and its observed results. Review and update the personal assessment after operating the tool and completing the assignment week.

## 1. Hardest bug and how it was found

The hardest bug was getting a working local build through the managed preview. Vite had emitted the client assets and the Worker bundle, but the preview command still timed out. The initial suspicion was a broken D1 migration or a runtime import that the bundle could not resolve. The Wrangler log showed the schema had applied successfully. It also showed that part of the time budget was spent compiling the app and starting the CLI before any HTTP listener reported readiness. Running the build separately and using a lightweight local Miniflare launcher narrowed the failure to the browser relay. The next error was explicit about the relay never opening port 4173.

Switching the validation strategy separated two questions that had been coupled. The Worker’s ability to start and use D1 can be exercised as an application check. Browser performance and layout can be assessed against the actual deployment. Keeping tracks of the different exit points mattered more than extending a timeout, which would have obscured the failing layer. This also motivated a simple local entry point that serves a prebuilt production bundle, plus separate explicit build and deployment commands.

## 2. Decision reversed during implementation

The first calculation policy used disjoint traffic cohorts for every provider. Interactive calls got the cache rate and any deferrable calls got the batch rate. That rule made the math straightforward and avoided a familiar trap of applying a full standard-rate cache discount and a full batch discount to the same dollars. It was also too conservative for providers whose price sheets state an actual batch cache rate.

Checking published rates changed the policy. The calculator still models separate cohorts, with their volumes determined by the user’s percentages. It now computes the batch delta against the standard baseline first, then prices a cache hit or write within the discounted batch cohort only where the provider documents a combined price. Mistral still uses the original disjoint rule because the public guides give the independent discounts without a combined rate for this catalog. A targeted arithmetic test uses a 50% deferrable workload and confirms the final bill plus both deltas equals the original spend. Another test verifies the disjoint case and cache-block rounding. The order therefore comes from the price contract and gives readers a reproducible explanation for the chart.

## 3. Intake prompt evolution

A short intake instruction such as “extract the workload and fill missing fields” leaves several choices ambiguous. One test description illustrates the problem. “We run a support bot on GPT-6.3 Astra, about 40k chats monthly, long system prompt, and a nightly job tags tickets.” The text supplies a model and count for the chat workload, but the nightly job has neither of those values. A long prompt also tells us nothing about how much of its prefix repeats. A naive interpretation could combine the two jobs, carry the 40,000 count over to both, or treat a long system prompt as a measured cacheable fraction.

The executable prompt now requests separate lines, bounded integers, and a list of fields that were estimated, converted or defaulted. An omitted prefix share starts at zero unless the description supports a positive share. A fully nightly job can start with 100% deferrable traffic. The visitor sees those markers and can change each field before submitting. Strict schema validation checks response shape, then the server separately checks allowed model IDs, context windows and output limits. Mocked provider tests cover malformed, incomplete and refused output. An authenticated provider comparison of the earlier and later wording remains pending, so the example above describes a prompt-design failure case.

## 4. Coding AI use

Codex assisted with the design and implementation of the initial version, including the React views, calculator, D1 schema, tests, and the draft submission files. Separate Codex tasks gathered official price references and drafted the business documents. Those drafts were kept traceable to source URLs and explicit assumptions. The LLM inside Underlist has a narrower responsibility. It turns a description into fields for review, while the Worker computes all prices and options in deterministic code.

One coding suggestion that failed was using the currently installed Miniflare package with the options in its bundled README example. The new major version rejected the flat `modules`, `scriptPath`, and D1 options. Inspecting the local package’s typed API showed that it now expects nested worker configuration and exports a compatibility adapter. Using that adapter produced a successful local Worker startup. The test suite and price-sheet cross-checks were also used to check claims about behavior directly. Interviews, elapsed workdays, provider-side email delivery and the candidate’s personal assessment still need firsthand evidence. Every saved claim about those items should reflect what actually happened.

## 5. Self-rating

- **Discipline — 6/10.** The first build has a dated log and scoped commits, and the rest of the week still needs a real cadence with enough time between changes to absorb user feedback.
- **Code quality — 8/10.** The engine has narrow inputs, explicit price boundaries, and regression tests for overlap, with room to extend integration coverage for repeated delivery failures and concurrent edge requests.
- **Design sense — 8/10.** The worksheet and report use the same financial layout and make the work available before lead capture, while content density on a small screen deserves continuous review as the catalog grows.
- **Problem-solving — 8/10.** Source checks drove the split between combined and separate price cohorts, and isolating service readiness from the preview relay clarified which checks still needed evidence.
- **Product thinking — 7/10.** A focused audience, a transparent default report, and different paths for low- and high-savings users make a testable funnel, while conversations and observed conversion rates are still required before the acquisition model can be trusted.
