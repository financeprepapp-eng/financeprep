import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { Button, Screen, Text } from '@/components/ui';
import { useT } from '@/i18n';
import { resetPassword } from '@/lib/auth';
import { colors, radius, spacing, themed } from '@/theme';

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
    <Screen area="welcome" style={styles.screen}>
      <View style={styles.header}>
        <Text variant="title">{t('auth.resetTitle')}</Text>
        <Text color={colors.textMuted}>{t('auth.resetText')}</Text>
      </View>
      <TextInput
        style={styles.input}
        placeholder={t('common.email')}
        placeholderTextColor={colors.textMuted}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />
      {message && (
        <Text variant="small" color={message.error ? colors.danger : colors.success}>
          {message.text}
        </Text>
      )}
      <Button title={t('auth.sendLink')} loading={busy} disabled={!email.includes('@')} onPress={send} />
      <Button title={t('common.back')} kind="ghost" onPress={() => router.back()} />
    </Screen>
  );
}


const styles = themed(() => StyleSheet.create({
  screen: { padding: spacing.xl, gap: spacing.md },
  header: { gap: spacing.sm, marginTop: spacing.xl, marginBottom: spacing.md },
  input: {
    minHeight: 52,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.lg,
    fontSize: 16,
    color: colors.text,
  },
}));
