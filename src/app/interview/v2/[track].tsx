// AI recruiter v2: setup, chat and feedback for one role track. Unreachable while
// FLAGS.interviewV2 is false (the route redirects and src/lib/interview.ts refuses to call).
import { Ionicons } from '@expo/vector-icons';
import { Redirect, router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Fragment, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AiConsentGate } from '@/components/AiConsent';
import {
  AnswerBar,
  BarKey,
  ChoiceKey,
  Evaluation,
  MeetingRoom,
  Message,
  Notice,
  RoomBar,
  RoomScene,
  RubricRow,
  Sheet,
  SheetItem,
  SheetList,
  StageLights,
  ThinkingDots,
  canRetry,
} from '@/components/tower/MeetingRoom';
import { ReportFlag, useAiReports } from '@/components/ReportAi';
import { Button, Text, tap } from '@/components/ui';
import { FLAGS } from '@/config/flags';
import { getUnit } from '@/content';
import { INTERVIEW_TRACKS, type InterviewTrackId } from '@/content/interviewTracks';
import { useLocale, useT, type MessageKey } from '@/i18n';
import { answerNumber } from '@/lib/aiReport';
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
import { colors, ink, minTouch, spacing, themed } from '@/theme';

type Msg = { role: 'user' | 'assistant'; content: string };

export default function InterviewV2Screen() {
  return (
    <AiConsentGate>
      <InterviewV2 />
    </AiConsentGate>
  );
}

function InterviewV2() {
  const { track: trackId } = useLocalSearchParams<{ track: InterviewTrackId }>();
  const t = useT();
  const locale = useLocale();
  const track = INTERVIEW_TRACKS.find((x) => x.id === trackId);
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();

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
  const [error, setError] = useState<(ChatError & { during: 'start' | 'send' | 'end' }) | null>(null);
  const [result, setResult] = useState<{ feedback: InterviewFeedback | null } | null>(null);
  const scroll = useRef<ScrollViewInstance>(null);
  const reports = useAiReports();

  if (!FLAGS.interviewV2 || !track) return <Redirect href="/(tabs)/interview" />;

  const fail = (e: unknown, during: 'start' | 'send' | 'end') =>
    setError({
      ...(e instanceof InterviewError ? { code: e.code, text: e.message, retryAfterSec: e.retryAfterSec } : { text: t('common.somethingWrong') }),
      during,
    });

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
      fail(e, 'start');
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
      setInput((typed) => (typed.trim() ? `${text}\n${typed}` : text));
      fail(e, 'send');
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
      fail(e, 'end');
    } finally {
      setBusy(false);
    }
  };

  const retry = error && canRetry(error.code) ? { start, send, end: finish }[error.during] : null;
  const message = error && (errorKey(error) ? t(errorKey(error)!) : error.text);
  const errorCard = error && (
    <Notice
      danger
      icon="alert-circle"
      title={retry ? t('chat.stuck') : undefined}
      text={error.during === 'send' ? `${message} ${t('chat.answerKept')}` : message!}>
      {/* While setting up, the start button below is the retry. */}
      {retry && !busy && error.during !== 'start' && <Button title={t('sprint.retry')} kind="secondary" icon="refresh" onPress={retry} />}
      {error.code === 'limit' && <Button title={t('common.seePremium')} onPress={() => router.push('/paywall')} />}
    </Notice>
  );
  const statusBar = focused && <StatusBar style="light" />;

  if (result) {
    return (
      <>
        {statusBar}
        <FeedbackView feedback={result.feedback} sessionId={sessionId} />
      </>
    );
  }

  if (!sessionId) {
    return (
      <View style={styles.setupScreen}>
        {statusBar}
        <RoomBar title={track.title} onClose={() => router.back()} />
        <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xl }}>
          <RoomScene height={200} pose={busy ? 'nova-think' : 'nova-happy'} display={busy ? '• • •' : undefined} />
          <View style={styles.setup}>
            <Text variant="title">{track.title}</Text>
            <Text color={colors.textMuted}>{t('setup.rules')}</Text>
            <View style={styles.length}>
              <Text variant="h2">{t('setup.length')}</Text>
              <View style={styles.options} accessibilityRole="radiogroup">
                {(['short', 'full'] as const).map((l) => (
                  <ChoiceKey key={l} label={t(`setup.${l}` as MessageKey)} selected={length === l} onPress={() => setLength(l)} />
                ))}
              </View>
            </View>
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: ageOk }}
              onPress={() => {
                tap();
                setAgeOk((v) => !v);
              }}
              style={styles.check}>
              <Ionicons name={ageOk ? 'checkbox' : 'square-outline'} size={26} color={ageOk ? colors.primary : colors.textMuted} />
              <Text style={styles.flex}>{t('setup.age')}</Text>
            </Pressable>
            {errorCard}
            {/* At the limit the sprint is the main button, but starting stays possible after buying it. */}
            <Button title={t('setup.start')} kind={error?.code === 'limit' ? 'secondary' : 'primary'} onPress={start} disabled={!ageOk} loading={busy} />
            <Text variant="caption" color={colors.textMuted} style={styles.center}>
              {t('chat.aiNotice')}
            </Text>
          </View>
        </ScrollView>
      </View>
    );
  }

  return (
    <>
      {statusBar}
      <MeetingRoom
        title={track.title}
        display={turnsLeft !== null && !done ? t('chat.answersLeft', { n: turnsLeft }) : undefined}
        thinking={busy}
        stage={stage && <StageLights label={t('chat.stage', { i: stage.index, n: stage.total, title: stage.title })} index={stage.index} total={stage.total} />}
        onClose={() => router.back()}
        right={!done && messages.length > 1 && <BarKey title={t('chat.end')} onPress={finish} disabled={busy} />}
        scrollRef={scroll}
        footer={
          !done ? (
            <AnswerBar
              value={input}
              onChange={setInput}
              onSend={send}
              placeholder={t('common.yourAnswer')}
              maxLength={MAX_ANSWER_CHARS}
              // Stays editable while the interviewer thinks, so the keyboard does not close.
              editable
              canSend={!!input.trim() && !busy}
            />
          ) : closed === 'underage' ? (
            <Button title={t('common.done')} onPress={() => router.back()} />
          ) : (
            <Button title={t('chat.getFeedback')} onPress={finish} disabled={busy} />
          )
        }>
        <Text variant="caption" color={colors.textMuted} style={styles.center}>
          {t('chat.aiNotice')}
        </Text>
        {messages.map((m, i) => {
          const target = m.role === 'assistant' ? { sessionId, answer: answerNumber(messages, i) } : null;
          return (
            <Fragment key={i}>
              <Message mine={m.role === 'user'}>{m.content}</Message>
              {target && <ReportFlag reported={reports.isReported(target)} onPress={() => reports.open(target)} />}
            </Fragment>
          );
        })}
        {busy && <ThinkingDots />}
        {support && <Notice icon="heart" text={t('chat.support')} />}
        {closed && <Notice icon="lock-closed" text={t(closed === 'underage' ? 'chat.closedAge' : 'chat.closedAbuse')} />}
        {errorCard}
      </MeetingRoom>
      {reports.sheet}
    </>
  );
}

