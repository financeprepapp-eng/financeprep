import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { BackgroundPicker } from '@/components/BackgroundPicker';
import { Button, IconBadge, Screen, Text, tap, type IconName } from '@/components/ui';
import { getPaths, type PathId } from '@/content';
import { useLocale, useT } from '@/i18n';
import { useAuth } from '@/lib/auth';
import { useProgress } from '@/store/progress';
import { colors, pathColors, radius, shade, spacing, themed, tint } from '@/theme';

export default function ChoosePaths() {
  const { session } = useAuth();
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

  return (
    <Screen area="onboarding">
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="title">{t('onboarding.title')}</Text>
        <Text color={colors.textMuted}>{t('onboarding.subtitle')}</Text>
        <View style={styles.list}>
          {getPaths(locale).map((p) => {
            const on = picked.includes(p.id);
            const c = pathColors[p.id];
            return (
              <Pressable
                key={p.id}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                onPress={() => toggle(p.id)}
                style={({ pressed }) => [
                  styles.option,
                  on && { borderColor: c, backgroundColor: tint(c, 0.92) },
                  pressed && styles.pressed,
                ]}>
                <IconBadge name={p.icon as IconName} color={c} size={52} />
                <View style={styles.optionText}>
                  <Text variant="h3">{p.title}</Text>
                  <Text variant="small" color={colors.textMuted}>
                    {p.subtitle}
                  </Text>
                  {p.branches && (
                    <Text variant="caption" color={c} style={styles.branches}>
                      {t('onboarding.branches', { list: p.branches.map((b) => b.title).join(', ') })}
                    </Text>
                  )}
                </View>
                <Ionicons
                  name={on ? 'checkmark-circle' : 'ellipse-outline'}
                  size={26}
                  color={on ? c : colors.locked}
                />
              </Pressable>
            );
          })}
        </View>
        <Text variant="h2" style={styles.section}>
          {t('onb.bg.title')}
        </Text>
        <Text color={colors.textMuted}>{t('onb.bg.subtitle')}</Text>
        <BackgroundPicker value={career} onChange={setCareer} />
      </ScrollView>
      <View style={styles.footer}>
        <Button title={t('common.continue')} disabled={picked.length === 0} onPress={next} />
      </View>
    </Screen>
  );
}

const styles = themed(() => StyleSheet.create({
  content: { padding: spacing.xl, gap: spacing.sm },
  section: { marginTop: spacing.xl },
  list: { marginTop: spacing.lg, gap: spacing.md },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pressed: { opacity: 0.8 },
  optionText: { flex: 1, gap: 2 },
  branches: { marginTop: spacing.xs },
  footer: { padding: spacing.xl, paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface },
}));
