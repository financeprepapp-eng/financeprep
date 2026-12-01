import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Button, Card, Chip, IconBadge, Screen, Text, tap, type IconName } from '@/components/ui';
import { getPath } from '@/content';
import { deviceLocale, LOCALE_NAMES, LOCALES, t as tr, useLocaleStore, useT, useLocale } from '@/i18n';
import { deleteAccount, signOut, useAuth } from '@/lib/auth';
import { usePremium } from '@/lib/premium';
import { THEME_CHOICES, useThemeStore, type ThemeChoice } from '@/lib/theme';
import { useProgress, visibleStreak } from '@/store/progress';
import { colors, pathColors, radius, shadow, spacing, themed, tint } from '@/theme';

function confirm(title: string, message: string, onYes: () => void) {
  if (Platform.OS === 'web') {
    if (globalThis.confirm?.(`${title}\n\n${message}`)) onYes();
    return;
  }
  Alert.alert(title, message, [
    { text: tr('common.cancel'), style: 'cancel' },
    { text: tr('common.ok'), style: 'destructive', onPress: onYes },
  ]);
}

export default function Profile() {
  const { session } = useAuth();
  const t = useT();
  const locale = useLocale();
  const premium = usePremium();
  const s = useProgress();
  const lessons = Object.keys(s.completed).length;

  return (
    <Screen edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={34} color={colors.white} />
          </View>
          <View style={styles.flex}>
            <Text variant="title">{t('profile.title')}</Text>
            <Text variant="small" color={colors.textMuted} numberOfLines={1}>
              {session ? session.user.email : t('profile.guest')}
            </Text>
          </View>
          {premium.active && <Chip label="Premium" icon="diamond" color={colors.xp} />}
        </View>

        <View style={styles.statsRow}>
          <StatCard icon="flame" color={colors.streak} value={visibleStreak(s.streak)} label={t('profile.dayStreak')} />
          <StatCard icon="flash" color={colors.xp} value={s.xp} label={t('profile.totalXp')} />
          <StatCard icon="checkmark-done" color={colors.success} value={lessons} label={t('profile.lessons')} />
        </View>
        <View style={styles.longest}>
          <Ionicons name="medal" size={18} color={colors.gold} />
          <Text variant="small" color={colors.textMuted}>
            {t('profile.longest', { n: s.streak.longest })}
          </Text>
        </View>

        <Card style={styles.card}>
          <Text variant="h3">{t('profile.myPaths')}</Text>
          {s.paths.map((p) => (
            <View key={p} style={styles.pathRow}>
              <IconBadge name={getPath(p, locale).icon as IconName} color={pathColors[p]} size={36} />
              <Text variant="bodyBold">{getPath(p, locale).title}</Text>
            </View>
          ))}
          <Button title={t('profile.changePaths')} kind="secondary" onPress={() => router.push('/choose-paths')} />
        </Card>

        <Button title={t('report.open')} kind="secondary" icon="stats-chart" onPress={() => router.push('/report')} />

        <ThemeCard />

        <LanguageCard />

        <Card style={styles.card}>
          <Text variant="h3">{t('profile.subscription')}</Text>
          <Text color={colors.textMuted}>{premium.active ? t('profile.premiumActive') : t('profile.freePlan')}</Text>
          {!premium.active && <Button title={t('common.seePremium')} onPress={() => router.push('/paywall')} />}
        </Card>

        <Card style={styles.card}>
          <Text variant="h3">{t('profile.account')}</Text>
          {session ? (
            <>
              <Text color={colors.textMuted}>{t('profile.signedInAs', { email: session.user.email ?? '' })}</Text>
              <Button title={t('profile.signOut')} kind="secondary" onPress={() => signOut()} />
              <Button
                title={t('profile.deleteAccount')}
                kind="ghost"
                color={colors.danger}
                onPress={() =>
                  confirm(
                    t('profile.deleteTitle'),
                    t('profile.deleteText'),
                    async () => {
                      try {
                        await deleteAccount();
                        s.reset();
                        router.replace('/');
                      } catch (e) {
                        const msg = e instanceof Error ? e.message : t('common.somethingWrong');
                        if (Platform.OS === 'web') globalThis.alert?.(msg);
                        else Alert.alert(t('common.error'), msg);
                      }
                    }
                  )
                }
              />
            </>
          ) : (
            <>
              <Text color={colors.textMuted}>{t('profile.localOnly')}</Text>
              <Button title={t('common.createAccount')} onPress={() => router.push('/sign-up')} />
              <Button title={t('common.signIn')} kind="ghost" onPress={() => router.push('/sign-in')} />
            </>
          )}
        </Card>

        <Button
          title={t('profile.reset')}
          kind="ghost"
          color={colors.danger}
          onPress={() =>
            confirm(t('profile.resetTitle'), t('profile.resetText'), () => {
              s.reset();
              router.replace('/');
            })
          }
        />
      </ScrollView>
    </Screen>
  );
}

