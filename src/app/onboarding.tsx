import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Button, IconBadge, Screen, Text, tap, type IconName } from '@/components/ui';
import { getPaths, type PathId } from '@/content';
import { useLocale, useT } from '@/i18n';
import { useAuth } from '@/lib/auth';
import { useProgress } from '@/store/progress';
import { colors, pathColors, radius, shade, spacing, tint } from '@/theme';

export default function Onboarding() {
  const { session } = useAuth();
  const t = useT();
  const locale = useLocale();
  const current = useProgress((s) => s.paths);
  const choosePaths = useProgress((s) => s.choosePaths);
  const [picked, setPicked] = useState<PathId[]>(current);

  const toggle = (id: PathId) => {
    tap();
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  };

  const next = () => {
    choosePaths(picked);
    router.replace(session ? '/learn' : '/sign-up');
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="overline" color={colors.primary}>
          {t('onboarding.step')}
        </Text>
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
                  on && { borderColor: c, borderBottomColor: shade(c), backgroundColor: tint(c, 0.92) },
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
      </ScrollView>
      <View style={styles.footer}>
        <Button title={t('common.continue')} disabled={picked.length === 0} onPress={next} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.xl, gap: spacing.sm },
  list: { marginTop: spacing.lg, gap: spacing.md },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.xl,
    borderWidth: 2,
    borderBottomWidth: 5,
    borderColor: colors.border,
    borderBottomColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },
  pressed: { borderBottomWidth: 2, marginTop: 3 },
  optionText: { flex: 1, gap: 2 },
  branches: { marginTop: spacing.xs },
  footer: { padding: spacing.xl, paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface },
});
