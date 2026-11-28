import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AuthForm } from '@/components/AuthForm';
import { Button, Screen, Text } from '@/components/ui';
import { signUp } from '@/lib/auth';
import { useProgress } from '@/store/progress';
import { colors, spacing } from '@/theme';

export default function SignUp() {
  const setGuest = useProgress((s) => s.setGuest);

  return (
    <Screen style={styles.screen}>
      <View style={styles.header}>
        <Text variant="title">Save your progress</Text>
        <Text color={colors.textMuted}>
          Create a free account to keep your streak on every device and to use the AI recruiter.
        </Text>
      </View>
      <AuthForm
        submitLabel="Create account"
        onSubmit={async (email, password) => {
          const needsConfirm = await signUp(email, password);
          if (needsConfirm) return 'Check your inbox to confirm your email, then sign in.';
          setGuest(false);
          router.replace('/learn');
        }}>
        <Button title="I already have an account" kind="ghost" onPress={() => router.push('/sign-in')} />
        <Button
          title="Continue without account"
          kind="ghost"
          color={colors.textMuted}
          onPress={() => {
            setGuest(true);
            router.replace('/learn');
          }}
        />
      </AuthForm>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { padding: spacing.xl, gap: spacing.xl },
  header: { gap: spacing.sm, marginTop: spacing.xl },
});
