// Small building parts shared by all screens. Rules for using them: DESIGN.md.
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';

import { Text } from '@/components/ui';
import { DESK, DISPLAY_BG, DISPLAY_INK, LAMP, PLANT, radius, skin, spacing, themed, type SkyPhase } from '@/theme';

import { Sky } from './Sky';

/** Name plate: white text on dark metal, like the sign next to an office door. */
export function Plate({ children, style, maxLines = 2 }: { children: ReactNode; style?: StyleProp<ViewStyle>; maxLines?: number }) {
  return (
    <View style={[styles.plate, style]}>
      <Text variant="caption" color="#FFFFFF" numberOfLines={maxLines} maxFontSizeMultiplier={1.4} style={styles.plateText}>
        {children}
      </Text>
    </View>
  );
}

/** Elevator display: amber digits on near-black. For floor numbers and short states only. */
export function FloorDisplay({ value, label, style }: { value: string | number; label?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View accessible accessibilityLabel={label ?? String(value)} style={[styles.display, style]}>
      <Text variant="h2" accessibilityRole="text" color={DISPLAY_INK} maxFontSizeMultiplier={1.2} style={styles.displayText}>
        {value}
      </Text>
    </View>
  );
}

/** Desk front for a room. Put it over the lower part of a crew member. */
export function Desk({ width, height = 22, style }: { width: number; height?: number; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.desk, { width, height, borderTopWidth: Math.max(4, Math.round(height * 0.16)) }, style]} />;
}

export function Plant({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.plant, style]}>
      <View style={styles.leaf} />
      <View style={styles.pot} />
    </View>
  );
}

/** A window with a stone frame and the city behind it. Children stand in front of the view. */
export function WindowView({
  height,
  phase,
  children,
  style,
}: {
  height: number;
  phase?: SkyPhase;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.window, { height }, style]}>
      <Sky phase={phase} cityHeight={height * 0.8} />
      {children}
    </View>
  );
}

export type Pane = 'lit' | 'dark' | 'frozen';

/**
 * The learner's tower by night: one window per day, light on when they learned.
 * Give it an `accessibilityLabel` that says the same in words.
 */
export function Facade({
  panes,
  columns = 7,
  paneHeight = 34,
  litLast,
  label,
  style,
}: {
  panes: Pane[];
  columns?: number;
  paneHeight?: number;
  /** Turns the light in the last lit window on with a short fade. */
  litLast?: boolean;
  label: string;
  style?: StyleProp<ViewStyle>;
}) {
  const reduced = useReducedMotion();
  const last = panes.lastIndexOf('lit');
  const rows = Array.from({ length: Math.ceil(panes.length / columns) }, (_, r) => panes.slice(r * columns, (r + 1) * columns));
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} style={[styles.facade, style]}>
      {rows.map((row, r) => (
        <View key={r} style={styles.paneRow}>
          {Array.from({ length: columns }, (_, c) => {
            const i = r * columns + c;
            const pane = row[c];
            const light = pane === 'lit' ? styles.paneLit : pane === 'frozen' ? styles.paneFrozen : null;
            return (
              <View key={c} style={[styles.pane, { height: paneHeight }, !pane && styles.paneNone]}>
                {light && (
                  <Animated.View
                    entering={litLast && i === last && !reduced ? FadeIn.delay(700).duration(500) : undefined}
                    style={[StyleSheet.absoluteFill, light]}
                  />
                )}
                {pane === 'lit' && i % 3 === 1 && <View style={[styles.person, { height: paneHeight * 0.45 }]} />}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = themed(() => StyleSheet.create({
  plate: { alignSelf: 'flex-start', backgroundColor: skin.steel, borderRadius: radius.sm, paddingHorizontal: 8, paddingVertical: 4 },
  plateText: { fontSize: 13, lineHeight: 16 },
  display: {
    alignSelf: 'center',
    minWidth: 84,
    alignItems: 'center',
    backgroundColor: DISPLAY_BG,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: 4,
  },
  displayText: { fontVariant: ['tabular-nums'], textAlign: 'center' },
  desk: { backgroundColor: DESK.front, borderTopColor: DESK.top },
  plant: { width: 22, alignItems: 'center' },
  leaf: { width: 22, height: 20, borderTopLeftRadius: 11, borderTopRightRadius: 11, borderBottomLeftRadius: 5, borderBottomRightRadius: 5, backgroundColor: PLANT.leaf },
  pot: { width: 14, height: 12, marginTop: -1, backgroundColor: PLANT.pot },
  window: { borderWidth: 8, borderColor: skin.stone, overflow: 'hidden' },
  facade: { backgroundColor: skin.steel, borderWidth: 5, borderColor: skin.stone, padding: 10, gap: 8 },
  paneRow: { flexDirection: 'row', gap: 7 },
  pane: { flex: 1, backgroundColor: skin.steelSoft, overflow: 'hidden' },
  paneNone: { opacity: 0 },
  paneLit: { backgroundColor: LAMP, backgroundImage: 'linear-gradient(180deg, #FFE3AD, #FFB95E)' },
  paneFrozen: { backgroundColor: '#8CCBEF', backgroundImage: 'linear-gradient(180deg, #DDF3FF, #7DBFE8)' },
  person: { position: 'absolute', bottom: 0, left: '28%', width: '40%', borderTopLeftRadius: 8, borderTopRightRadius: 8, backgroundColor: '#8C4A2C' },
}));
