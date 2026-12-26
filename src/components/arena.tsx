// Shared pieces of the Arena screens.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { CREW_RATIO, Sprite, type CrewId } from '@/components/Sprite';
import { Button, Card, Text, type IconName } from '@/components/ui';
import { useT } from '@/i18n';
import { ArenaError } from '@/lib/arena';
import { arenaErrorKey, type ArenaQuiz, type FrameItem } from '@/lib/arenaUi';
import { confirmAge } from '@/lib/interview';
import { colors, minTouch, pathColors, spacing, themed } from '@/theme';

export const QUIZ_ICON: Record<ArenaQuiz, IconName> = { general: 'earth', quant: 'stats-chart', ib: 'briefcase', pe: 'trending-up' };
export const quizColor = (quiz: ArenaQuiz): string => (quiz === 'general' ? colors.streak : pathColors[quiz]);

/** Light and dark tone of each metal, the same in every theme. */
const METAL: Record<FrameItem, [string, string]> = {
  gold: ['#FFE08A', '#C28A12'],
  silver: ['#F2F5FA', '#8D99AB'],
  bronze: ['#F0B78A', '#99562A'],
};

/** The player's figure in a circle, with the frame they won. */
export function PlayerAvatar({ figure, frame, size, still }: { figure: CrewId; frame: FrameItem | null; size: number; still?: boolean }) {
  const ring = Math.max(2, Math.round(size * 0.07));
  const metal = frame && METAL[frame];
  const inner = size - 2 * ring;
  // The clips show the whole body with air above it. Zoom in on head and shoulders.
  const clip = inner * 1.75;
  return (
    <View
      style={[
        styles.ring,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: metal ? metal[1] : colors.border },
        metal && { backgroundImage: `linear-gradient(145deg, ${metal[0]} 0%, ${metal[1]} 55%, ${metal[0]} 100%)` },
      ]}>
      <View style={[styles.face, { width: inner, height: inner, borderRadius: inner / 2 }]}>
        <Sprite play={[{ clip: `${figure}-idle` }]} still={still} style={[styles.figure, { height: clip, width: clip * CREW_RATIO, top: inner * 0.1 - clip * 0.24 }]} />
      </View>
    </View>
  );
}

/** Title row with a back or close button. */
export function ArenaHeader({ title, icon = 'chevron-back', onBack }: { title: string; icon?: IconName; onBack?: () => void }) {
  const t = useT();
  return (
    <View style={styles.header}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t(icon === 'close' ? 'common.close' : 'common.back')}
        hitSlop={8}
        onPress={onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/arena')))}
        style={styles.back}>
        <Ionicons name={icon} size={26} color={colors.text} />
      </Pressable>
      <Text variant="h3" style={styles.flex} numberOfLines={1}>
        {title}
      </Text>
    </View>
  );
}

/** Explains an error and offers the step that fixes it. */
export function ArenaErrorCard({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const t = useT();
  const [busy, setBusy] = useState(false);
  const code = error instanceof ArenaError ? error.code : undefined;
  const key = arenaErrorKey(code);
  return (
    <Card style={styles.card}>
      <Text>{t(key ?? 'common.somethingWrong')}</Text>
      {code === 'age' ? (
        <Button
          title={t('setup.age')}
          loading={busy}
          onPress={async () => {
            setBusy(true);
            await confirmAge().catch(() => {});
            setBusy(false);
            onRetry();
          }}
        />
      ) : code === 'auth' ? (
        <Button title={t('common.signIn')} onPress={() => router.push('/sign-in')} />
      ) : (
        code !== 'coming_soon' && code !== 'disabled' && <Button title={t('arena.retry')} kind="secondary" onPress={onRetry} />
      )}
    </Card>
  );
}

const styles = themed(() => StyleSheet.create({
  ring: { alignItems: 'center', justifyContent: 'center' },
  face: { alignItems: 'center', overflow: 'hidden', backgroundColor: colors.primarySoft },
  figure: { position: 'absolute' },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.md },
  back: { width: minTouch, height: minTouch, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  card: { gap: spacing.md },
}));