const THEME_ICONS: Record<ThemeChoice, IconName> = {
  system: 'phone-portrait-outline',
  light: 'sunny-outline',
  dark: 'moon-outline',
};

/** Segmented control: follow the device, or force light or dark. Saved on the device. */
function ThemeCard() {
  const t = useT();
  const choice = useThemeStore((s) => s.choice);
  const setChoice = useThemeStore((s) => s.setChoice);
  return (
    <Card style={styles.card}>
      <Text variant="h3">{t('profile.theme')}</Text>
      <View style={styles.segment} accessibilityRole="radiogroup">
        {THEME_CHOICES.map((c) => {
          const on = choice === c;
          return (
            <Pressable
              key={c}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              onPress={() => {
                tap();
                setChoice(c);
              }}
              style={[styles.segmentItem, on && styles.segmentOn]}>
              <Ionicons name={THEME_ICONS[c]} size={16} color={on ? colors.text : colors.textMuted} />
              <Text variant="small" color={on ? colors.text : colors.textMuted} style={on && styles.segmentTextOn}>
                {t(`profile.theme.${c}`)}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </Card>
  );
}

function LanguageCard() {
  const t = useT();
  const choice = useLocaleStore((s) => s.choice);
  const setChoice = useLocaleStore((s) => s.setChoice);
  const options = [null, ...LOCALES] as const;
  return (
    <Card style={styles.card}>
      <Text variant="h3">{t('profile.language')}</Text>
      <View style={styles.langGrid}>
        {options.map((l) => {
          const on = choice === l;
          const label = l ? LOCALE_NAMES[l] : t('profile.languageDevice', { name: LOCALE_NAMES[deviceLocale()] });
          return (
            <Pressable
              key={l ?? 'device'}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              onPress={() => {
                tap();
                setChoice(l);
              }}
              style={[styles.lang, !l && styles.langWide, on && styles.langOn]}>
              <Text variant="small" color={on ? colors.primary : colors.text} style={styles.langText}>
                {label}
              </Text>
              {on && <Ionicons name="checkmark-circle" size={18} color={colors.primary} />}
            </Pressable>
          );
        })}
      </View>
    </Card>
  );
}

function StatCard({ icon, color, value, label }: { icon: keyof typeof Ionicons.glyphMap; color: string; value: number; label: string }) {
  return (
    <Card style={[styles.stat, { borderColor: tint(color, 0.75) }]}>
      <View style={[styles.statIcon, { backgroundColor: tint(color, 0.85) }]}>
        <Ionicons name={icon} size={20} color={color} />
      </View>
      <Text variant="h2">{value}</Text>
      <Text variant="caption" color={colors.textMuted}>
        {label}
      </Text>
    </Card>
  );
}

const styles = themed(() => StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: 64 },
  statsRow: { flexDirection: 'row', gap: spacing.md },
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  longest: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: -spacing.sm },
  stat: { flex: 1, alignItems: 'center', gap: 4, padding: spacing.md, borderWidth: 1, borderRadius: radius.lg },
  statIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  card: { gap: spacing.md },
  pathRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  langGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  lang: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
    flexBasis: '47%',
    flexGrow: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  langWide: { flexBasis: '100%' },
  langOn: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  langText: { flexShrink: 1 },
  segment: { flexDirection: 'row', padding: 3, borderRadius: radius.md, backgroundColor: colors.surfaceAlt, gap: 3 },
  segmentItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: spacing.sm,
    borderRadius: radius.sm + 2,
  },
  segmentOn: { backgroundColor: colors.surface, ...shadow(1) },
  segmentTextOn: { fontWeight: '600' },
}));
