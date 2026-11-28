import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Button, Card, Screen, Text, tap } from '@/components/ui';
import { PATHS } from '@/content';
import { useAuth } from '@/lib/auth';
import { usePremium } from '@/lib/premium';
import { useProgress } from '@/store/progress';
import { colors, pathColors, radius, spacing } from '@/theme';

const PERSONA: Record<string, string> = {
  ib: 'Bank VP: accounting, valuation, M&A and fit questions',
  pe: 'Fund principal: LBOs, a paper LBO and deal judgment',
  quant: 'Trading firm quant: probability, mental math, market making',
};

export default function Interview() {
  const { session } = useAuth();
  const premium = usePremium();
  const myPaths = useProgress((s) => s.paths);
  const ordered = [...PATHS].sort((a, b) => Number(myPaths.includes(b.id)) - Number(myPaths.includes(a.id)));

  return (
    <Screen edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="title">AI recruiter</Text>
        <Text color={colors.textMuted}>
          Practice a real interview by chat. You get a score and tips at the end.
        </Text>

        {!session ? (
          <Card style={styles.card}>
            <Text variant="h3">Sign in to start</Text>
            <Text color={colors.textMuted}>Mock interviews need a free account.</Text>
            <Button title="Create account" onPress={() => router.push('/sign-up')} />
          </Card>
        ) : (
          <>
            {!premium.active && (
              <Card style={[styles.card, styles.notice]}>
                <Text variant="bodyBold">Free plan: 1 interview per month</Text>
                <Text variant="small" color={colors.textMuted}>
                  Premium gives you up to 20 interviews a month.
                </Text>
                <Button title="See Premium" kind="secondary" onPress={() => router.push('/paywall')} />
              </Card>
            )}
            {ordered.map((p) => (
              <Pressable
                key={p.id}
                onPress={() => {
                  tap();
                  router.push({ pathname: '/interview/[path]', params: { path: p.id } });
                }}
                style={({ pressed }) => [styles.row, pressed && { opacity: 0.85 }]}>
                <View style={[styles.icon, { backgroundColor: pathColors[p.id] }]}>
                  <Ionicons name="chatbubbles" size={22} color={colors.white} />
                </View>
                <View style={styles.rowText}>
                  <Text variant="h3">{p.title}</Text>
                  <Text variant="small" color={colors.textMuted}>
                    {PERSONA[p.id]}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={22} color={colors.textMuted} />
              </Pressable>
            ))}
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: 64 },
  card: { gap: spacing.sm },
  notice: { backgroundColor: colors.primarySoft, borderColor: colors.primarySoft },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  icon: { width: 44, height: 44, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  rowText: { flex: 1, gap: 2 },
});
