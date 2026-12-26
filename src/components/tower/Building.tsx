// The skyscraper on the learning path. Reads from bottom to top: lobby, foundations, the
// path's own floors, two role towers (only some paths), the interview under the roof.
// All heights are fixed and known in advance, so the elevator and the start position are exact.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { memo, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text, tap } from '@/components/ui';
import type { Section, Unit } from '@/content';
import { useT } from '@/i18n';
import { LAMP_INK, LAMP_ROOM, colors, pathColors, skin, spacing, themed } from '@/theme';

import { Crew } from './Crew';
import { DealToy } from './DealToy';
import { Floor, floorHeight, type FloorState } from './Floor';
import { Desk, Plant, Plate } from './parts';

const LEDGE_H = 66;
const SIGN_H = 54;
const FOLD_H = 64;
const LOBBY_H = 96;
const PENTHOUSE_H = 168;
export const CAB_H = 44;

type Row =
  | { kind: 'floor'; key: string; id: string; label: string; number: number; state: FloorState; height: number }
  | { kind: 'ledge'; key: string; unit: Unit; index: number; done: number; color: string; height: number }
  | { kind: 'fold'; key: string; unit: Unit; height: number }
  | { kind: 'sign'; key: string; section: Section; height: number };

export type TowerPlan = {
  /** Bottom to top. */
  trunk: Row[];
  /** The role towers, side by side on top of the trunk. */
  wings: Row[][];
  /** Height of everything up to the roof. */
  height: number;
  /** Distance from the ground to the bottom of the current floor, null when all is done. */
  elevation: number | null;
  /** Number of the current floor. */
  current: number | null;
  topFloor: number;
};

const sum = (rows: Row[]) => rows.reduce((h, r) => h + r.height, 0);

/** Lays out all floors with their numbers and heights. Pure. */
export function planTower(
  sections: { trunk: Section[]; branches: Section[] },
  stateOf: (s: Section, lessonId: string) => FloorState,
  unfolded: Record<string, boolean>
): TowerPlan {
  const build = (section: Section, from: number, narrow = false): { rows: Row[]; top: number } => {
    const rows: Row[] = [{ kind: 'sign', key: `sign-${section.key}`, section, height: SIGN_H }];
    let number = from;
    section.units.forEach((unit, index) => {
      const states = unit.lessons.map((l) => stateOf(section, l.id));
      if (states.length > 0 && states.every((s) => s === 'known') && !unfolded[unit.id]) {
        number += unit.lessons.length;
        rows.push({ kind: 'fold', key: unit.id, unit, height: FOLD_H });
        return;
      }
      rows.push({
        kind: 'ledge',
        key: unit.id,
        unit,
        index,
        done: states.filter((s) => s === 'done').length,
        color: pathColors[section.colorKey] ?? colors.primary,
        height: LEDGE_H,
      });
      unit.lessons.forEach((l, i) => {
        number += 1;
        rows.push({ kind: 'floor', key: l.id, id: l.id, label: l.title, number, state: states[i], height: floorHeight(states[i], narrow) });
      });
    });
    return { rows, top: number };
  };

  const trunk: Row[] = [];
  let top = 0;
  for (const s of sections.trunk) {
    const b = build(s, top);
    trunk.push(...b.rows);
    top = b.top;
  }
  const wings = sections.branches.map((s) => build(s, top, true));
  const topFloor = Math.max(top, ...wings.map((w) => w.top)) + 1;

  let elevation: number | null = null;
  let current: number | null = null;
  const find = (rows: Row[], base: number) => {
    let h = base;
    for (const r of rows) {
      if (r.kind === 'floor' && r.state === 'current') {
        elevation = h;
        current = r.number;
      }
      h += r.height;
    }
  };
  const trunkTop = LOBBY_H + sum(trunk);
  find(trunk, LOBBY_H);
  // The terrace between the trunk and the role towers.
  const wingBase = trunkTop + (wings.length ? SIGN_H : 0);
  for (const w of wings) find(w.rows, wingBase);
  const height = wingBase + Math.max(0, ...wings.map((w) => sum(w.rows))) + PENTHOUSE_H;
  return { trunk, wings: wings.map((w) => w.rows), height, elevation, current, topFloor };
}

/** The elevator shaft beside the building. Its child is the cab, placed from the bottom. */
export function Shaft({ children }: { children: ReactNode }) {
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.shaft}>
      {children}
    </View>
  );
}

