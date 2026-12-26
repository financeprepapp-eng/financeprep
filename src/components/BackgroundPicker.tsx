import { Pressable, StyleSheet, View } from 'react-native';

import { IconBadge, Text, tap, type IconName } from '@/components/ui';
import { BACKGROUNDS, type BackgroundId } from '@/content/backgrounds';
import { useT } from '@/i18n';
import { colors, radius, spacing, themed, tint } from '@/theme';

/** Single choice of the career so far. Used in onboarding and when changing paths. */
export function BackgroundPicker({ value, onChange }: { value: BackgroundId | null; onChange: (id: BackgroundId) => void }) {
  const t = useT();
  return (
    <View accessibilityRole="radiogroup" style={styles.list}>
      {BACKGROUNDS.map((b) => {
        const on = value === b.id;
        return (
          <Pressable
            key={b.id}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            onPress={() => {
              tap();
              onChange(b.id);
            }}
            style={({ pressed }) => [
              styles.option,
              on && { borderColor: colors.primary, backgroundColor: tint(colors.primary, 0.92) },
              pressed && styles.pressed,
            ]}>
            <IconBadge name={b.icon as IconName} color={colors.primary} size={40} />
            <View style={styles.label}>
              <Text variant="bodyBold">{t(`bg.${b.id}`)}</Text>
              <Text variant="small" color={colors.textMuted}>
                {t(`bg.${b.id}.sub`)}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = themed(() => StyleSheet.create({
  list: { gap: spacing.sm },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pressed: { opacity: 0.8 },
  label: { flex: 1, gap: 2 },
}));
