export const priceChecked = '2026-12-22'

export const providers = {
  openai: 'OpenAI',
  anthropic: 'Anthropic',
  google: 'Google Gemini',
  mistral: 'Mistral',
  deepseek: 'DeepSeek',
  together: 'Together AI',
} as const

export type Provider = keyof typeof providers
export type Tier = 1 | 2 | 3
export type ModelCache = {
  read: number
  write: number
  minTokens: number
  mode: 'automatic' | 'explicit'
  blockTokens?: number
}

type Rates = {
  input: number
  output: number
  cache?: ModelCache
}

export type Model = Rates & {
  id: string
  provider: Provider
  name: string
  /** Chat, extraction, summary, code, RAG, agent, in that order. */
  tiers: readonly [Tier, Tier, Tier, Tier, Tier, Tier]
  note: string
  batch?: number
  /** Provider lists separate discounted cache rates on batch traffic. */
  batchCache?: boolean
  long?: Rates & { overInput: number }
  context: number
  maxOutput: number
  source: string
  evidence: string
}

const openaiPricing = 'https://developers.openai.com/api/docs/pricing/'
const openaiModels = 'https://developers.openai.com/api/docs/models/'
const claudePricing = 'https://platform.claude.com/docs/en/about-claude/pricing'
const claudeModels = 'https://platform.claude.com/docs/en/about-claude/models/overview'
const googlePricing = 'https://ai.google.dev/gemini-api/docs/pricing'
const googleModels = 'https://ai.google.dev/gemini-api/docs/models/'
const mistralModels = 'https://docs.mistral.ai/models/'
const deepseekPricing = 'https://api-docs.deepseek.com/quick_start/pricing'
const togetherPricing = 'https://docs.together.ai/docs/serverless-models'

const openaiCache = (read: number, write: number): ModelCache => ({
  read,
  write,
  minTokens: 1_024,
  mode: 'automatic',
})

const claudeCache = (read: number, write: number): ModelCache => ({
  read,
  write,
  minTokens: 512,
  mode: 'explicit',
})

const automaticCache = (read: number, write: number, minTokens: number): ModelCache => ({
  read,
  write,
  minTokens,
  mode: 'automatic',
})

const mistralCache = (read: number, write: number): ModelCache => ({
  read,
  write,
  minTokens: 64,
  blockTokens: 64,
  mode: 'explicit',
})

