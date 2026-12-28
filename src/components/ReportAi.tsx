// "Report AI answer": the flag under an answer of the AI interviewer and the form it opens.
// Used by both interview screens (chat and feedback). What is stored: see src/lib/aiReport.ts.
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Text, tap } from '@/components/ui';
import { useT, type MessageKey } from '@/i18n';
import { MAX_REPORT_NOTE, REPORT_REASONS, reportAi, reportKey, type ReportReason, type ReportTarget } from '@/lib/aiReport';
import { colors, minTouch, radius, spacing, themed } from '@/theme';

/**
 * Keeps what was reported on this screen and which form is open.
 * Render `sheet` once, and give `open` / `isReported` to the flags.
 */
export function useAiReports() {
  const [target, setTarget] = useState<ReportTarget | null>(null);
  const [sent, setSent] = useState<Record<string, true>>({});
  const sheet = target && (
    <ReportSheet
      target={target}
      onClose={() => setTarget(null)}
      onSent={() => setSent((s) => ({ ...s, [reportKey(target)]: true }))}
    />
  );
  return { open: setTarget, isReported: (t: ReportTarget) => !!sent[reportKey(t)], sheet };
}

/** Small flag below an AI answer. After sending it says "Reported" and cannot be pressed again. */
export function ReportFlag({ reported, onPress, light }: { reported: boolean; onPress: () => void; light?: boolean }) {
  const t = useT();
  const color = light ? '#FFFFFF' : colors.textMuted;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t(reported ? 'aiReport.done' : 'aiReport.open')}
      accessibilityState={{ disabled: reported }}
      disabled={reported}
      hitSlop={6}
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [styles.flag, light && styles.flagCenter, pressed && styles.pressed]}>
      <Ionicons name={reported ? 'flag' : 'flag-outline'} size={16} color={color} />
      <Text variant="caption" color={color}>
        {t(reported ? 'aiReport.done' : 'aiReport.open')}
      </Text>
    </Pressable>
  );
}

function ReportSheet({ target, onClose, onSent }: { target: ReportTarget; onClose: () => void; onSent: () => void }) {
  const t = useT();
  const insets = useSafeAreaInsets();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [note, setNote] = useState('');
  const [state, setState] = useState<'form' | 'sending' | 'sent' | 'slow' | 'failed'>('form');

  const send = async () => {
    if (!reason) return;
    setState('sending');
    const r = await reportAi(target, reason, note);
    if (r === 'ok') {
      onSent();
      setState('sent');
    } else setState(r);
  };

  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={StyleSheet.absoluteFill} accessibilityRole="button" accessibilityLabel={t('common.close')} onPress={onClose} />
        <View style={[styles.sheet, { paddingBottom: spacing.lg + insets.bottom }]}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
            <Text variant="h3" accessibilityRole="header">
              {t(target.answer === null ? 'aiReport.titleFeedback' : 'aiReport.title')}
            </Text>
            {state === 'sent' ? (
              <>
                <View accessibilityLiveRegion="polite" style={styles.row}>
                  <Ionicons name="checkmark-circle" size={22} color={colors.success} />
                  <Text style={styles.flex}>{t('aiReport.thanks')}</Text>
                </View>
                <Button title={t('common.done')} onPress={onClose} />
              </>
            ) : (
              <>
                <Text variant="small" color={colors.textMuted}>
                  {t('aiReport.why')}
                </Text>
                <View accessibilityRole="radiogroup" style={styles.reasons}>
                  {REPORT_REASONS.map((r) => (
                    <Pressable
                      key={r}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: reason === r, checked: reason === r }}
                      onPress={() => {
                        tap();
                        setReason(r);
                      }}
                      style={[styles.reason, reason === r && styles.reasonOn]}>
                      <Ionicons
                        name={reason === r ? 'radio-button-on' : 'radio-button-off'}
                        size={22}
                        color={reason === r ? colors.primary : colors.textMuted}
                      />
                      <Text style={styles.flex}>{t(`aiReport.reason.${r}` as MessageKey)}</Text>
                    </Pressable>
                  ))}
                </View>
                <TextInput
                  style={styles.input}
                  accessibilityLabel={t('aiReport.note')}
                  placeholder={t('aiReport.note')}
                  placeholderTextColor={colors.textMuted}
                  value={note}
                  onChangeText={setNote}
                  multiline
                  maxLength={MAX_REPORT_NOTE}
                />
                <Text variant="caption" color={colors.textMuted}>
                  {t('aiReport.privacy')}
                </Text>
                {(state === 'failed' || state === 'slow') && (
                  <View accessibilityLiveRegion="polite" style={styles.row}>
                    <Ionicons name="alert-circle" size={20} color={colors.dangerDark} />
                    <Text variant="small" color={colors.dangerDark} style={styles.flex}>
                      {t(state === 'slow' ? 'aiReport.slow' : 'aiReport.failed')}
                    </Text>
                  </View>
                )}
                <Button title={t('aiReport.send')} icon="flag" onPress={send} disabled={!reason} loading={state === 'sending'} />
                <Button title={t('common.cancel')} kind="ghost" onPress={onClose} />
              </>
            )}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    flex: { flex: 1 },
    pressed: { opacity: 0.6 },
    flag: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: spacing.xs, minHeight: minTouch, paddingHorizontal: spacing.xs, marginTop: -spacing.sm },
    flagCenter: { alignSelf: 'center', marginTop: 0 },
    backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(5,10,25,0.72)' },
    sheet: {
      width: '100%',
      maxWidth: 560,
      maxHeight: '90%',
      alignSelf: 'center',
      backgroundColor: colors.surface,
      borderTopLeftRadius: radius.xl,
      borderTopRightRadius: radius.xl,
      borderTopWidth: 5,
      borderColor: colors.borderStrong,
    },
    content: { padding: spacing.lg, gap: spacing.md },
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    reasons: { gap: spacing.sm },
    reason: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      minHeight: 50,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      borderRadius: radius.lg,
      borderWidth: 2,
      borderColor: colors.borderStrong,
      backgroundColor: colors.surface,
    },
    reasonOn: { borderColor: colors.primary, backgroundColor: colors.surfaceAlt },
    input: {
      minHeight: 72,
      maxHeight: 140,
      borderRadius: radius.lg,
      borderWidth: 2,
      borderColor: colors.borderStrong,
      padding: spacing.md,
      fontSize: 16,
      color: colors.text,
      backgroundColor: colors.bg,
      textAlignVertical: 'top',
    },
  })
);
