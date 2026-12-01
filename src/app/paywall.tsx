import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import type { PurchasesPackage } from 'react-native-purchases';

import { Button, Screen, Text, tap } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useT, type MessageKey } from '@/i18n';
import { buy, getPackages, purchasesAvailable, restore } from '@/lib/purchases';
import { colors, radius, spacing } from '@/theme';

const BENEFITS: { icon: keyof typeof Ionicons.glyphMap; text: MessageKey }[] = [
  { icon: 'chatbubbles', text: 'paywall.benefit1' },
  { icon: 'git-branch', text: 'paywall.benefit2' },
  { icon: 'sparkles', text: 'paywall.benefit3' },
  { icon: 'heart', text: 'paywall.benefit4' },
];

export default function Paywall() {
  const { session } = useAuth();
  const t = useT();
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
        setSelected((p.find((x) => x.packageType === 'ANNUAL') ?? p[0])?.identifier ?? null);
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
        setTimeout(() => router.back(), 800);
      }
    } catch (e) {
      setMessage(e instanceof Error ? e.message : t('paywall.purchaseFailed'));
    } finally {
      setBusy(false);
    }
  };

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
        <Pressable accessibilityLabel={t('common.close')} onPress={() => router.back()} hitSlop={12}>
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

        <View style={styles.benefits}>
          {BENEFITS.map((b) => (
            <View key={b.text} style={styles.benefit}>
              <Ionicons name={b.icon} size={22} color={colors.primary} />
              <Text style={styles.flex}>{t(b.text)}</Text>
            </View>
          ))}
        </View>

        {!session ? (
          <View style={styles.block}>
            <Text color={colors.textMuted} style={styles.center}>
              {t('paywall.needAccount')}
            </Text>
            <Button title={t('common.createAccount')} onPress={() => router.replace('/sign-up')} />
          </View>
        ) : !purchasesAvailable ? (
          <Text color={colors.textMuted} style={styles.center}>
            {t('paywall.unavailable')}
          </Text>
        ) : loading ? (
          <ActivityIndicator color={colors.primary} />
        ) : (
          <View style={styles.block}>
            {packages.map((p) => {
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
            {packages.length === 0 && (
              <Text color={colors.textMuted} style={styles.center}>
                {t('paywall.noPlans')}
              </Text>
            )}
            <Button title={t('paywall.subscribe')} onPress={purchase} loading={busy} disabled={!selected} />
            <Button title={t('paywall.restore')} kind="ghost" onPress={doRestore} disabled={busy} />
            <Text variant="caption" color={colors.textMuted} style={styles.center}>
              {t('paywall.renews')}
            </Text>
          </View>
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
  benefits: { gap: spacing.md, marginVertical: spacing.md },
  benefit: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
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
