import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Button, Card, Chip, IconBadge, Screen, Text, tap, type IconName } from '@/components/ui';
import { getPaths, type PathId } from '@/content';
import { interviewTracksOf } from '@/content/interviewTracks';
import { FLAGS } from '@/config/flags';
import { useLocale, useT, type MessageKey } from '@/i18n';
import { sprintMode } from '@/config/offer';
import { useAuth } from '@/lib/auth';
import { usePremium } from '@/lib/premium';
import { useTabBarInset } from '@/lib/tabInset';
import { useProgress } from '@/store/progress';
import { colors, pathColors, radius, spacing, tint } from '@/theme';

const PERSONA: Record<PathId, MessageKey> = {
  ib: 'interview.persona.ib',
  pe: 'interview.persona.pe',
  quant: 'interview.persona.quant',
};

export default function Interview() {
  const { session } = useAuth();
  const inset = useTabBarInset();
  const t = useT();
  const locale = useLocale();
  const premium = usePremium();
  const myPaths = useProgress((s) => s.paths);
  const ordered = [...getPaths(locale)].sort((a, b) => Number(myPaths.includes(b.id)) - Number(myPaths.includes(a.id)));

  return (
    <Screen edges={['top']}>
      <ScrollView contentContainerStyle={[styles.content, inset ? { paddingBottom: inset + 64 } : null]}>
        <View style={styles.hero}>
          <IconBadge name="sparkles" color={colors.navySoft} size={52} />
          <View style={styles.flex}>
            <Text variant="title">{t('interview.title')}</Text>
            <Text variant="small" color={colors.textMuted}>
              {t('interview.subtitle')}
            </Text>
          </View>
        </View>

        {!session ? (
          <Card style={styles.card}>
            <Text variant="h3">{t('interview.signInTitle')}</Text>
            <Text color={colors.textMuted}>{t('interview.signInText')}</Text>
            <Button title={t('common.createAccount')} onPress={() => router.push('/sign-up')} />
          </Card>
        ) : (
          <>
            {!premium.active && (
              <Card style={[styles.card, styles.notice]}>
                <Text variant="bodyBold">{sprintMode ? t('interview.sprintFree') : t('interview.freePlan')}</Text>
                <Text variant="small" color={colors.textMuted}>
                  {sprintMode ? t('interview.sprintHint') : t('interview.premiumHint')}
                </Text>
                <Button
                  title={sprintMode ? t('interview.seeSprint') : t('common.seePremium')}
                  kind="secondary"
                  onPress={() => router.push('/paywall')}
                />
              </Card>
            )}
            {FLAGS.interviewV2 ? (
              <>
                <Text variant="h3">{t('interview.pickRole')}</Text>
                {ordered.map((p) => (
                  <Card key={p.id} style={styles.card}>
                    <View style={styles.pathHead}>
                      <IconBadge name={p.icon.replace('-outline', '') as IconName} color={pathColors[p.id]} size={36} />
                      <Text variant="h3">{p.title}</Text>
                    </View>
                    {interviewTracksOf(p.id).map((tr) => (
                      <Pressable
                        key={tr.id}
                        accessibilityRole="button"
                        onPress={() => {
                          tap();
                          router.push({ pathname: '/interview/v2/[track]', params: { track: tr.id } });
                        }}
                        style={({ pressed }) => [styles.trackRow, pressed && styles.trackPressed]}>
                        <Text style={styles.flex}>{tr.title}</Text>
                        <Ionicons name="chevron-forward" size={18} color={pathColors[p.id]} />
                      </Pressable>
                    ))}
                  </Card>
                ))}
              </>
            ) : (
              ordered.map((p) => (
                <Pressable
                  key={p.id}
                  onPress={() => {
                    tap();
                    router.push({ pathname: '/interview/[path]', params: { path: p.id } });
                  }}
                  style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
                  <IconBadge name={p.icon.replace('-outline', '') as IconName} color={pathColors[p.id]} size={48} />
                  <View style={styles.rowText}>
                    <Text variant="h3">{p.title}</Text>
                    <Text variant="small" color={colors.textMuted}>
                      {t(PERSONA[p.id])}
                    </Text>
                  </View>
                  <View style={[styles.go, { backgroundColor: tint(pathColors[p.id], 0.88) }]}>
                    <Ionicons name="chevron-forward" size={18} color={pathColors[p.id]} />
                  </View>
                </Pressable>
              ))
            )}
          </>
        )}

        {!FLAGS.interviewV2 && (
          <Card style={styles.card}>
            <Chip label={t('common.comingSoon')} color={colors.primary} icon="time-outline" />
            <Text variant="h3">{t('interview.soonTitle')}</Text>
            <Text variant="small" color={colors.textMuted}>
              {t('interview.soonText')}
            </Text>
            {ordered
              .filter((p) => interviewTracksOf(p.id).length > 1)
              .map((p) => (
                <View key={p.id} style={styles.soonRow}>
                  <Text variant="caption" color={colors.textMuted}>
                    {p.short}
                  </Text>
                  <View style={styles.soonChips}>
                    {interviewTracksOf(p.id).map((tr) => (
                      <Chip key={tr.id} label={tr.short} color={pathColors[p.id]} />
                    ))}
                  </View>
                </View>
              ))}
            <View style={styles.soonVoice}>
              <Ionicons name="mic-outline" size={16} color={colors.textMuted} />
              <Text variant="small" color={colors.textMuted} style={styles.flex}>
                {t('interview.soonVoice')}
              </Text>
            </View>
          </Card>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: 64 },
  card: { gap: spacing.sm },
  notice: { backgroundColor: colors.primarySoft, borderColor: colors.primarySoft },
  flex: { flex: 1 },
  hero: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.xl,
    borderWidth: 2,
    borderBottomWidth: 5,
    borderColor: colors.border,
    borderBottomColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },
  pressed: { borderBottomWidth: 2, marginTop: 3 },
  go: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  rowText: { flex: 1, gap: 2 },
  pathHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  trackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  trackPressed: { opacity: 0.6 },
  soonRow: { gap: spacing.xs },
  soonChips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  soonVoice: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
