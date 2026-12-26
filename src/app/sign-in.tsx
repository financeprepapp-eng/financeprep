import { router } from 'expo-router';

import { AuthForm } from '@/components/AuthForm';
import { ReceptionScreen } from '@/components/tower/Reception';
import { Button, Text } from '@/components/ui';
import { useT } from '@/i18n';
import { signIn } from '@/lib/auth';
import { pullProgress } from '@/lib/sync';
import { supabase } from '@/lib/supabase';
import { useProgress } from '@/store/progress';
import { colors } from '@/theme';

export default function SignIn() {
  const t = useT();
  return (
    <ReceptionScreen
      title={t('auth.welcomeBack')}
      crew="nova-happy"
      text={<Text color={colors.textMuted}>{t('auth.signInText')}</Text>}>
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
    </ReceptionScreen>
  );
}
