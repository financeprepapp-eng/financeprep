import { router } from 'expo-router';
import { StyleSheet } from 'react-native';

import { Button, Screen, Text } from '@/components/ui';
import { colors, spacing } from '@/theme';

export default function Paywall() {
  return (
    <Screen style={styles.screen}>
      <Text variant="title">FinancePrep Premium</Text>
      <Text color={colors.textMuted}>Coming soon.</Text>
      <Button title="Close" kind="secondary" onPress={() => router.back()} />
    </Screen>
  );
}

const styles = StyleSheet.create({ screen: { padding: spacing.xl, gap: spacing.md } });
