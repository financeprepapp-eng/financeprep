// "Report AI answer": lets a learner flag an answer of the AI interviewer or its feedback
// (Google Play asks for this in apps with AI-generated content).
// The server stores only the session, which answer, the reason and the optional note
// (supabase/migrations/20261229120000_ai_reports.sql). The answer's text is not sent again.
import { MAX_REPORT_NOTE, type ReportReason, type ReportTarget } from './aiReportKeys';
import { supabase } from './supabase';

export * from './aiReportKeys';

export type ReportResult = 'ok' | 'slow' | 'failed';

export async function reportAi(target: ReportTarget, reason: ReportReason, note: string): Promise<ReportResult> {
  try {
    const { data, error } = await supabase.rpc('ai_report', {
      p_session: target.sessionId,
      p_answer: target.answer,
      p_reason: reason,
      p_note: note.trim().slice(0, MAX_REPORT_NOTE) || null,
    });
    if (error) return 'failed';
    return data === 'ok' || data === 'slow' ? data : 'failed';
  } catch {
    return 'failed';
  }
}
