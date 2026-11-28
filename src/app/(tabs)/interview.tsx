import { StyleSheet } from 'react-native';

import { Screen, Text } from '@/components/ui';
import { colors, spacing } from '@/theme';

export default function Interview() {
  return (
    <Screen edges={['top']} style={styles.screen}>
      <Text variant="title">AI recruiter</Text>
      <Text color={colors.textMuted}>Mock interviews are coming soon.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({ screen: { padding: spacing.lg, gap: spacing.sm } });
