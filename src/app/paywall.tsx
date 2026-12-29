import { Ionicons } from '@expo/vector-icons';
import { router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import type { PurchasesPackage } from 'react-native-purchases';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LegalLinks } from '@/components/LegalLinks';
import { Crew, Sky } from '@/components/tower';
import { CardFloor, KeyCard } from '@/components/tower/KeyCard';
import { Button, Text, tap } from '@/components/ui';
import { OFFER, sprintMode } from '@/config/offer';
import { MIN_ACCOUNT_AGE } from '@/config/legal';
import { useAgeSignal } from '@/lib/ageSignal';
import { useAuth } from '@/lib/auth';
import { replaceAll } from '@/lib/nav';
import { useLocale, useT, type MessageKey } from '@/i18n';
import { usePremium } from '@/lib/premium';
import { buy, getPackages, getSprintPackage, purchasesAvailable, restore, tierOf, type BuyResult, type Tier } from '@/lib/purchases';
import { LAMP_INK, LAMP_ROOM, colors, ink, minTouch, radius, scheme, skin, spacing, themed, tint } from '@/theme';

type Icon = keyof typeof Ionicons.glyphMap;

// Two offers, picked in config/offer.ts. Active: one 4-week IB sprint (one-time).
// Kept for later: Free / Plus / Pro, decided 2026-12-01. Prices come from the store (RevenueCat), never from here.
const TIERS: { id: Tier; name: MessageKey; color: string; perks: { icon: Icon; text: MessageKey }[] }[] = [
  {
    id: 'plus',
    name: 'paywall.plus',
    color: colors.primary,
    perks: [
      { icon: 'infinite', text: 'paywall.perk.unlimited' },
      // Ads are postponed (config/offer), so "no ads" is only a perk when ads exist.
      ...(OFFER.ads ? [{ icon: 'eye-off' as Icon, text: 'paywall.perk.noAds' as MessageKey }] : []),
      { icon: 'git-branch', text: 'paywall.perk.allPaths' },
    ],
  },
  {
    id: 'pro',
    name: 'paywall.pro',
    color: colors.xp,
    perks: [
      { icon: 'checkmark-done', text: 'paywall.perk.everythingPlus' },
      { icon: 'chatbubbles', text: 'paywall.perk.recruiter' },
      { icon: 'sparkles', text: 'paywall.perk.feedback' },
    ],
  },
];

export default function Paywall() {
  return sprintMode ? <SprintPaywall /> : <TiersPaywall />;
}

const SPRINT_PERKS: { icon: Icon; text: MessageKey }[] = [
  { icon: 'map', text: 'sprint.perk.plan' },
  { icon: 'refresh', text: 'sprint.perk.path' },
  { icon: 'chatbubbles', text: 'sprint.perk.mocks' },
  { icon: 'stats-chart', text: 'sprint.perk.report' },
];

const RESULT_TEXT: Record<Exclude<BuyResult, 'cancelled'>, MessageKey> = {
  active: 'sprint.welcome',
  locked: 'sprint.locked',
  pending: 'sprint.pending',
  offline: 'sprint.offline',
  notAllowed: 'sprint.notAllowed',
  otherAccount: 'sprint.otherAccount',
  failed: 'sprint.failed',
};

