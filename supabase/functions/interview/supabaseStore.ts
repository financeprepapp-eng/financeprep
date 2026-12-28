// InterviewStore on Supabase Postgres, using the service role. The app never writes these tables.
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2';

import { LIMITS, premiumActive, type GlobalLimits } from '../_shared/interview/limits.ts';
import type { InterviewStore } from '../_shared/interview/store.ts';
import { TRACKS } from '../_shared/interview/tracks.ts';
import type { MessageMeta, Session, StoredMessage, TrackId } from '../_shared/interview/types.ts';

const SESSION_COLUMNS = 'id, user_id, path, track, status, mock_number, length, mode, language, injection_flags, feedback, end_reason';

function must<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

// deno-lint-ignore no-explicit-any
function toSession(r: any) {
  const session: Session = {
    id: r.id,
    userId: r.user_id,
    track: r.track as TrackId,
    path: r.path,
    status: r.status,
    mockNumber: r.mock_number ?? 1,
    length: r.length ?? 'short',
    mode: r.mode ?? 'text',
    language: r.language ?? 'English',
    injectionFlags: r.injection_flags ?? 0,
  };
  return { ...session, feedback: r.feedback ?? null, endReason: r.end_reason ?? null };
}

type ProfileAccess = { is_premium: boolean | null; premium_until: string | null; plan: string | null; sprint_started_at: string | null; age_confirmed_at: string | null };

const first = <T>(rows: T | T[] | null): T | undefined => (Array.isArray(rows) ? rows[0] : (rows ?? undefined));

