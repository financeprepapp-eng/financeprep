// The shelf in the office: one deal toy per finished unit. Tapping one takes it off the
// shelf, so it can be turned and looked at up close.
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Text, tap } from '@/components/ui';
import type { Unit } from '@/content';
import { useT } from '@/i18n';
import { useReducedMotion } from '@/lib/motion';
import { DESK, LAMP_INK, crewFor, WALLS, skin, spacing, themed } from '@/theme';

import { DealToy } from './DealToy';
import { Plant, WindowView } from './parts';

const TOY_H = 84;

export function ToyShelf({ units }: { units: Unit[] }) {
  const t = useT();
  const [open, setOpen] = useState<Unit | null>(null);
  return (
    <View style={styles.cabinet}>
      <View style={styles.head}>
        <Text variant="h2" color="#FFFFFF" style={styles.flex}>
          {t('profile.shelf')}
        </Text>
        {units.length > 0 && (
          <Text variant="h2" accessibilityRole="text" color="#FFFFFF">
            {units.length}
          </Text>
        )}
      </View>
      {units.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.toys}>
          {units.map((u) => (
            <Pressable
              key={u.id}
              accessibilityRole="button"
              accessibilityLabel={u.title}
              onPress={() => {
                tap();
                setOpen(u);
              }}
              style={({ pressed }) => pressed && { opacity: 0.7 }}>
              <DealToy still unitId={u.id} size={TOY_H} />
            </Pressable>
          ))}
        </ScrollView>
      ) : (
        <View style={styles.empty}>
          <Plant style={styles.plant} />
          <Text variant="small" color="#FFFFFF" style={styles.emptyText}>
            {t('profile.shelfEmpty')}
          </Text>
        </View>
      )}
      <View style={styles.board} />
      <ToyView unit={open} onClose={() => setOpen(null)} />
    </View>
  );
}

/** One toy on the desk, in front of the window. */
function ToyView({ unit, onClose }: { unit: Unit | null; onClose: () => void }) {
  const t = useT();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const reduced = useReducedMotion();
  const [view, setView] = useState(0);
  const size = Math.min(360, height * 0.42, width * 0.95);
  return (
    <Modal visible={!!unit} animationType={reduced ? 'none' : 'slide'} onRequestClose={onClose}>
      {unit && (
        <View style={[styles.room, { paddingTop: insets.top + spacing.sm }]}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('common.close')} onPress={onClose} style={styles.close}>
            <Ionicons name="close" size={28} color={LAMP_INK} />
          </Pressable>
          <View style={styles.titles}>
            <Text variant="display" color={LAMP_INK} numberOfLines={3}>
              {unit.title}
            </Text>
            <Text color={LAMP_INK}>{t('profile.toyHint')}</Text>
          </View>
          <View style={styles.scene}>
            <View style={styles.window} onLayout={(e) => setView(e.nativeEvent.layout.height)}>
              <WindowView height={view} />
            </View>
            <View style={styles.deskTop} />
            <View accessible accessibilityRole="image" accessibilityLabel={unit.title} style={styles.toy}>
              <DealToy unitId={unit.id} crew={crewFor(unit.id.length + unit.title.length)} size={size} />
            </View>
          </View>
          <View style={[styles.desk, { paddingBottom: Math.max(insets.bottom, spacing.lg) }]}>
            <Button title={t('common.close')} onPress={onClose} />
          </View>
        </View>
      )}
    </Modal>
  );
}

const styles = themed(() => StyleSheet.create({
  flex: { flex: 1 },
  cabinet: { backgroundColor: skin.steelSoft, borderWidth: 6, borderBottomWidth: 0, borderColor: skin.wood },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md, paddingTop: spacing.sm },
  toys: { flexGrow: 1, gap: spacing.md, paddingHorizontal: spacing.md, paddingTop: spacing.sm },
  empty: { minHeight: 84, flexDirection: 'row', alignItems: 'flex-end', gap: spacing.md, paddingHorizontal: spacing.md, paddingTop: spacing.sm },
  emptyText: { flex: 1, alignSelf: 'center', paddingBottom: spacing.sm },
  plant: { marginLeft: spacing.xs },
  board: { height: 16, backgroundColor: skin.wood, borderBottomWidth: 6, borderColor: skin.woodDark, marginHorizontal: -6 },
  room: { flex: 1, backgroundColor: WALLS[3] },
  close: { alignSelf: 'flex-end', width: 44, height: 44, marginRight: spacing.sm, alignItems: 'center', justifyContent: 'center' },
  titles: { paddingHorizontal: spacing.xl, gap: spacing.xs },
  scene: { flex: 1, justifyContent: 'flex-end', paddingHorizontal: spacing.xl },
  window: { position: 'absolute', left: spacing.xl, right: spacing.xl, top: spacing.xl, bottom: 76 },
  deskTop: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 40, backgroundColor: DESK.top },
  toy: { alignSelf: 'center', marginBottom: 14 },
  desk: { backgroundColor: DESK.front, paddingHorizontal: spacing.xl, paddingTop: spacing.xl },
}));
