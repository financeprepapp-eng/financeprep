// AI recruiter v2: setup, chat and feedback for one role track. Unreachable while
// FLAGS.interviewV2 is false (the route redirects and src/lib/interview.ts refuses to call).
import { Ionicons } from '@expo/vector-icons';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type ScrollViewInstance,
} from 'react-native';

import { Button, Card, Chip, ProgressBar, Screen, Text, tap } from '@/components/ui';
import { FLAGS } from '@/config/flags';
import { getUnit } from '@/content';
import { INTERVIEW_TRACKS, type InterviewTrackId } from '@/content/interviewTracks';
import { useLocale, useT, type MessageKey } from '@/i18n';
import {
  finishInterviewV2,
  InterviewError,
  sendAnswerV2,
  confirmAge,
  startInterviewV2,
  type InterviewFeedback,
  type InterviewLength,
  type InterviewTurn,
  type StageInfo,
} from '@/lib/interview';
import { errorKey, MAX_ANSWER_CHARS, type ChatError } from '@/lib/interviewUi';
import { colors, pathColors, radius, spacing, themed } from '@/theme';

type Msg = { role: 'user' | 'assistant'; content: string };

export default function InterviewV2() {
  const { track: trackId } = useLocalSearchParams<{ track: InterviewTrackId }>();
  const t = useT();
  const locale = useLocale();
  const track = INTERVIEW_TRACKS.find((x) => x.id === trackId);
  const color = track ? pathColors[track.path] : colors.primary;

  const [length, setLength] = useState<InterviewLength>('short');
  const [ageOk, setAgeOk] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [stage, setStage] = useState<StageInfo | null>(null);
  const [turnsLeft, setTurnsLeft] = useState<number | null>(null);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [closed, setClosed] = useState<'underage' | 'abuse' | null>(null);
  const [support, setSupport] = useState(false);
  const [error, setError] = useState<ChatError | null>(null);
  const [result, setResult] = useState<{ feedback: InterviewFeedback | null } | null>(null);
  const scroll = useRef<ScrollViewInstance>(null);

  if (!FLAGS.interviewV2 || !track) return <Redirect href="/(tabs)/interview" />;

  const fail = (e: unknown) =>
    setError(e instanceof InterviewError ? { code: e.code, text: e.message, retryAfterSec: e.retryAfterSec } : { text: t('common.somethingWrong') });

  const apply = (r: InterviewTurn) => {
    setSessionId(r.sessionId);
    if (r.reply) setMessages((m) => [...m, { role: 'assistant', content: r.reply }]);
    setStage(r.stage);
    setTurnsLeft(r.turnsLeft);
    if (r.support) setSupport(true);
    if (r.done) {
      setDone(true);
      if (r.endReason === 'underage' || r.endReason === 'abuse') setClosed(r.endReason);
    }
  };

  const start = async () => {
    setBusy(true);
    setError(null);
    try {
      // The checkbox above is stored on the account; the server checks it there.
      if (!ageOk) return;
      await confirmAge();
      apply(await startInterviewV2({ track: track.id, locale, length }));
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  const send = async () => {
    const text = input.trim();
    if (!text || !sessionId || busy || done) return;
    setInput('');
    setError(null);
    setMessages((m) => [...m, { role: 'user', content: text }]);
    setBusy(true);
    try {
      apply(await sendAnswerV2(sessionId, text));
    } catch (e) {
      // The server stores an answer only once the interviewer has replied, so the same
      // text can be sent again: take the bubble back and refill the input.
      setMessages((m) => m.slice(0, -1));
      setInput(text);
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  const finish = async () => {
    if (!sessionId) return;
    setBusy(true);
    setError(null);
    try {
      const r = await finishInterviewV2(sessionId);
      setResult({ feedback: r.feedback });
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  const errorCard = error && (
    <Card style={styles.error}>
      <Text color={colors.danger}>{errorKey(error) ? t(errorKey(error)!) : error.text}</Text>
      {error.code === 'limit' && <Button title={t('common.seePremium')} onPress={() => router.push('/paywall')} />}
    </Card>
  );

  if (result) return <FeedbackView feedback={result.feedback} color={color} />;

  if (!sessionId) {
    return (
      <Screen area="interview" glow={false}>
        <Header title={track.title} />
        <ScrollView contentContainerStyle={styles.setup}>
          <Text variant="title">{track.title}</Text>
          <Text color={colors.textMuted}>{t('setup.rules')}</Text>
          <Card style={styles.section}>
            <Text variant="h3">{t('setup.length')}</Text>
            <View style={styles.options}>
              {(['short', 'full'] as const).map((l) => (
                <Pressable
                  key={l}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: length === l }}
                  onPress={() => {
                    tap();
                    setLength(l);
                  }}
                  style={[styles.option, length === l && { borderColor: color, backgroundColor: colors.bg }]}>
                  <Text variant="bodyBold" color={length === l ? color : colors.text}>
                    {t(`setup.${l}` as MessageKey)}
                  </Text>
                </Pressable>
              ))}
            </View>
          </Card>
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: ageOk }}
            onPress={() => {
              tap();
              setAgeOk((v) => !v);
            }}
            style={styles.check}>
            <Ionicons name={ageOk ? 'checkbox' : 'square-outline'} size={24} color={ageOk ? color : colors.textMuted} />
            <Text style={styles.flex}>{t('setup.age')}</Text>
          </Pressable>
          <Text variant="caption" color={colors.textMuted}>
            {t('chat.aiNotice')}
          </Text>
          {errorCard}
          <Button title={t('setup.start')} color={color} onPress={start} disabled={!ageOk || busy} />
          {busy && <ActivityIndicator color={colors.textMuted} />}
        </ScrollView>
      </Screen>
    );
  }

  return (
    <Screen area="interview" glow={false}>
      <Header
        title={track.title}
        subtitle={turnsLeft !== null && !done ? t('chat.answersLeft', { n: turnsLeft }) : undefined}
        right={
          !done && messages.length > 1 ? (
            <Button title={t('chat.end')} kind="ghost" color={color} onPress={finish} disabled={busy} style={styles.endBtn} />
          ) : undefined
        }
      />
      {stage && (
        <View style={styles.stage}>
          <Text variant="caption" color={colors.textMuted}>
            {t('chat.stage', { i: stage.index, n: stage.total, title: stage.title })}
          </Text>
          <ProgressBar value={stage.index / stage.total} color={color} height={6} />
        </View>
      )}

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          ref={scroll}
          contentContainerStyle={styles.chat}
          onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}>
          <Text variant="caption" color={colors.textMuted} style={styles.center}>
            {t('chat.aiNotice')}
          </Text>
          {messages.map((m, i) => (
            <View key={i} style={[styles.bubble, m.role === 'user' ? [styles.mine, { backgroundColor: color }] : styles.theirs]}>
              <Text color={m.role === 'user' ? colors.white : colors.text}>{m.content}</Text>
            </View>
          ))}
          {busy && (
            <View style={[styles.bubble, styles.theirs]}>
              <ActivityIndicator color={colors.textMuted} />
            </View>
          )}
          {support && (
            <Card style={styles.section}>
              <Text variant="small">{t('chat.support')}</Text>
            </Card>
          )}
          {closed && (
            <Card style={styles.section}>
              <Text variant="small">{t(closed === 'underage' ? 'chat.closedAge' : 'chat.closedAbuse')}</Text>
            </Card>
          )}
          {errorCard}
        </ScrollView>

        {done ? (
          <View style={styles.doneRow}>
            {closed === 'underage' ? (
              <Button title={t('common.done')} onPress={() => router.back()} />
            ) : (
              <Button title={t('chat.getFeedback')} color={color} onPress={finish} disabled={busy} />
            )}
          </View>
        ) : (
          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              value={input}
              onChangeText={setInput}
              placeholder={t('common.yourAnswer')}
              placeholderTextColor={colors.textMuted}
              multiline
              maxLength={MAX_ANSWER_CHARS}
              editable={!busy}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('chat.send')}
              onPress={send}
              disabled={!input.trim() || busy}
              style={[styles.send, { backgroundColor: color, opacity: !input.trim() || busy ? 0.4 : 1 }]}>
              <Ionicons name="arrow-up" size={22} color={colors.white} />
            </Pressable>
          </View>
        )}
      </KeyboardAvoidingView>
    </Screen>
  );
}

