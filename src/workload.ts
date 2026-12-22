import { findModel } from './catalog';

export const MAX_LINES = 8;
export const DESCRIPTION_LIMIT = 2400;

export const tasks = ['chat', 'extraction', 'summary', 'code', 'rag', 'agent'] as const;
export const taskLabels = {
  chat: 'Chat assistant',
  extraction: 'Classification / extraction',
  summary: 'Summarisation',
  code: 'Code generation',
  rag: 'RAG / Q&A',
  agent: 'Agentic / multi-step',
};
export const qualities = ['frontier', 'balanced', 'cheapest'] as const;
export const qualityLabels = {
  frontier: 'Must stay frontier',
  balanced: 'Good enough is fine',
  cheapest: 'Cheapest that works',
};

export const limits = {
  requests: 100_000_000,
  input: 2_000_000,
  output: 400_000,
};

export type Workload = {
  model: string;
  requests: number;
  input: number;
  output: number;
  task: typeof tasks[number];
  quality: typeof qualities[number];
  prefix: number;
  batch: number;
};

export type Field = keyof Workload;

export function workloadProblem(line: Workload): { field: Field; message: string } | undefined {
  const model = findModel(line.model);
  if (!model) return { field: 'model', message: 'Choose a model from the catalogue.' };
  if (line.input + line.output > model.context) {
    return { field: 'input', message: 'Input and output exceed this model’s context window.' };
  }
  if (line.output > model.maxOutput) {
    return { field: 'output', message: 'Output exceeds this model’s output limit.' };
  }
}

export const sampleLines: Workload[] = [
  { model: 'gpt-6.3-astra', requests: 82_000, input: 3_200, output: 520, task: 'chat', quality: 'balanced', prefix: 55, batch: 8 },
  { model: 'claude-sonnet-5-6', requests: 300_000, input: 1_350, output: 120, task: 'extraction', quality: 'cheapest', prefix: 30, batch: 85 },
];

export const fieldLabels: Record<Field, string> = {
  model: 'Model',
  requests: 'Requests per month',
  input: 'Average input tokens',
  output: 'Average output tokens',
  task: 'Task type',
  quality: 'Quality requirement',
  prefix: 'Repeated input prefix',
  batch: 'Can wait up to 24 hours',
};
