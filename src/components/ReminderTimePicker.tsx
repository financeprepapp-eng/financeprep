import { Pressable, StyleSheet, View } from 'react-native';

import { Text, tap } from '@/components/ui';
import { useT } from '@/i18n';
import { colors, radius, spacing, themed, tint } from '@/theme';

const TIMES = ['08:00', '12:00', '19:00'];

export type ReminderTimePickerProps = {
  /** "HH:MM", or null for no reminder. */
  value: string | null;
  onChange: (time: string | null) => void;
};

/** Preset times plus "Off". iOS uses the system time wheel instead (ReminderTimePicker.ios.tsx). */
export function ReminderTimePicker({ value, onChange }: ReminderTimePickerProps) {
  const t = useT();
  return (
    <>
      <Text variant="overline" color={colors.textMuted}>
        {t('onb.daily.remind')}
      </Text>
      <View style={styles.row}>
        {[...TIMES, null].map((x) => {
          const on = value === x;
          return (
            <Pressable
              key={x ?? 'off'}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              onPress={() => {
                tap();
                onChange(x);
              }}
              style={[styles.option, on && { borderColor: colors.primary, backgroundColor: tint(colors.primary, 0.92) }]}>
              <Text variant="bodyBold">{x ?? t('onb.daily.off')}</Text>
            </Pressable>
          );
        })}
      </View>
    </>
  );
}

const styles = themed(() => StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm, alignSelf: 'stretch' },
  option: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
}));
