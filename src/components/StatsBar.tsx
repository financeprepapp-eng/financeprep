import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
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
      <View style={styles.stat} accessibilityLabel={`${streak} day streak`}>
        <Ionicons name="flame" size={20} color={streak > 0 ? colors.streak : colors.locked} />
        <Text variant="bodyBold" color={streak > 0 ? colors.streak : colors.textMuted}>
          {streak}
        </Text>
      </View>
      <View style={styles.stat} accessibilityLabel={`${xp} XP total`}>
        <Ionicons name="flash" size={20} color={colors.xp} />
        <Text variant="bodyBold" color={colors.xp}>
          {xp}
        </Text>
      </View>
      <View style={styles.stat} accessibilityLabel={`Daily goal ${today} of ${DAILY_GOAL_XP} XP`}>
        <Ionicons name={goalDone ? 'trophy' : 'trophy-outline'} size={20} color={goalDone ? colors.warning : colors.textMuted} />
        <Text variant="bodyBold" color={goalDone ? colors.warning : colors.textMuted}>
          {Math.min(today, DAILY_GOAL_XP)}/{DAILY_GOAL_XP}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.lg, alignItems: 'center' },
  stat: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
