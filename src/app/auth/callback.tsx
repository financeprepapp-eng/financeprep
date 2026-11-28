import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';

import { Button, Screen, Text } from '@/components/ui';
import { supabase } from '@/lib/supabase';
import { useProgress } from '@/store/progress';
import { colors, spacing } from '@/theme';

/** Landing route for email links (sign-up confirmation and password reset). */
export default function AuthCallback() {
  const params = useLocalSearchParams<{ code?: string; next?: string; error_description?: string }>();
  const [error, setError] = useState<string | null>(params.error_description ?? null);

  useEffect(() => {
    if (!params.code) {
      if (!params.error_description) setError('This link is invalid or has expired.');
      return;
    }
    supabase.auth.exchangeCodeForSession(params.code).then(({ error: e }) => {
      if (e) {
        setError(e.message);
        return;
      }
      useProgress.getState().setGuest(false);
      router.replace(params.next === 'reset' ? '/reset-password' : '/');
    });
  }, [params.code, params.next, params.error_description]);

  return (
    <Screen style={styles.screen}>
      {error ? (
        <>
          <Text variant="h2">Link not valid</Text>
          <Text color={colors.textMuted}>{error}</Text>
          <Button title="Back to sign in" onPress={() => router.replace('/sign-in')} />
        </>
      ) : (
        <ActivityIndicator color={colors.primary} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({ screen: { padding: spacing.xl, gap: spacing.md, justifyContent: 'center' } });
