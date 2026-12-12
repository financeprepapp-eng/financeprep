// InterviewStore on Supabase Postgres, using the service role. The app never writes these tables.
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2';

import { premiumActive } from '../_shared/interview/limits.ts';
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

export function createSupabaseStore(admin: SupabaseClient): InterviewStore {
  return {
    async access(userId) {
      const { data } = await admin.from('profiles').select('is_premium, premium_until, plan, sprint_started_at').eq('id', userId).maybeSingle();
      return { premium: premiumActive(data, new Date()), plan: data?.plan ?? null, sprintStartedAt: data?.sprint_started_at ?? null };
    },

    async rateState(userId) {
      const rows = must(await admin.rpc('interview_rate_state', { p_user: userId }));
      const r = (Array.isArray(rows) ? rows[0] : rows) ?? {};
      return { callsLastMinute: r.calls_minute ?? 0, callsLastDay: r.calls_day ?? 0, costLastDayUsd: Number(r.cost_day ?? 0) };
    },

    async countSessions(userId, since) {
      let q = admin.from('interview_sessions').select('id', { count: 'exact', head: true }).eq('user_id', userId);
      if (since) q = q.gte('created_at', since);
      const { count, error } = await q;
      if (error) throw new Error(error.message);
      return count ?? 0;
    },

    async countTrackSessions(userId, track) {
      const { count, error } = await admin
        .from('interview_sessions')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('track', track);
      if (error) throw new Error(error.message);
      return count ?? 0;
    },

    async activeSessions(userId) {
      const sessions = must(
        await admin.from('interview_sessions').select('id, created_at').eq('user_id', userId).eq('status', 'active').eq('engine', 'v2')
      ) as { id: string; created_at: string }[];
      const out: { id: string; lastActivity: string }[] = [];
      for (const s of sessions) {
        const { data } = await admin
          .from('interview_messages')
          .select('created_at')
          .eq('session_id', s.id)
          .order('id', { ascending: false })
          .limit(1)
          .maybeSingle();
        out.push({ id: s.id, lastActivity: data?.created_at ?? s.created_at });
      }
      return out;
    },

    async createSession(s) {
      const row = must(
        await admin
          .from('interview_sessions')
          .insert({
            user_id: s.userId,
            path: TRACKS[s.track].path,
            track: s.track,
            engine: 'v2',
            mock_number: s.mockNumber,
            length: s.length,
            mode: s.mode,
            language: s.language,
          })
          .select(SESSION_COLUMNS)
          .single()
      );
      return toSession(row);
    },

    async getSession(id) {
      // Ids come from the client: anything that is not a uuid cannot exist.
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return null;
      const row = must(await admin.from('interview_sessions').select(SESSION_COLUMNS).eq('id', id).eq('engine', 'v2').maybeSingle());
      return row ? toSession(row) : null;
    },

    async deleteSession(id) {
      must(await admin.from('interview_sessions').delete().eq('id', id).select('id'));
    },

    async addFlag(sessionId) {
      const row = must(await admin.from('interview_sessions').select('injection_flags').eq('id', sessionId).single()) as { injection_flags: number };
      const next = (row.injection_flags ?? 0) + 1;
      must(await admin.from('interview_sessions').update({ injection_flags: next }).eq('id', sessionId).select('id'));
      return next;
    },

    async closeSession(id, result) {
      must(
        await admin
          .from('interview_sessions')
          .update({ status: 'finished', feedback: result.feedback, score: result.score, end_reason: result.endReason, ended_at: new Date().toISOString() })
          .eq('id', id)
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

    async logUsage(u) {
      // A failed log line must not break the interview, but it must be visible.
      const { error } = await admin.from('ai_usage').insert({
        user_id: u.userId,
        feature: u.feature,
        model: u.model,
        input_tokens: u.inputTokens,
        output_tokens: u.outputTokens,
        cost_usd: u.costUsd,
        session_id: u.sessionId,
      });
      if (error) console.error('ai_usage insert failed', error.message);
    },
  };
}
