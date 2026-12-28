import { Ionicons } from '@expo/vector-icons';
import { router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Screen, Text } from '@/components/ui';
import { LEGAL_DRAFT, LEGAL_UPDATED } from '@/config/legal';
import { isLegalDocId, LEGAL_DOCS, LEGAL_UI, legalLang } from '@/content/legal';
import { useLocale, useT } from '@/i18n';
import { colors, minTouch, radius, skin, spacing, themed } from '@/theme';

export default function LegalScreen() {
  const t = useT();
  const locale = useLocale();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const { doc } = useLocalSearchParams<{ doc?: string }>();
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  if (!isLegalDocId(doc)) {
    return (
      <Screen style={styles.content}>
        <Text>{t('common.somethingWrong')}</Text>
        <Button title={t('common.close')} onPress={close} />
      </Screen>
    );
  }
  const lang = legalLang(locale);
  const d = LEGAL_DOCS[doc][lang];
  const ui = LEGAL_UI[lang];

  return (
    <Screen edges={['bottom']} glow={false} style={styles.screen}>
      {focused && <StatusBar style="light" />}
      <View style={[styles.top, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('common.close')} onPress={close} hitSlop={4} style={styles.close}>
          <Ionicons name="close" size={24} color="#FFFFFF" />
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="title" accessibilityRole="header">
          {d.title}
        </Text>
        <Text variant="small" color={colors.textMuted}>
          {ui.updated}: {LEGAL_UPDATED}
        </Text>
        {LEGAL_DRAFT && (
          <View style={styles.draft}>
            <Text variant="small" color={colors.text}>
              {ui.draft}
            </Text>
          </View>
        )}
        {locale !== lang && (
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
  screen: { backgroundImage: 'none', backgroundColor: colors.bg },
  top: { paddingHorizontal: spacing.lg, paddingBottom: spacing.sm, backgroundColor: skin.steel, borderBottomWidth: 5, borderBottomColor: skin.stone },
  close: { width: minTouch, height: minTouch, borderRadius: minTouch / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: skin.steelSoft },
  content: { padding: spacing.xl, gap: spacing.md, paddingBottom: 64, width: '100%', maxWidth: 680, alignSelf: 'center' },
  draft: { padding: spacing.md, borderRadius: radius.md, borderWidth: 2, borderColor: colors.warning, backgroundColor: colors.warningSoft },
  section: { gap: spacing.sm, marginTop: spacing.md },
  bullet: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
})
);
