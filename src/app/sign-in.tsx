import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AuthForm } from '@/components/AuthForm';
import { Button, Screen, Text } from '@/components/ui';
import { signIn } from '@/lib/auth';
import { pullProgress } from '@/lib/sync';
import { supabase } from '@/lib/supabase';
import { useProgress } from '@/store/progress';
import { colors, spacing } from '@/theme';

export default function SignIn() {
  return (
    <Screen style={styles.screen}>
      <View style={styles.header}>
        <Text variant="title">Welcome back</Text>
        <Text color={colors.textMuted}>Sign in to continue where you left off.</Text>
      </View>
      <AuthForm
        submitLabel="Sign in"
        onSubmit={async (email, password) => {
          await signIn(email, password);
          const { data } = await supabase.auth.getUser();
          if (data.user) await pullProgress(data.user.id).catch(() => {});
          useProgress.getState().setGuest(false);
          router.replace(useProgress.getState().onboarded ? '/learn' : '/onboarding');
        }}>
        <Button title="Forgot password?" kind="ghost" onPress={() => router.push('/forgot-password')} />
        <Button title="Back" kind="ghost" color={colors.textMuted} onPress={() => router.back()} />
      </AuthForm>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { padding: spacing.xl, gap: spacing.xl },
  header: { gap: spacing.sm, marginTop: spacing.xl },
});
