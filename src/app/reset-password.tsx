import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { Button, Screen, Text } from '@/components/ui';
import { updatePassword, useAuth } from '@/lib/auth';
import { colors, radius, spacing } from '@/theme';

export default function ResetPassword() {
  const { session } = useAuth();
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
      setError(e instanceof Error ? e.message : 'Something went wrong');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen style={styles.screen}>
      <View style={styles.header}>
        <Text variant="title">Set a new password</Text>
        {!session && <Text color={colors.danger}>Open the reset link from your email first.</Text>}
      </View>
      <TextInput
        style={styles.input}
        placeholder="New password (min. 8 characters)"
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
      <Button title="Save password" loading={busy} disabled={!session || password.length < 8} onPress={save} />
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