export function createSupabaseStore(admin: SupabaseClient, global: GlobalLimits, limits: typeof LIMITS = LIMITS): InterviewStore {
  return {
    async access(userId) {
      // A failed read must stop the request, not downgrade or upgrade the plan silently.
      const data = must(await admin.from('profiles').select('is_premium, premium_until, plan, sprint_started_at, age_confirmed_at').eq('id', userId).maybeSingle()) as ProfileAccess | null;
      return { premium: premiumActive(data, new Date()), plan: data?.plan ?? null, sprintStartedAt: data?.sprint_started_at ?? null, ageConfirmed: !!data?.age_confirmed_at };
    },

    async startSession(req) {
      // One database function: quota, cap on open sessions and the insert under a per-user lock.
      const r = first(
        must(
          await admin.rpc('interview_start_session', {
            p_user: req.userId,
            p_engine: 'v2',
            p_path: TRACKS[req.track].path,
            p_track: req.track,
            p_length: req.length,
            p_mode: req.mode,
            p_language: req.language,
            p_limit: req.limit,
            p_since: req.since,
            p_max_active: req.maxActive,
            p_idle_minutes: req.idleMinutes,
            p_email_hash: req.emailHash,
          })
        ) as { status: string; session_id: string | null; mock_number: number | null; used: number }[]
      );
      if (!r) throw new Error('interview_start_session returned nothing');
      if (r.status === 'limit' || r.status === 'active_session') return { status: r.status, used: r.used };
      if (r.status !== 'ok' || !r.session_id) throw new Error(`interview_start_session: ${r.status}`);
      const session: Session = {
        id: r.session_id,
        userId: req.userId,
        track: req.track,
        path: TRACKS[req.track].path,
        status: 'active',
        mockNumber: r.mock_number ?? 1,
        length: req.length,
        mode: req.mode,
        language: req.language,
        injectionFlags: 0,
      };
      return { status: 'ok', session, used: r.used };
    },

    async reserveCall(req) {
      // One database function: limits and the ledger row under a per-user lock. Any error throws,
      // so a broken limit check stops the model call (fail closed).
      const r = first(
        must(
          await admin.rpc('ai_reserve_call', {
            p_user: req.userId,
            p_session: req.sessionId,
            p_feature: req.feature,
            p_reserve_usd: req.estimateUsd,
            p_per_minute: limits.callsPerMinute,
            p_per_day: limits.callsPerDay,
            p_user_cost_day: limits.costPerDayUsd,
            p_global_cost_day: global.costPerDayUsd,
            p_global_calls_day: global.callsPerDay,
            p_global_free_cost_day: global.freeCostPerDayUsd,
          })
        ) as { status: string; call_id: number | string | null; retry_after: number | null }[]
      );
      if (!r) throw new Error('ai_reserve_call returned nothing');
      if (r.status === 'ok' && r.call_id != null) return { ok: true, callId: String(r.call_id) };
      if (r.status === 'rate_minute' || r.status === 'rate_day' || r.status === 'cost_day' || r.status === 'global_budget') {
        return { ok: false, code: r.status, retryAfterSec: r.retry_after ?? 60 };
      }
      throw new Error(`ai_reserve_call: ${r.status}`);
    },

    async settleCall(callId, result) {
      // A failed update must not break the interview: the row then keeps its (higher) estimate.
      const { error } = await admin.rpc('ai_settle_call', {
        p_call: Number(callId),
        p_model: result?.model ?? null,
        p_input_tokens: result?.inputTokens ?? 0,
        p_output_tokens: result?.outputTokens ?? 0,
        p_cost_usd: result?.costUsd ?? 0,
        p_ok: result?.ok === true,
      });
      if (error) console.error('ai_settle_call failed', error.message);
    },

    async lockSession(sessionId, userId) {
      return must(await admin.rpc('interview_lock_session', { p_session: sessionId, p_user: userId, p_seconds: limits.sessionLockSeconds })) === true;
    },

    async unlockSession(sessionId) {
      must(await admin.rpc('interview_unlock_session', { p_session: sessionId }));
    },

    async getSession(id) {
      // Ids come from the client: anything that is not a uuid cannot exist.
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return null;
      const row = must(await admin.from('interview_sessions').select(SESSION_COLUMNS).eq('id', id).eq('engine', 'v2').maybeSingle());
      return row ? toSession(row) : null;
    },

    async deleteSession(id) {
      // Also gives the mock back to the purchase it was booked on.
      must(await admin.rpc('interview_discard_session', { p_session: id }));
    },

    async addFlag(sessionId) {
      return Number(must(await admin.rpc('interview_add_flag', { p_session: sessionId })) ?? 0);
    },

    async closeSession(id, result) {
      must(
        await admin
          .from('interview_sessions')
          .update({ status: 'finished', feedback: result.feedback, score: result.score, end_reason: result.endReason, ended_at: new Date().toISOString() })
          .eq('id', id)
          // Never overwrite a result that is already stored.
          .eq('status', 'active')
          .select('id')
      );
    },

    async messages(sessionId) {
      const rows = must(
        await admin.from('interview_messages').select('role, content, interview_message_private(data)').eq('session_id', sessionId).order('id')
      ) as { role: 'user' | 'assistant'; content: string; interview_message_private: { data: { raw?: string; meta?: MessageMeta } } | { data: { raw?: string; meta?: MessageMeta } }[] | null }[];
      return rows.map((r): StoredMessage => {
        const p = Array.isArray(r.interview_message_private) ? r.interview_message_private[0] : r.interview_message_private;
        return { role: r.role, content: p?.data?.raw ?? r.content, meta: p?.data?.meta ?? null };
      });
    },

    async addMessage(sessionId, userId, role, content, meta) {
      // The public row holds only what the candidate saw or wrote. The interviewer's full turn
      // (with its private note) and the guard metadata go to the server-only table.
      let visible = content;
      let raw: string | undefined;
      if (role === 'assistant') {
        raw = content;
        try {
          visible = String(JSON.parse(content).say ?? '');
        } catch {
          visible = content;
        }
      }
      const row = must(await admin.from('interview_messages').insert({ session_id: sessionId, user_id: userId, role, content: visible }).select('id').single()) as { id: number };
      must(await admin.from('interview_message_private').insert({ message_id: row.id, user_id: userId, data: { ...(raw ? { raw } : {}), meta } }).select('message_id'));
    },

    async sessionTokens(sessionId) {
      const rows = must(await admin.from('ai_usage').select('input_tokens, output_tokens').eq('session_id', sessionId)) as { input_tokens: number; output_tokens: number }[];
      return rows.reduce((s, r) => s + (r.input_tokens ?? 0) + (r.output_tokens ?? 0), 0);
    },

  };
}
