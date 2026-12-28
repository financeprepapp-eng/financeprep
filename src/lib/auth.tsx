import type { Session } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import { createContext, ReactNode, useContext, useEffect, useState } from 'react';

import { AI_CONSENT_VERSION, LEGAL_UPDATED } from '@/config/legal';
import { t } from '@/i18n';

import { useArenaLook } from '@/store/arena';
import { useProgress } from '@/store/progress';

import { setDailyReminder } from './reminders';
import { supabase } from './supabase';
import { pushProgress } from './sync';

type AuthState = { session: Session | null; loading: boolean };

const AuthContext = createContext<AuthState>({ session: null, loading: true });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ session: null, loading: true });

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setState({ session: data.session, loading: false }));
    // Offline with an expired token, the session check retries for about 30 seconds. The app
    // starts after 3 (index keeps a known account in the app); the session follows when it is there.
    const timer = setTimeout(() => setState((s) => (s.loading ? { ...s, loading: false } : s)), 3000);
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setState({ session, loading: false }));
    return () => {
      clearTimeout(timer);
      data.subscription.unsubscribe();
    };
  }, []);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}

/**
 * Where email links (confirm, password reset) send the user. Add this URL pattern to
 * Supabase > Authentication > URL Configuration > Redirect URLs (financeprep://** and exp://** for Expo Go).
 */
export function authRedirect(next?: 'reset') {
  return Linking.createURL('auth/callback', next ? { queryParams: { next } } : undefined);
}

export async function updatePassword(password: string) {
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw error;
}

export async function signIn(email: string, password: string) {
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw error;
}

/** Returns true when the user must confirm the email before signing in. */
export async function signUp(email: string, password: string): Promise<boolean> {
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    // The sign-up form only gets here after the on-device age check (16 or older). The year of
    // birth is not sent; the server stores the confirmation on the profile (handle_new_user).
    options: { emailRedirectTo: authRedirect(), data: { age_confirmed: true, terms_version: LEGAL_UPDATED } },
  });
  if (error) throw error;
  return !data.session;
}

/**
 * Signs out. The progress is saved to the account first and then removed from the device, so
 * the next person who signs in here does not inherit it. If saving fails (offline), it stays on
 * the device, tied to this account: it is uploaded at the next sign-in of the same account and
 * cleared if a different account signs in (see claimProgress).
 */
export async function signOut() {
  const { data } = await supabase.auth.getSession();
  const userId = data.session?.user.id;
  let saved = false;
  if (userId) {
    try {
      await pushProgress(userId);
      saved = true;
    } catch {
      // Kept locally, see above.
    }
  }
  // Offline, the server cannot be told; the session is then removed from this device only.
  const { error } = await supabase.auth.signOut();
  if (error) await supabase.auth.signOut({ scope: 'local' });
  useArenaLook.getState().setFlame(null);
  if (saved) useProgress.getState().reset();
  else if (userId) useProgress.setState({ signedOut: true });
}

export async function resetPassword(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: authRedirect('reset') });
  if (error) throw error;
}

/** True when this user allowed sending interview answers to the AI provider (current version of the text). */
export const hasAiConsent = (session: Session | null) => session?.user.user_metadata?.ai_consent_version === AI_CONSENT_VERSION;

/**
 * Stores or withdraws the permission for the AI interview on the account, so it counts on every
 * device and is part of the data export. The session updates itself (USER_UPDATED).
 */
export async function setAiConsent(on: boolean) {
  const { error } = await supabase.auth.updateUser({
    data: { ai_consent_version: on ? AI_CONSENT_VERSION : null, ai_consent_at: on ? new Date().toISOString() : null },
  });
  if (error) throw error;
}

/** Permanently deletes the account and all server data, then signs out. */
export async function deleteAccount() {
  const { error } = await supabase.functions.invoke('delete-account', { method: 'POST' });
  if (error) throw new Error(t('profile.deleteFailed'));
  await supabase.auth.signOut();
  useArenaLook.getState().setFlame(null);
  useProgress.getState().reset();
  await setDailyReminder(null);
}