function FeedbackView({ feedback, sessionId }: { feedback: InterviewFeedback | null; sessionId: string | null }) {
  const t = useT();
  const locale = useLocale();
  const reports = useAiReports();
  const target = sessionId ? { sessionId, answer: null } : null;
  const doneButton = <Button title={t('common.done')} onPress={() => router.back()} />;
  if (!feedback) {
    return (
      <Evaluation onClose={() => router.back()} footer={doneButton}>
        <Sheet>
          <Text>{t('chat.noFeedback')}</Text>
        </Sheet>
      </Evaluation>
    );
  }
  return (
    <>
      <Evaluation
        score={feedback.score}
        onClose={() => router.back()}
        footer={
          <>
            <Text variant="caption" color="#FFFFFF" style={styles.center}>
              {feedback.disclaimer || t('chat.aiNotice')}
            </Text>
            {doneButton}
            {target && <ReportFlag light reported={reports.isReported(target)} onPress={() => reports.open(target)} />}
          </>
        }>
        <Sheet title={t(`band.${feedback.band}` as MessageKey)}>
          <Text>{feedback.summary}</Text>
          {feedback.confidence === 'low' && (
            <Text variant="small" color={colors.textMuted}>
              {t('chat.lowConfidence')}
            </Text>
          )}
        </Sheet>

        <Sheet title={t('chat.rubric')} index={1}>
          {feedback.criteria.map((c) => (
            <RubricRow key={c.key} label={c.label} score={c.score}>
              {!!c.comment && <Text variant="small">{c.comment}</Text>}
              {!!c.evidence && (
                <Text variant="small" color={colors.textMuted}>
                  {t('chat.evidence')}: “{c.evidence}”
                </Text>
              )}
            </RubricRow>
          ))}
        </Sheet>

        <SheetList index={2} title={t('chat.wentWell')} items={feedback.strengths} icon="checkmark-circle" color={colors.success} />
        <SheetList index={3} title={t('chat.improve')} items={feedback.improvements} icon="arrow-up-circle" color={ink(colors.warning)} />

        {feedback.model_answers.length > 0 && (
          <Sheet title={t('chat.modelAnswers')} index={4}>
            {feedback.model_answers.map((m, i) => (
              <View key={i} style={styles.model}>
                <Text variant="bodyBold">{m.question}</Text>
                <Text variant="small">{m.better_answer}</Text>
              </View>
            ))}
          </Sheet>
        )}

        {feedback.recommended_topics.length > 0 && (
          <Sheet title={t('chat.review')} index={5}>
            {feedback.recommended_topics.map((topic) => (
              <SheetItem
                key={topic.id}
                icon="book"
                color={colors.primary}
                text={topic.label}
                note={topic.unitIds
                  .map((id) => getUnit(id, locale)?.title)
                  .filter(Boolean)
                  .join(' · ')}
              />
            ))}
          </Sheet>
        )}
      </Evaluation>
      {reports.sheet}
    </>
  );
}

const styles = themed(() =>
  StyleSheet.create({
    flex: { flex: 1 },
    center: { textAlign: 'center' },
    setupScreen: { flex: 1, backgroundColor: colors.bg },
    setup: { padding: spacing.xl, gap: spacing.lg, width: '100%', maxWidth: 560, alignSelf: 'center' },
    length: { gap: spacing.sm },
    options: { flexDirection: 'row', gap: spacing.md },
    check: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: minTouch },
    model: { gap: spacing.xs },
  })
);
