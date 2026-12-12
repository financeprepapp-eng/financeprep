import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AuthForm } from '@/components/AuthForm';
import { Button, Screen, Text } from '@/components/ui';
import { useT } from '@/i18n';
import { signIn } from '@/lib/auth';
import { pullProgress } from '@/lib/sync';
import { supabase } from '@/lib/supabase';
import { useProgress } from '@/store/progress';
import { colors, spacing, themed } from '@/theme';

export default function SignIn() {
  const t = useT();
  return (
    <Screen area="welcome" style={styles.screen}>
      <View style={styles.header}>
        <Text variant="title">{t('auth.welcomeBack')}</Text>
        <Text color={colors.textMuted}>{t('auth.signInText')}</Text>
      </View>
      <AuthForm
        submitLabel={t('common.signIn')}
        onSubmit={async (email, password) => {
          await signIn(email, password);
          const { data } = await supabase.auth.getUser();
          if (data.user) await pullProgress(data.user.id).catch(() => {});
          useProgress.getState().setGuest(false);
          router.replace(useProgress.getState().onboarded ? '/learn' : '/onboarding');
        }}>
        <Button title={t('auth.forgot')} kind="ghost" onPress={() => router.push('/forgot-password')} />
        <Button title={t('common.back')} kind="ghost" color={colors.textMuted} onPress={() => router.back()} />
      </AuthForm>
    </Screen>
  );
}

const styles = themed(() => StyleSheet.create({
  screen: { padding: spacing.xl, gap: spacing.xl },
  header: { gap: spacing.sm, marginTop: spacing.xl },
}));
