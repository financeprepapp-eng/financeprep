import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button, Screen, Text } from '@/components/ui';
import { colors, radius, spacing } from '@/theme';

export default function Welcome() {
  return (
    <Screen style={styles.screen}>
      <View style={styles.hero}>
        <View style={styles.logo}>
          <Ionicons name="stats-chart" size={44} color={colors.white} />
        </View>
        <Text variant="title" style={styles.center}>
          FinancePrep
        </Text>
        <Text color={colors.textMuted} style={styles.center}>
          Learn high finance in five minutes a day. From the basics to your first interview.
        </Text>
      </View>
      <View style={styles.actions}>
        <Button title="Get started" onPress={() => router.push('/onboarding')} />
        <Button title="I already have an account" kind="ghost" onPress={() => router.push('/sign-in')} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { padding: spacing.xl, justifyContent: 'space-between' },
  hero: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.lg },
  logo: {
    width: 96,
    height: 96,
    borderRadius: radius.xl,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: { textAlign: 'center' },
  actions: { gap: spacing.md },
});
