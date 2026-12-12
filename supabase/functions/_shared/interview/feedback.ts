// Turns the grader model's raw output into the feedback the app shows.
// The model proposes; this code decides: the overall score is computed here from the rubric
// weights, evidence quotes are checked against what the candidate really wrote, topics are limited
// to lessons that exist, and thin interviews cannot receive high scores.

import { CANARY, plainText, truncateAtSentence } from './guard.ts';
import type { CriterionScore, Feedback, StoredMessage, Track } from './types.ts';

export const DISCLAIMER =
  'AI-generated feedback. It can contain mistakes and is practice material, not a hiring decision or financial advice.';

/** Fewer real answers than this and the result is marked low confidence with capped scores. Flagged manipulation attempts are not answers. */
export const MIN_ANSWERS_TO_JUDGE = 3;
const MIN_ANSWER_CHARS = 15;

const clampInt = (x: unknown, lo: number, hi: number, fallback: number) => {
  const n = typeof x === 'number' && Number.isFinite(x) ? Math.round(x) : fallback;
  return Math.max(lo, Math.min(hi, n));
};

const norm = (s: string) => s.toLowerCase().replace(/[\s ]+/g, ' ').replace(/[“”„«»]/g, '"').replace(/[‘’]/g, "'").trim();

/**
 * True when the quote appears in one of the candidate's messages (ignoring case, spacing and
 * quote marks). A quote shortened with an ellipsis counts when every part appears.
 */
export function quoteIsVerbatim(quote: string, candidateTexts: string[]): boolean {
  const texts = candidateTexts.map(norm);
  const parts = norm(quote)
    .split(/\.{3,}|…|\[\.\.\.\]/)
    .map((p) => p.replace(/^["' .,;:]+|["' .,;:]+$/g, ''))
    .filter(Boolean);
  if (parts.length === 0 || parts.some((p) => p.length < 8)) return false;
  return texts.some((t) => parts.every((p) => t.includes(p)));
}

/** Weighted mean of 1-5 scores mapped to 0-100. */
export function overallScore(track: Track, scores: Record<string, number>): number {
  let sum = 0;
  let weight = 0;
  for (const c of track.rubric) {
    sum += (scores[c.key] ?? 1) * c.weight;
    weight += c.weight;
  }
  const mean = sum / weight;
  return Math.round(((mean - 1) / 4) * 100);
}

export function band(score: number): Feedback['band'] {
  if (score >= 85) return 'strong_hire';
  if (score >= 70) return 'likely_pass';
  if (score >= 50) return 'borderline';
  return 'not_ready';
}

const text = (x: unknown, max: number) => (typeof x === 'string' ? truncateAtSentence(plainText(x).split(CANARY).join(''), max) : '');
const list = (x: unknown, maxItems: number, maxChars: number) =>
  (Array.isArray(x) ? x : [])
    .map((s) => text(s, maxChars))
    .filter(Boolean)
    .slice(0, maxItems);

/** What the candidate said, without messages flagged as manipulation attempts: those are not answers. */
export function candidateAnswers(messages: StoredMessage[]): string[] {
  return messages.filter((m) => m.role === 'user' && !(m.meta?.flags?.length ?? 0)).map((m) => m.content);
}

export function realAnswerCount(messages: StoredMessage[]): number {
  return candidateAnswers(messages).filter((t) => t.trim().length >= MIN_ANSWER_CHARS).length;
}

/** Builds the final feedback from the grader's JSON. Never throws on malformed model output. */
export function normalizeFeedback(track: Track, raw: unknown, messages: StoredMessage[]): Feedback {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const answers = candidateAnswers(messages);
  const real = realAnswerCount(messages);
  const thin = real < MIN_ANSWERS_TO_JUDGE;
  // Too few answers cannot earn a good score: none -> 1, one -> at most 2, two -> at most 3.
  const thinCap = Math.min(3, real + 1);
  const byKey = new Map<string, Record<string, unknown>>();
  for (const c of Array.isArray(r.criteria) ? r.criteria : []) {
    if (c && typeof c === 'object' && typeof (c as Record<string, unknown>).key === 'string') {
      const key = (c as Record<string, unknown>).key as string;
      if (!byKey.has(key)) byKey.set(key, c as Record<string, unknown>);
    }
  }

  const criteria: CriterionScore[] = track.rubric.map((c) => {
    const got = byKey.get(c.key);
    let score = clampInt(got?.score, 1, 5, 1);
    const quote = typeof got?.evidence === 'string' ? got.evidence.trim() : '';
    const evidence = quote && quoteIsVerbatim(quote, answers) ? quote.slice(0, 300) : '';
    // A high score needs something the candidate actually said behind it.
    if (!evidence && score > 3) score = 3;
    if (thin && score > thinCap) score = thinCap;
    return { key: c.key, label: c.label, score, evidence, comment: text(got?.comment, 400) };
  });

  const rubric = Object.fromEntries(criteria.map((c) => [c.key, c.score]));
  const score = overallScore(track, rubric);
  const topicIds = [...new Set((Array.isArray(r.recommended_topics) ? r.recommended_topics : []).filter((t): t is string => typeof t === 'string'))];
  const recommended_topics = topicIds
    .map((id) => track.topics.find((t) => t.id === id))
    .filter((t): t is NonNullable<typeof t> => !!t)
    .slice(0, 3)
    .map((t) => ({ id: t.id, label: t.label, unitIds: t.unitIds }));

  const model_answers = (Array.isArray(r.model_answers) ? r.model_answers : [])
    .map((m) => (m && typeof m === 'object' ? (m as Record<string, unknown>) : {}))
    .map((m) => ({ question: text(m.question, 300), better_answer: text(m.better_answer, 700) }))
    .filter((m) => m.question && m.better_answer)
    .slice(0, 3);

  const stated = r.confidence === 'high' || r.confidence === 'medium' || r.confidence === 'low' ? r.confidence : 'medium';

  return {
    score,
    band: band(score),
    rubric,
    criteria,
    summary: text(r.summary, 900) || 'There was too little in this interview to give detailed feedback.',
    strengths: list(r.strengths, 3, 300),
    improvements: list(r.improvements, 4, 400),
    model_answers,
    recommended_topics,
    confidence: thin ? 'low' : stated,
    disclaimer: DISCLAIMER,
  };
}

/** Feedback when the candidate left before giving any answer. No model call needed. */
export function emptyFeedback(track: Track): Feedback {
  return normalizeFeedback(track, { summary: 'The interview ended before you gave an answer, so there is nothing to score yet.', confidence: 'low' }, []);
}
