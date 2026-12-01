import { StyleSheet, View } from 'react-native';

import { StatPill } from '@/components/ui';
import { dayKey } from '@/lib/date';
import { dailyGoalXp, useProgress, visibleStreak } from '@/store/progress';
import { useT } from '@/i18n';
import { colors, spacing } from '@/theme';

export function StatsBar() {
  const t = useT();
  const streak = useProgress((s) => visibleStreak(s.streak));
  const xp = useProgress((s) => s.xp);
  const today = useProgress((s) => s.dailyXp[dayKey()] ?? 0);
  const goal = useProgress((s) => dailyGoalXp(s.plan.dailyLessons));
  const goalDone = today >= goal;

  return (
    <View style={styles.row}>
      <StatPill icon="flame" color={colors.streak} active={streak > 0} value={streak} label={t('stats.streak', { n: streak })} />
      <StatPill icon="flash" color={colors.xp} value={xp} label={t('stats.xp', { n: xp })} />
      <StatPill
        icon={goalDone ? 'trophy' : 'trophy-outline'}
        color={colors.warning}
        active={goalDone}
        value={`${Math.min(today, goal)}/${goal}`}
        label={t('stats.goal', { today, goal })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center' },
});
