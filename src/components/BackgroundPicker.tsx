import { StyleSheet, View } from 'react-native';

import { Choice, ChoiceLabel } from '@/components/tower/Choice';
import { IconBadge, tap, type IconName } from '@/components/ui';
import { BACKGROUNDS, type BackgroundId } from '@/content/backgrounds';
import { useT } from '@/i18n';
import { colors, skin, spacing } from '@/theme';

/** Single choice of the career so far. Used in onboarding and when changing paths. */
export function BackgroundPicker({ value, onChange }: { value: BackgroundId | null; onChange: (id: BackgroundId) => void }) {
  const t = useT();
  return (
    <View accessibilityRole="radiogroup" style={styles.list}>
      {BACKGROUNDS.map((b) => (
        <Choice
          key={b.id}
          on={value === b.id}
          color={colors.primary}
          tileStyle={styles.tile}
          onPress={() => {
            tap();
            onChange(b.id);
          }}>
          <IconBadge name={b.icon as IconName} color={skin.steel} size={40} />
          <ChoiceLabel title={t(`bg.${b.id}`)} sub={t(`bg.${b.id}.sub`)} />
        </Choice>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm },
  tile: { paddingHorizontal: spacing.md },
});
