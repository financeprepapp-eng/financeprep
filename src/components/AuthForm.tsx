import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, TextInput, View } from 'react-native';

import { AgreeNotice } from '@/components/LegalLinks';
import { Button, Text } from '@/components/ui';
import { MIN_ACCOUNT_AGE } from '@/config/legal';
import { ageFromYear } from '@/lib/age';
import { useT } from '@/i18n';
import { colors, radius, spacing, themed } from '@/theme';

export function AuthForm({
  submitLabel,
  onSubmit,
  signUp = false,
  children,
}: {
  submitLabel: string;
  /** Sign-up mode: asks for the year of birth (minimum age check, never stored) and shows the terms notice. */
  signUp?: boolean;
  onSubmit: (email: string, password: string) => Promise<string | void>;
  children?: React.ReactNode;
}) {
  const t = useT();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [birthYear, setBirthYear] = useState('');
  const [busy, setBusy] = useState(false);
  const age = ageFromYear(birthYear);
  // Once someone enters an age below the minimum, the form stays blocked on this screen,
  // so the check cannot be passed by simply trying another year.
  const [tooYoung, setTooYoung] = useState(false);
  const ageOk = !signUp || (age !== null && age >= MIN_ACCOUNT_AGE && !tooYoung);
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
        accessibilityLabel={t('common.email')}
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
        accessibilityLabel={t('auth.password')}
        placeholderTextColor={colors.textMuted}
        secureTextEntry
        autoComplete={signUp ? 'new-password' : 'password'}
        value={password}
        onChangeText={setPassword}
      />
      {signUp && (
        <View style={styles.extra}>
          <TextInput
            style={styles.input}
            placeholder={t('auth.birthYear')}
            accessibilityLabel={t('auth.birthYear')}
            accessibilityHint={t('auth.birthYearHint')}
            placeholderTextColor={colors.textMuted}
            keyboardType="number-pad"
            maxLength={4}
            editable={!tooYoung}
            value={birthYear}
            onChangeText={(v) => {
              const year = v.replace(/[^0-9]/g, '');
              setBirthYear(year);
              const a = ageFromYear(year);
              if (a !== null && a < MIN_ACCOUNT_AGE) setTooYoung(true);
            }}
          />
          <Text variant="caption" color={tooYoung ? colors.danger : colors.textMuted}>
            {tooYoung ? t('auth.tooYoung', { age: MIN_ACCOUNT_AGE }) : t('auth.birthYearHint')}
          </Text>
        </View>
      )}
      {message && (
        <Text variant="small" color={message.error ? colors.danger : colors.success}>
          {message.text}
        </Text>
      )}
      <Button
        title={submitLabel}
        loading={busy}
        disabled={!email.includes('@') || password.length < 8 || !ageOk}
        onPress={submit}
      />
      {signUp && <AgreeNotice />}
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
