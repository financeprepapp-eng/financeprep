import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AuthForm } from '@/components/AuthForm';
import { Button, Screen, Text } from '@/components/ui';
import { useT } from '@/i18n';
import { signUp } from '@/lib/auth';
import { useProgress } from '@/store/progress';
import { colors, spacing, themed } from '@/theme';

export default function SignUp() {
  const t = useT();
  const setGuest = useProgress((s) => s.setGuest);
  const { from, xp } = useLocalSearchParams<{ from?: string; xp?: string }>();
  const onboarding = from === 'onboarding';
  // In onboarding the paywall comes after this screen.
  const done = () =>
    onboarding ? router.replace({ pathname: '/paywall', params: { from: 'onboarding' } }) : router.replace('/learn');

  return (
    <Screen area="welcome" style={styles.screen}>
      <View style={styles.header}>
        <Text variant="title">{t('auth.saveProgress')}</Text>
        <Text color={colors.textMuted}>
          {onboarding ? t('onb.account.text', { xp: xp ?? '0' }) : t('auth.signUpText')}
        </Text>
      </View>
      <AuthForm
        submitLabel={t('common.createAccount')}
        signUp
        onSubmit={async (email, password) => {
          const needsConfirm = await signUp(email, password);
          if (needsConfirm) return t('auth.confirmEmail');
          setGuest(false);
          done();
        }}>
        <Button title={t('common.haveAccount')} kind="ghost" onPress={() => router.push('/sign-in')} />
        <Button
          title={onboarding ? t('onb.account.later') : t('auth.continueGuest')}
          kind="ghost"
          color={colors.textMuted}
          onPress={() => {
            setGuest(true);
            done();
          }}
        />
      </AuthForm>
    </Screen>
  );
}

const styles = themed(() => StyleSheet.create({
  screen: { padding: spacing.xl, gap: spacing.xl },
  header: { gap: spacing.sm, marginTop: spacing.xl },
}));
