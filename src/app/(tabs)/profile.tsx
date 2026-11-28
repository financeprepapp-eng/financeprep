import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Alert, Platform, ScrollView, StyleSheet, View } from 'react-native';

import { Button, Card, Screen, Text } from '@/components/ui';
import { getPath } from '@/content';
import { deleteAccount, signOut, useAuth } from '@/lib/auth';
import { usePremium } from '@/lib/premium';
import { useProgress, visibleStreak } from '@/store/progress';
import { colors, pathColors, spacing } from '@/theme';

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
        <Text variant="title">Profile</Text>

        <View style={styles.statsRow}>
          <StatCard icon="flame" color={colors.streak} value={visibleStreak(s.streak)} label="Day streak" />
          <StatCard icon="flash" color={colors.xp} value={s.xp} label="Total XP" />
          <StatCard icon="checkmark-done" color={colors.success} value={lessons} label="Lessons" />
        </View>
        <Text variant="small" color={colors.textMuted}>
          Longest streak: {s.streak.longest} days
        </Text>

        <Card style={styles.card}>
          <Text variant="h3">My paths</Text>
          {s.paths.map((p) => (
            <View key={p} style={styles.pathRow}>
              <View style={[styles.dot, { backgroundColor: pathColors[p] }]} />
              <Text>{getPath(p).title}</Text>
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
    <Card style={styles.stat}>
      <Ionicons name={icon} size={22} color={color} />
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
  stat: { flex: 1, alignItems: 'center', gap: 2, padding: spacing.md },
  card: { gap: spacing.md },
  pathRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  dot: { width: 12, height: 12, borderRadius: 6 },
});
