// Pure helpers of the AI recruiter v2 screens (no React Native imports, so tests can load them).
import type { MessageKey } from '@/i18n/ui';

/** Same limit as the server (guard.ts): longer answers are cut there. */
export const MAX_ANSWER_CHARS = 2000;

export type ChatError = { code?: string; text: string; retryAfterSec?: number };

const ERROR_KEYS: Record<string, MessageKey> = {
  limit: 'chat.limit',
  network: 'chat.unreachable',
  rate_minute: 'chat.slowDown',
  rate_day: 'chat.dayLimit',
  cost_day: 'chat.dayLimit',
  ai_budget: 'chat.dayLimit',
  busy: 'chat.slowDown',
  ai_busy: 'chat.busy',
  ai_error: 'chat.busy',
  age: 'chat.closedAge',
  email_unconfirmed: 'chat.confirmEmail',
  coming_soon: 'common.comingSoon',
  disabled: 'common.comingSoon',
};

/** Translated text for a known error code; undefined means: show the server's own message. */
export const errorKey = (e: ChatError): MessageKey | undefined => (e.code ? ERROR_KEYS[e.code] : undefined);
