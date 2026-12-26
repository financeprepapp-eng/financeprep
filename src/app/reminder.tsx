import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ReminderTimePicker } from '@/components/ReminderTimePicker';
import { Button, IconBadge, Screen, Text } from '@/components/ui';
import { useT } from '@/i18n';
import { useAuth } from '@/lib/auth';
import { setDailyReminder } from '@/lib/reminders';
import { useProgress } from '@/store/progress';
import { colors, radius, shade, spacing, themed } from '@/theme';

// Asked after the first lesson, once the guest has seen the plan and one lesson.
// Then account (guests) and the paywall.

export default function Reminder() {
  const t = useT();
  const { session } = useAuth();
  const { xp } = useLocalSearchParams<{ xp?: string }>();
  const [time, setTime] = useState<string | null>('19:00');
  const [busy, setBusy] = useState(false);

  const done = async () => {
    setBusy(true);
    // The permission prompt shows here, where the screen explains why.
    const ok = await setDailyReminder(time);
    setBusy(false);
    const reminder = ok ? time : null;
    useProgress.setState((s) => ({ plan: { ...s.plan, reminder } }));
    if (session) router.replace({ pathname: '/paywall', params: { from: 'onboarding' } });
    else router.replace({ pathname: '/sign-up', params: { from: 'onboarding', xp: xp ?? '0' } });
  };

  return (
    <Screen area="onboarding" style={styles.screen}>
      <View style={styles.body}>
        <IconBadge name="notifications" color={colors.warning} size={64} />
        <Text variant="title" style={styles.center}>
          {t('reminder.askTitle')}
        </Text>
        <Text color={colors.textMuted} style={styles.center}>
          {t('reminder.askSub')}
        </Text>
        <ReminderTimePicker value={time} onChange={setTime} />
        {time && (
          <View style={styles.notice}>
            <Ionicons name="notifications-outline" size={20} color={shade(colors.warning, 0.3)} />
            <Text variant="small" style={styles.flex}>
              {t('onb.daily.notice')}
            </Text>
          </View>
        )}
      </View>
      <Button title={t('common.continue')} loading={busy} onPress={done} />
    </Screen>
  );
}

const styles = themed(() => StyleSheet.create({
  screen: { padding: spacing.xl, justifyContent: 'space-between' },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.lg },
  center: { textAlign: 'center' },
  flex: { flex: 1 },
  notice: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.warningSoft,
    alignItems: 'flex-start',
    alignSelf: 'stretch',
  },
}));
