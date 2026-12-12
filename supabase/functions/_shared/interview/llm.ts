// The one place where the engine talks to a language model.
// The engine depends on the LlmClient interface only; the Anthropic adapter below is one
// implementation, the scripted client in testing.ts is another.

import { MODELS, priceCall, type Effort, type Task, type TaskConfig, type Usage, type UsageRow } from './models.ts';

export type LlmRequest = {
  task: Task;
  /** System prompt blocks. Put the stable block first so it can be cached. */
  system: string[];
  messages: { role: 'user' | 'assistant'; content: string }[];
  /** JSON schema the reply must follow (structured output). */
  schema?: Record<string, unknown>;
};

export type LlmResponse = {
  text: string;
  /** Model that produced the reply (can differ from the configured one after a refusal fallback). */
  model: string;
  stopReason: string | null;
  usage: UsageRow;
};

export interface LlmClient {
  complete(req: LlmRequest): Promise<LlmResponse>;
}

export class LlmError extends Error {
  constructor(
    public code: 'refusal' | 'truncated' | 'overloaded' | 'rate_limited' | 'bad_output' | 'upstream',
    message: string,
    public retryAfterSec?: number
  ) {
    super(message);
  }
}

// Minimal shape of the Anthropic SDK client this adapter needs. Passing the client in keeps this
// file free of imports, so it runs unchanged under Deno (npm: specifier) and Node.
type AnthropicLike = {
  beta: { messages: { create(params: Record<string, unknown>): Promise<AnthropicMessage> } };
};
type AnthropicMessage = {
  model?: string;
  stop_reason?: string | null;
  usage?: Usage;
  content?: { type: string; text?: string }[];
};

const FALLBACK_BETA = 'server-side-fallback-2026-07-01';

export function buildRequest(req: LlmRequest, cfg: TaskConfig): Record<string, unknown> {
  const outputConfig: { effort: Effort; format?: unknown } = { effort: cfg.effort };
  if (req.schema) outputConfig.format = { type: 'json_schema', schema: req.schema };
  const params: Record<string, unknown> = {
    model: cfg.model,
    max_tokens: cfg.maxTokens,
    // Caches the system prompt and the growing transcript between turns.
    cache_control: { type: 'ephemeral' },
    system: req.system.filter(Boolean).map((text) => ({ type: 'text', text })),
    messages: req.messages,
    output_config: outputConfig,
  };
  // If a safety classifier declines the request, the API retries on a fallback model in the same call.
  if (MODELS[cfg.model]?.fallbacks) {
    params.betas = [FALLBACK_BETA];
    params.fallbacks = 'default';
  }
  return params;
}

/** Maps an SDK error to an LlmError using the HTTP status, which every SDK error class carries. */
export function toLlmError(e: unknown): LlmError {
  if (e instanceof LlmError) return e;
  const status = (e as { status?: number } | null)?.status;
  const retry = Number((e as { headers?: { get?(k: string): string | null } } | null)?.headers?.get?.('retry-after')) || undefined;
  if (status === 429) return new LlmError('rate_limited', 'The AI service is busy. Try again in a moment.', retry ?? 20);
  if (status === 529 || status === 503) return new LlmError('overloaded', 'The AI service is overloaded. Try again in a moment.', retry ?? 20);
  return new LlmError('upstream', 'The AI service returned an error.');
}

export function createAnthropicLlm(client: AnthropicLike, tasks: Record<Task, TaskConfig>): LlmClient {
  return {
    async complete(req) {
      const cfg = tasks[req.task];
      let message: AnthropicMessage;
      try {
        message = await client.beta.messages.create(buildRequest(req, cfg));
      } catch (e) {
        throw toLlmError(e);
      }
      const model = message.model ?? cfg.model;
      const usage = priceCall(model, message.usage ?? {});
      const text = (message.content ?? [])
        .filter((b) => b.type === 'text' && typeof b.text === 'string')
        .map((b) => b.text)
        .join('')
        .trim();
      const res: LlmResponse = { text, model, stopReason: message.stop_reason ?? null, usage };
      // Usage is attached to the error so the caller can still log what the call cost.
      if (message.stop_reason === 'refusal') throw Object.assign(new LlmError('refusal', 'The interviewer could not answer that.'), { response: res });
      if (message.stop_reason === 'max_tokens') throw Object.assign(new LlmError('truncated', 'The reply was cut off.'), { response: res });
      return res;
    },
  };
}

export function parseJson<T>(text: string): T {
  try {
    return JSON.parse(text) as T;
  } catch {
    // Structured output should always be valid JSON; be forgiving about a stray code fence.
    const m = text.match(/\{[\s\S]*\}/);
    if (m) {
      try {
        return JSON.parse(m[0]) as T;
      } catch {
        // Fall through.
      }
    }
    throw new LlmError('bad_output', 'The model returned malformed output.');
  }
}
