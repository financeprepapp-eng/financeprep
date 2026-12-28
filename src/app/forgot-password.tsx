import { useState } from 'react';

import { Field, Notice } from '@/components/AuthForm';
import { ReceptionScreen } from '@/components/tower/Reception';
import { Button, Text } from '@/components/ui';
import { useT } from '@/i18n';
import { resetPassword } from '@/lib/auth';
import { goBack } from '@/lib/nav';
import { colors } from '@/theme';

export default function ForgotPassword() {
  const t = useT();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);

  const send = async () => {
    setBusy(true);
    setMessage(null);
    try {
      await resetPassword(email);
      setMessage({ text: t('auth.resetSent'), error: false });
    } catch (e) {
      setMessage({ text: e instanceof Error ? e.message : t('common.somethingWrong'), error: true });
    } finally {
      setBusy(false);
    }
  };

  return (
    <ReceptionScreen
      title={t('auth.resetTitle')}
      crew="nova-think"
      text={<Text color={colors.textMuted}>{t('auth.resetText')}</Text>}>
      <Field
        label={t('common.email')}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />
      {message && <Notice text={message.text} error={message.error} />}
      <Button title={t('auth.sendLink')} loading={busy} disabled={!email.includes('@')} onPress={send} />
      <Button title={t('common.back')} kind="ghost" onPress={() => goBack('/sign-in')} />
    </ReceptionScreen>
  );
}
