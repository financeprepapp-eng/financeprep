import { router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Fragment, useEffect, useRef, useState } from 'react';
import type { ScrollViewInstance } from 'react-native';

import { AiConsentGate } from '@/components/AiConsent';
import {
  AnswerBar,
  BarKey,
  Evaluation,
  MeetingRoom,
  Message,
  Notice,
  RubricRow,
  Sheet,
  SheetList,
  ThinkingDots,
  canRetry,
} from '@/components/tower/MeetingRoom';
import { ReportFlag, useAiReports } from '@/components/ReportAi';
import { Button, Text } from '@/components/ui';
import { getPath, type PathId } from '@/content';
import { useLocale, useT, type MessageKey } from '@/i18n';
import { answerNumber } from '@/lib/aiReport';
import { confirmAge } from '@/lib/interview';
import { errorKey } from '@/lib/interviewUi';
import { finishInterview, RecruiterError, RUBRIC, sendAnswer, startInterview, type Feedback } from '@/lib/recruiter';
import { colors, ink } from '@/theme';

type Msg = { role: 'user' | 'assistant'; content: string };

export default function InterviewScreen() {
  return (
    <AiConsentGate>
      <InterviewChat />
    </AiConsentGate>
  );
}

function InterviewChat() {
  const { path } = useLocalSearchParams<{ path: PathId }>();
  const t = useT();
  const locale = useLocale();
  const focused = useIsFocused();
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(true);
  const [turnsLeft, setTurnsLeft] = useState<number | null>(null);
  const [error, setError] = useState<{ text: string; code?: string; during: 'start' | 'send' | 'end' } | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const scroll = useRef<ScrollViewInstance>(null);
  const started = useRef(false);
  const reports = useAiReports();

  const fail = (e: unknown, during: 'start' | 'send' | 'end') => {
    if (!(e instanceof RecruiterError)) return setError({ text: t('common.somethingWrong'), during });
    // Known codes get the translated text; anything else shows the server's own message.
    const key = errorKey({ code: e.code, text: e.message });
    setError({ text: key ? t(key) : e.message, code: e.code, during });
  };

  const begin = (confirm: boolean) => {
    setBusy(true);
    setError(null);
    (confirm ? confirmAge() : Promise.resolve())
      .then(() => startInterview(path, locale))
      .then((r) => {
        setSessionId(r.sessionId ?? null);
        if (r.reply) setMessages([{ role: 'assistant', content: r.reply }]);
        setTurnsLeft(r.turnsLeft ?? null);
      })
      .catch((e) => fail(e, 'start'))
      .finally(() => setBusy(false));
  };

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    begin(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, locale]);

  const send = async () => {
    const text = input.trim();
    if (!text || !sessionId || busy) return;
    setInput('');
    setError(null);
    setMessages((m) => [...m, { role: 'user', content: text }]);
    setBusy(true);
    try {
      const r = await sendAnswer(sessionId, text, locale);
      if (r.feedback) setFeedback(r.feedback);
      if (r.reply) setMessages((m) => [...m, { role: 'assistant', content: r.reply! }]);
      if (r.turnsLeft !== undefined) setTurnsLeft(r.turnsLeft);
    } catch (e) {
      // The server stores an answer only once the interviewer has replied (or grades what it
      // has), so the same text can be sent again: take the panel back and refill the field.
      setMessages((m) => m.slice(0, -1));
      setInput((typed) => (typed.trim() ? `${text}\n${typed}` : text));
      fail(e, 'send');
    } finally {
      setBusy(false);
    }
  };

  const end = async () => {
    if (!sessionId) return;
    setBusy(true);
    setError(null);
    try {
      const r = await finishInterview(sessionId, locale);
      if (r.feedback) setFeedback(r.feedback);
    } catch (e) {
      fail(e, 'end');
    } finally {
      setBusy(false);
    }
  };

  if (feedback) return <FeedbackView feedback={feedback} sessionId={sessionId} />;

  const retry = error && canRetry(error.code) ? { start: () => begin(false), send, end }[error.during] : null;

  return (
    <>
      {focused && <StatusBar style="light" />}
      <MeetingRoom
        title={t('chat.title', { path: getPath(path, locale).title })}
        display={turnsLeft !== null ? t('chat.answersLeft', { n: turnsLeft }) : undefined}
        thinking={busy}
        onClose={() => router.back()}
        right={sessionId && messages.length > 1 && <BarKey title={t('chat.end')} onPress={end} disabled={busy} />}
        scrollRef={scroll}
        footer={
          <AnswerBar
            value={input}
            onChange={setInput}
            onSend={send}
            placeholder={t('common.yourAnswer')}
            maxLength={2000}
            // Stays editable while the interviewer thinks, so the keyboard does not close.
            editable={!!sessionId}
            canSend={!!input.trim() && !busy && !!sessionId}
          />
        }>
        <Text variant="caption" color={colors.textMuted} style={{ textAlign: 'center' }}>
          {t('chat.aiNotice')}
        </Text>
        {messages.map((m, i) => {
          const target = m.role === 'assistant' && sessionId ? { sessionId, answer: answerNumber(messages, i) } : null;
          return (
            <Fragment key={i}>
              <Message mine={m.role === 'user'}>{m.content}</Message>
              {target && <ReportFlag reported={reports.isReported(target)} onPress={() => reports.open(target)} />}
            </Fragment>
          );
        })}
        {busy && <ThinkingDots />}
        {error && (
          <Notice
            danger
            icon="alert-circle"
            title={retry ? t('chat.stuck') : undefined}
            text={error.during === 'send' ? `${error.text} ${t('chat.answerKept')}` : error.text}>
            {retry && !busy && <Button title={t('sprint.retry')} kind="secondary" icon="refresh" onPress={retry} />}
            {error.code === 'limit' && <Button title={t('common.seePremium')} onPress={() => router.push('/paywall')} />}
            {/* Accounts from before the age confirmation was stored: ask once, then start. */}
            {error.code === 'age' && !sessionId && <Button title={t('setup.age')} onPress={() => begin(true)} disabled={busy} />}
          </Notice>
        )}
      </MeetingRoom>
      {reports.sheet}
    </>
  );
}

