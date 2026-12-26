// Shared pieces of the Arena screens.
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, View, type ImageStyle, type StyleProp } from 'react-native';

import { CREW_RATIO, Sprite, type CrewId } from '@/components/Sprite';
import { Button, Card, Text, type IconName } from '@/components/ui';
import { useLocale, useT } from '@/i18n';
import { ArenaError, getProof, type ArenaProof } from '@/lib/arena';
import { arenaErrorKey, bannerParts, lookName, type ArenaQuiz, type FrameItem, type Rarity } from '@/lib/arenaUi';
import { confirmAge } from '@/lib/interview';
import { useReducedMotion } from '@/lib/motion';
import { colors, minTouch, pathColors, radius, spacing, themed } from '@/theme';

export const QUIZ_ICON: Record<ArenaQuiz, IconName> = { general: 'earth', quant: 'stats-chart', ib: 'briefcase', pe: 'trending-up' };
export const quizColor = (quiz: ArenaQuiz): string => (quiz === 'general' ? colors.streak : pathColors[quiz]);

/** Light and dark tone of each metal, the same in every theme. */
const METAL: Record<FrameItem, [string, string]> = {
  gold: ['#FFE08A', '#C28A12'],
  silver: ['#F2F5FA', '#8D99AB'],
  bronze: ['#F0B78A', '#99562A'],
};

const BANNERS: Record<string, number> = {
  'cosmos-1': require('../../assets/arena/cosmos-1.webp'),
  'cosmos-2': require('../../assets/arena/cosmos-2.webp'),
  'cosmos-3': require('../../assets/arena/cosmos-3.webp'),
  'metal-1': require('../../assets/arena/metal-1.webp'),
  'metal-2': require('../../assets/arena/metal-2.webp'),
  'metal-3': require('../../assets/arena/metal-3.webp'),
  'skyline-1': require('../../assets/arena/skyline-1.webp'),
  'skyline-2': require('../../assets/arena/skyline-2.webp'),
  'skyline-3': require('../../assets/arena/skyline-3.webp'),
};
/** Looks newer than this app version come from the public storage bucket `arena`. */
const bannerSource = (item: string) => BANNERS[item] ?? { uri: `${process.env.EXPO_PUBLIC_SUPABASE_URL}/storage/v1/object/public/arena/${encodeURIComponent(item)}.webp` };

/** An animated prize banner (twice as wide as high). `still` for lists. */
export function ArenaBanner({ item, still, style }: { item: string; still?: boolean; style?: StyleProp<ImageStyle> }) {
  const reduced = useReducedMotion();
  return (
    <Image
      source={bannerSource(item)}
      style={[styles.banner, style]}
      contentFit="cover"
      contentPosition={{ left: '70%', top: '50%' }}
      autoplay={!still && !reduced}
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}

/** Fixed colours, so a rarity looks the same in every theme. */
const RARITY: Record<Rarity, [background: string, text: string]> = {
  new: ['#DDE3EC', '#28303C'],
  rare: ['#BFE0FF', '#0B3C66'],
  epic: ['#E3CCFF', '#43147A'],
  legend: ['#FFD769', '#4A2F00'],
};
export function RarityTag({ rarity }: { rarity: Rarity }) {
  const t = useT();
  const [backgroundColor, color] = RARITY[rarity];
  return (
    <View style={[styles.tag, { backgroundColor }]}>
      <Text variant="caption" color={color} style={styles.bold}>
        {t(`arena.rarity.${rarity}`)}
      </Text>
    </View>
  );
}

/** "January 2027" for a month such as 2027-01. */
export function useMonthName() {
  const locale = useLocale();
  return (month: string) => new Date(`${month}-15T00:00:00Z`).toLocaleDateString(locale, { month: 'long', year: 'numeric' });
}

/** Asks the server whether a player's banner is real and shows who won it, where and when. */
export function ProofSheet({ name, onClose }: { name: string; onClose: () => void }) {
  const t = useT();
  const monthName = useMonthName();
  const [proof, setProof] = useState<ArenaProof | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let current = true;
    setError(null);
    getProof(name)
      .then((p) => current && setProof(p))
      .catch((e) => current && setError(e));
    return () => {
      current = false;
    };
  }, [name, tries]);
  const rows: [string, string][] = proof
    ? [
        [t('arena.proof.by'), proof.name],
        [t('arena.proof.quiz'), t(`arena.quiz.${proof.quiz}`)],
        [t('arena.proof.place'), String(proof.place)],
        [t('arena.proof.out'), monthName(proof.month)],
        [t('arena.proof.number'), proof.number],
      ]
    : [];
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          {error ? (
            <ArenaErrorCard error={error} onRetry={() => setTries((n) => n + 1)} />
          ) : !proof ? (
            <ActivityIndicator color={colors.primary} style={styles.loading} />
          ) : (
            <>
              <ArenaBanner item={proof.item} style={styles.sheetBanner} />
              <View style={styles.proofHead}>
                <Ionicons name="shield-checkmark" size={24} color={colors.success} />
                <Text variant="h3" style={styles.flex}>
                  {t('arena.proof.title')}
                </Text>
                <RarityTag rarity={proof.rarity} />
              </View>
              <Text color={colors.textMuted}>
                {t('arena.bannerName', { look: lookName(bannerParts(proof.item).look, t), n: proof.place })}
                {'\n'}
                {t('arena.owners', { n: proof.owners })}
              </Text>
              {rows.map(([label, value]) => (
                <View key={label} style={styles.proofRow} accessible>
                  <Text color={colors.textMuted}>{label}</Text>
                  <Text variant="bodyBold" style={styles.value}>
                    {value}
                  </Text>
                </View>
              ))}
            </>
          )}
          <Button title={t('common.close')} kind={proof ? 'primary' : 'ghost'} onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

/** The player's figure in a circle, with the frame they won. The crown is for last week's winners. */
export function PlayerAvatar({ figure, frame, size, still, crown }: { figure: CrewId; frame: FrameItem | null; size: number; still?: boolean; crown?: boolean }) {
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
      {crown && <MaterialCommunityIcons name="crown" size={size * 0.46} color="#FFC94D" style={[styles.crown, { top: -size * 0.31 }]} />}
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
  crown: { position: 'absolute', textShadowColor: 'rgba(0,0,0,0.55)', textShadowRadius: 3, textShadowOffset: { width: 0, height: 1 } },
  banner: { width: '100%', aspectRatio: 2, borderRadius: radius.lg, backgroundColor: '#0B0A0D' },
  tag: { alignSelf: 'flex-start', paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: radius.pill },
  bold: { fontWeight: '800' },
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg, backgroundColor: 'rgba(5,10,25,0.72)' },
  sheet: { width: '100%', maxWidth: 400, gap: spacing.md, padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.surface },
  sheetBanner: { borderRadius: radius.md },
  loading: { marginVertical: spacing.xl },
  proofHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  proofRow: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md },
  value: { flexShrink: 1, textAlign: 'right' },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.md },
  back: { width: minTouch, height: minTouch, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  card: { gap: spacing.md },
}));
