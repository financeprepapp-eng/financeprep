import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button, FadeIn, PopIn, Screen, Text, type IconName } from '@/components/ui';
import { useT, type MessageKey } from '@/i18n';
import { colors, pathColors, radius, shade, shadow, spacing } from '@/theme';

const FEATURES: { icon: IconName; color: string; text: MessageKey }[] = [
  { icon: 'flash', color: colors.xp, text: 'welcome.feature1' },
  { icon: 'flame', color: colors.streak, text: 'welcome.feature2' },
  { icon: 'chatbubbles', color: pathColors.ib, text: 'welcome.feature3' },
];

export default function Welcome() {
  const t = useT();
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
            {t('welcome.tagline')}
          </Text>
        </FadeIn>
        <View style={styles.features}>
          {FEATURES.map((f, i) => (
            <FadeIn key={f.icon} delay={300 + i * 90} style={styles.feature}>
              <View style={[styles.featureIcon, { backgroundColor: f.color }]}>
                <Ionicons name={f.icon} size={18} color={colors.white} />
              </View>
              <Text variant="small" style={styles.flex}>
                {t(f.text)}
              </Text>
            </FadeIn>
          ))}
        </View>
      </View>
      <FadeIn delay={550} style={styles.actions}>
        <Button title={t('welcome.start')} onPress={() => router.push('/onboarding')} />
        <Button title={t('common.haveAccount')} kind="ghost" onPress={() => router.push('/sign-in')} />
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
