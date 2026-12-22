# Pricing sources

Rates are in USD per one million text tokens. Input and output use the paid public API tier listed below. Where reasoning is billed as output, include it in your average. The calculator assumes the same token counts across models and leaves out free quotas, negotiated prices, tools, non-text modalities, taxes, and regional surcharges. A saved estimate keeps the price snapshot it was calculated with.

## OpenAI

Standard public rates. The first rate applies through 272,000 input tokens. Over that threshold, the long rate applies to every token in the request. Cache writes use the default 30-minute tier and replace the base input rate for written tokens. Batch is 50% of the corresponding standard rates, including published cache rates. A cacheable prefix starts at 1,024 visible input tokens. [OpenAI prompt caching](https://developers.openai.com/api/docs/guides/prompt-caching/) · [OpenAI Batch API](https://developers.openai.com/api/docs/guides/batch/)

- GPT-6.3 Astra — short input $8.00 / output $40.00 / cache write $10.00 / read $0.40. Long input $16.00 / output $60.00 / cache write $20.00 / read $0.80. Checked 2026-12-22. [OpenAI API pricing](https://developers.openai.com/api/docs/pricing/)
- GPT-6.2 Sol — short input $2.00 / output $10.00 / cache write $2.50 / read $0.10. Long input $4.00 / output $15.00 / cache write $5.00 / read $0.20. Checked 2026-12-22. [OpenAI API pricing](https://developers.openai.com/api/docs/pricing/)
- GPT-6.1 Terra — short input $1.00 / output $5.00 / cache write $1.25 / read $0.05. Long input $2.00 / output $7.50 / cache write $2.50 / read $0.10. Checked 2026-12-22. [OpenAI API pricing](https://developers.openai.com/api/docs/pricing/)
- GPT-6 Luna — short input $0.10 / output $0.50 / cache write $0.125 / read $0.01. Long input $0.20 / output $0.75 / cache write $0.25 / read $0.02. Checked 2026-12-22. [OpenAI API pricing](https://developers.openai.com/api/docs/pricing/)

## Anthropic

Direct Claude API. The estimate uses five-minute writes and the 512-token minimum for this model set. The provider confirms its 50% batch discount stacks with cache pricing. [Anthropic prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) · [Anthropic Batch pricing](https://platform.claude.com/docs/en/about-claude/pricing#batch-processing)

- Claude Fable 5.2 — input $8.00 / output $40.00 / cache write $10.00 / read $0.20. Checked 2026-12-22. [Claude pricing](https://platform.claude.com/docs/en/about-claude/pricing)
- Claude Opus 5.6 — input $4.00 / output $20.00 / cache write $5.00 / read $0.20. Checked 2026-12-22. [Claude pricing](https://platform.claude.com/docs/en/about-claude/pricing)
- Claude Sonnet 5.6 — input $2.00 / output $10.00 / cache write $2.50 / read $0.10. Checked 2026-12-22. [Claude pricing](https://platform.claude.com/docs/en/about-claude/pricing)
- Claude Haiku 5.5 — through 100,000 input tokens, input $0.10 / output $0.50 / cache write $0.125 / read $0.01. Above 100,000, input $0.50 / output $2.50 / cache write $0.625 / read $0.05. Checked 2026-12-22. [Claude pricing](https://platform.claude.com/docs/en/about-claude/pricing)

Anthropic reports about 30% more tokens for the same text on its newer tokenizer, with variation by material. Before migrating across model families, sample actual billed input and output counts for the target model. [Claude pricing and tokenizer note](https://platform.claude.com/docs/en/about-claude/pricing)

## Google Gemini

Gemini Developer API paid Standard rates. The model applies Google's current implicit cache pricing with a 4,096-token floor. The standard input price covers cold requests. Batch halves the listed standard prices. Optional explicit cache storage and TTL costs are excluded. Google says Gemini 4 cache writes are scheduled to change on 2027-01-12. Refresh the snapshot before using it beyond that date. [Google context caching](https://ai.google.dev/gemini-api/docs/caching)

- Gemini 4 Carbon — input $4.00 / output $20.00 / cache write $4.00 / read $0.20. Batch input $2.00 / output $10.00 / cache read $0.10. Checked 2026-12-22. [Gemini Carbon pricing](https://ai.google.dev/gemini-api/docs/pricing#gemini-4-carbon)
- Gemini 4 Helium — input $1.50 / output $7.50 / cache write $1.50 / read $0.075. Batch input $0.75 / output $3.75 / cache read $0.0375. Checked 2026-12-22. [Gemini Helium pricing](https://ai.google.dev/gemini-api/docs/pricing#gemini-helium)
- Gemini 3.5 Flash-Lite — input $0.30 / output $2.50 / cache write $0.30 / read $0.03. Batch input $0.15 / output $1.25 / cache read $0.015. Checked 2026-12-22. [Gemini Flash-Lite pricing](https://ai.google.dev/gemini-api/docs/pricing#gemini-3.5-flash-lite)

## Mistral

The public model cards give the base rates. Mistral bills cached input at 10% of standard input where no model-specific override applies. Cold requests use standard input. Cache reuse works in 64-token blocks using a stable cache key. Batch costs 50% of synchronous rates. The estimate models cache only on synchronous traffic because the batch guide gives no combined schedule to rely on. Verify batch completion time against your deadline. [Mistral prompt caching](https://docs.mistral.ai/inference/conversations/advanced/prompt-caching) · [Mistral Batch](https://docs.mistral.ai/capabilities/batch)

- Mistral Large 4 — input $0.70 / output $2.10 / cache write $0.70 / read $0.07. Checked 2026-12-22. [Mistral Large 4 pricing](https://docs.mistral.ai/models/mistral-large-4-0)
- Mistral Small 4 — input $0.15 / output $0.60 / cache write $0.15 / read $0.015. Checked 2026-12-22. [Mistral Small 4 pricing](https://docs.mistral.ai/models/mistral-small-4-0-26-03)
- Ministral 3 (3B) — input $0.10 / output $0.10 / cache write $0.10 / read $0.01. Checked 2026-12-22. [Ministral 3 (3B) pricing](https://docs.mistral.ai/models/ministral-3-3b-25-12)

## DeepSeek

These are peak direct-API rates because the intake does not know the workload's time zone or dispatch schedule. Peak is 01:00–04:00 and 06:00–10:00 UTC on weekdays outside Chinese public holidays. Published off-peak rates are half of peak. A standard cache miss uses the uncached input rate and cache persistence is best-effort. The sheet uses a conservative 4,096-token cutoff because actual persistence boundaries vary. No batch discount is modeled here. [DeepSeek context caching](https://api-docs.deepseek.com/guides/kv_cache)

- DeepSeek V4 Pro — input $1.32 / output $3.96 / cache write $1.32 / read $0.044. Checked 2026-12-22. [DeepSeek models and pricing](https://api-docs.deepseek.com/quick_start/pricing)
- DeepSeek V4.1 Flash — input $0.30 / output $1.20 / cache write $0.30 / read $0.006. Checked 2026-12-22. [DeepSeek models and pricing](https://api-docs.deepseek.com/quick_start/pricing)

The official direct API lists two distinct models. The older Flash and Flash Vision aliases serve the same current Flash deployment and use the same price. Underlist shows both real choices. Together AI has a separate Flash offer with its own billing and quantization.

## Together AI

Public serverless rates from the model table. Input on a cache miss uses the standard rate. Together says the minimum prefix and granularity vary, so the estimate requires 4,096 repeated tokens before projecting cache reuse. The current batch guide applies the 50% discount to selected audio models. No batch discount applies to this text shortlist. [Together prompt caching](https://docs.together.ai/docs/prompt-caching) · [Together batch inference](https://docs.together.ai/docs/batch-inference)

- Kimi K3.1 Pro — input $2.00 / output $10.00 / cache write $2.00 / read $0.20. Checked 2026-12-22. [Together serverless pricing](https://docs.together.ai/docs/serverless-models)
- DeepSeek V4.1 Flash 1214 (FP4) — input $0.24 / output $0.96 / cache write $0.24 / read $0.0048. Checked 2026-12-22. [Together serverless pricing](https://docs.together.ai/docs/serverless-models)
- Qwen3.5 9B — input $0.17 / output $0.25. Checked 2026-12-22. [Together serverless pricing](https://docs.together.ai/docs/serverless-models)

## Meterline scenario

The assignment assumes a flat 20% committed-capacity discount. This is a hypothetical commercial term from the brief. The report keeps it separate from the public API optimization scenario.
