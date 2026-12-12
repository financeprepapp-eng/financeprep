import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { Button, Screen, Text } from '@/components/ui';
import { useT } from '@/i18n';
import { updatePassword, useAuth } from '@/lib/auth';
import { colors, radius, spacing, themed } from '@/theme';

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
    <Screen area="welcome" style={styles.screen}>
      <View style={styles.header}>
        <Text variant="title">{t('auth.newPasswordTitle')}</Text>
        {!session && <Text color={colors.danger}>{t('auth.openLinkFirst')}</Text>}
      </View>
      <TextInput
        style={styles.input}
        placeholder={t('auth.newPassword')}
        placeholderTextColor={colors.textMuted}
        secureTextEntry
        autoComplete="new-password"
        value={password}
        onChangeText={setPassword}
      />
      {error && (
        <Text variant="small" color={colors.danger}>
          {error}
        </Text>
      )}
      <Button title={t('auth.savePassword')} loading={busy} disabled={!session || password.length < 8} onPress={save} />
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
