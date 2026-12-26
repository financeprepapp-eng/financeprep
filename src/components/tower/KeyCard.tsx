// A key card for the tower: solid metal plate with a slot for the lanyard and a color stripe.
// Used for the plan at the end of the onboarding and for the paywall.
import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Text, type IconName } from '@/components/ui';
import { skin, spacing, themed } from '@/theme';

export function KeyCard({
  overline,
  title,
  text,
  stripe,
  children,
  style,
}: {
  overline: string;
  title: string;
  text?: string;
  /** Color of the magnetic stripe, e.g. the path color. */
  stripe: string;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.card, style]}>
      <View style={styles.slot} />
      <View style={styles.head}>
        <View style={styles.overline}>
          <Text variant="caption" color="#FFFFFF" style={styles.overlineText}>
            {overline}
          </Text>
          <Ionicons name="key" size={20} color={skin.stone} />
        </View>
        <Text variant="title" color="#FFFFFF">
          {title}
        </Text>
        {text && (
          <Text variant="small" color="#FFFFFF">
            {text}
          </Text>
        )}
      </View>
      <View style={[styles.stripe, { backgroundColor: stripe }]} />
      {children}
    </View>
  );
}

/** One floor on the card: what the card opens. */
export function CardFloor({ icon, title, text, last }: { icon: IconName; title: string; text?: string; last?: boolean }) {
  return (
    <View accessible style={[styles.floor, last && styles.last]}>
      <View style={styles.icon}>
        <Ionicons name={icon} size={20} color="#FFFFFF" />
      </View>
      <View style={styles.floorText}>
        <Text variant={text ? 'bodyBold' : 'small'} color="#FFFFFF">
          {title}
        </Text>
        {text && (
          <Text variant="small" color="#FFFFFF">
            {text}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = themed(() => StyleSheet.create({
  floorText: { flex: 1, paddingVertical: spacing.sm, paddingRight: spacing.md, gap: 2 },
  card: { backgroundColor: skin.steel, borderRadius: 10, borderWidth: 5, borderColor: skin.stone, overflow: 'hidden' },
  slot: { alignSelf: 'center', width: 64, height: 12, marginTop: 10, borderRadius: 6, backgroundColor: skin.stone },
  head: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.lg, gap: spacing.xs },
  overline: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  overlineText: { flexShrink: 1, fontSize: 13, lineHeight: 17 },
  stripe: { height: 14 },
  floor: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 3, borderBottomColor: skin.stone, minHeight: 52 },
  last: { borderBottomWidth: 0 },
  icon: { alignSelf: 'stretch', width: 52, alignItems: 'center', justifyContent: 'center', backgroundColor: skin.steelSoft, marginRight: spacing.md },
}));
