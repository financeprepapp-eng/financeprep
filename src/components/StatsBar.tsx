import { StyleSheet, View } from 'react-native';

import { StatPill } from '@/components/ui';
import { dayKey } from '@/lib/date';
import { DAILY_GOAL_XP, useProgress, visibleStreak } from '@/store/progress';
import { colors, spacing } from '@/theme';

export function StatsBar() {
  const streak = useProgress((s) => visibleStreak(s.streak));
  const xp = useProgress((s) => s.xp);
  const today = useProgress((s) => s.dailyXp[dayKey()] ?? 0);
  const goalDone = today >= DAILY_GOAL_XP;

  return (
    <View style={styles.row}>
      <StatPill icon="flame" color={colors.streak} active={streak > 0} value={streak} label={`${streak} day streak`} />
      <StatPill icon="flash" color={colors.xp} value={xp} label={`${xp} XP total`} />
      <StatPill
        icon={goalDone ? 'trophy' : 'trophy-outline'}
        color={colors.warning}
        active={goalDone}
        value={`${Math.min(today, DAILY_GOAL_XP)}/${DAILY_GOAL_XP}`}
        label={`Daily goal ${today} of ${DAILY_GOAL_XP} XP`}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center' },
});
