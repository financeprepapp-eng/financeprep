import { Ionicons } from '@expo/vector-icons';
import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useMemo, useState } from 'react';
import { Pressable, SectionList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Screen, Text } from '@/components/ui';
import { LICENSE_ASSETS, LICENSE_PACKAGES, LICENSE_TEXTS, type LicensePackage } from '@/content/licenses';
import { useLocale, useT } from '@/i18n';
import { colors, minTouch, radius, skin, spacing, themed } from '@/theme';

type Row = { kind: 'package'; item: LicensePackage } | { kind: 'text'; id: string };

/** Open-source software, fonts and icons the app uses, with their license texts. */
export default function Licenses() {
  const t = useT();
  const locale = useLocale();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const [open, setOpen] = useState<string | null>(null);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const sections = useMemo(
    () => [
      { title: t('licenses.assets'), note: undefined, data: LICENSE_ASSETS.map((item): Row => ({ kind: 'package', item })) },
      {
        title: t('licenses.software'),
        note: t('licenses.count', { n: LICENSE_PACKAGES.length }),
        data: LICENSE_PACKAGES.map((item): Row => ({ kind: 'package', item })),
      },
      { title: t('licenses.texts'), note: undefined, data: Object.keys(LICENSE_TEXTS).sort().map((id): Row => ({ kind: 'text', id })) },
    ],
    [t]
  );

  return (
    <Screen edges={[]} glow={false} style={styles.screen}>
      {focused && <StatusBar style="light" />}
      <View style={[styles.top, { paddingTop: insets.top + spacing.sm }]}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('common.close')} onPress={close} hitSlop={4} style={styles.close}>
          <Ionicons name="close" size={24} color="#FFFFFF" />
        </Pressable>
      </View>
      <SectionList
        sections={sections}
        keyExtractor={(row) => (row.kind === 'package' ? `${row.item.name}@${row.item.version}` : `text:${row.id}`)}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 64 }]}
        stickySectionHeadersEnabled={false}
        initialNumToRender={24}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text variant="title">{t('licenses.title')}</Text>
            <Text>{t('licenses.intro')}</Text>
            <Text variant="h3" accessibilityRole="header" style={styles.sectionTitle}>
              {t('licenses.own')}
            </Text>
            <Text>{t('licenses.ownText')}</Text>
            <Text variant="small" color={colors.textMuted}>
              {t('legal.notAdvice')}
            </Text>
            {locale !== 'en' && (
              <Text variant="small" color={colors.textMuted}>
                {t('legal.englishOnly')}
              </Text>
            )}
          </View>
        }
        renderSectionHeader={({ section }) => (
          <View style={styles.sectionHead}>
            <Text variant="h3" accessibilityRole="header">
              {section.title}
            </Text>
            {!!section.note && (
              <Text variant="small" color={colors.textMuted}>
                {section.note}
              </Text>
            )}
          </View>
        )}
        renderItem={({ item: row }) =>
          row.kind === 'package' ? (
            <View accessible style={styles.row}>
              <Text variant="bodyBold">{row.item.name}</Text>
              <Text variant="small" color={colors.textMuted}>
                {row.item.version} · {row.item.license}
              </Text>
              {!!row.item.copyright && (
                <Text variant="caption" color={colors.textMuted}>
                  {row.item.copyright}
                </Text>
              )}
            </View>
          ) : (
            <View style={styles.row}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${t('licenses.showText')}: ${row.id}`}
                accessibilityState={{ expanded: open === row.id }}
                onPress={() => setOpen(open === row.id ? null : row.id)}
                style={({ pressed }) => [styles.toggle, pressed && styles.pressed]}>
                <Text variant="bodyBold" style={styles.flex}>
                  {row.id}
                </Text>
                <Ionicons name={open === row.id ? 'chevron-up' : 'chevron-down'} size={18} color={colors.textMuted} />
              </Pressable>
              {open === row.id && (
                <Text variant="caption" selectable style={styles.licenseText}>
                  {LICENSE_TEXTS[row.id]}
                </Text>
              )}
            </View>
          )
        }
      />
    </Screen>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    flex: { flex: 1 },
    pressed: { opacity: 0.6 },
    screen: { backgroundImage: 'none', backgroundColor: colors.bg },
    top: { paddingHorizontal: spacing.lg, paddingBottom: spacing.sm, backgroundColor: skin.steel, borderBottomWidth: 5, borderBottomColor: skin.stone },
    close: { width: minTouch, height: minTouch, borderRadius: minTouch / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: skin.steelSoft },
    content: { padding: spacing.xl, width: '100%', maxWidth: 680, alignSelf: 'center' },
    header: { gap: spacing.md },
    sectionTitle: { marginTop: spacing.md },
    sectionHead: { gap: 2, marginTop: spacing.xl, paddingBottom: spacing.sm, borderBottomWidth: 2, borderBottomColor: colors.border },
    row: { gap: 2, paddingVertical: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border },
    toggle: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: minTouch },
    licenseText: { padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.surfaceAlt },
  })
);