function FeedbackView({ feedback, sessionId }: { feedback: Feedback; sessionId: string | null }) {
  const t = useT();
  const focused = useIsFocused();
  const reports = useAiReports();
  const target = sessionId ? { sessionId, answer: null } : null;
  return (
    <>
      {focused && <StatusBar style="light" />}
      <Evaluation
        score={feedback.score}
        onClose={() => router.back()}
        footer={
          <>
            <Text variant="caption" color="#FFFFFF" style={{ textAlign: 'center' }}>
              {t('chat.aiNotice')}
            </Text>
            <Button title={t('common.done')} onPress={() => router.back()} />
            <Button title={t('report.open')} kind="secondary" onPress={() => router.replace('/report')} />
            {target && <ReportFlag light reported={reports.isReported(target)} onPress={() => reports.open(target)} />}
          </>
        }>
        <Sheet>
          <Text>{feedback.summary}</Text>
        </Sheet>
        {feedback.rubric && (
          <Sheet title={t('chat.rubric')} index={1}>
            {RUBRIC.map((k) => (
              <RubricRow key={k} label={t(`rubric.${k}` as MessageKey)} score={feedback.rubric![k]} />
            ))}
          </Sheet>
        )}
        <SheetList index={2} title={t('chat.wentWell')} items={feedback.strengths} icon="checkmark-circle" color={colors.success} />
        <SheetList index={3} title={t('chat.improve')} items={feedback.improvements} icon="arrow-up-circle" color={ink(colors.warning)} />
        <SheetList index={4} title={t('chat.review')} items={feedback.recommended_topics} icon="book" color={colors.primary} />
      </Evaluation>
      {reports.sheet}
    </>
  );
}
