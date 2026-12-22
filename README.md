# Underlist

Underlist estimates LLM API savings for engineers who already have a model bill. Enter monthly workloads to compare model choices, routing, cache and batch pricing, then share the report or save it by email.

**Live deployment** — [Try Underlist](https://underlist-cost-optimizer.equalgrove8192.chatgpt.site/)

**Demo** — [Watch the walkthrough](docs/underlist-demo.mp4)

## Screenshots

| Landing | Worksheet | Cost report |
| --- | --- | --- |
| [![Underlist landing page](docs/screenshots/landing.png)](docs/screenshots/landing.png) | [![Workload worksheet](docs/screenshots/worksheet.png)](docs/screenshots/worksheet.png) | [![Savings report](docs/screenshots/report.png)](docs/screenshots/report.png) |

[Model comparison](docs/screenshots/comparison.png) · [Mobile report](docs/screenshots/mobile.png) · [Share card](docs/screenshots/share-card.png)

## Quick start

Use Node.js 22 or later.

```sh
npm ci
npm run dev
```

Open `http://localhost:3000`. The local runner applies D1 migrations and saves records under `.wrangler/state`. Run `npm run build` before restarting the dev server after source changes. Use the sample workload in the app to try both an interactive and an offline job.

Copy `.env.example` to `.dev.vars` for local secrets. Deploy the same variables as Worker secrets or runtime bindings. Manual entry, report generation, share links and lead storage work with the optional integrations disabled.

| Variable | Purpose |
| --- | --- |
| `OPENAI_API_KEY` | Dedicated API project key for GPT-6 Luna. Enable only after checking the model and price snapshot. |
| `RESEND_API_KEY` | Resend sending key restricted to the report sender. |
| `REPORT_FROM` | Verified sending address, such as `Underlist <reports@your-domain.example>`. |
| `IP_HASH_SECRET` | Deployment-specific HMAC secret used in rate-limit keys. |
| `METERLINE_BOOKING_URL` | Optional HTTPS calendar URL. Without it, high-savings reports can capture call requests. |
| `PUBLIC_ORIGIN` | Canonical HTTPS origin for receipts and public report metadata. Defaults to the request origin. |

## Deployment

The application runs on a Cloudflare Worker with one D1 binding named `DB`. The repository includes a Sites hosting manifest for the existing deployment, along with a standalone Wrangler configuration.

For a separate Cloudflare account, create a D1 database and set its ID and name in `wrangler.jsonc`. Authenticate Wrangler, configure server secrets in your Cloudflare account, apply the migration to that database, and deploy the build.

```sh
npx wrangler d1 create underlist
npx wrangler d1 migrations apply DB --remote
npm run build
npx wrangler deploy
```

For GitHub verification, push to `main` and check the CI workflow. Test the deployed app with a low-volume workload, the sample, the public report link in an incognito window, and a report email to your own address after configuring Resend.

## Decisions

1. **Start with a worksheet.** The user can edit the entire intake result before calculating. This costs one review step and makes estimated token counts visible.
2. **Price predefined scenarios.** Keeping the engine deterministic makes a surprising savings number traceable to specific rates. The trade-off is a deliberately limited set of routing and discount scenarios.
3. **Use task tiers and context checks.** A single provider-wide ranking obscures model differences. The score is a shortlist filter whose suitability still depends on a production evaluation.
4. **Store snapshots.** Shared reports remain reproducible when the price catalog changes. An updated quote needs a new report and link.
5. **Keep contact rows separate.** The share handler reads only report rows. Deduplication depends on report, email, and intent, which lets a visitor request a call after saving their report.

See [architecture](ARCHITECTURE.md), [pricing](PRICING_SOURCES.md), [quality tiers](MODEL_TIERS.md), and [automated checks](TESTS.md).

## Verification

The [GitHub Actions run](https://github.com/psy-duck1/underlist-llm-cost-optimizer/actions/runs/51128027088) passed lint, TypeScript, 19 tests, the production build, and the mobile Lighthouse thresholds of 85 Performance, 90 Accessibility, and 90 Best Practices. The public browser walkthrough also verified draft persistence, report links, copied links, private lead details, high-savings call requests, and the low-savings signup.

## Submission status

The public deployment supports manual estimates, D1 storage, share cards, and lead capture. OpenAI intake and email delivery are wired behind the deployment variables and are currently disabled. Provider responses and email requests are covered by mocked tests.

[BUILD_LOG.md](BUILD_LOG.md) records the first build day. [CUSTOMER_CONVERSATIONS.md](CUSTOMER_CONVERSATIONS.md) contains the interview guide and slots for three real conversations.
