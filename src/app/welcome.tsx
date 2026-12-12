import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { horizonColors, HorizonGlow } from '@/components/HorizonGlow';
import { FadeIn, Screen, Text, tap } from '@/components/ui';
import { useT } from '@/i18n';
import { radius, spacing } from '@/theme';

// Clean, dark first screen: real artwork, one line of copy, two clear actions.
export default function Welcome() {
  const t = useT();
  const { height } = useWindowDimensions();
  const { top, bottom } = horizonColors();
  return (
    <Screen
      glow={false}
      style={[styles.screen, { backgroundColor: bottom, backgroundImage: `linear-gradient(180deg, ${top} 0%, ${bottom} 70%)` }]}>
      <StatusBar style="light" />
      <HorizonGlow height={Math.min(560, height * 0.62)} />
      <View style={styles.hero}>
        <FadeIn delay={500} style={styles.brand}>
          <View style={styles.mark}>
            <Ionicons name="stats-chart" size={18} color={horizonColors().bottom} />
          </View>
          <Text variant="title" color="#FFFFFF" style={styles.wordmark}>
            FinancePrep
          </Text>
        </FadeIn>
        <FadeIn delay={650}>
          <Text color="rgba(255,255,255,0.62)" style={styles.tagline}>
            {t('welcome.tagline')}
          </Text>
        </FadeIn>
      </View>
      <FadeIn delay={800} style={styles.actions}>
        <Pill label={t('welcome.start')} solid onPress={() => router.push('/onboarding')} />
        <Pill label={t('common.haveAccount')} onPress={() => router.push('/sign-in')} />
      </FadeIn>
    </Screen>
  );
}

function Pill({ label, solid, onPress }: { label: string; solid?: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [
        styles.pill,
        solid ? styles.pillSolid : styles.pillGhost,
        { opacity: pressed ? 0.8 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] },
      ]}>
      <Text variant="bodyBold" color={solid ? horizonColors().bottom : '#FFFFFF'}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { padding: spacing.xl, justifyContent: 'space-between' },
  hero: { flex: 1, justifyContent: 'center', paddingTop: '30%', alignItems: 'center', gap: spacing.md, paddingBottom: spacing.xxl },
  brand: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  mark: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordmark: { letterSpacing: -0.3 },
  tagline: { textAlign: 'center', maxWidth: 320 },
  actions: { gap: spacing.sm },
  pill: { minHeight: 52, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.xl },
  pillSolid: { backgroundColor: '#FFFFFF' },
  pillGhost: { backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
});
