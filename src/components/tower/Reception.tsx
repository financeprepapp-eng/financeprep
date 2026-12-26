// The reception in the lobby: wall, a crew member behind the long desk, and the question or title
// on the wall. Header of the onboarding and the account screens.
import { Ionicons } from '@expo/vector-icons';
import { useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/ui';
import { useT } from '@/i18n';
import { DESK, DISPLAY_BG, DISPLAY_INK, LAMP, LAMP_INK, LAMP_ROOM, colors, minTouch, radius, skin, spacing, themed } from '@/theme';

import { Crew, type CrewPose } from './Crew';
import { Plate } from './parts';

export function Reception({
  title,
  note,
  crew = 'nova-happy',
  onBack,
  progress,
}: {
  /** Written on the wall. Leave it out when the question is too long for a wall. */
  title?: string;
  /** Short sign on the wall instead of a title. */
  note?: string;
  crew?: CrewPose;
  onBack?: () => void;
  /** Elevator floors above the desk: the current step and how many there are. */
  progress?: { step: number; total: number; label: string };
}) {
  const t = useT();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const small = useWindowDimensions().height < 700;
  const wallH = small ? 104 : 124;
  // The head stays 6 points below the top of the wall, the desk cuts off the rest.
  const crewH = (small ? 118 : 136) * (crew.startsWith('nova') || crew.startsWith('bix') ? 1 : 1.62);
  return (
    <View style={[styles.wall, { paddingTop: insets.top + spacing.sm }]}>
      {focused && <StatusBar style="dark" />}
      <View style={[styles.wallBody, { minHeight: wallH }]}>
        <View style={[styles.left, !onBack && !progress && styles.centered]}>
          {(onBack || progress) && (
            <View style={styles.bar}>
              {onBack && (
                <Pressable accessibilityRole="button" accessibilityLabel={t('common.back')} onPress={onBack} style={({ pressed }) => [styles.back, pressed && styles.backDown]}>
                  <Ionicons name="chevron-back" size={22} color={LAMP_INK} />
                </Pressable>
              )}
              {progress && <Floors {...progress} />}
            </View>
          )}
          {note && <Plate style={styles.note}>{note}</Plate>}
          {title && (
            <Text variant="title" color={LAMP_INK} maxFontSizeMultiplier={1.3} style={styles.title}>
              {title}
            </Text>
          )}
        </View>
        <View pointerEvents="none" style={styles.crewSpot}>
          <Crew pose={crew} height={crewH} style={{ position: 'absolute', bottom: wallH - 6 - crewH }} />
        </View>
      </View>
      <View style={styles.desk}>
        <Plate style={styles.plate} maxLines={1}>
          {t('entry.reception')}
        </Plate>
      </View>
    </View>
  );
}

/** Row of floor numbers like above an old elevator door. The current one is lit. */
function Floors({ step, total, label }: { step: number; total: number; label: string }) {
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={label} style={styles.floors}>
      {Array.from({ length: total }, (_, i) => {
        const n = i + 1;
        const on = n === step;
        return (
          <View key={n} style={[styles.floorNo, on && styles.floorOn]}>
            <Text variant="bodyBold" color={on ? LAMP_INK : DISPLAY_INK} maxFontSizeMultiplier={1.1} style={n > step && styles.ahead}>
              {n}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

/** Whole account screen: reception on top, the form below, scrolls over the keyboard. */
export function ReceptionScreen({ title, text, crew, children }: { title: string; text?: ReactNode; crew?: CrewPose; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.screen}>
      <Reception title={title} crew={crew} />
      <ScrollView
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xl }]}>
        {text}
        {children}
      </ScrollView>
    </View>
  );
}

const styles = themed(() => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.xl, paddingTop: spacing.lg, gap: spacing.lg, width: '100%', maxWidth: 560, alignSelf: 'center' },
  wall: { backgroundColor: LAMP_ROOM, overflow: 'hidden' },
  wallBody: { flexDirection: 'row', paddingLeft: spacing.lg, width: '100%', maxWidth: 560, alignSelf: 'center' },
  left: { flex: 1, gap: spacing.sm, paddingBottom: spacing.md },
  centered: { justifyContent: 'center' },
  bar: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  back: {
    width: minTouch,
    height: minTouch,
    borderRadius: minTouch / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF6E6',
    borderBottomWidth: 4,
    borderBottomColor: DESK.top,
  },
  backDown: { transform: [{ translateY: 3 }] },
  floors: { flexDirection: 'row', gap: 2, padding: 4, borderRadius: radius.sm, backgroundColor: DISPLAY_BG },
  floorNo: { minWidth: 28, alignItems: 'center', paddingVertical: 4, borderRadius: 2 },
  floorOn: { backgroundColor: LAMP },
  ahead: { opacity: 0.62 },
  title: { fontSize: 26, lineHeight: 31 },
  crewSpot: { width: 128, alignItems: 'center' },
  note: { marginTop: spacing.xs },
  desk: {
    minHeight: 34,
    paddingHorizontal: spacing.lg,
    paddingVertical: 4,
    justifyContent: 'center',
    backgroundColor: DESK.front,
    borderTopWidth: 6,
    borderTopColor: DESK.top,
    borderBottomWidth: 5,
    borderBottomColor: skin.stone,
  },
  plate: { alignSelf: 'flex-end', paddingVertical: 2 },
}));
