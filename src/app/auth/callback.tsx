import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';

import { Button, Screen, Text } from '@/components/ui';
import { t as tr, useT } from '@/i18n';
import { supabase } from '@/lib/supabase';
import { useProgress } from '@/store/progress';
import { colors, spacing, themed } from '@/theme';

/** Landing route for email links (sign-up confirmation and password reset). */
export default function AuthCallback() {
  const t = useT();
  const params = useLocalSearchParams<{ code?: string; next?: string; error_description?: string }>();
  // Fixed text only. The link's own error text is never shown: anyone can put their own words
  // into a link (security test 2026-12-26, N6).
  const [error, setError] = useState<string | null>(params.error_description ? tr('auth.linkInvalid') : null);

  useEffect(() => {
    if (!params.code) {
      if (!params.error_description) setError(tr('auth.linkInvalid'));
      return;
    }
    supabase.auth.exchangeCodeForSession(params.code).then(({ error: e }) => {
      if (e) {
        setError(tr('auth.linkInvalid'));
        return;
      }
      useProgress.getState().setGuest(false);
      router.replace(params.next === 'reset' ? '/reset-password' : '/');
    });
  }, [params.code, params.next, params.error_description]);

  return (
    <Screen area="welcome" style={styles.screen}>
      {error ? (
        <>
          <Text variant="h2">{t('auth.linkInvalidTitle')}</Text>
          <Text color={colors.textMuted}>{error}</Text>
          <Button title={t('auth.backToSignIn')} onPress={() => router.replace('/sign-in')} />
        </>
      ) : (
        <ActivityIndicator color={colors.primary} />
      )}
    </Screen>
  );
}

const styles = themed(() => StyleSheet.create({ screen: { padding: spacing.xl, gap: spacing.md, justifyContent: 'center' } }));
