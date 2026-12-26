import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Crew, Desk, FloorDisplay, Plant } from '@/components/tower';
import { Button, Screen, Text, tap } from '@/components/ui';
import { useT } from '@/i18n';
import { useAuth } from '@/lib/auth';
import { setDailyReminder } from '@/lib/reminders';
import { useProgress } from '@/store/progress';
import { colors, DESK, minTouch, onColor, radius, skin, spacing, themed, WALLS } from '@/theme';

// Asked after the first lesson, once the guest has seen the plan and one lesson.
// Then account (guests) and the paywall. Place: the reception, Nova takes the wake-up call.

const TIMES = ['08:00', '12:00', '19:00'];

export default function Reminder() {
  const t = useT();
  const { session } = useAuth();
  const { xp } = useLocalSearchParams<{ xp?: string }>();
  const [time, setTime] = useState<string | null>('19:00');
  const [busy, setBusy] = useState(false);
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  // The picture shrinks first on short phones.
  const roomH = Math.max(160, Math.min(330, (height - insets.top) * (height < 700 ? 0.27 : 0.36)));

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
    <Screen area="onboarding" edges={['bottom']} glow={false}>
      <StatusBar style="dark" />
      <View style={[styles.room, { height: roomH + insets.top }]}>
        <FloorDisplay value={time ?? '–'} label={time ?? t('onb.daily.off')} style={[styles.display, { top: insets.top + spacing.lg }]} />
        <Plant style={styles.plant} />
        <Crew pose="nova-happy" height={roomH * 0.66} style={[styles.crew, { bottom: roomH * 0.17 }]} />
        <Desk width={0} height={roomH * 0.27} style={styles.desk} />
      </View>
      <ScrollView contentContainerStyle={styles.body} alwaysBounceVertical={false}>
        <Text variant="title">{t('reminder.askTitle')}</Text>
        <Text color={colors.textMuted}>{t('reminder.askSub')}</Text>
        <Text variant="overline" color={colors.textMuted} style={styles.over}>
          {t('onb.daily.remind')}
        </Text>
        <View style={styles.row}>
          {[...TIMES, null].map((x) => {
            const on = time === x;
            return (
              <Pressable
                key={x ?? 'off'}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                onPress={() => {
                  tap();
                  setTime(x);
                }}
                style={[styles.option, on && styles.optionOn]}>
                <Text variant="bodyBold" color={on ? onColor(colors.primary) : colors.text} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.4}>
                  {x ?? t('onb.daily.off')}
                </Text>
              </Pressable>
            );
          })}
        </View>
        {time && (
          <View style={styles.notice}>
            <Ionicons name="notifications-outline" size={20} color={colors.text} />
            <Text variant="small" style={styles.flex}>
              {t('onb.daily.notice')}
            </Text>
          </View>
        )}
      </ScrollView>
      <Button title={t('common.continue')} loading={busy} onPress={done} style={styles.go} />
    </Screen>
  );
}

const styles = themed(() => StyleSheet.create({
  room: { backgroundColor: WALLS[2], borderBottomWidth: 8, borderColor: skin.stone, overflow: 'hidden' },
  display: { position: 'absolute', left: spacing.xl, minWidth: 116 },
  plant: { position: 'absolute', left: 40, bottom: '26%', transform: [{ scale: 1.8 }], transformOrigin: 'bottom' },
  crew: { position: 'absolute', right: 34 },
  desk: { position: 'absolute', left: 0, right: 0, bottom: 0, width: '100%', borderTopColor: DESK.top },
  body: { padding: spacing.xl, gap: spacing.sm },
  over: { marginTop: spacing.md },
  flex: { flex: 1 },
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
  notice: { flexDirection: 'row', gap: spacing.sm, padding: spacing.md, marginTop: spacing.sm, borderRadius: radius.md, backgroundColor: colors.surfaceAlt },
  go: { marginHorizontal: spacing.xl, marginVertical: spacing.md },
}));
