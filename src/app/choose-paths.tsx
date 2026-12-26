import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackgroundPicker } from '@/components/BackgroundPicker';
import { Sky, useSkyPhase } from '@/components/tower';
import { Choice } from '@/components/tower/Choice';
import { PathTower } from '@/components/tower/PathTower';
import { Button, Text, tap, type IconName } from '@/components/ui';
import { getPaths, type PathId } from '@/content';
import { useLocale, useT } from '@/i18n';
import { useAuth } from '@/lib/auth';
import { useProgress } from '@/store/progress';
import { SKY, colors, ink, pathColors, skin, spacing, themed, tint } from '@/theme';

export default function ChoosePaths() {
  const { session } = useAuth();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const phase = useSkyPhase();
  const t = useT();
  const locale = useLocale();
  const current = useProgress((s) => s.paths);
  const choosePaths = useProgress((s) => s.choosePaths);
  const background = useProgress((s) => s.plan.background ?? null);
  const setBackground = useProgress((s) => s.setBackground);
  const [career, setCareer] = useState(background);
  const [picked, setPicked] = useState<PathId[]>(current);

  const toggle = (id: PathId) => {
    tap();
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  };

  const next = () => {
    choosePaths(picked);
    setBackground(career);
    if (router.canGoBack()) router.back();
    else router.replace(session ? '/learn' : '/sign-up');
  };

  const paths = getPaths(locale);
  const small = height < 700;
  const towerW = Math.min(110, (Math.min(width, 560) - spacing.xl * 2 - spacing.lg * 2) / 3);
  // The row of towers: one step taller each, so the skyline has a shape.
  const towerH = (i: number) => (small ? 116 : 168) + [0, 36, 16][i % 3];

  return (
    <View style={styles.screen}>
      {focused && <StatusBar style={phase === 'day' ? 'dark' : 'light'} />}
      <ScrollView>
        <View style={[styles.scene, { paddingTop: insets.top + spacing.lg }]}>
          <Sky phase={phase} cityHeight={small ? 130 : 190} />
          <View style={styles.sceneText}>
            <Text variant="title" color={SKY[phase].ink}>
              {t('onboarding.title')}
            </Text>
            <Text color={SKY[phase].ink}>{t('onboarding.subtitle')}</Text>
          </View>
          {/* Tapping a tower does the same as its row below, which is the one for screen readers. */}
          <View style={styles.towers} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {paths.map((p, i) => (
              <Pressable key={p.id} accessible={false} tabIndex={-1} onPress={() => toggle(p.id)}>
                <PathTower color={pathColors[p.id]} icon={p.icon as IconName} on={picked.includes(p.id)} width={towerW} height={towerH(i)} />
              </Pressable>
            ))}
          </View>
          <View style={styles.street} />
        </View>
        <View style={styles.content}>
          {paths.map((p) => {
            const c = pathColors[p.id];
            return (
              <Choice
                key={p.id}
                role="checkbox"
                on={picked.includes(p.id)}
                color={c}
                tileStyle={[styles.tile, { borderLeftColor: c }]}
                onPress={() => toggle(p.id)}>
                <View style={styles.optionText}>
                  <Text variant="h3">{p.title}</Text>
                  <Text variant="small" color={colors.textMuted}>
                    {p.subtitle}
                  </Text>
                  {p.branches && (
                    <Text variant="caption" color={ink(c, tint(c, 0.86))} style={styles.branches}>
                      {t('onboarding.branches', { list: p.branches.map((b) => b.title).join(', ') })}
                    </Text>
                  )}
                </View>
              </Choice>
            );
          })}
          <Text variant="h2" style={styles.section}>
            {t('onb.bg.title')}
          </Text>
          <Text color={colors.textMuted}>{t('onb.bg.subtitle')}</Text>
          <BackgroundPicker value={career} onChange={setCareer} />
        </View>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
        <Button title={t('common.continue')} disabled={picked.length === 0} onPress={next} style={styles.button} />
      </View>
    </View>
  );
}

const styles = themed(() => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  scene: { overflow: 'hidden' },
  sceneText: { paddingHorizontal: spacing.xl, gap: spacing.xs, width: '100%', maxWidth: 560, alignSelf: 'center' },
  towers: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: spacing.lg, marginTop: spacing.xl },
  street: { height: 16, backgroundColor: colors.navy, borderTopWidth: 5, borderTopColor: skin.stone },
  content: { padding: spacing.xl, paddingTop: spacing.lg, gap: spacing.md, width: '100%', maxWidth: 560, alignSelf: 'center' },
  section: { marginTop: spacing.lg },
  tile: { borderLeftWidth: 10 },
  optionText: { flex: 1, gap: 2 },
  branches: { marginTop: spacing.xs },
  footer: { paddingHorizontal: spacing.xl, paddingTop: spacing.md, borderTopWidth: 2, borderTopColor: colors.border, backgroundColor: colors.surface },
  button: { width: '100%', maxWidth: 512, alignSelf: 'center' },
}));
