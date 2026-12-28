// Shared by the eval, chat and prompt scripts: a real Claude client wired into the interview engine
// with an in-memory store. Development only; the app talks to the Edge Function instead.
import Anthropic from '@anthropic-ai/sdk';

import { createEngine } from '../../supabase/functions/_shared/interview/engine.ts';
import { buildRequest, createAnthropicLlm, type LlmClient, type LlmRequest, type LlmResponse } from '../../supabase/functions/_shared/interview/llm.ts';
import { priceCall, resolveTasks, type TaskConfig } from '../../supabase/functions/_shared/interview/models.ts';
import { LIMITS } from '../../supabase/functions/_shared/interview/limits.ts';
import { MemoryStore } from '../../supabase/functions/_shared/interview/testing.ts';

export function hasCredentials(): boolean {
  return !!(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN || process.env.ANTHROPIC_PROFILE);
}

export class Budget {
  spent = 0;
  calls = 0;
  byTask: Record<string, { calls: number; usd: number }> = {};
  constructor(public maxUsd: number) {}
  add(task: string, usd: number) {
    this.spent += usd;
    this.calls += 1;
    const t = (this.byTask[task] ??= { calls: 0, usd: 0 });
    t.calls += 1;
    t.usd += usd;
  }
  check() {
    if (this.spent >= this.maxUsd) throw new Error(`Budget of $${this.maxUsd.toFixed(2)} reached after ${this.calls} calls. Raise it with --max-usd.`);
  }
}

/** Wraps a client so every call is counted against the budget before and after it runs. */
export function metered(inner: LlmClient, budget: Budget): LlmClient {
  return {
    async complete(req: LlmRequest): Promise<LlmResponse> {
      budget.check();
      const res = await inner.complete(req);
      budget.add(req.task, res.usage.costUsd);
      return res;
    },
  };
}

export function liveSetup(opts: { maxUsd: number; screen?: boolean }) {
  // The zero-argument client reads ANTHROPIC_API_KEY, ANTHROPIC_AUTH_TOKEN or an `ant auth login` profile.
  const client = new Anthropic({ maxRetries: 3, timeout: 120_000 });
  const tasks = resolveTasks((k) => process.env[k]);
  const budget = new Budget(opts.maxUsd);
  const llm = metered(createAnthropicLlm(client as never, tasks), budget);
  const store = new MemoryStore();
  // The eval runs many sessions for one fake user, so the per-user limits of production do not apply.
  store.limits = { ...LIMITS, callsPerMinute: Infinity, callsPerDay: Infinity, costPerDayUsd: Infinity } as typeof LIMITS;
  store.global = { costPerDayUsd: Infinity, callsPerDay: Infinity, freeCostPerDayUsd: Infinity };
  store.unlimitedSessions = true;
  const engine = createEngine({ llm, store, screen: opts.screen ?? true });

  /** A plain call outside the engine (simulated candidate, judge). */
  async function raw(task: string, cfg: TaskConfig, system: string, messages: LlmRequest['messages'], schema?: Record<string, unknown>): Promise<string> {
    budget.check();
    const params = buildRequest({ task: 'judge', system: [system], messages, schema }, cfg);
    const message = await client.beta.messages.create(params as never);
    budget.add(task, priceCall(message.model ?? cfg.model, message.usage ?? {}).costUsd);
    if (message.stop_reason === 'refusal') throw new Error(`${task}: the model declined the request`);
    return message.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('').trim();
  }

  return { client, tasks, budget, llm, store, engine, raw };
}

export function arg(name: string, fallback?: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  if (i === -1) return fallback;
  const v = process.argv[i + 1];
  return v && !v.startsWith('--') ? v : 'true';
}

export const flag = (name: string) => process.argv.includes(`--${name}`);
