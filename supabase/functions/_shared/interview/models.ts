// Which model does which job, what it may spend, and what it costs.
// Model ids and prices checked against the Claude API docs on 2026-12-06 (prices in USD per
// million tokens). Re-check before launch: `npm run eval:interview -- --prices`.

export type Task = 'interviewer' | 'grader' | 'screen' | 'judge';
export type Effort = 'low' | 'medium' | 'high' | 'xhigh' | 'max';

export type ModelSpec = {
  /** Input, output, cache write (5 minutes) and cache read price per million tokens. */
  price: { input: number; output: number; cacheWrite: number; cacheRead: number };
  /** Server-side refusal fallback (`fallbacks: "default"`) is available for this model. */
  fallbacks: boolean;
};

/** Models the app may be configured to use. Anything else is rejected at start-up. */
export const MODELS: Record<string, ModelSpec> = {
  'claude-fable-5-2': { price: { input: 8, output: 40, cacheWrite: 10, cacheRead: 0.2 }, fallbacks: true },
  'claude-opus-5-5': { price: { input: 4, output: 20, cacheWrite: 5, cacheRead: 0.2 }, fallbacks: true },
  'claude-sonnet-5-5': { price: { input: 2, output: 10, cacheWrite: 2.5, cacheRead: 0.1 }, fallbacks: true },
  // Haiku 5.5 prices are for prompts up to 100K tokens, which an interview never reaches.
  // Cache read price assumed at 10% of input, as for the other models.
  'claude-haiku-5-5': { price: { input: 0.1, output: 0.5, cacheWrite: 0.125, cacheRead: 0.01 }, fallbacks: false },
};

export type TaskConfig = {
  model: string;
  /** Upper bound per response. Includes thinking, so do not set it close to the expected reply size. */
  maxTokens: number;
  effort: Effort;
};

/**
 * Defaults per the project plan: Sonnet runs the interview and the feedback, Haiku does cheap
 * side jobs. The eval judge uses the strongest model because it only runs in development.
 */
export const DEFAULT_TASKS: Record<Task, TaskConfig> = {
  interviewer: { model: 'claude-sonnet-5-5', maxTokens: 4000, effort: 'low' },
  grader: { model: 'claude-sonnet-5-5', maxTokens: 8000, effort: 'medium' },
  screen: { model: 'claude-haiku-5-5', maxTokens: 1000, effort: 'low' },
  judge: { model: 'claude-fable-5-2', maxTokens: 8000, effort: 'high' },
};

const EFFORTS: Effort[] = ['low', 'medium', 'high', 'xhigh', 'max'];

/**
 * Applies overrides from the environment, e.g. INTERVIEW_MODEL_GRADER=claude-haiku-5-5 or
 * INTERVIEW_EFFORT_INTERVIEWER=medium. Unknown models or efforts throw, so a typo in a secret
 * fails the deploy check instead of silently using the wrong model.
 */
export function resolveTasks(env: (name: string) => string | undefined): Record<Task, TaskConfig> {
  const out = {} as Record<Task, TaskConfig>;
  for (const task of Object.keys(DEFAULT_TASKS) as Task[]) {
    const base = DEFAULT_TASKS[task];
    const suffix = task.toUpperCase();
    const model = env(`INTERVIEW_MODEL_${suffix}`)?.trim() || base.model;
    const effort = (env(`INTERVIEW_EFFORT_${suffix}`)?.trim() as Effort | undefined) || base.effort;
    if (!MODELS[model]) throw new Error(`INTERVIEW_MODEL_${suffix}: unknown model "${model}"`);
    if (!EFFORTS.includes(effort)) throw new Error(`INTERVIEW_EFFORT_${suffix}: unknown effort "${effort}"`);
    out[task] = { model, effort, maxTokens: base.maxTokens };
  }
  return out;
}

export type Usage = {
  input_tokens?: number | null;
  output_tokens?: number | null;
  cache_creation_input_tokens?: number | null;
  cache_read_input_tokens?: number | null;
};

export type UsageRow = { inputTokens: number; outputTokens: number; costUsd: number };

/** Cost of one call. Unknown models are priced like the most expensive one, never as free. */
export function priceCall(model: string, usage: Usage): UsageRow {
  const p = (MODELS[model] ?? MODELS['claude-fable-5-2']).price;
  const input = usage.input_tokens ?? 0;
  const output = usage.output_tokens ?? 0;
  const cw = usage.cache_creation_input_tokens ?? 0;
  const cr = usage.cache_read_input_tokens ?? 0;
  const costUsd = (input * p.input + output * p.output + cw * p.cacheWrite + cr * p.cacheRead) / 1_000_000;
  return { inputTokens: input + cw + cr, outputTokens: output, costUsd };
}
