import { z } from 'zod';
import { limits, MAX_LINES, qualities, tasks, workloadProblem } from '../src/workload';

const count = (max: number, min = 1) => z.number().int().min(min).max(max);
const percentage = z.number().min(0).max(100);

export const workloadShape = {
  model: z.string().min(1).max(96),
  requests: count(limits.requests),
  input: count(limits.input),
  output: count(limits.output, 0),
  task: z.enum(tasks),
  quality: z.enum(qualities),
  prefix: percentage,
  batch: percentage,
};

export const workloadSchema = z.strictObject(workloadShape).superRefine((line, ctx) => {
  const issue = workloadProblem(line);
  if (issue) ctx.addIssue({ code: 'custom', path: [issue.field], message: issue.message });
});

export const reportRequestSchema = z.strictObject({
  lines: z.array(workloadSchema).min(1).max(MAX_LINES),
});