export const Building = memo(function Building({
  plan,
  pathTitle,
  finished,
  isReview,
  onOpen,
  onUnfold,
}: {
  plan: TowerPlan;
  pathTitle: string;
  finished: boolean;
  isReview: (lessonId: string) => boolean;
  onOpen: (lessonId: string) => void;
  onUnfold: (unitId: string) => void;
}) {
  const t = useT();
  // Rows are planned bottom to top and drawn top to bottom. Screen readers and keyboards
  // follow the drawing order.
  const draw = (rows: Row[], narrow = false) =>
    [...rows].reverse().map((r) => {
      switch (r.kind) {
        case 'floor':
          return <Floor key={r.key} id={r.id} number={r.number} label={r.label} state={r.state} narrow={narrow} onOpen={onOpen} />;
        case 'ledge':
          return <Ledge key={r.key} row={r} narrow={narrow} quick={r.unit.lessons.some((l) => isReview(l.id))} />;
        case 'fold':
          return <Fold key={r.key} unit={r.unit} onPress={() => onUnfold(r.unit.id)} />;
        case 'sign':
          return <SectionSign key={r.key} section={r.section} pathTitle={pathTitle} empty={r.section.units.length === 0} narrow={narrow} />;
      }
    });

  return (
    <View style={styles.building}>
      <Roof finished={finished} />
      <Penthouse number={plan.topFloor} />
      {plan.wings.length > 0 && (
        <>
          <View style={styles.wings}>
            {plan.wings.map((rows, i) => (
              <View key={i} style={[styles.front, styles.wing]}>
                {draw(rows, true)}
              </View>
            ))}
          </View>
          <View style={[styles.sign, styles.terrace]} accessible accessibilityHint={t('learn.chooseRoleHint')}>
            <Ionicons name="git-branch" size={18} color="#FFFFFF" />
            <Text variant="bodyBold" color="#FFFFFF" numberOfLines={2} maxFontSizeMultiplier={1.2} style={styles.flex}>
              {t('tower.wings')}
            </Text>
          </View>
        </>
      )}
      <View style={styles.front}>
        {draw(plan.trunk)}
        <Lobby title={pathTitle} />
      </View>
    </View>
  );
});

/** Slab under a unit: its name, how far it is, and the deal toy once it is finished. */
function Ledge({ row, narrow, quick }: { row: Extract<Row, { kind: 'ledge' }>; narrow: boolean; quick: boolean }) {
  const t = useT();
  const { unit, index, done, color } = row;
  const complete = unit.lessons.length > 0 && done === unit.lessons.length;
  const meta = [
    t('learn.unit', { n: index + 1, done, total: unit.lessons.length }),
    !narrow && unit.level ? t(`level.${unit.level}`).toUpperCase() : null,
    !narrow && quick ? t('learn.quickCheck') : null,
    !narrow && unit.draft ? t('common.draft').toUpperCase() : null,
  ].filter(Boolean);
  return (
    <View
      accessible
      accessibilityRole="header"
      accessibilityLabel={`${unit.title}. ${meta.join(', ')}. ${unit.description}`}
      style={[styles.ledge, narrow && styles.ledgeNarrow, { borderLeftColor: color }]}>
      <View style={styles.flex}>
        <Text variant="overline" color={LAMP_INK} numberOfLines={1} maxFontSizeMultiplier={1.2} style={styles.meta}>
          {meta.join(' · ')}
        </Text>
        <Text variant="bodyBold" color={LAMP_INK} numberOfLines={narrow ? 2 : 1} maxFontSizeMultiplier={1.2} style={narrow && styles.small}>
          {unit.title}
        </Text>
      </View>
      {complete && !narrow && <DealToy still unitId={unit.id} size={46} />}
    </View>
  );
}

function Fold({ unit, onPress }: { unit: Unit; onPress: () => void }) {
  const t = useT();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ expanded: false }}
      accessibilityLabel={`${unit.title}, ${t('learn.known')}`}
      onPress={() => {
        tap();
        onPress();
      }}
      style={styles.fold}>
      <Ionicons name="checkmark-done" size={18} color="#FFFFFF" />
      <View style={styles.flex}>
        <Text variant="bodyBold" color="#FFFFFF" numberOfLines={1} maxFontSizeMultiplier={1.2}>
          {unit.title}
        </Text>
        <Text variant="caption" color="#FFFFFF" numberOfLines={1} maxFontSizeMultiplier={1.2}>
          {t('learn.known')}
        </Text>
      </View>
      <Ionicons name="chevron-up" size={18} color="#FFFFFF" />
    </Pressable>
  );
}

function SectionSign({ section, pathTitle, empty, narrow }: { section: Section; pathTitle: string; empty: boolean; narrow: boolean }) {
  const t = useT();
  const title =
    section.kind === 'foundations' ? t('learn.foundations') : section.kind === 'core' ? t('learn.core', { path: pathTitle }) : section.title;
  return (
    <View style={styles.sign} accessible accessibilityRole="header" accessibilityLabel={`${title}. ${section.kind === 'foundations' ? t('learn.foundationsSub') : (section.subtitle ?? '')}`}>
      <Text variant="bodyBold" color="#FFFFFF" numberOfLines={2} maxFontSizeMultiplier={1.2} style={[styles.flex, styles.signText, narrow && styles.small]}>
        {title}
        {empty ? ` · ${t('common.comingSoon')}` : ''}
      </Text>
    </View>
  );
}

