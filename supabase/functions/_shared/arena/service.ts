// Arena requests, without HTTP and Supabase so Node can test them. The rules (one attempt, clock,
// points, places) live in the database functions of 20261226040000_arena.sql; this file checks the
// input, draws the questions and decides what the app gets to see.
import { buildQuestion, QUIZ_IDS, secureInt, type Lang, type QuizId, type RandomInt } from './lib.ts';
import { rollName } from './names.ts';
import { drawTemplates, templateById } from './templates.ts';

export type Player = { figure?: string; visible?: boolean; name?: string };

export type ArenaDb = {
  /** Calls a database function as the service role and returns its result. Throws on errors. */
  // deno-lint-ignore no-explicit-any
  rpc: (fn: string, args: Record<string, unknown>) => Promise<any>;
  hasPlayer: (userId: string) => Promise<boolean>;
  /** Creates or updates the player. Returns 'taken' when the name exists already. */
  savePlayer: (userId: string, player: Player, create: boolean) => Promise<'ok' | 'taken'>;
  /** Template ids of the player's latest attempt at this quiz. */
  lastTemplates: (userId: string, quiz: QuizId) => Promise<string[]>;
  quizOf: (userId: string, attemptId: string) => Promise<QuizId | null>;
  markSeen: (userId: string) => Promise<void>;
};

export class ArenaError extends Error {
  constructor(
    message: string,
    public code: string,
    public status: number
  ) {
    super(message);
  }
}

const FIGURES = ['bix', 'ava', 'kai', 'nova', 'rio', 'theo'];
const PERIODS = ['week', 'last_week', 'month', 'all'];
const KINDS = ['banner', 'frame', 'flame', 'title'];
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
/** A whole quiz needs about 21 requests, so this is room for every honest player. */
export const PER_MINUTE = 60;

const bad = (what: string) => new ArenaError(`Invalid ${what}`, 'bad_request', 400);

function oneOf<T extends string>(value: unknown, allowed: readonly T[], what: string): T {
  if (typeof value !== 'string' || !allowed.includes(value as T)) throw bad(what);
  return value as T;
}
function uuid(value: unknown): string {
  if (typeof value !== 'string' || !UUID.test(value)) throw bad('attempt');
  return value;
}
function int(value: unknown, max: number, what: string): number {
  if (!Number.isInteger(value) || (value as number) < 0 || (value as number) > max) throw bad(what);
  return value as number;
}

export function createArena(db: ArenaDb, rand: RandomInt = secureInt) {
  /** Saves with a freshly rolled name until one is free. */
  async function saveRolled(userId: string, player: Player, create: boolean) {
    for (let tries = 0; tries < 6; tries++)
      if ((await db.savePlayer(userId, { ...player, name: rollName(rand, tries) }, create)) === 'ok') return;
    throw new Error('Arena: no free player name found');
  }

  // deno-lint-ignore no-explicit-any
  async function next(userId: string, body: any) {
    const attempt = uuid(body.attemptId);
    const lang: Lang = body.lang === 'de' ? 'de' : 'en';
    const args = { p_user: userId, p_attempt: attempt };
    let r = await db.rpc('arena_next', args);
    if (r.status === 'need') {
      const quiz = await db.quizOf(userId, attempt);
      const template = quiz && templateById(quiz, r.template);
      if (!template) throw new Error(`Arena template ${r.template} does not exist`);
      const q = buildQuestion(template, lang, rand);
      r = await db.rpc('arena_next', { ...args, p_question: { template: q.templateId, prompt: q.prompt, options: q.options, answer: q.answer, why: q.why } });
      // Two phones can ask at once. The loser of the race is told to ask again.
      if (r.status === 'need') throw new ArenaError('Try again', 'busy', 409);
    }
    if (r.status === 'not_found') throw new ArenaError('Quiz not found', 'not_found', 404);
    if (r.status === 'closed') throw new ArenaError('This week is over', 'closed', 409);
    if (r.status === 'done') return { done: true };
    return { done: false, idx: r.idx, prompt: r.prompt, options: r.options, msLeft: r.msLeft, score: r.score };
  }

  // deno-lint-ignore no-explicit-any
  return async function handle(userId: string, body: any): Promise<Record<string, unknown>> {
    if (!(await db.rpc('arena_hit', { p_user: userId, p_per_minute: PER_MINUTE })))
      throw new ArenaError('Too many requests', 'rate_minute', 429);

    switch (body.action) {
      case 'state':
        return await db.rpc('arena_state', { p_user: userId });

      case 'start': {
        const quiz = oneOf(body.quiz, QUIZ_IDS, 'quiz');
        const start = async () =>
          (await db.rpc('arena_start', { p_user: userId, p_quiz: quiz, p_templates: drawTemplates(quiz, await db.lastTemplates(userId, quiz), rand) }))[0];
        let r = await start();
        if (r.status === 'no_player') {
          await saveRolled(userId, {}, true);
          r = await start();
        }
        if (r.status === 'age') throw new ArenaError('Confirm your age first', 'age', 403);
        return { attemptId: r.attempt_id, finished: r.status === 'finished' };
      }

      case 'next':
        return await next(userId, body);

      case 'answer': {
        const r = await db.rpc('arena_answer', {
          p_user: userId,
          p_attempt: uuid(body.attemptId),
          p_idx: int(body.idx, 9, 'question'),
          p_choice: body.choice === null ? null : int(body.choice, 3, 'choice'),
        });
        if (r.status !== 'ok') throw new ArenaError('Question not found', 'not_found', 404);
        const { status: _status, ...result } = r;
        return result;
      }

      case 'board':
        return await db.rpc('arena_board', {
          p_user: userId,
          p_quiz: oneOf(body.quiz, QUIZ_IDS, 'quiz'),
          p_period: oneOf(body.period, PERIODS, 'period'),
        });

      case 'proof': {
        if (typeof body.name !== 'string' || body.name.length > 40) throw bad('name');
        const proof = await db.rpc('arena_proof', { p_user: userId, p_name: body.name });
        if (!proof) throw new ArenaError('No such prize', 'not_found', 404);
        return proof;
      }

      case 'profile': {
        const change: Player = {};
        if (body.figure !== undefined) change.figure = oneOf(body.figure, FIGURES, 'figure');
        if (body.visible !== undefined) {
          if (typeof body.visible !== 'boolean') throw bad('visibility');
          change.visible = body.visible;
        }
        const exists = await db.hasPlayer(userId);
        if (!exists || body.reroll === true) await saveRolled(userId, change, !exists);
        else if (Object.keys(change).length) await db.savePlayer(userId, change, false);
        return await db.rpc('arena_state', { p_user: userId });
      }

      case 'equip': {
        const item = body.item === null ? null : body.item;
        if (item !== null && (typeof item !== 'string' || item.length > 30)) throw bad('item');
        if (!(await db.rpc('arena_equip', { p_user: userId, p_kind: oneOf(body.kind, KINDS, 'kind'), p_item: item })))
          throw new ArenaError('Not won yet', 'not_won', 403);
        return await db.rpc('arena_state', { p_user: userId });
      }

      case 'seen':
        await db.markSeen(userId);
        return {};

      default:
        throw new ArenaError('Unknown action', 'bad_request', 400);
    }
  };
}
