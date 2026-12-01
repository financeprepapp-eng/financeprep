import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, TextInput, View } from 'react-native';

import { Button, Text } from '@/components/ui';
import { useT } from '@/i18n';
import { colors, radius, spacing, themed } from '@/theme';

export function AuthForm({
  submitLabel,
  onSubmit,
  children,
}: {
  submitLabel: string;
  onSubmit: (email: string, password: string) => Promise<string | void>;
  children?: React.ReactNode;
}) {
  const t = useT();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);

  const submit = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const info = await onSubmit(email, password);
      if (info) setMessage({ text: info, error: false });
    } catch (e) {
      setMessage({ text: e instanceof Error ? e.message : t('common.somethingWrong'), error: true });
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.form}>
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
      <TextInput
        style={styles.input}
        placeholder={t('auth.password')}
        placeholderTextColor={colors.textMuted}
        secureTextEntry
        autoComplete="password"
        value={password}
        onChangeText={setPassword}
      />
      {message && (
        <Text variant="small" color={message.error ? colors.danger : colors.success}>
          {message.text}
        </Text>
      )}
      <Button
        title={submitLabel}
        loading={busy}
        disabled={!email.includes('@') || password.length < 8}
        onPress={submit}
      />
      <View style={styles.extra}>{children}</View>
    </KeyboardAvoidingView>
  );
}

const styles = themed(() => StyleSheet.create({
  form: { gap: spacing.md },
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
  extra: { gap: spacing.sm },
}));
