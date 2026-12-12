import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Screen, Text } from '@/components/ui';
import { isLegalDocId, LEGAL_DOCS } from '@/content/legal';
import { useLocale, useT } from '@/i18n';
import { colors, radius, spacing, themed } from '@/theme';

export default function LegalScreen() {
  const t = useT();
  const locale = useLocale();
  const { doc } = useLocalSearchParams<{ doc?: string }>();
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (!isLegalDocId(doc)) {
    return (
      <Screen style={styles.content}>
        <Text>{t('common.somethingWrong')}</Text>
      </Screen>
    );
  }
  const d = LEGAL_DOCS[doc];

  return (
    <Screen>
      <View style={styles.top}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('common.close')} onPress={close} hitSlop={12}>
          <Ionicons name="close" size={28} color={colors.textMuted} />
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="title" accessibilityRole="header">
          {d.title}
        </Text>
        <Text variant="small" color={colors.textMuted}>
          Last updated: {d.updated}
        </Text>
        {d.draft && (
          <View style={styles.draft}>
            <Text variant="small" color={colors.text}>
              Draft, not yet reviewed by a lawyer. Values in [PLACEHOLDER] are still missing.
            </Text>
          </View>
        )}
        {locale !== 'en' && (
          <Text variant="small" color={colors.textMuted}>
            {t('legal.englishOnly')}
          </Text>
        )}
        {d.sections.map((s) => (
          <View key={s.heading} style={styles.section}>
            <Text variant="h3" accessibilityRole="header">
              {s.heading}
            </Text>
            {s.body.map((p, i) =>
              p.startsWith('- ') ? (
                <View key={i} style={styles.bullet}>
                  <Text color={colors.textMuted}>•</Text>
                  <Text style={styles.flex}>{p.slice(2)}</Text>
                </View>
              ) : (
                <Text key={i}>{p}</Text>
              )
            )}
          </View>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = themed(() =>
  StyleSheet.create({
  top: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  content: { padding: spacing.xl, gap: spacing.md, paddingBottom: 64 },
  draft: { padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.warningSoft },
  section: { gap: spacing.sm, marginTop: spacing.md },
  bullet: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
})
);