export const models: readonly Model[] = [
  {
    id: 'gpt-6.3-astra',
    provider: 'openai',
    name: 'GPT-6.3 Astra',
    input: 8,
    output: 40,
    cache: openaiCache(0.4, 10),
    long: { overInput: 272_000, input: 16, output: 60, cache: openaiCache(0.8, 20) },
    batch: 0.5,
    batchCache: true,
    context: 1_050_000,
    maxOutput: 128_000,
    tiers: [3, 3, 3, 3, 3, 3],
    note: 'OpenAI’s flagship for difficult reasoning and complex tool use. Its output rate is expensive for routine work.',
    source: openaiPricing,
    evidence: `${openaiModels}gpt-6.3-astra/`,
  },
  {
    id: 'gpt-6.2-sol',
    provider: 'openai',
    name: 'GPT-6.2 Sol',
    input: 2,
    output: 10,
    cache: openaiCache(0.1, 2.5),
    long: { overInput: 272_000, input: 4, output: 15, cache: openaiCache(0.2, 5) },
    batch: 0.5,
    batchCache: true,
    context: 1_050_000,
    maxOutput: 128_000,
    tiers: [3, 3, 3, 2, 3, 2],
    note: 'A strong everyday model. Evaluate its reliability on long coding runs and multi-step tool plans before moving frontier work.',
    source: openaiPricing,
    evidence: `${openaiModels}gpt-6.2-sol/`,
  },
  {
    id: 'gpt-6.1-terra',
    provider: 'openai',
    name: 'GPT-6.1 Terra',
    input: 1,
    output: 5,
    cache: openaiCache(0.05, 1.25),
    long: { overInput: 272_000, input: 2, output: 7.5, cache: openaiCache(0.1, 2.5) },
    batch: 0.5,
    batchCache: true,
    context: 1_050_000,
    maxOutput: 128_000,
    tiers: [2, 2, 2, 2, 2, 2],
    note: 'Fast, natural writing and practical tool use. Recheck long chains and unfamiliar code.',
    source: openaiPricing,
    evidence: `${openaiModels}gpt-6.1-terra/`,
  },
  {
    id: 'gpt-6-luna',
    provider: 'openai',
    name: 'GPT-6 Luna',
    input: 0.1,
    output: 0.5,
    cache: openaiCache(0.01, 0.125),
    long: { overInput: 272_000, input: 0.2, output: 0.75, cache: openaiCache(0.02, 0.25) },
    batch: 0.5,
    batchCache: true,
    context: 1_050_000,
    maxOutput: 128_000,
    tiers: [1, 2, 1, 1, 1, 1],
    note: 'Built for focused, high-volume tasks. Evaluate nuanced answers separately from format compliance.',
    source: openaiPricing,
    evidence: `${openaiModels}gpt-6-luna/`,
  },
  {
    id: 'claude-fable-5-2',
    provider: 'anthropic',
    name: 'Claude Fable 5.2',
    input: 8,
    output: 40,
    cache: claudeCache(0.2, 10),
    batch: 0.5,
    batchCache: true,
    context: 1_000_000,
    maxOutput: 128_000,
    tiers: [3, 3, 3, 3, 3, 3],
    note: 'Anthropic’s option for demanding reasoning and long-running agents. Check its retention terms before migration.',
    source: claudePricing,
    evidence: claudeModels,
  },
  {
    id: 'claude-opus-5-6',
    provider: 'anthropic',
    name: 'Claude Opus 5.6',
    input: 4,
    output: 20,
    cache: claudeCache(0.2, 5),
    batch: 0.5,
    batchCache: true,
    context: 1_000_000,
    maxOutput: 128_000,
    tiers: [3, 3, 3, 3, 3, 3],
    note: 'Designed for long-running coding and knowledge work. Lower list cost than Fable, with retention terms to check.',
    source: claudePricing,
    evidence: claudeModels,
  },
  {
    id: 'claude-sonnet-5-6',
    provider: 'anthropic',
    name: 'Claude Sonnet 5.6',
    input: 2,
    output: 10,
    cache: claudeCache(0.1, 2.5),
    batch: 0.5,
    batchCache: true,
    context: 1_000_000,
    maxOutput: 128_000,
    tiers: [3, 3, 3, 2, 2, 2],
    note: 'A speed and capability balance for chat and document work. Test complex retrieval and agent chains independently.',
    source: claudePricing,
    evidence: claudeModels,
  },
  {
    id: 'claude-haiku-5-5',
    provider: 'anthropic',
    name: 'Claude Haiku 5.5',
    input: 0.1,
    output: 0.5,
    cache: claudeCache(0.01, 0.125),
    long: { overInput: 100_000, input: 0.5, output: 2.5, cache: claudeCache(0.05, 0.625) },
    batch: 0.5,
    batchCache: true,
    context: 1_000_000,
    maxOutput: 128_000,
    tiers: [2, 2, 2, 1, 2, 1],
    note: 'Good first eval for extraction and other latency-sensitive traffic. Above 100K input tokens its whole request costs more.',
    source: claudePricing,
    evidence: claudeModels,
  },
  {
    id: 'gemini-4-carbon',
    provider: 'google',
    name: 'Gemini 4 Carbon',
    input: 4,
    output: 20,
    cache: automaticCache(0.2, 4, 4_096),
    batch: 0.5,
    batchCache: true,
    context: 1_048_576,
    maxOutput: 65_536,
    tiers: [3, 3, 3, 3, 3, 3],
    note: 'Google’s strongest reasoning model for complex engineering, factual work and autonomous agents. Thinking tokens are billed as output.',
    source: `${googlePricing}#gemini-4-carbon`,
    evidence: `${googleModels}gemini-4-carbon`,
  },
  {
    id: 'gemini-helium',
    provider: 'google',
    name: 'Gemini 4 Helium',
    input: 1.5,
    output: 7.5,
    cache: automaticCache(0.075, 1.5, 4_096),
    batch: 0.5,
    batchCache: true,
    context: 1_048_576,
    maxOutput: 65_536,
    tiers: [2, 2, 2, 2, 2, 2],
    note: 'A fast generalist for high-volume work and parallel subagents. Measure correctness on difficult or lengthy agent runs.',
    source: `${googlePricing}#gemini-helium`,
    evidence: `${googleModels}gemini-helium`,
  },
  {
    id: 'gemini-3.5-flash-lite',
    provider: 'google',
    name: 'Gemini 3.5 Flash-Lite',
    input: 0.3,
    output: 2.5,
    cache: automaticCache(0.03, 0.3, 4_096),
    batch: 0.5,
    batchCache: true,
    context: 1_048_576,
    maxOutput: 65_536,
    tiers: [1, 2, 2, 1, 1, 1],
    note: 'Designed for fast translation and high-throughput data processing. Check difficult grounding and long-horizon reliability.',
    source: `${googlePricing}#gemini-3.5-flash-lite`,
    evidence: `${googleModels}gemini-3.5-flash-lite`,
  },
  {
    id: 'mistral-large-4-0',
    provider: 'mistral',
    name: 'Mistral Large 4',
    input: 0.7,
    output: 2.1,
    cache: mistralCache(0.07, 0.7),
    batch: 0.5,
    context: 1_000_000,
    maxOutput: 32_768,
    tiers: [2, 2, 2, 3, 2, 3],
    note: 'Mistral’s strongest generalist for agentic coding. Validate answer quality on your own domain before switching.',
    source: `${mistralModels}mistral-large-4-0`,
    evidence: `${mistralModels}mistral-large-4-0`,
  },
  {
    id: 'mistral-small-4-0-26-03',
    provider: 'mistral',
    name: 'Mistral Small 4',
    input: 0.15,
    output: 0.6,
    cache: mistralCache(0.015, 0.15),
    batch: 0.5,
    context: 256_000,
    maxOutput: 32_768,
    tiers: [2, 2, 2, 2, 2, 2],
    note: 'An efficient hybrid for everyday reasoning and coding. Its context limit is shorter than Large 4.',
    source: `${mistralModels}mistral-small-4-0-26-03`,
    evidence: `${mistralModels}mistral-small-4-0-26-03`,
  },
  {
    id: 'ministral-3-3b-25-12',
    provider: 'mistral',
    name: 'Ministral 3 (3B)',
    input: 0.1,
    output: 0.1,
    cache: mistralCache(0.01, 0.1),
    batch: 0.5,
    context: 256_000,
    maxOutput: 32_768,
    tiers: [1, 1, 1, 1, 1, 1],
    note: 'Compact edge model for simple, well-bounded tasks. Use a holdout set with uncommon inputs and malformed examples.',
    source: `${mistralModels}ministral-3-3b-25-12`,
    evidence: `${mistralModels}ministral-3-3b-25-12`,
  },
  {
    id: 'deepseek-v4-pro',
    provider: 'deepseek',
    name: 'DeepSeek V4 Pro',
    input: 1.32,
    output: 3.96,
    cache: automaticCache(0.044, 1.32, 4_096),
    context: 1_000_000,
    maxOutput: 384_000,
    tiers: [2, 2, 2, 3, 2, 3],
    note: 'Strong open-weight code and agent benchmarks. The estimate uses peak rates for unspecified schedules.',
    source: deepseekPricing,
    evidence: 'https://huggingface.co/deepseek-ai/DeepSeek-V4-Pro',
  },
  {
    id: 'deepseek-flash',
    provider: 'deepseek',
    name: 'DeepSeek V4.1 Flash',
    input: 0.3,
    output: 1.2,
    cache: automaticCache(0.006, 0.3, 4_096),
    context: 1_000_000,
    maxOutput: 384_000,
    tiers: [2, 2, 2, 2, 2, 2],
    note: 'Lower-cost first pass for common text and coding work. Compare quality at the same thinking budget.',
    source: deepseekPricing,
    evidence: 'https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1214',
  },
  {
    id: 'moonshotai/Kimi-K3.1-Pro',
    provider: 'together',
    name: 'Kimi K3.1 Pro',
    input: 2,
    output: 10,
    cache: automaticCache(0.2, 2, 4_096),
    context: 1_048_576,
    maxOutput: 32_768,
    tiers: [2, 2, 2, 3, 2, 3],
    note: 'Moonshot’s flagship on Together, with strong long-horizon coding results. Hosted quantization and tool setups can change quality.',
    source: togetherPricing,
    evidence: 'https://huggingface.co/moonshotai/Kimi-K3.1-Pro',
  },
  {
    id: 'deepseek-ai/DeepSeek-V4.1-Flash-1214',
    provider: 'together',
    name: 'DeepSeek V4.1 Flash 1214',
    input: 0.24,
    output: 0.96,
    cache: automaticCache(0.0048, 0.24, 4_096),
    context: 1_000_000,
    maxOutput: 32_768,
    tiers: [2, 2, 2, 2, 2, 2],
    note: 'Together’s FP4 endpoint for a recent Flash checkpoint. Re-run your evals when you change host or quantization.',
    source: togetherPricing,
    evidence: 'https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1214',
  },
  {
    id: 'Qwen/Qwen3.5-9B',
    provider: 'together',
    name: 'Qwen3.5 9B',
    input: 0.17,
    output: 0.25,
    context: 262_144,
    maxOutput: 32_768,
    tiers: [1, 2, 1, 1, 1, 1],
    note: 'Compact model with structured outputs, useful for short field extraction. Verify grounding and complex tool behavior.',
    source: togetherPricing,
    evidence: 'https://huggingface.co/Qwen/Qwen3.5-9B',
  },
]

export function findModel(id: string): Model | undefined {
  return models.find(model => model.id === id)
}

export function getRates(model: Model, inputTokens: number): Rates {
  return model.long && inputTokens > model.long.overInput ? model.long : model
}
