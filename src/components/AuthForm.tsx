import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { AgreeNotice } from '@/components/LegalLinks';
import { Button, Text } from '@/components/ui';
import { MIN_ACCOUNT_AGE } from '@/config/legal';
import { ageFromYear } from '@/lib/age';
import { useAgeSignal } from '@/lib/ageSignal';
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
  const [yearTooYoung, setTooYoung] = useState(false);
  const storeTooYoung = useAgeSignal((s) => s.state === 'young');
  const tooYoung = yearTooYoung || storeTooYoung;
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
    <View style={styles.form}>
      <Field
        label={t('common.email')}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />
      <Field
        label={t('auth.password')}
        secureTextEntry
        autoComplete={signUp ? 'new-password' : 'password'}
        value={password}
        onChangeText={setPassword}
      />
      {signUp && (
        <View style={styles.extra}>
          <Field
        label={t('auth.birthYear')}
            accessibilityHint={t('auth.birthYearHint')}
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
          {tooYoung ? (
            <Notice text={t(storeTooYoung ? 'age.store' : 'auth.tooYoung', { age: MIN_ACCOUNT_AGE })} error />
          ) : (
            <Text variant="caption" color={colors.textMuted}>
              {t('auth.birthYearHint')}
            </Text>
          )}
        </View>
      )}
      {message && (
        <Notice text={message.text} error={message.error} />
      )}
      <Button
        title={submitLabel}
        loading={busy}
        disabled={!email.includes('@') || password.length < 8 || !ageOk}
        onPress={submit}
      />
      {signUp && <AgreeNotice />}
      <View style={styles.extra}>{children}</View>
    </View>
  );
}

/** Form field with its name above it, so the name stays readable while typing. */
export function Field({ label, onFocus, onBlur, ...props }: TextInputProps & { label: string }) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.field}>
      <Text variant="small" accessible={false} style={styles.fieldLabel}>
        {label}
      </Text>
      <TextInput
        accessibilityLabel={label}
        {...props}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        style={[styles.input, focused && styles.inputOn, props.editable === false && styles.inputOff]}
      />
    </View>
  );
}

/** Result of an account action: words and an icon, not only a color. */
export function Notice({ text, error }: { text: string; error: boolean }) {
  return (
    <View accessible accessibilityLiveRegion="polite" accessibilityLabel={text} style={[styles.notice, error && styles.noticeError]}>
      <Ionicons name={error ? 'alert-circle' : 'checkmark-circle'} size={22} color={error ? colors.dangerDark : colors.successDark} />
      <Text variant="small" color={error ? colors.dangerDark : colors.successDark} style={styles.flex}>
        {text}
      </Text>
    </View>
  );
}

const styles = themed(() => StyleSheet.create({
  flex: { flex: 1 },
  form: { gap: spacing.lg },
  field: { gap: spacing.xs },
  fieldLabel: { fontWeight: '600' },
  input: {
    minHeight: 52,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.textMuted,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.lg,
    fontSize: 17,
    color: colors.text,
  },
  inputOn: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  inputOff: { opacity: 0.6 },
  extra: { gap: spacing.sm },
  notice: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.success,
    backgroundColor: colors.successSoft,
  },
  noticeError: { borderColor: colors.danger, backgroundColor: colors.dangerSoft },
}));
