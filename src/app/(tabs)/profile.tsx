import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Alert, Platform, ScrollView, StyleSheet, View } from 'react-native';

import { Button, Card, Chip, IconBadge, Screen, Text, type IconName } from '@/components/ui';
import { getPath } from '@/content';
import { deleteAccount, signOut, useAuth } from '@/lib/auth';
import { usePremium } from '@/lib/premium';
import { useProgress, visibleStreak } from '@/store/progress';
import { colors, pathColors, radius, shade, spacing, tint } from '@/theme';

function confirm(title: string, message: string, onYes: () => void) {
  if (Platform.OS === 'web') {
    if (globalThis.confirm?.(`${title}\n\n${message}`)) onYes();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'OK', style: 'destructive', onPress: onYes },
  ]);
}

export default function Profile() {
  const { session } = useAuth();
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
            <Text variant="title">Profile</Text>
            <Text variant="small" color={colors.textMuted} numberOfLines={1}>
              {session ? session.user.email : 'Guest · progress saved on this device'}
            </Text>
          </View>
          {premium.active && <Chip label="Premium" icon="diamond" color={colors.xp} />}
        </View>

        <View style={styles.statsRow}>
          <StatCard icon="flame" color={colors.streak} value={visibleStreak(s.streak)} label="Day streak" />
          <StatCard icon="flash" color={colors.xp} value={s.xp} label="Total XP" />
          <StatCard icon="checkmark-done" color={colors.success} value={lessons} label="Lessons" />
        </View>
        <View style={styles.longest}>
          <Ionicons name="medal" size={18} color={colors.gold} />
          <Text variant="small" color={colors.textMuted}>
            Longest streak: {s.streak.longest} days
          </Text>
        </View>

        <Card style={styles.card}>
          <Text variant="h3">My paths</Text>
          {s.paths.map((p) => (
            <View key={p} style={styles.pathRow}>
              <IconBadge name={getPath(p).icon as IconName} color={pathColors[p]} size={36} />
              <Text variant="bodyBold">{getPath(p).title}</Text>
            </View>
          ))}
          <Button title="Change paths" kind="secondary" onPress={() => router.push('/onboarding')} />
        </Card>

        <Card style={styles.card}>
          <Text variant="h3">Subscription</Text>
          <Text color={colors.textMuted}>{premium.active ? 'Premium is active.' : 'You are on the free plan.'}</Text>
          {!premium.active && <Button title="See Premium" onPress={() => router.push('/paywall')} />}
        </Card>

        <Card style={styles.card}>
          <Text variant="h3">Account</Text>
          {session ? (
            <>
              <Text color={colors.textMuted}>Signed in as {session.user.email}</Text>
              <Button title="Sign out" kind="secondary" onPress={() => signOut()} />
              <Button
                title="Delete account"
                kind="ghost"
                color={colors.danger}
                onPress={() =>
                  confirm(
                    'Delete account?',
                    'This permanently deletes your account, progress and interviews. Subscriptions must be cancelled separately in your store settings.',
                    async () => {
                      try {
                        await deleteAccount();
                        s.reset();
                        router.replace('/');
                      } catch (e) {
                        const msg = e instanceof Error ? e.message : 'Something went wrong';
                        if (Platform.OS === 'web') globalThis.alert?.(msg);
                        else Alert.alert('Error', msg);
                      }
                    }
                  )
                }
              />
            </>
          ) : (
            <>
              <Text color={colors.textMuted}>Your progress is only saved on this device.</Text>
              <Button title="Create account" onPress={() => router.push('/sign-up')} />
              <Button title="Sign in" kind="ghost" onPress={() => router.push('/sign-in')} />
            </>
          )}
        </Card>

        <Button
          title="Reset progress on this device"
          kind="ghost"
          color={colors.danger}
          onPress={() =>
            confirm('Reset progress?', 'This clears XP, streak and lessons on this device.', () => {
              s.reset();
              router.replace('/');
            })
          }
        />
      </ScrollView>
    </Screen>
  );
}

function StatCard({ icon, color, value, label }: { icon: keyof typeof Ionicons.glyphMap; color: string; value: number; label: string }) {
  return (
    <Card style={[styles.stat, { borderColor: tint(color, 0.75), borderBottomColor: tint(color, 0.55) }]}>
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

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: 64 },
  statsRow: { flexDirection: 'row', gap: spacing.md },
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primary,
    borderBottomWidth: 5,
    borderBottomColor: shade(colors.primary),
    alignItems: 'center',
    justifyContent: 'center',
  },
  longest: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: -spacing.sm },
  stat: { flex: 1, alignItems: 'center', gap: 4, padding: spacing.md, borderWidth: 2, borderBottomWidth: 5, borderRadius: radius.lg },
  statIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  card: { gap: spacing.md },
  pathRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
});
