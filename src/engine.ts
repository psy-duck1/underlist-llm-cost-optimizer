import { findModel, getRates, models, priceChecked, type Model } from './catalog';
import { tasks, type Workload } from './workload';

export const CACHE_HIT_RATE = 0.8;
export const ROUTE_SHARE = 0.3;
export const COMMITTED_DISCOUNT = 0.2;
const MILLION = 1_000_000;
const tolerance = 1e-8;

export const leverKeys = ['downgrade', 'routing', 'batch', 'caching'] as const;
export type Lever = typeof leverKeys[number];
export const leverLabels: Record<Lever, string> = {
  downgrade: 'Model switch',
  routing: 'Routing',
  caching: 'Prompt caching',
  batch: 'Batch pricing',
};
const emptySavings = (): Record<Lever, number> => ({
  downgrade: 0, routing: 0, caching: 0, batch: 0,
});

const routeTasks: Workload['task'][] = ['chat', 'extraction', 'summary', 'rag'];
const qualityFloor = { frontier: 3, balanced: 2, cheapest: 1 };

function price(model: Model, line: Workload) {
  const rates = getRates(model, line.input);
  return (rates.input * line.input + rates.output * line.output) / MILLION;
}

function fits(model: Model, line: Workload) {
  return line.input + line.output <= model.context && line.output <= model.maxOutput;
}

/** Batch reduces list prices first. Cache savings use each cohort’s final rates. */
function cohort(model: Model, line: Workload, requests: number) {
  const rates = getRates(model, line.input);
  const standard = price(model, line);
  const batchShare = model.batch && model.batch < 1 ? line.batch / 100 : 0;
  const cache = rates.cache;
  const block = cache?.blockTokens ?? 1;
  const prefixTokens = Math.floor(line.input * line.prefix / 100 / block) * block;
  const cacheShare = 1 - batchShare + (model.batchCache ? batchShare * (model.batch ?? 1) : 0);
  let cacheSaving = 0;
  if (cache && prefixTokens >= cache.minTokens) {
    const blended = CACHE_HIT_RATE * cache.read + (1 - CACHE_HIT_RATE) * cache.write;
    cacheSaving = Math.max(0, rates.input - blended) * prefixTokens / MILLION;
  }
  return {
    list: requests * standard,
    caching: requests * cacheShare * cacheSaving,
    batch: requests * batchShare * standard * (1 - (model.batch ?? 1)),
  };
}

export type ModelSummary = Pick<Model, 'id' | 'name' | 'provider'>;
const modelSummary = ({ id, name, provider }: Model): ModelSummary => ({ id, name, provider });

interface Strategy {
  model: Model;
  routed?: Model;
  list: number;
  caching: number;
  batch: number;
  total: number;
}

function estimate(model: Model, line: Workload, routed?: Model): Strategy {
  const share = routed ? ROUTE_SHARE : 0;
  const main = cohort(model, line, line.requests * (1 - share));
  const easy = routed ? cohort(routed, line, line.requests * share) : { list: 0, caching: 0, batch: 0 };
  const list = main.list + easy.list;
  const caching = main.caching + easy.caching;
  const batch = main.batch + easy.batch;
  return { model, routed, list, caching, batch, total: Math.max(0, list - caching - batch) };
}

function describe(strategy: Strategy, current: Model, floor: number): string {
  if (strategy.routed) return `Pilot ${strategy.routed.name} for the estimated 30% of easy requests and keep ${current.name} for the rest.`;
  if (strategy.model.id !== current.id) return `${strategy.model.name} meets tier ${floor} for this task and has a lower estimated total cost.`;
  if (strategy.caching > tolerance && strategy.batch > tolerance) return 'Keep the model, cache the repeated interactive prefix and batch eligible traffic.';
  if (strategy.caching > tolerance) return 'Keep the model and cache the repeated input prefix.';
  if (strategy.batch > tolerance) return 'Keep the model and batch requests that can wait.';
  return 'Keep this setup. No model or pricing change cleared the savings and quality checks.';
}

export function calculateLine(line: Workload) {
  const current = findModel(line.model);
  if (!current) throw new Error('Unknown model');
  const index = tasks.indexOf(line.task);
  const floor = qualityFloor[line.quality];
  const currentSpend = price(current, line) * line.requests;
  const eligible = models.filter(model => fits(model, line) && model.tiers[index] >= floor);
  const switches = eligible.map(model => estimate(model, line))
    .sort((a, b) => a.total - b.total || a.list - b.list);
  const baseline = estimate(current, line);
  const strategies = [
    baseline,
    ...switches.filter(option => option.model.id !== current.id && option.list < currentSpend - tolerance),
  ];
  if (line.quality !== 'frontier' && routeTasks.includes(line.task) && current.tiers[index] >= floor) {
    for (const model of models) {
      if (model.tiers[index] === 1 && model.id !== current.id && fits(model, line)
        && price(model, line) < price(current, line)) {
        strategies.push(estimate(current, line, model));
      }
    }
  }

  const chosen = strategies.reduce((best, next) => next.total < best.total - tolerance ? next : best);
  const savings = emptySavings();
  if (chosen.routed) savings.routing = currentSpend - chosen.list;
  else if (chosen.model.id !== current.id) savings.downgrade = currentSpend - chosen.list;
  savings.caching = chosen.caching;
  savings.batch = chosen.batch;

  return {
    line,
    current: modelSummary(current),
    recommended: modelSummary(chosen.model),
    routed: chosen.routed ? modelSummary(chosen.routed) : null,
    currentSpend,
    optimizedSpend: chosen.total,
    savings,
    floor,
    belowFloor: chosen.model.tiers[index] < floor,
    reason: chosen.model.tiers[index] < floor
      ? 'No qualifying switch beats your baseline. Use the comparison to evaluate models that reach your target tier.'
      : describe(chosen, current, floor),
    options: switches.slice(0, 3).map(({ model, total }) => {
      const rates = getRates(model, line.input);
      return {
        ...modelSummary(model),
        input: rates.input,
        output: rates.output,
        tier: model.tiers[index],
        total,
        tradeoff: model.note,
        source: model.source,
        evidence: model.evidence,
      };
    }),
  };
}

export function calculateReport(lines: Workload[]) {
  const calculated = lines.map(calculateLine);
  const savings = emptySavings();
  let currentSpend = 0;
  let optimizedSpend = 0;
  for (const entry of calculated) {
    currentSpend += entry.currentSpend;
    optimizedSpend += entry.optimizedSpend;
    for (const lever of leverKeys) savings[lever] += entry.savings[lever];
  }
  const monthlySavings = Math.max(0, currentSpend - optimizedSpend);
  const commitmentSavings = optimizedSpend * COMMITTED_DISCOUNT;
  return {
    version: 1,
    priceChecked,
    lines: calculated,
    currentSpend,
    optimizedSpend,
    monthlySavings,
    annualSavings: monthlySavings * 12,
    savings,
    commitmentSavings,
    committedSpend: optimizedSpend - commitmentSavings,
  };
}

export type Report = ReturnType<typeof calculateReport>;
export const money = (amount: number, digits = 0) => new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', maximumFractionDigits: digits, minimumFractionDigits: digits,
}).format(amount);
