import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button, FadeIn, PopIn, Screen, Text, type IconName } from '@/components/ui';
import { colors, pathColors, radius, shade, shadow, spacing } from '@/theme';

const FEATURES: { icon: IconName; color: string; text: string }[] = [
  { icon: 'flash', color: colors.xp, text: '5-minute lessons with instant feedback' },
  { icon: 'flame', color: colors.streak, text: 'Streaks and XP keep you on track' },
  { icon: 'chatbubbles', color: pathColors.ib, text: 'Mock interviews with an AI recruiter' },
];

export default function Welcome() {
  return (
    <Screen style={styles.screen}>
      <View style={styles.hero}>
        <PopIn>
          <View style={styles.logoHalo}>
            <View style={styles.logo}>
              <Ionicons name="stats-chart" size={48} color={colors.white} />
            </View>
          </View>
        </PopIn>
        <FadeIn delay={150} style={styles.heroText}>
          <Text variant="display" style={styles.center}>
            FinancePrep
          </Text>
          <Text color={colors.textMuted} style={styles.center}>
            Learn high finance in five minutes a day. From the basics to your first interview.
          </Text>
        </FadeIn>
        <View style={styles.features}>
          {FEATURES.map((f, i) => (
            <FadeIn key={f.icon} delay={300 + i * 90} style={styles.feature}>
              <View style={[styles.featureIcon, { backgroundColor: f.color }]}>
                <Ionicons name={f.icon} size={18} color={colors.white} />
              </View>
              <Text variant="small" style={styles.flex}>
                {f.text}
              </Text>
            </FadeIn>
          ))}
        </View>
      </View>
      <FadeIn delay={550} style={styles.actions}>
        <Button title="Get started" onPress={() => router.push('/onboarding')} />
        <Button title="I already have an account" kind="ghost" onPress={() => router.push('/sign-in')} />
      </FadeIn>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { padding: spacing.xl, justifyContent: 'space-between' },
  flex: { flex: 1 },
  hero: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.xl },
  heroText: { gap: spacing.sm, alignItems: 'center' },
  logoHalo: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 100,
    height: 100,
    borderRadius: 30,
    backgroundColor: colors.primary,
    borderBottomWidth: 7,
    borderBottomColor: shade(colors.primary),
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow(2, colors.primary),
  },
  center: { textAlign: 'center' },
  features: { alignSelf: 'stretch', gap: spacing.sm },
  feature: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  featureIcon: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  actions: { gap: spacing.sm },
});
