// The learner's tower at night: the past weeks as small windows, this week as one bigger
// floor on top of a stone slab. Today is the big framed window with a crew member in it.
import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useReducedMotion, withDelay, withTiming } from 'react-native-reanimated';

import { CREW_RATIO, Sprite, type Sequence } from '@/components/Sprite';
import { Text } from '@/components/ui';
import { useT } from '@/i18n';
import { LAMP, LAMP_INK, LAMP_ROOM, skin, themed } from '@/theme';

import { Facade } from './parts';
import type { PaneDay } from './streakPanes';

/** Width of today's window, measured in normal windows. */
const TODAY = 3.3;
const GAP = 6;
const SIDE = 10;
const FRAME = 5;

export function NightTower({
  past,
  week,
  play,
  switchOn,
  paneHeight = 28,
  weekHeight = 108,
  width,
  say,
  children,
}: {
  past: PaneDay[];
  week: PaneDay[];
  /** The crew member in today's window. */
  play: Sequence;
  /** Turns today's light on after this many ms. */
  switchOn?: number;
  paneHeight?: number;
  weekHeight?: number;
  width: number;
  /** What the crew member says, below their window. */
  say?: ReactNode;
  /** Ground floor. */
  children?: ReactNode;
}) {
  const t = useT();
  const reduced = useReducedMotion();
  const names = t('streak.week').split(',');
  const at = week.findIndex((d) => d.isToday);
  const all = [...past, ...week.slice(0, at + 1)];
  const count = (pane: PaneDay['pane']) => all.filter((d) => d.pane === pane).length;

  const unit = (width - 2 * FRAME - 2 * SIDE - 6 * GAP) / (6 + TODAY);
  const center = SIDE + at * (unit + GAP) + (unit * TODAY) / 2;
  const crewH = Math.min(weekHeight * 1.16, (unit * TODAY * 1.55) / CREW_RATIO);

  const lightOn = () => {
    'worklet';
    const timing = { duration: 500, easing: Easing.out(Easing.cubic) };
    return {
      initialValues: { opacity: 0, transform: [{ scale: 0.55 }] },
      animations: {
        opacity: withDelay(switchOn ?? 0, withTiming(1, timing)),
        transform: [{ scale: withDelay(switchOn ?? 0, withTiming(1, timing)) }],
      },
    };
  };

  return (
    <View style={[styles.tower, { width }]}>
      <View style={styles.cornice} />
      <View style={styles.front}>
        <Facade
          panes={past.map((d) => d.pane)}
          paneHeight={paneHeight}
          label={t('streak.facade', { total: all.length, lit: count('lit'), frozen: count('frozen') })}
          style={styles.past}
        />
        <View style={styles.slab} />
        <View
          accessible
          accessibilityLabel={week.map((d, i) => `${names[i]}: ${d.pane === 'lit' ? '✓' : d.pane === 'frozen' ? '❄' : '–'}`).join(', ')}
          style={styles.week}>
          {week.map((d, i) => (
            <View key={d.day} style={{ flex: d.isToday ? TODAY : 1 }}>
              <Text
                variant="caption"
                color={d.isToday ? LAMP : '#FFFFFF'}
                numberOfLines={1}
                maxFontSizeMultiplier={1.15}
                style={styles.name}>
                {names[i]}
              </Text>
              {d.isToday ? (
                <View style={[styles.today, { height: weekHeight }]}>
                  {d.pane !== 'dark' && (
                    <Animated.View
                      entering={switchOn !== undefined && !reduced ? lightOn : undefined}
                      style={[StyleSheet.absoluteFill, d.pane === 'lit' ? styles.room : styles.ice]}
                    />
                  )}
                  <Sprite play={play} style={{ height: crewH, width: crewH * CREW_RATIO, marginBottom: -crewH * 0.05 }} />
                </View>
              ) : (
                <View style={[styles.pane, { height: weekHeight }]}>
                  {d.pane !== 'dark' && <View style={[StyleSheet.absoluteFill, d.pane === 'lit' ? styles.lit : styles.ice]} />}
                  {d.pane === 'frozen' && <Ionicons name="snow" size={18} color={skin.steel} />}
                  {d.pane === 'lit' && i % 3 === 1 && <View style={[styles.person, { height: weekHeight * 0.4 }]} />}
                </View>
              )}
            </View>
          ))}
        </View>
        <View style={styles.slab} />
        <View style={styles.ground}>
          {say ? (
            <View>
              <View style={[styles.tail, { left: center - 9 - 4 }]} />
              {say}
            </View>
          ) : null}
          {children}
        </View>
      </View>
    </View>
  );
}

/** What someone in the tower says: a solid light plate with dark text. */
export function Say({ children }: { children: string }) {
  return (
    <View style={styles.say}>
      <Text variant="bodyBold" color={LAMP_INK} maxFontSizeMultiplier={1.4} style={styles.sayText}>
        {children}
      </Text>
    </View>
  );
}

const styles = themed(() => StyleSheet.create({
  tower: { flexGrow: 1, alignSelf: 'center' },
  cornice: { height: 10, marginHorizontal: -8, backgroundColor: skin.stone },
  front: { flexGrow: 1, backgroundColor: skin.steel, borderLeftWidth: FRAME, borderRightWidth: FRAME, borderColor: skin.stone },
  past: { borderWidth: 0, paddingHorizontal: SIDE, paddingVertical: 10, gap: 7 },
  slab: { height: 6, backgroundColor: skin.stone },
  week: { flexDirection: 'row', gap: GAP, paddingHorizontal: SIDE, paddingTop: 7, paddingBottom: 10 },
  name: { textAlign: 'center', marginBottom: 5 },
  pane: { backgroundColor: skin.steelSoft, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  lit: { backgroundColor: LAMP, backgroundImage: 'linear-gradient(180deg, #FFE3AD, #FFB95E)' },
  ice: { backgroundColor: '#8CCBEF', backgroundImage: 'linear-gradient(180deg, #DDF3FF, #7DBFE8)' },
  person: { position: 'absolute', bottom: 0, left: '25%', width: '50%', borderTopLeftRadius: 9, borderTopRightRadius: 9, backgroundColor: '#8C4A2C' },
  today: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'flex-end',
    backgroundColor: skin.steelSoft,
    borderWidth: 4,
    borderColor: '#FFF9EE',
  },
  room: { backgroundColor: LAMP_ROOM, backgroundImage: 'linear-gradient(180deg, #FFE3AD, #FFC06B)' },
  ground: { flexGrow: 1, gap: 10, padding: 14, justifyContent: 'space-between' },
  say: { backgroundColor: '#FFF9EE', borderRadius: 4, paddingHorizontal: 14, paddingVertical: 10 },
  sayText: { fontSize: 16, lineHeight: 21 },
  tail: { position: 'absolute', top: -7, width: 18, height: 18, backgroundColor: '#FFF9EE', transform: [{ rotate: '45deg' }] },
}));
