import { Ionicons } from '@expo/vector-icons';
import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useMemo } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LEGAL_LABEL, openLegal } from '@/components/LegalLinks';
import { AiConsentRow } from '@/components/AiConsent';
import { NativeLegalRows, NativeSettings } from '@/components/NativeSettings';
import { Crew, Plant, WindowView } from '@/components/tower';
import { ToyShelf } from '@/components/tower/ToyShelf';
import { Button, Card, IconBadge, Screen, Text, tap, type IconName } from '@/components/ui';
import { getPath, sectionsFor, type Unit } from '@/content';
import { LEGAL_ORDER } from '@/content/legal';
import { deviceLocale, LOCALE_NAMES, LOCALES, t as tr, useLocaleStore, useT, useLocale } from '@/i18n';
import { sprintMode } from '@/config/offer';
import { deleteAccount, signOut, useAuth } from '@/lib/auth';
import { exportMyData } from '@/lib/export';
import { setDailyReminder } from '@/lib/reminders';
import { haptics, useHapticsStore } from '@/lib/haptics';
import { usePremium } from '@/lib/premium';
import { playSound, useSoundStore } from '@/lib/sounds';
import { useTabBarInset } from '@/lib/tabInset';
import { PALETTE_IDS, THEME_CHOICES, useThemeStore, type ThemeChoice } from '@/lib/theme';
import { useProgress, visibleStreak } from '@/store/progress';
import { colors, DESK, LAMP, minTouch, PALETTES, pathColors, radius, scheme, skin, spacing, themed, WALLS } from '@/theme';

/**
 * Destructive confirmation, as in Apple's HIG (Alerts): the destructive button names the
 * action ("Delete", "Reset") instead of "OK", and Cancel is the safe default.
 */
function confirm(title: string, message: string, action: string, onYes: () => void) {
  if (Platform.OS === 'web') {
    if (globalThis.confirm?.(`${title}\n\n${message}`)) onYes();
    return;
  }
  haptics.warning();
  Alert.alert(title, message, [
    { text: tr('common.cancel'), style: 'cancel', isPreferred: true },
    { text: action, style: 'destructive', onPress: onYes },
  ]);
}

