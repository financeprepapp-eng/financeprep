import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AuthForm } from '@/components/AuthForm';
import { Button, Screen, Text } from '@/components/ui';
import { useT } from '@/i18n';
import { signUp } from '@/lib/auth';
import { useProgress } from '@/store/progress';
import { colors, spacing } from '@/theme';

export default function SignUp() {
  const t = useT();
  const setGuest = useProgress((s) => s.setGuest);

  return (
    <Screen style={styles.screen}>
      <View style={styles.header}>
        <Text variant="title">{t('auth.saveProgress')}</Text>
        <Text color={colors.textMuted}>
          {t('auth.signUpText')}
        </Text>
      </View>
      <AuthForm
        submitLabel={t('common.createAccount')}
        onSubmit={async (email, password) => {
          const needsConfirm = await signUp(email, password);
          if (needsConfirm) return t('auth.confirmEmail');
          setGuest(false);
          router.replace('/learn');
        }}>
        <Button title={t('common.haveAccount')} kind="ghost" onPress={() => router.push('/sign-in')} />
        <Button
          title={t('auth.continueGuest')}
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
