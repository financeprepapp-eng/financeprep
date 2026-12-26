import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { useT, type MessageKey } from '@/i18n';
import type { RubricKey } from '@/lib/recruiter';
import { colors, ink, radius, spacing, themed } from '@/theme';

/** One row per rubric criterion. One value: a bar. Two values: first (muted) vs latest. */
export function RubricBars({ rows, color }: { rows: { key: RubricKey; values: (number | null)[] }[]; color: string }) {
  const t = useT();
  return (
    <View style={styles.list}>
      {rows.map((r) => (
        <View key={r.key} style={styles.row}>
          <Text variant="small" style={styles.label}>
            {t(`rubric.${r.key}` as MessageKey)}
          </Text>
          <View style={styles.bars}>
            {r.values.map((v, i) => (
              <View key={i} style={styles.track}>
                <View
                  style={[
                    styles.fill,
                    { width: `${((v ?? 0) / 5) * 100}%`, backgroundColor: i < r.values.length - 1 ? colors.borderStrong : ink(color) },
                  ]}
                />
              </View>
            ))}
          </View>
          <Text variant="caption" color={colors.textMuted} style={styles.value}>
            {r.values.map((v) => v ?? '–').join(' → ')}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = themed(() => StyleSheet.create({
  list: { gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  label: { width: 120 },
  bars: { flex: 1, gap: 3 },
  track: { height: 10, borderRadius: radius.sm / 2, backgroundColor: colors.surfaceAlt, overflow: 'hidden' },
  fill: { height: 10, borderRadius: radius.sm / 2 },
  value: { width: 44, textAlign: 'right' },
}));
