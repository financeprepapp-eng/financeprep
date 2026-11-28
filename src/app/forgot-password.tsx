import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { Button, Screen, Text } from '@/components/ui';
import { resetPassword } from '@/lib/auth';
import { colors, radius, spacing } from '@/theme';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);

  const send = async () => {
    setBusy(true);
    setMessage(null);
    try {
      await resetPassword(email);
      setMessage({ text: 'If an account exists, we sent you a reset link.', error: false });
    } catch (e) {
      setMessage({ text: e instanceof Error ? e.message : 'Something went wrong', error: true });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen style={styles.screen}>
      <View style={styles.header}>
        <Text variant="title">Reset password</Text>
        <Text color={colors.textMuted}>We will email you a link to set a new password.</Text>
      </View>
      <TextInput
        style={styles.input}
        placeholder="Email"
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
      <Button title="Send link" loading={busy} disabled={!email.includes('@')} onPress={send} />
      <Button title="Back" kind="ghost" onPress={() => router.back()} />
    </Screen>
  );
}


const styles = StyleSheet.create({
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
});
