# Architecture

```mermaid
flowchart LR
    Visitor[Browser worksheet] --> Draft[(Local storage)]
    Visitor -->|Optional description| Worker[Cloudflare Worker]
    Worker -->|Validate, limit, reserve| D1[(Cloudflare D1)]
    Worker -->|One structured request| Intake[OpenAI Responses API]
    Intake -->|Schema-checked editable rows| Visitor
    Visitor -->|Reviewed workload rows| Worker
    Worker --> Engine[Deterministic cost engine]
    Engine -->|Redacted snapshot| D1
    D1 -->|Public report by UUID| Report[Report and OG image]
    Visitor -->|Optional contact and consent| Worker
    Worker -->|Separate lead record| D1
    Worker -->|Report email| Resend[Resend]
```

## Application flow

React renders the worksheet and report in the same entry point. Form edits stay in local storage. Descriptions live in component state and are sent only if the visitor requests extraction. The Worker applies a byte limit and validates the text before reserving budget, then calls the Responses API with one fixed model and a strict schema. On success, indicated fields return to the editable worksheet. A bad response, timeout or quota error sends the visitor to manual entry with a specific message.

Calculate validates reviewed rows again on the server. The calculator uses provider-specific rates, per-task quality floors, and model context limits. It compares staying, switching, and routing on all-in price and requires a switch to have a lower list rate than the baseline. It applies batch rates, then calculates caching against the rates remaining in each cohort. Where a provider does not publish combined rates, cache and batch benefits are applied to disjoint traffic. The 20% Meterline scenario is calculated on remaining spend and displayed outside the four-lever estimate.

The Worker stores the result and its inputs as an immutable report snapshot. A UUID slug selects that snapshot for the public document, SEO metadata and dynamic PNG. Report creation accepts catalog IDs and bounded numeric fields. No unstructured description, name or email can enter that schema. Lead contact has its own table, with a unique report, email, and purpose combination. Resend uses a stable idempotency key per row during the provider’s 24-hour deduplication window. A send error displays a retry message while preserving the saved lead.

## Stack decisions

React and TypeScript fit the dynamic multi-row worksheet and the two views. A build-time React render puts the landing page in the initial HTML. A small entry script loads the interactive bundle when the worksheet enters view or the visitor asks for it. Vite builds the assets and the Worker serves them with cache headers. Zod lives on the server, and native fields plus shared model compatibility checks give the client immediate validation. Cloudflare D1 provides the persisted reports, leads and counters through a Worker binding. Using built-in Worker APIs keeps the server small and avoids connection pooling. The build embeds versioned client assets in a single Worker module so it can deploy through Sites or Wrangler.

## Limits and failure modes

- Each description is 12–2,400 characters. Request streaming enforces a 15,000-byte HTTP cap independently of Content-Length. The AI endpoint reserves five hourly requests per trusted Cloudflare IP and 200 upstream calls across the whole deployment each UTC day.
- Budget reservation is a conditional atomic D1 upsert. A call reserves $0.02 of the application budget even when it fails, so 200 reservations total $4.00. Each upstream call has a 12-second deadline, 2,600 output tokens, no enabled tools, and no automatic retry. The pinned Luna rates and conservative input bound are in [PROMPTS.md](PROMPTS.md). Manual mode keeps working at the cap.
- Leads allow eight submissions per IP per hour. Reports allow thirty creations per IP per hour. The rate tables store an HMAC of the Cloudflare-provided address. Set a deployment-specific IP_HASH_SECRET. There is a honeypot, a 6,000-byte body limit on leads, and same-origin checking for browser POST requests. Keep the Worker behind Cloudflare’s trusted ingress.
- The collector records opt-in intent even when email is unavailable. Delivery failure can be retried. The public report and share link are independent of email.

## At 10,000 reports a day

Keep report creation synchronous initially. The data payload is bounded and the calculation is small. Measure Worker p95, D1 write latency, and counter contention first. Serve the unchanged share pictures at the edge and cache public reads by report ID. Move transactional email to a queue with retry backoff and stable provider idempotency once failure volume warrants it. Add a scheduled job to prune old rate buckets and a documented retention policy for contact rows. A single global counter is suitable at 200 AI calls per day. At higher AI volume, preserve an atomic global budget while distributing per-IP counters. Maintain an approved price snapshot with effective dates so deployments do not silently reprice saved links.
