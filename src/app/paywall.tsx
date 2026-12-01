import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import type { PurchasesPackage } from 'react-native-purchases';

import { Button, Screen, Text, tap } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useT, type MessageKey } from '@/i18n';
import { buy, getPackages, purchasesAvailable, restore, tierOf, type Tier } from '@/lib/purchases';
import { colors, radius, spacing, tint } from '@/theme';

type Icon = keyof typeof Ionicons.glyphMap;

// Free / Plus / Pro, decided 2026-12-01. Prices come from the store (RevenueCat), never from here.
const TIERS: { id: Tier; name: MessageKey; color: string; perks: { icon: Icon; text: MessageKey }[] }[] = [
  {
    id: 'plus',
    name: 'paywall.plus',
    color: colors.primary,
    perks: [
      { icon: 'infinite', text: 'paywall.perk.unlimited' },
      { icon: 'eye-off', text: 'paywall.perk.noAds' },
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
  const { session } = useAuth();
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
    getPackages()
      .then((p) => {
        setPackages(p);
        // Preselect the annual plan when there is one.
        const pro = p.filter((x) => tierOf(x) === 'pro');
        setSelected((pro.find((x) => x.packageType === 'ANNUAL') ?? pro[0])?.identifier ?? null);
      })
      .catch(() => setMessage(t('paywall.loadFailed')))
      .finally(() => setLoading(false));
  }, [session]);

  const purchase = async () => {
    const pkg = packages.find((p) => p.identifier === selected);
    if (!pkg) return;
    setBusy(true);
    setMessage(null);
    try {
      if (await buy(pkg)) {
        setMessage(t('paywall.welcome'));
        setTimeout(close, 800);
      }
    } catch (e) {
      setMessage(e instanceof Error ? e.message : t('paywall.purchaseFailed'));
    } finally {
      setBusy(false);
    }
  };

  // Onboarding has no screen underneath, so leaving goes to the learn tab.
  const close = () => (onboarding || !router.canGoBack() ? router.replace('/learn') : router.back());

  const pickTier = (id: Tier) => {
    tap();
    setTier(id);
    const list = packages.filter((x) => tierOf(x) === id);
    setSelected((list.find((x) => x.packageType === 'ANNUAL') ?? list[0])?.identifier ?? null);
  };

  const tierPackages = packages.filter((p) => tierOf(p) === tier);

  const doRestore = async () => {
    setBusy(true);
    setMessage(null);
    try {
      setMessage((await restore()) ? t('paywall.restored') : t('paywall.noSubscription'));
    } catch {
      setMessage(t('paywall.restoreFailed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <View style={styles.top}>
        <Pressable accessibilityLabel={t('common.close')} onPress={close} hitSlop={12}>
          <Ionicons name="close" size={28} color={colors.textMuted} />
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.badge}>
          <Ionicons name="diamond" size={36} color={colors.white} />
        </View>
        <Text variant="title" style={styles.center}>
          {t('paywall.title')}
        </Text>
        <Text color={colors.textMuted} style={styles.center}>
          {t('paywall.subtitle')}
        </Text>

        <View style={styles.tiers}>
          {TIERS.map((tr) => {
            const on = tr.id === tier;
            return (
              <Pressable
                key={tr.id}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                onPress={() => pickTier(tr.id)}
                style={[styles.tier, on && { borderColor: tr.color, backgroundColor: tint(tr.color, 0.92) }]}>
                <View style={styles.tierHead}>
                  <Text variant="h3" color={tr.color}>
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

        {!session ? (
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
          </View>
        )}
        {onboarding && (
          <Button title={t('paywall.continueFree')} kind="ghost" color={colors.textMuted} onPress={close} />
        )}
        {message && (
          <Text variant="bodyBold" style={styles.center}>
            {message}
          </Text>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
  content: { padding: spacing.xl, gap: spacing.lg },
  badge: {
    alignSelf: 'center',
    width: 72,
    height: 72,
    borderRadius: radius.xl,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: { textAlign: 'center' },
  flex: { flex: 1 },
  tiers: { gap: spacing.md },
  tier: {
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderBottomWidth: 5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  tierHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  benefit: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  block: { gap: spacing.md },
  plan: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  planOn: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
});
