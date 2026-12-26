import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { StatPill } from '@/components/ui';
import { dayKey } from '@/lib/date';
import { lessonsToday, useProgress, visibleStreak } from '@/store/progress';
import { useT } from '@/i18n';
import { colors, spacing, themed } from '@/theme';

export function StatsBar() {
  const t = useT();
  const streak = useProgress((s) => visibleStreak(s.streak));
  const xp = useProgress((s) => s.xp);
  // The daily goal counts finished lessons (review sessions included), matching the plan.
  const today = useProgress((s) => lessonsToday(s.lessonsDone ?? {}, s.completed, dayKey(), (iso) => dayKey(new Date(iso))));
  const goal = useProgress((s) => s.plan.dailyLessons || 1);
  const goalDone = today >= goal;

  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${t('stats.streak', { n: streak })}. ${t('streak.open')}`}
        hitSlop={{ top: 8, bottom: 8 }}
        onPress={() => router.push('/streak')}>
        <StatPill icon="flame" color={colors.streak} active={streak > 0} value={streak} label={t('stats.streak', { n: streak })} />
      </Pressable>
      <StatPill icon="flash" color={colors.xp} value={xp} label={t('stats.xp', { n: xp })} />
      <StatPill
        icon={goalDone ? 'trophy' : 'trophy-outline'}
        color={colors.warning}
        active={goalDone}
        value={`${Math.min(today, goal)}/${goal}`}
        label={t('stats.lessonGoal', { today, goal })}
      />
    </View>
  );
}

const styles = themed(() => StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center' },
}));
