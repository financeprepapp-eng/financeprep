import { Platform, Share } from 'react-native';

import { FLAGS } from '@/config/flags';
import { useProgress } from '@/store/progress';

import { supabase } from './supabase';

/**
 * Collects what the server stores about the signed-in user (GDPR Art. 15/20, Swiss FADP Art. 25/28)
 * and the learning data on this device as one JSON document. Row Level Security limits every query to the user's own rows.
 */
export async function collectMyData(): Promise<string> {
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user) throw authError ?? new Error('Not signed in');
  const id = auth.user.id;

  const [profile, lessons, sessions, messages, usage, ...arena] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', id).maybeSingle(),
    supabase.from('lesson_progress').select('*').eq('user_id', id),
    supabase.from('interview_sessions').select('*').eq('user_id', id),
    supabase.from('interview_messages').select('*').eq('user_id', id).order('id'),
    supabase.from('ai_usage').select('*').eq('user_id', id),
    // The Arena tables exist on the server only once the Arena is switched on.
    ...(FLAGS.arena
      ? [
          supabase.from('arena_players').select('*').eq('user_id', id),
          supabase.from('arena_attempts').select('id, round_id, score, correct, ms, started_at, finished_at').eq('user_id', id),
          supabase.from('arena_rewards').select('*').eq('user_id', id),
        ]
      : []),
  ]);
  // Reports of AI answers. The table may not exist on the server yet, so a failure here does not
  // stop the export.
  const reports = await supabase.from('ai_reports').select('session_id, target, message_id, reason, note, created_at').eq('user_id', id);
  const failed = [profile, lessons, sessions, messages, usage, ...arena].find((r) => r.error);
  if (failed?.error) throw failed.error;

  return JSON.stringify(
    {
      exported_at: new Date().toISOString(),
      account: { id, email: auth.user.email, created_at: auth.user.created_at, last_sign_in_at: auth.user.last_sign_in_at },
      // Age confirmation, accepted terms version, permission for the AI interview.
      confirmations: auth.user.user_metadata,
      profile: profile.data,
      lesson_progress: lessons.data,
      interview_sessions: sessions.data,
      interview_messages: messages.data,
      ai_usage: usage.data,
      ai_reports: reports.error ? [] : reports.data,
      ...(FLAGS.arena ? { arena_player: arena[0].data, arena_attempts: arena[1].data, arena_rewards: arena[2].data } : {}),
      // Functions are dropped by JSON.stringify, only the data stays.
      on_this_device: useProgress.getState(),
      note:
        'Server logs, internal interview notes and purchase records at Apple, Google and RevenueCat are not in this file. Write to us if you want a copy.',
    },
    null,
    2
  );
}

/** Lets the user save or send their data export: a file download on web, the share sheet on phones. */
export async function exportMyData() {
  const json = await collectMyData();
  const name = `financeprep-data-${new Date().toISOString().slice(0, 10)}.json`;
  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
    return;
  }
  await Share.share({ title: name, message: json });
}