function Header({ title, subtitle, right }: { title: string; subtitle?: string; right?: React.ReactNode }) {
  const t = useT();
  return (
    <View style={styles.header}>
      <Pressable accessibilityRole="button" accessibilityLabel={t('common.close')} onPress={() => router.back()} hitSlop={12}>
        <Ionicons name="close" size={28} color={colors.textMuted} />
      </Pressable>
      <View style={styles.flex}>
        <Text variant="bodyBold">{title}</Text>
        {subtitle && (
          <Text variant="caption" color={colors.textMuted}>
            {subtitle}
          </Text>
        )}
      </View>
      {right}
    </View>
  );
}

function FeedbackView({ feedback, color }: { feedback: InterviewFeedback | null; color: string }) {
  const t = useT();
  const locale = useLocale();
  if (!feedback) {
    return (
      <Screen area="interview" glow={false}>
        <View style={styles.feedback}>
          <Text variant="title">{t('chat.feedback')}</Text>
          <Text color={colors.textMuted}>{t('chat.noFeedback')}</Text>
          <Button title={t('common.done')} onPress={() => router.back()} />
        </View>
      </Screen>
    );
  }
  return (
    <Screen area="interview" glow={false}>
      <ScrollView contentContainerStyle={styles.feedback}>
        <Text variant="title">{t('chat.feedback')}</Text>
        <View style={[styles.score, { borderColor: color }]}>
          <Text variant="title" color={color}>
            {feedback.score}
          </Text>
          <Text variant="caption" color={colors.textMuted}>
            {t('chat.outOf')}
          </Text>
        </View>
        <View style={styles.centerRow}>
          <Chip label={t(`band.${feedback.band}` as MessageKey)} color={color} />
        </View>
        {feedback.confidence === 'low' && (
          <Text variant="small" color={colors.textMuted} style={styles.center}>
            {t('chat.lowConfidence')}
          </Text>
        )}
        <Text>{feedback.summary}</Text>

        <Card style={styles.section}>
          <Text variant="h3">{t('chat.rubric')}</Text>
          {feedback.criteria.map((c) => (
            <View key={c.key} style={styles.criterion}>
              <View style={styles.criterionHead}>
                <Text variant="bodyBold" style={styles.flex}>
                  {c.label}
                </Text>
                <Text variant="bodyBold" color={color}>
                  {c.score}/5
                </Text>
              </View>
              <ProgressBar value={c.score / 5} color={color} height={8} />
              {!!c.comment && <Text variant="small">{c.comment}</Text>}
              {!!c.evidence && (
                <Text variant="small" color={colors.textMuted}>
                  {t('chat.evidence')}: “{c.evidence}”
                </Text>
              )}
            </View>
          ))}
        </Card>

        <List title={t('chat.wentWell')} items={feedback.strengths} icon="checkmark-circle" color={colors.success} />
        <List title={t('chat.improve')} items={feedback.improvements} icon="arrow-up-circle" color={colors.warning} />

        {feedback.model_answers.length > 0 && (
          <Card style={styles.section}>
            <Text variant="h3">{t('chat.modelAnswers')}</Text>
            {feedback.model_answers.map((m, i) => (
              <View key={i} style={styles.criterion}>
                <Text variant="bodyBold">{m.question}</Text>
                <Text variant="small">{m.better_answer}</Text>
              </View>
            ))}
          </Card>
        )}

        {feedback.recommended_topics.length > 0 && (
          <Card style={styles.section}>
            <Text variant="h3">{t('chat.review')}</Text>
            {feedback.recommended_topics.map((topic) => {
              const units = topic.unitIds.map((id) => getUnit(id, locale)?.title).filter(Boolean);
              return (
                <View key={topic.id} style={styles.item}>
                  <Ionicons name="book" size={18} color={color} />
                  <View style={styles.flex}>
                    <Text variant="small">{topic.label}</Text>
                    {units.length > 0 && (
                      <Text variant="caption" color={colors.textMuted}>
                        {units.join(' · ')}
                      </Text>
                    )}
                  </View>
                </View>
              );
            })}
          </Card>
        )}

        <Text variant="caption" color={colors.textMuted} style={styles.center}>
          {feedback.disclaimer || t('chat.aiNotice')}
        </Text>
        <Button title={t('common.done')} onPress={() => router.back()} />
      </ScrollView>
    </Screen>
  );
}

