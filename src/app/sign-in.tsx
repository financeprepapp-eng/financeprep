import { router } from 'expo-router';

import { AuthForm } from '@/components/AuthForm';
import { ReceptionScreen } from '@/components/tower/Reception';
import { Button, Text } from '@/components/ui';
import { useT } from '@/i18n';
import { signIn } from '@/lib/auth';
import { goBack, replaceAll } from '@/lib/nav';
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
          if (data.user) {
            const id = data.user.id;
            const pulled = await pullProgress(id)
              .catch(() => pullProgress(id))
              .then(() => true, () => false);
            // Without the account's progress an existing user would be sent through onboarding again.
            if (!pulled && !useProgress.getState().onboarded) throw new Error(t('common.offline'));
          }
          useProgress.getState().setGuest(false);
          replaceAll(useProgress.getState().onboarded ? '/learn' : '/onboarding');
        }}>
        <Button title={t('auth.forgot')} kind="ghost" onPress={() => router.push('/forgot-password')} />
        <Button title={t('common.back')} kind="ghost" color={colors.textMuted} onPress={() => goBack('/')} />
      </AuthForm>
    </ReceptionScreen>
  );
}
