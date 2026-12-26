import { Pressable, StyleSheet, View } from 'react-native';

import { Text, tap } from '@/components/ui';
import { useT } from '@/i18n';
import { colors, minTouch, onColor, radius, spacing, themed } from '@/theme';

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
      <Text variant="overline" color={colors.textMuted} style={styles.over}>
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
              style={[styles.option, on && styles.optionOn]}>
              <Text variant="bodyBold" color={on ? onColor(colors.primary) : colors.text} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.4}>
                {x ?? t('onb.daily.off')}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </>
  );
}

const styles = themed(() => StyleSheet.create({
  over: { marginTop: spacing.md },
  row: { flexDirection: 'row', gap: spacing.sm },
  // Keys on the reception desk: a visible edge, the chosen one is filled and pressed in.
  option: {
    flex: 1,
    minHeight: minTouch + 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderRadius: radius.md,
    borderWidth: 2,
    borderBottomWidth: 5,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },
  optionOn: { backgroundColor: colors.primary, borderColor: colors.primary, borderBottomWidth: 2 },
}));