function Lobby({ title }: { title: string }) {
  return (
    <View style={styles.lobby}>
      <Crew pose="bix-happy" height={94} style={styles.lobbyBix} />
      <Desk width={112} height={26} style={styles.lobbyDesk} />
      <Plant style={styles.lobbyPlant} />
      <Plate style={styles.lobbyPlate}>{title}</Plate>
      <View style={styles.door}>
        <View style={styles.doorWing} />
        <View style={styles.doorWing} />
      </View>
    </View>
  );
}

/** The goal: the interview room under the roof. */
function Penthouse({ number }: { number: number }) {
  const t = useT();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t('tower.floor', { n: number })}, ${t('tower.top')}. ${t('tower.topSub')}`}
      onPress={() => {
        tap();
        router.push('/interview');
      }}
      style={({ pressed }) => [styles.front, styles.penthouse, pressed && { opacity: 0.88 }]}>
      <Crew pose="nova-happy" height={104} style={styles.nova} />
      <Desk width={132} height={38} style={styles.lobbyDesk} />
      <Plate style={styles.lobbyPlate}>
        {number} {t('tower.top')}
      </Plate>
      <Text variant="caption" color={LAMP_INK} maxFontSizeMultiplier={1.3} style={styles.topSub}>
        {t('tower.topSub')}
      </Text>
    </Pressable>
  );
}

/** A crane while there is still something to build, a flag when every lesson is done. */
function Roof({ finished }: { finished: boolean }) {
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.roof}>
      {finished ? (
        <>
          <View style={[styles.bar, { left: '50%', bottom: 0, width: 4, height: 62, backgroundColor: skin.steel }]} />
          <View style={[styles.bar, { left: '50%', bottom: 38, marginLeft: 4, width: 34, height: 22, backgroundColor: colors.cta }]} />
        </>
      ) : (
        <>
          <View style={[styles.bar, styles.crane, { left: '24%', bottom: 0, width: 6, height: 82 }]} />
          <View style={[styles.bar, styles.crane, { left: '10%', bottom: 66, width: '74%', height: 6 }]} />
          <View style={[styles.bar, styles.crane, { left: '66%', bottom: 34, width: 3, height: 32 }]} />
          <View style={[styles.bar, { left: '66%', marginLeft: -13, bottom: 20, width: 28, height: 16, backgroundColor: colors.cta }]} />
          <View style={[styles.bar, { left: '10%', bottom: 50, width: 24, height: 18, backgroundColor: skin.stone }]} />
        </>
      )}
      <View style={styles.cornice} />
    </View>
  );
}

const styles = themed(() => StyleSheet.create({
  flex: { flex: 1 },
  shaft: { width: 30, backgroundColor: colors.navy, borderWidth: 2, borderRightWidth: 0, borderColor: skin.stone, marginTop: 92 },
  building: { flex: 1 },
  // Side walls. Rows inside draw their own slab at the bottom.
  front: { borderLeftWidth: 5, borderRightWidth: 5, borderColor: skin.stone, backgroundColor: skin.steel },
  wings: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  wing: { width: '48.5%' },
  sign: {
    height: SIGN_H,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    backgroundColor: skin.steel,
    borderBottomWidth: 6,
    borderColor: skin.stone,
  },
  terrace: { borderTopWidth: 6 },
  signText: { fontSize: 16, lineHeight: 19 },
  ledge: {
    height: LEDGE_H,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    backgroundColor: skin.stone,
    borderLeftWidth: 6,
  },
  ledgeNarrow: { paddingHorizontal: spacing.sm },
  meta: { fontSize: 11, lineHeight: 15, letterSpacing: 0.4 },
  small: { fontSize: 13, lineHeight: 16 },
  fold: {
    height: FOLD_H,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    backgroundColor: skin.steelSoft,
    borderBottomWidth: 6,
    borderColor: skin.stone,
  },
  lobby: { height: LOBBY_H, overflow: 'hidden', backgroundColor: LAMP_ROOM, borderBottomWidth: 6, borderColor: skin.stone },
  lobbyBix: { position: 'absolute', right: 30, top: 6 },
  lobbyDesk: { position: 'absolute', right: 10, bottom: 0 },
  lobbyPlant: { position: 'absolute', left: 96, bottom: 0 },
  lobbyPlate: { position: 'absolute', left: 8, top: 8, maxWidth: '58%', zIndex: 2 },
  door: { position: 'absolute', left: 14, bottom: 0, width: 60, height: 48, flexDirection: 'row', gap: 2, padding: 3, paddingBottom: 0, backgroundColor: skin.woodDark },
  doorWing: { flex: 1, backgroundColor: '#BFE3E2' },
  penthouse: { height: PENTHOUSE_H, overflow: 'hidden', backgroundColor: LAMP_ROOM, borderBottomWidth: 6, borderTopWidth: 6 },
  nova: { position: 'absolute', right: 34, bottom: 24 },
  topSub: { position: 'absolute', left: 12, top: 42, width: '48%' },
  roof: { height: 92 },
  bar: { position: 'absolute' },
  crane: { backgroundColor: '#F4B35E' },
  cornice: { position: 'absolute', left: -6, right: -6, bottom: 0, height: 8, backgroundColor: skin.stone },
}));
