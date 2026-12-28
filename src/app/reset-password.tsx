import { router } from 'expo-router';
import { useState } from 'react';

import { Field, Notice } from '@/components/AuthForm';
import { ReceptionScreen } from '@/components/tower/Reception';
import { Button } from '@/components/ui';
import { useT } from '@/i18n';
import { updatePassword, useAuth } from '@/lib/auth';

export default function ResetPassword() {
  const { session } = useAuth();
  const t = useT();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      await updatePassword(password);
      router.replace('/');
    } catch (e) {
      setError(e instanceof Error ? e.message : t('common.somethingWrong'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ReceptionScreen
      title={t('auth.newPasswordTitle')}
      crew="nova-happy"
      text={!session && <Notice text={t('auth.openLinkFirst')} error />}>
      <Field
        label={t('auth.newPassword')}
        secureTextEntry
        autoComplete="new-password"
        value={password}
        onChangeText={setPassword}
      />
      {error && <Notice text={error} error />}
      <Button title={t('auth.savePassword')} loading={busy} disabled={!session || password.length < 8} onPress={save} />
      <Button title={t('common.cancel')} kind="ghost" onPress={() => router.replace('/')} />
    </ReceptionScreen>
  );
}
