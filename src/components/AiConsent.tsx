// Permission to send interview answers to the AI provider. Apple's guideline 5.1.2(i) asks for it
// before personal data goes to a third-party AI. Text and privacy policy must say the same.
import { Ionicons } from '@expo/vector-icons';
import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState, type ReactNode } from 'react';
import { Alert, Platform, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LegalLinks } from '@/components/LegalLinks';
import { RoomBar, RoomScene } from '@/components/tower/MeetingRoom';
import { Button, Text, type IconName } from '@/components/ui';
import { MIN_ACCOUNT_AGE } from '@/config/legal';
import { useT, type MessageKey } from '@/i18n';
import { useAgeSignal } from '@/lib/ageSignal';
import { hasAiConsent, setAiConsent, useAuth } from '@/lib/auth';
import { colors, minTouch, spacing, themed } from '@/theme';

const POINTS: { icon: IconName; text: MessageKey }[] = [
  { icon: 'paper-plane', text: 'aiConsent.what' },
  { icon: 'eye-off', text: 'aiConsent.not' },
  { icon: 'time', text: 'aiConsent.use' },
];

/** Shows the interview only after the user allowed it, and not below the minimum age. Nothing is sent before. */
export function AiConsentGate({ children }: { children: ReactNode }) {
  const t = useT();
  const { session, loading } = useAuth();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const age = useAgeSignal((s) => s.state);

  if (loading || age === 'checking') return null;
  if (age === 'young')
    return (
      <View style={styles.screen}>
        {focused && <StatusBar style="light" />}
        <RoomBar title={t('interview.title')} onClose={() => router.back()} />
        <View style={styles.content}>
          <Text>{t('age.store', { age: MIN_ACCOUNT_AGE })}</Text>
          <Button title={t('common.close')} onPress={() => router.back()} />
        </View>
      </View>
    );
  // Without an account the server refuses the interview anyway and the screen explains it.
  if (!session || hasAiConsent(session)) return children;

  const allow = async () => {
    setBusy(true);
    setFailed(false);
    try {
      await setAiConsent(true);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.screen}>
      {focused && <StatusBar style="light" />}
      <RoomBar title={t('interview.title')} onClose={() => router.back()} />
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xl }}>
        <RoomScene height={180} pose="nova-happy" />
        <View style={styles.content}>
          <Text variant="title" accessibilityRole="header">
            {t('aiConsent.title')}
          </Text>
          <Text>{t('aiConsent.text')}</Text>
          {POINTS.map((p) => (
            <View key={p.text} style={styles.row}>
              <Ionicons name={p.icon} size={22} color={colors.primary} />
              <Text style={styles.flex}>{t(p.text)}</Text>
            </View>
          ))}
          <Text variant="small" color={colors.textMuted}>
            {t('aiConsent.withdraw')}
          </Text>
          {failed && (
            <Text accessibilityLiveRegion="polite" color={colors.dangerDark}>
              {t('common.somethingWrong')}
            </Text>
          )}
          <Button title={t('aiConsent.allow')} onPress={allow} loading={busy} />
          <Button title={t('aiConsent.decline')} kind="ghost" onPress={() => router.back()} disabled={busy} />
          <LegalLinks docs={['privacy']} />
        </View>
      </ScrollView>
    </View>
  );
}

/** Profile row to withdraw the permission. Shown once it was given. */
export function AiConsentRow() {
  const t = useT();
  const { session } = useAuth();
  const [busy, setBusy] = useState(false);
  if (!hasAiConsent(session)) return null;

  const withdraw = async () => {
    setBusy(true);
    try {
      await setAiConsent(false);
    } catch {
      if (Platform.OS === 'web') globalThis.alert?.(t('common.somethingWrong'));
      else Alert.alert(t('common.error'), t('common.somethingWrong'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.row}>
      <View style={styles.flex}>
        <Text variant="bodyBold">{t('aiConsent.row')}</Text>
        <Text variant="small" color={colors.textMuted}>
          {t('aiConsent.rowHint')}
        </Text>
      </View>
      <Switch accessibilityLabel={t('aiConsent.row')} value={!busy} disabled={busy} onValueChange={withdraw} trackColor={{ true: colors.success }} />
    </View>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.bg },
    content: { padding: spacing.xl, gap: spacing.lg, width: '100%', maxWidth: 560, alignSelf: 'center' },
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: minTouch },
    flex: { flex: 1 },
  })
);