function List({ title, items, icon, color }: { title: string; items: string[]; icon: keyof typeof Ionicons.glyphMap; color: string }) {
  if (!items.length) return null;
  return (
    <Card style={styles.section}>
      <Text variant="h3">{title}</Text>
      {items.map((text, i) => (
        <View key={i} style={styles.item}>
          <Ionicons name={icon} size={18} color={color} />
          <Text variant="small" style={styles.flex}>
            {text}
          </Text>
        </View>
      ))}
    </Card>
  );
}

const styles = themed(() =>
  StyleSheet.create({
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  centerRow: { flexDirection: 'row', justifyContent: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  endBtn: { minHeight: 36, paddingHorizontal: spacing.md },
  stage: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, gap: spacing.xs },
  setup: { padding: spacing.xl, gap: spacing.lg },
  options: { flexDirection: 'row', gap: spacing.sm },
  option: {
    flex: 1,
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  check: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  chat: { padding: spacing.lg, gap: spacing.md },
  bubble: { maxWidth: '85%', padding: spacing.md, borderRadius: radius.lg },
  mine: { alignSelf: 'flex-end', borderBottomRightRadius: 4 },
  theirs: { alignSelf: 'flex-start', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderBottomLeftRadius: 4 },
  error: { gap: spacing.sm, borderColor: colors.dangerSoft, backgroundColor: colors.dangerSoft },
  doneRow: { padding: spacing.md, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    padding: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  input: {
    flex: 1,
    maxHeight: 140,
    minHeight: 44,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.bg,
  },
  send: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  feedback: { padding: spacing.xl, gap: spacing.lg },
  score: { alignSelf: 'center', alignItems: 'center', borderWidth: 4, borderRadius: 999, width: 140, height: 140, justifyContent: 'center' },
  section: { gap: spacing.sm },
  criterion: { gap: spacing.xs },
  criterionHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  item: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
})
);
