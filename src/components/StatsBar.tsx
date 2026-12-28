import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text, tap, type IconName } from '@/components/ui';
import { dayKey } from '@/lib/date';
import { useToday } from '@/lib/today';
import { lessonsToday, useProgress, visibleStreak } from '@/store/progress';
import { useT } from '@/i18n';
import { LAMP, minTouch, radius, skin, spacing, themed } from '@/theme';

/** Three metal plates for the steel header: streak, XP, goal of the day. */
export function StatsBar() {
  const t = useT();
  const day = useToday();
  const streak = useProgress((s) => visibleStreak(s.streak, day));
  const xp = useProgress((s) => s.xp);
  // The daily goal counts finished lessons (review sessions included), matching the plan.
  const today = useProgress((s) => lessonsToday(s.lessonsDone ?? {}, s.completed, day, (iso) => dayKey(new Date(iso))));
  const goal = useProgress((s) => s.plan.dailyLessons || 1);
  const goalDone = today >= goal;

  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${t('stats.streak', { n: streak })}. ${t('streak.open')}`}
        onPress={() => {
          tap();
          router.push('/streak');
        }}
        style={({ pressed }) => [styles.plate, styles.key, pressed && styles.pressed]}>
        <Value icon="flame" value={streak} lit={streak > 0} />
      </Pressable>
      <View accessible accessibilityLabel={t('stats.xp', { n: xp })} style={styles.plate}>
        <Value icon="flash" value={xp} />
      </View>
      <View accessible accessibilityLabel={t('stats.lessonGoal', { today, goal })} style={styles.plate}>
        <Value icon={goalDone ? 'trophy' : 'trophy-outline'} value={`${Math.min(today, goal)}/${goal}`} lit={goalDone} />
      </View>
    </View>
  );
}

/** Lamp light only for what is reached. */
function Value({ icon, value, lit }: { icon: IconName; value: string | number; lit?: boolean }) {
  return (
    <>
      <Ionicons name={icon} size={17} color={lit ? LAMP : '#FFFFFF'} />
      <Text variant="bodyBold" color="#FFFFFF" numberOfLines={1} maxFontSizeMultiplier={1.3} style={styles.value}>
        {value}
      </Text>
    </>
  );
}

const styles = themed(() => StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm },
  plate: {
    flex: 1,
    minHeight: minTouch,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.sm,
    backgroundColor: skin.steelSoft,
  },
  // The streak plate can be pressed, so it has a visible edge like every key.
  key: { borderBottomWidth: 3, borderBottomColor: skin.stone },
  pressed: { opacity: 0.8, transform: [{ translateY: 2 }] },
  value: { flexShrink: 1, fontVariant: ['tabular-nums'] },
}));
