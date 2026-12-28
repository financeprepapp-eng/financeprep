import { router, useLocalSearchParams } from 'expo-router';

import { AuthForm } from '@/components/AuthForm';
import { ReceptionScreen } from '@/components/tower/Reception';
import { Button, Text } from '@/components/ui';
import { useT } from '@/i18n';
import { signUp } from '@/lib/auth';
import { replaceAll } from '@/lib/nav';
import { useProgress } from '@/store/progress';
import { colors } from '@/theme';

export default function SignUp() {
  const t = useT();
  const setGuest = useProgress((s) => s.setGuest);
  const { from, xp } = useLocalSearchParams<{ from?: string; xp?: string }>();
  const onboarding = from === 'onboarding';
  // In onboarding the paywall comes after this screen.
  const done = () =>
    onboarding ? replaceAll({ pathname: '/paywall', params: { from: 'onboarding' } }) : replaceAll('/learn');

  return (
    <ReceptionScreen
      title={t('auth.saveProgress')}
      crew="nova-happy"
      text={
        <Text color={colors.textMuted}>
          {onboarding ? t('onb.account.text', { xp: xp ?? '0' }) : t('auth.signUpText')}
        </Text>
      }>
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
    </ReceptionScreen>
  );
}