function SprintPaywall() {
  const { session } = useAuth();
  const tooYoung = useAgeSignal((s) => s.state === 'young');
  const userId = session?.user.id;
  const t = useT();
  const locale = useLocale();
  const premium = usePremium();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const onboarding = from === 'onboarding';
  const [pkg, setPkg] = useState<PurchasesPackage | null>(null);
  const [loading, setLoading] = useState(purchasesAvailable);
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<MessageKey | null>(null);

  useEffect(() => {
    if (!purchasesAvailable || !userId) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    getSprintPackage(userId)
      .catch((e) => {
        console.warn('Sprint offer failed to load', e);
        return null;
      })
      .then((p) => {
        if (cancelled) return;
        setPkg(p);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [userId, attempt]);

  // A purchase can unlock later (approval, slow store): then "waiting" or "failed" is out of date.
  const shown = message && (!premium.active || message === 'sprint.welcome' || message === 'sprint.restored') ? t(message) : null;

  // After a lesson limit the tabs are still under this screen; in onboarding nothing useful is.
  const close = () => (onboarding || !router.canGoBack() ? replaceAll('/learn') : router.back());

  const purchase = async () => {
    if (!pkg || !userId) return;
    setBusy(true);
    setMessage(null);
    const result = await buy(pkg, userId);
    if (result !== 'cancelled') setMessage(RESULT_TEXT[result]);
    setBusy(false);
  };

  const doRestore = async () => {
    if (!userId) return;
    setBusy(true);
    setMessage(null);
    const result = await restore(userId);
    if (result === 'active') setMessage('sprint.restored');
    else if (result === 'none') setMessage('sprint.noneFound');
    else if (result === 'otherAccount') setMessage('sprint.otherAccount');
    else if (result !== 'cancelled') setMessage('paywall.restoreFailed');
    setBusy(false);
  };

  return (
    <Evening onClose={close} notice={from === 'limit' ? t('sprint.freeUsed') : undefined}>
        <KeyCard overline={t('entry.keyCard')} title={t('sprint.title')} text={t('sprint.subtitle')} stripe={colors.glowA} style={styles.card}>
          {SPRINT_PERKS.map((b, i) => (
            <CardFloor key={b.text} icon={b.icon} title={t(b.text)} last={i === SPRINT_PERKS.length - 1} />
          ))}
        </KeyCard>
        <Text variant="caption" color={colors.textMuted} style={styles.center}>
          {t('sprint.free')}
        </Text>

        {/* Above the buttons, so it is visible without scrolling on small phones. */}
        {shown && (
          <View style={styles.message}>
            <Text variant="bodyBold" color={LAMP_INK} style={styles.center} accessibilityLiveRegion="polite">
              {shown}
            </Text>
          </View>
        )}

        {tooYoung ? (
          <Text style={styles.center}>{t('age.store', { age: MIN_ACCOUNT_AGE })}</Text>
        ) : !session ? (
          <View style={styles.block}>
            <Text color={colors.textMuted} style={styles.center}>
              {t('sprint.needAccount')}
            </Text>
            <Button
              title={t('common.createAccount')}
              onPress={() => router.replace({ pathname: '/sign-up', params: onboarding ? { from: 'onboarding' } : {} })}
            />
          </View>
        ) : premium.active ? (
          // No second purchase while one runs: it would not add its days on top.
          <View style={styles.block}>
            <Text variant="bodyBold" style={styles.center}>
              {premium.until
                ? t('sprint.active', { date: premium.until.toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' }) })
                : t('profile.premiumActive')}
            </Text>
            <Button title={t('common.continue')} onPress={close} />
          </View>
        ) : loading || premium.loading ? (
          <ActivityIndicator color={colors.primary} />
        ) : (
          <View style={styles.block}>
            {pkg ? (
              <View style={[styles.plan, styles.planOn]}>
                <Text variant="bodyBold" style={styles.flex}>
                  {t('sprint.title')}
                </Text>
                {/* Price always comes from the store (test: CHF 49 once). */}
                <Text variant="h2" accessibilityRole="text">
                  {pkg.product.priceString}
                </Text>
              </View>
            ) : (
              <Text color={colors.textMuted} style={styles.center}>
                {t(purchasesAvailable ? 'sprint.unavailable' : 'paywall.priceSoon')}
              </Text>
            )}
            {pkg || !purchasesAvailable ? (
              <Button title={t('sprint.buy')} onPress={purchase} loading={busy} disabled={!pkg} />
            ) : (
              <Button title={t('sprint.retry')} onPress={() => setAttempt((n) => n + 1)} disabled={busy} />
            )}
            {purchasesAvailable && <Button title={t('paywall.restore')} kind="ghost" onPress={doRestore} disabled={busy} />}
            <Text variant="caption" color={colors.textMuted} style={styles.center}>
              {t('sprint.oneTime')}
            </Text>
            <LegalLinks docs={['terms', 'privacy', 'refund']} />
          </View>
        )}
        {(onboarding || from === 'limit') && !premium.active && (
          <Button title={t('paywall.continueFree')} kind="ghost" color={colors.textMuted} onPress={close} />
        )}
    </Evening>
  );
}

/** The tower in the evening, with the key card in front of it. Everything below scrolls along. */
function Evening({ onClose, notice, children }: { onClose: () => void; notice?: string; children: ReactNode }) {
  const t = useT();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const small = useWindowDimensions().height < 700;
  return (
    <View style={styles.screen}>
      {focused && <StatusBar style="light" />}
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xl }}>
        <View style={[styles.scene, { paddingTop: insets.top + spacing.sm }]}>
          <Sky phase={scheme === 'dark' ? 'night' : 'evening'} cityHeight={190} />
          <View style={styles.top}>
            <Pressable accessibilityRole="button" accessibilityLabel={t('common.close')} onPress={onClose} hitSlop={4} style={styles.close}>
              <Ionicons name="close" size={24} color="#FFFFFF" />
            </Pressable>
            {notice && (
              <Text variant="bodyBold" color="#FFFFFF" style={styles.flex}>
                {notice}
              </Text>
            )}
          </View>
          <View pointerEvents="none" style={styles.tower}>
            <View style={styles.cornice} />
            <View style={[styles.room, { height: small ? 118 : 146 }]}>
              <Crew pose="bix-happy" height={small ? 108 : 132} style={styles.bix} />
            </View>
          </View>
        </View>
        <View style={styles.content}>{children}</View>
      </ScrollView>
    </View>
  );
}

/** Annual plan first when the annual plan is switched on, else the first package. */
function preferred(list: PurchasesPackage[]) {
  return (OFFER.annualPlan ? list.find((x) => x.packageType === 'ANNUAL') : undefined) ?? list.find((x) => x.packageType !== 'ANNUAL') ?? list[0];
}

function TiersPaywall() {
  const { session } = useAuth();
  const tooYoung = useAgeSignal((s) => s.state === 'young');
  const t = useT();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const onboarding = from === 'onboarding';
  const [tier, setTier] = useState<Tier>('pro');
  const [packages, setPackages] = useState<PurchasesPackage[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [loading, setLoading] = useState(purchasesAvailable);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!purchasesAvailable || !session) {
      setLoading(false);
      return;
    }
    getPackages(session.user.id)
      .then((p) => {
        setPackages(p);
        const pro = p.filter((x) => tierOf(x) === 'pro');
        setSelected(preferred(pro)?.identifier ?? null);
      })
      .catch(() => setMessage(t('paywall.loadFailed')))
      .finally(() => setLoading(false));
  }, [session]);

  const purchase = async () => {
    const pkg = packages.find((p) => p.identifier === selected);
    if (!pkg || !session) return;
    setBusy(true);
    setMessage(null);
    const result = await buy(pkg, session.user.id);
    if (result === 'active') {
      setMessage(t('paywall.welcome'));
      setTimeout(close, 800);
    } else if (result !== 'cancelled') setMessage(t('paywall.purchaseFailed'));
    setBusy(false);
  };

  // Onboarding has no screen underneath, so leaving goes to the learn tab.
  const close = () => (onboarding || !router.canGoBack() ? router.replace('/learn') : router.back());

  const pickTier = (id: Tier) => {
    tap();
    setTier(id);
    const list = packages.filter((x) => tierOf(x) === id);
    setSelected(preferred(list)?.identifier ?? null);
  };

  // The annual plan is postponed (config/offer).
  const tierPackages = packages.filter((p) => tierOf(p) === tier && (OFFER.annualPlan || p.packageType !== 'ANNUAL'));

  const doRestore = async () => {
    if (!session) return;
    setBusy(true);
    setMessage(null);
    const result = await restore(session.user.id);
    setMessage(t(result === 'active' ? 'paywall.restored' : result === 'none' ? 'paywall.noSubscription' : 'paywall.restoreFailed'));
    setBusy(false);
  };

  return (
    <Evening onClose={close}>
        <KeyCard overline={t('entry.keyCard')} title={t('paywall.title')} text={t('paywall.subtitle')} stripe={colors.glowA} style={styles.card} />

        <View style={styles.tiers}>
          {TIERS.map((tr) => {
            const on = tr.id === tier;
            return (
              <Pressable
                key={tr.id}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                onPress={() => pickTier(tr.id)}
                style={[styles.tier, on && { borderColor: tr.color, backgroundColor: tint(tr.color, 0.86) }]}>
                <View style={styles.tierHead}>
                  <Text variant="h3" color={ink(tr.color, tint(tr.color, 0.86))}>
                    {t(tr.name)}
                  </Text>
                  <Ionicons name={on ? 'radio-button-on' : 'radio-button-off'} size={22} color={on ? tr.color : colors.locked} />
                </View>
                {tr.perks.map((b) => (
                  <View key={b.text} style={styles.benefit}>
                    <Ionicons name={b.icon} size={18} color={tr.color} />
                    <Text variant="small" style={styles.flex}>
                      {t(b.text)}
                    </Text>
                  </View>
                ))}
              </Pressable>
            );
          })}
          <Text variant="caption" color={colors.textMuted} style={styles.center}>
            {t('paywall.freeNote')}
          </Text>
        </View>

        {tooYoung ? (
          <Text style={styles.center}>{t('age.store', { age: MIN_ACCOUNT_AGE })}</Text>
        ) : !session ? (
          <View style={styles.block}>
            <Text color={colors.textMuted} style={styles.center}>
              {t('paywall.needAccount')}
            </Text>
            <Button
              title={t('common.createAccount')}
              onPress={() => router.replace({ pathname: '/sign-up', params: onboarding ? { from: 'onboarding' } : {} })}
            />
          </View>
        ) : !purchasesAvailable ? (
          <Text color={colors.textMuted} style={styles.center}>
            {t('paywall.priceSoon')}
          </Text>
        ) : loading ? (
          <ActivityIndicator color={colors.primary} />
        ) : (
          <View style={styles.block}>
            {tierPackages.map((p) => {
              const on = p.identifier === selected;
              return (
                <Pressable
                  key={p.identifier}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  onPress={() => {
                    tap();
                    setSelected(p.identifier);
                  }}
                  style={[styles.plan, on && styles.planOn]}>
                  <View style={styles.flex}>
                    <Text variant="bodyBold">{p.product.title}</Text>
                    {p.packageType === 'ANNUAL' && (
                      <Text variant="caption" color={colors.success}>
                        {t('paywall.bestValue')}
                      </Text>
                    )}
                  </View>
                  <Text variant="bodyBold">{p.product.priceString}</Text>
                </Pressable>
              );
            })}
            {tierPackages.length === 0 && (
              <Text color={colors.textMuted} style={styles.center}>
                {t('paywall.priceSoon')}
              </Text>
            )}
            <Button title={t('paywall.subscribe')} onPress={purchase} loading={busy} disabled={!selected} />
            <Button title={t('paywall.restore')} kind="ghost" onPress={doRestore} disabled={busy} />
            <Text variant="caption" color={colors.textMuted} style={styles.center}>
              {t('paywall.renews')}
            </Text>
            <LegalLinks docs={['terms', 'privacy', 'refund']} />
          </View>
        )}
        {onboarding && (
          <Button title={t('paywall.continueFree')} kind="ghost" color={colors.textMuted} onPress={close} />
        )}
        {message && (
          <View style={styles.message}>
            <Text variant="bodyBold" color={LAMP_INK} style={styles.center}>
              {message}
            </Text>
          </View>
        )}
    </Evening>
  );
}

const styles = themed(() => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  scene: { overflow: 'hidden' },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, minHeight: minTouch },
  close: { width: minTouch, height: minTouch, borderRadius: minTouch / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: skin.steel },
  tower: { alignSelf: 'center', width: 216, marginTop: spacing.md },
  cornice: { height: 12, marginHorizontal: -10, backgroundColor: skin.stone },
  room: { alignItems: 'center', borderWidth: 6, borderTopWidth: 0, borderBottomWidth: 0, borderColor: skin.stone, backgroundColor: LAMP_ROOM, overflow: 'hidden' },
  bix: { marginTop: 8 },
  content: { paddingHorizontal: spacing.lg, gap: spacing.lg, width: '100%', maxWidth: 560, alignSelf: 'center' },
  // The card covers the lower part of the scene.
  card: { marginTop: -48 },
  message: { padding: spacing.md, borderRadius: radius.md, borderWidth: 2, borderColor: skin.stone, backgroundColor: LAMP_ROOM },
  center: { textAlign: 'center' },
  flex: { flex: 1 },
  tiers: { gap: spacing.md },
  tier: {
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderBottomWidth: 6,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },
  tierHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  benefit: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  block: { gap: spacing.md },
  plan: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },
  planOn: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
}));
