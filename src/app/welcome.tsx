import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Sky, useSkyPhase } from '@/components/tower';
import { Entrance } from '@/components/tower/Entrance';
import { Button, FadeIn, Text } from '@/components/ui';
import { useT } from '@/i18n';
import { SKY, colors, skin, spacing, themed } from '@/theme';

// You stand on the street in front of the tower. The lights go on from the lobby upwards.
export default function Welcome() {
  const t = useT();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const phase = useSkyPhase();
  const ink = SKY[phase].ink;
  const small = height < 700;
  return (
    <View style={styles.screen}>
      {focused && <StatusBar style={phase === 'day' ? 'dark' : 'light'} />}
      <View style={styles.scene}>
        <Sky phase={phase} cityHeight={height * 0.42} />
        <View style={[styles.hero, { paddingTop: insets.top + (small ? spacing.lg : spacing.xxl) }]}>
          <Text variant="display" color={ink} numberOfLines={1} adjustsFontSizeToFit style={small ? styles.wordmarkSmall : styles.wordmark}>
            FinancePrep
          </Text>
          <Text color={ink} maxFontSizeMultiplier={1.6}>
            {t('welcome.tagline')}
          </Text>
        </View>
        <Entrance floors={height > 960 ? 5 : small ? 3 : 4} small={small} style={styles.tower} />
      </View>
      <View style={[styles.street, { paddingBottom: insets.bottom + spacing.lg }]}>
        <FadeIn delay={500} style={styles.actions}>
          <Button title={t('welcome.start')} onPress={() => router.push('/onboarding')} />
          <Button title={t('common.haveAccount')} kind="secondary" onPress={() => router.push('/sign-in')} />
        </FadeIn>
      </View>
    </View>
  );
}

const styles = themed(() => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.navy },
  scene: { flex: 1, overflow: 'hidden' },
  hero: { paddingHorizontal: spacing.xl, gap: spacing.sm, width: '100%', maxWidth: 560, alignSelf: 'center' },
  wordmark: { fontSize: 52, lineHeight: 60 },
  wordmarkSmall: { fontSize: 42, lineHeight: 48 },
  tower: { flex: 1, minHeight: 0, marginTop: spacing.lg },
  street: { paddingHorizontal: spacing.xl, paddingTop: spacing.lg, backgroundColor: colors.navy, borderTopWidth: 5, borderTopColor: skin.stone },
  actions: { gap: spacing.md, width: '100%', maxWidth: 512, alignSelf: 'center' },
}));