export default function Profile() {
  const { session } = useAuth();
  const inset = useTabBarInset();
  const t = useT();
  const locale = useLocale();
  const premium = usePremium();
  const s = useProgress();
  const lessons = Object.keys(s.completed).length;
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  // Finished units of all chosen paths, each once (paths share the foundations).
  const earned = useMemo(() => {
    const units = new Map<string, Unit>();
    for (const p of s.paths) {
      const { trunk, branches } = sectionsFor(p, locale);
      for (const u of [...trunk, ...branches].flatMap((x) => x.units)) {
        if (u.lessons.length > 0 && u.lessons.every((l) => !!s.completed[l.id])) units.set(u.id, u);
      }
    }
    return [...units.values()];
  }, [s.paths, s.completed, locale]);

  return (
    <Screen area="profile" edges={[]} glow={false}>
      {focused && <StatusBar style="dark" />}
      <ScrollView contentContainerStyle={{ paddingBottom: inset ? inset + 64 : 64 }}>
        {/* The office: window, desk with a name plate, shelf with the deal toys. */}
        <View style={[styles.office, { paddingTop: insets.top + spacing.lg }]}>
          <WindowView height={150} style={styles.window} />
          <View pointerEvents="none">
            <Plant style={styles.plant} />
            <Crew pose="bix-happy" height={196} style={styles.crew} />
            <View style={styles.monitor} />
          </View>
          {/* The desk front grows with the name plate. */}
          <View style={styles.desk}>
            <View style={styles.namePlate}>
              <View style={styles.flex}>
                <Text variant="h2" color="#FFFFFF">
                  {t('profile.title')}
                </Text>
                <Text variant="small" color="#FFFFFF" numberOfLines={2} maxFontSizeMultiplier={1.5}>
                  {session ? session.user.email : t('profile.guest')}
                </Text>
              </View>
              {premium.active && (
                <View style={styles.premium}>
                  <Ionicons name="diamond" size={14} color={LAMP} />
                  <Text variant="caption" color="#FFFFFF">
                    Premium
                  </Text>
                </View>
              )}
            </View>
          </View>
        </View>
        <View style={styles.slab} />

        <View style={styles.content}>
          <ToyShelf units={earned} />

          <View style={styles.board}>
            <View style={styles.statsRow}>
              <Stat icon="flame" value={visibleStreak(s.streak)} label={t('profile.dayStreak')} />
              <Stat icon="flash" value={s.xp} label={t('profile.totalXp')} />
              <Stat icon="checkmark-done" value={lessons} label={t('profile.lessons')} />
            </View>
            <View style={styles.longest}>
              <Ionicons name="medal" size={18} color="#FFFFFF" />
              <Text variant="small" color="#FFFFFF" style={styles.shrink}>
                {t('profile.longest', { n: s.streak.longest })}
              </Text>
            </View>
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

          {NativeSettings ? (
            <>
              <NativeSettings />
              <PaletteCard />
            </>
          ) : (
            <>
              <ThemeCard />
              <PaletteCard />
              <LanguageCard />
              <SoundCard />
              <HapticsCard />
            </>
          )}

          <Card style={styles.card}>
            <Text variant="h3">{t('profile.subscription')}</Text>
            <Text color={colors.textMuted}>
              {premium.active
                ? sprintMode && premium.until
                  ? t('sprint.active', { date: premium.until.toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' }) })
                  : t('profile.premiumActive')
                : t('profile.freePlan')}
            </Text>
            {!premium.active && <Button title={t(sprintMode ? 'interview.seeSprint' : 'common.seePremium')} onPress={() => router.push('/paywall')} />}
          </Card>

          <Card style={styles.card}>
            <Text variant="h3">{t('profile.account')}</Text>
            {session ? (
              <>
                <Text color={colors.textMuted}>{t('profile.signedInAs', { email: session.user.email ?? '' })}</Text>
                <Button title={t('profile.signOut')} kind="secondary" onPress={() => signOut().then(() => router.replace('/'))} />
                <Button
                  title={t('profile.deleteAccount')}
                  kind="ghost"
                  color={colors.danger}
                  onPress={() =>
                    confirm(
                      t('profile.deleteTitle'),
                      t('profile.deleteText'),
                      t('profile.deleteAction'),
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

          <Card style={styles.card}>
            <Text variant="h3">{t('legal.title')}</Text>
            {session && (
              <Button
                title={t('profile.exportData')}
                kind="secondary"
                icon="download-outline"
                onPress={() =>
                  exportMyData().catch(() => {
                    const msg = t('profile.exportFailed');
                    if (Platform.OS === 'web') globalThis.alert?.(msg);
                    else Alert.alert(t('common.error'), msg);
                  })
                }
              />
            )}
            <AiConsentRow />
            {NativeLegalRows ? (
              <NativeLegalRows />
            ) : (
              LEGAL_ORDER.map((d) => (
                <Pressable
                  key={d}
                  accessibilityRole="link"
                  onPress={() => openLegal(d)}
                  style={({ pressed }) => [styles.legalRow, pressed && { opacity: 0.6 }]}>
                  <Text>{t(LEGAL_LABEL[d])}</Text>
                  <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                </Pressable>
              ))
            )}
            {!NativeLegalRows && (
              <Pressable
                accessibilityRole="link"
                onPress={() => router.push('/licenses')}
                style={({ pressed }) => [styles.legalRow, pressed && { opacity: 0.6 }]}>
                <Text>{t('licenses.title')}</Text>
                <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
              </Pressable>
            )}
            <Text variant="caption" color={colors.textMuted}>
              {t('legal.notAdvice')}
            </Text>
          </Card>

          {/* With an account the progress comes back from the server; "Delete account" is the real reset. */}
          {!session && <Button
            title={t('profile.reset')}
            kind="ghost"
            color={colors.danger}
            onPress={() =>
              confirm(t('profile.resetTitle'), t('profile.resetText'), t('profile.resetAction'), () => {
                s.reset();
                setDailyReminder(null);
                router.replace('/');
              })
            }
          />}
        </View>
      </ScrollView>
      {/* Keeps the wall behind the clock while scrolling. */}
      <View pointerEvents="none" style={[styles.statusBar, { height: insets.top }]} />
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

/** Color theme picker: each tile previews the theme's background and accent colors. */
function PaletteCard() {
  const t = useT();
  const palette = useThemeStore((s) => s.palette);
  const setPalette = useThemeStore((s) => s.setPalette);
  return (
    <Card style={styles.card}>
      <Text variant="h3">{t('profile.palette')}</Text>
      <View style={styles.paletteRow} accessibilityRole="radiogroup">
        {PALETTE_IDS.map((id) => {
          const p = PALETTES[id];
          const on = palette === id;
          return (
            <Pressable
              key={id}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              accessibilityLabel={t(`profile.palette.${id}`)}
              onPress={() => {
                tap();
                setPalette(id);
              }}
              style={[styles.paletteTile, on && { borderColor: p[scheme].primary, backgroundColor: colors.surfaceAlt }]}>
              <TowerSwatch steel={p.skin.steel} soft={p.skin.steelSoft} stone={p.skin.stone} cta={p[scheme].cta} on={on} />
              <View style={styles.paletteLabel}>
                <Text
                  variant="caption"
                  color={on ? colors.text : colors.textMuted}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  maxFontSizeMultiplier={1.3}
                  style={styles.paletteName}>
                  {t(`profile.palette.${id}`)}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </Card>
  );
}

/** A small tower in the materials of a color theme. The chosen one has its lights on. */
function TowerSwatch({ steel, soft, stone, cta, on }: { steel: string; soft: string; stone: string; cta: string; on: boolean }) {
  return (
    <View style={styles.swatch}>
      <View style={[styles.swatchFlag, { backgroundColor: cta }]} />
      <View style={[styles.swatchRoof, { backgroundColor: stone }]} />
      <View style={[styles.swatchTower, { backgroundColor: steel, borderColor: stone }]}>
        {Array.from({ length: 6 }, (_, i) => (
          <View key={i} style={[styles.swatchWindow, { backgroundColor: on ? LAMP : soft }]} />
        ))}
      </View>
    </View>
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

/** Sound on/off. Turning it on plays a sample. */
function SoundCard() {
  const t = useT();
  const enabled = useSoundStore((s) => s.enabled);
  const setEnabled = useSoundStore((s) => s.setEnabled);
  return (
    <Card style={styles.switchRow}>
      <View style={styles.flex}>
        <Text variant="bodyBold">{t('profile.sounds')}</Text>
        <Text variant="small" color={colors.textMuted}>
          {t('profile.soundsHint')}
        </Text>
      </View>
      <Switch
        accessibilityLabel={t('profile.sounds')}
        value={enabled}
        onValueChange={(on) => {
          setEnabled(on);
          if (on) playSound('correct');
        }}
        trackColor={{ true: colors.success }}
      />
    </Card>
  );
}

/** HIG: make haptics optional. A standard iOS switch row, 44 pt tall. */
function HapticsCard() {
  const t = useT();
  const enabled = useHapticsStore((s) => s.enabled);
  const setEnabled = useHapticsStore((s) => s.setEnabled);
  if (Platform.OS === 'web') return null;
  return (
    <Card style={styles.switchRow}>
      <View style={styles.flex}>
        <Text variant="bodyBold">{t('profile.haptics')}</Text>
        <Text variant="small" color={colors.textMuted}>
          {t('profile.hapticsHint')}
        </Text>
      </View>
      <Switch
        accessibilityLabel={t('profile.haptics')}
        value={enabled}
        onValueChange={(on) => {
          setEnabled(on);
          if (on) haptics.selection();
        }}
        trackColor={{ true: colors.success }}
      />
    </Card>
  );
}

function Stat({ icon, value, label }: { icon: IconName; value: number; label: string }) {
  return (
    <View accessible accessibilityLabel={`${value} ${label}`} style={styles.stat}>
      <Ionicons name={icon} size={20} color="#FFFFFF" />
      <Text variant="title" accessibilityRole="text" color="#FFFFFF" numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2}>
        {value}
      </Text>
      <Text variant="caption" color="#FFFFFF" maxFontSizeMultiplier={1.4} style={styles.statLabel}>
        {label}
      </Text>
    </View>
  );
}

const styles = themed(() => StyleSheet.create({
  paletteRow: { flexDirection: 'row', gap: spacing.sm },
  paletteTile: {
    flex: 1,
    minWidth: 0,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.border,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    paddingHorizontal: 2,
    gap: spacing.sm,
    minHeight: minTouch,
  },
  swatch: { alignItems: 'center' },
  swatchFlag: { width: 14, height: 9, marginLeft: 14 },
  swatchRoof: { width: 48, height: 4 },
  swatchTower: { width: 42, height: 52, borderWidth: 3, borderTopWidth: 0, borderBottomWidth: 0, flexDirection: 'row', flexWrap: 'wrap', gap: 4, padding: 6 },
  swatchWindow: { width: 10, height: 10 },
  paletteLabel: { alignItems: 'center', justifyContent: 'center' },
  paletteName: { fontSize: 13, textAlign: 'center' },
  content: { padding: spacing.lg, gap: spacing.lg },
  office: { backgroundColor: WALLS[3], overflow: 'hidden' },
  window: { marginLeft: spacing.lg, marginRight: 132, marginBottom: 24 },
  plant: { position: 'absolute', left: 24, bottom: 0, transform: [{ scale: 1.6 }], transformOrigin: 'bottom' },
  crew: { position: 'absolute', right: 12, bottom: -32 },
  monitor: { position: 'absolute', right: 146, bottom: 0, width: 52, height: 36, borderRadius: 3, borderWidth: 4, borderColor: skin.stone, backgroundColor: skin.steel },
  desk: { backgroundColor: DESK.front, borderTopWidth: 12, borderTopColor: DESK.top, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  namePlate: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.sm,
    backgroundColor: skin.steel,
  },
  premium: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: spacing.sm, paddingVertical: 5, borderRadius: radius.sm, backgroundColor: skin.steelSoft },
  slab: { height: 8, backgroundColor: skin.stone },
  statusBar: { position: 'absolute', left: 0, right: 0, top: 0, backgroundColor: WALLS[3] },
  board: { backgroundColor: skin.steel, borderRadius: radius.sm, padding: 6, gap: 6 },
  statsRow: { flexDirection: 'row', gap: 6 },
  shrink: { flexShrink: 1 },
  flex: { flex: 1 },
  longest: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, minHeight: 36, paddingHorizontal: spacing.sm },
  stat: { flex: 1, minWidth: 0, alignItems: 'center', gap: 2, paddingVertical: spacing.md, paddingHorizontal: spacing.xs, borderRadius: radius.sm, backgroundColor: skin.steelSoft },
  statLabel: { textAlign: 'center' },
  card: { gap: spacing.md },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: minTouch },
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
    minHeight: minTouch,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  langWide: { flexBasis: '100%' },
  langOn: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  langText: { flexShrink: 1 },
  segment: { flexDirection: 'row', padding: 3, borderRadius: radius.md, backgroundColor: colors.surfaceAlt, gap: 3 },
  segmentItem: {
    flex: 1,
    minHeight: minTouch,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  segmentOn: { backgroundColor: colors.surface, borderColor: colors.primary },
  segmentTextOn: { fontWeight: '600' },
  legalRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
}));
